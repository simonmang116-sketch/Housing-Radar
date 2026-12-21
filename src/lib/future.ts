import zukunft from "@/data/zukunft-bloecke.json";
import {
  BLOCK_DLAT,
  BLOCK_DLON,
  BLOCK_LAT0,
  BLOCK_LON0,
  city,
  districtByName,
  features,
  geo,
} from "@/lib/radar";

export type ExclKey =
  "nsg" | "lsg" | "flood" | "forest" | "cemetery" | "allot" | "parking" | "green";
export type FutureBlock = {
  id: string;
  d: string;
  ew: number;
  living: number | null;
  vac: number | null;
  cover: number | null;
  freeHa: number;
  fnpHa: number;
  resHa: number;
  farmPct: number;
  rg: GeoJSON.Geometry | null;
  exclPct: number;
  excl: Partial<Record<ExclKey, number>>;
  g: GeoJSON.Geometry | null;
};
export const futureBlocks = zukunft as unknown as FutureBlock[];

export type Thresholds = {
  living: number;
  vacancy: number;
  coverage: number;
  onlyPlanned: boolean;
};
export const DEFAULT_THRESHOLDS: Thresholds = {
  living: 50,
  vacancy: 11,
  coverage: 10,
  onlyPlanned: false,
  ...city.thresholds,
};

export type Check = { ok: boolean | null; value: number | null; fromDistrict: boolean };
export type Evaluation = { living: Check; vacancy: Check; coverage: Check; pass: boolean };

/** Missing block values (census privacy gaps) fall back to the district value and are flagged. */
export function evaluate(b: FutureBlock, t: Thresholds): Evaluation {
  const dist = districtByName.get(b.d);
  const pick = (own: number | null, fallback: number | null | undefined) =>
    own != null
      ? { value: own, fromDistrict: false }
      : { value: fallback ?? null, fromDistrict: fallback != null };
  const lv = pick(b.living, dist?.wohnflaecheProKopf);
  const vc = pick(b.vac, dist?.leerstandsquote);
  const living: Check = { ...lv, ok: lv.value == null ? null : lv.value < t.living };
  const vacancy: Check = { ...vc, ok: vc.value == null ? null : vc.value <= t.vacancy };
  const coverage: Check = {
    value: b.cover,
    fromDistrict: false,
    ok: b.cover == null ? null : b.cover <= t.coverage,
  };
  // A check with no dataset behind it is left out, not failed.
  const coverageOk = !features.coverage || coverage.ok === true;
  const pass =
    b.g != null &&
    living.ok === true &&
    vacancy.ok === true &&
    coverageOk &&
    (!t.onlyPlanned || b.fnpHa > 0);
  return { living, vacancy, coverage, pass };
}

/** True when living space or vacancy had to be taken from the district because the block has no value of its own. */
export const isEstimated = (e: Evaluation) => e.living.fromDistrict || e.vacancy.fromDistrict;

/* ---------- Outward growth at the city edge ---------- */

function tile(b: FutureBlock) {
  const [, ix = 0, iy = 0] = b.id.split("|").map(Number);
  return { ix, iy };
}

type Ring = number[][];

function inRing(x: number, y: number, ring: Ring) {
  let inside = false;
  for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
    const [xi = 0, yi = 0] = ring[i]!;
    const [xj = 0, yj = 0] = ring[j]!;
    if (yi > y !== yj > y && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) inside = !inside;
  }
  return inside;
}

function inCity(lon: number, lat: number) {
  return geo.features.some(({ geometry: g }) => {
    const polygons =
      g.type === "Polygon" ? [g.coordinates] : g.type === "MultiPolygon" ? g.coordinates : [];
    return polygons.some(
      ([outer, ...holes]) =>
        outer != null && inRing(lon, lat, outer) && !holes.some((h) => inRing(lon, lat, h)),
    );
  });
}

const NEIGHBOURS = [
  [1, 0],
  [-1, 0],
  [0, 1],
  [0, -1],
] as const;

/**
 * Tiles beyond the city limits: their centre lies in no district and they connect to the map's outer rim.
 * Gaps enclosed by the city (forest, fields, small gaps between district outlines) are therefore not "outside".
 */
export function tilesOutsideCity(
  blocks: FutureBlock[],
  inside: (ix: number, iy: number) => boolean = (ix, iy) =>
    inCity(BLOCK_LON0 + (ix + 0.5) * BLOCK_DLON, BLOCK_LAT0 + (iy + 0.5) * BLOCK_DLAT),
): Set<string> {
  const tiles = blocks.map(tile);
  const x0 = Math.min(...tiles.map((p) => p.ix)) - 2;
  const x1 = Math.max(...tiles.map((p) => p.ix)) + 2;
  const y0 = Math.min(...tiles.map((p) => p.iy)) - 2;
  const y1 = Math.max(...tiles.map((p) => p.iy)) + 2;
  const out = new Set<string>();
  const queue: [number, number][] = [];
  const visit = (ix: number, iy: number) => {
    const key = `${ix}|${iy}`;
    if (ix < x0 || ix > x1 || iy < y0 || iy > y1 || out.has(key) || inside(ix, iy)) return;
    out.add(key);
    queue.push([ix, iy]);
  };
  for (let ix = x0; ix <= x1; ix++) for (const iy of [y0, y1]) visit(ix, iy);
  for (let iy = y0; iy <= y1; iy++) for (const ix of [x0, x1]) visit(ix, iy);
  for (let next = queue.pop(); next; next = queue.pop())
    for (const [dx, dy] of NEIGHBOURS) visit(next[0] + dx, next[1] + dy);
  return out;
}

/** A block is on the city edge when its own tile or one of the 4 neighbouring tiles lies beyond the city limits. */
export function edgeBlocks(blocks: FutureBlock[], outside = tilesOutsideCity(blocks)): Set<string> {
  const out = new Set<string>();
  for (const b of blocks) {
    const { ix, iy } = tile(b);
    if ([[0, 0], ...NEIGHBOURS].some(([dx, dy]) => outside.has(`${ix + dx!}|${iy + dy!}`)))
      out.add(b.id);
  }
  return out;
}

const cityEdge = edgeBlocks(futureBlocks);

const EXCLUSION_LAYERS = ["landuse", "nature", "flood"] as const;
export type ExclusionLayer = (typeof EXCLUSION_LAYERS)[number];

/**
 * Exclusion layers this city lacks. Without them a forest, a protected area or a flood plain can pass as
 * suitable land, so the app must not recommend a direction for growth.
 */
export const missingExclusions = (f: Record<ExclusionLayer, boolean> = features) =>
  EXCLUSION_LAYERS.filter((k) => !f[k]);

export type EdgeSuggestion = { district: string; ha: number; blockIds: string[] };

/** Areas below this size (in ha) are too small to recommend as a direction for growth. */
export const MIN_EDGE_HA = 1;

/**
 * Edge blocks qualify when they meet all conditions or hold still-unbuilt land-use-plan housing land.
 * Districts are ranked by that suitable area (ha).
 */
export function edgeSuggestions(
  blocks: FutureBlock[],
  t: Thresholds,
  edge: Set<string> = cityEdge,
): EdgeSuggestion[] {
  const by = new Map<string, EdgeSuggestion>();
  for (const b of blocks) {
    if (!edge.has(b.id) || !b.g) continue;
    const pass = evaluate(b, t).pass;
    const ha = (pass ? b.freeHa : 0) + (pass ? 0 : b.resHa);
    if (ha <= 0) continue;
    const s = by.get(b.d) ?? { district: b.d, ha: 0, blockIds: [] };
    s.ha += ha;
    s.blockIds.push(b.id);
    by.set(b.d, s);
  }
  return [...by.values()].filter((s) => s.ha >= MIN_EDGE_HA).sort((a, b) => b.ha - a.ha);
}
