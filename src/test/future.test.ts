import { city } from "@/lib/radar";
import { describe, expect, it } from "vitest";
import { evaluate, futureBlocks, type FutureBlock } from "@/lib/future";

const base: FutureBlock = {
  id: "X|1|1",
  d: "Bockelsberg",
  ew: 100,
  living: 45,
  vac: 8,
  cover: 6,
  freeHa: 10,
  fnpHa: 0,
  resHa: 0,
  farmPct: 0,
  rg: null,
  exclPct: 0,
  excl: {},
  g: { type: "Point", coordinates: [0, 0] },
};
const t = { living: 50, vacancy: 11, coverage: 10, onlyPlanned: false };

describe.skipIf(city.name !== "Lüneburg")("future development screen", () => {
  it("passes a block under 50 m², at most 11 % vacancy, at most 10 % coverage", () => {
    expect(evaluate(base, t).pass).toBe(true);
  });
  it("fails at exactly 50 m² living space", () => {
    expect(evaluate({ ...base, living: 50 }, t).pass).toBe(false);
  });
  it("still passes at exactly 11 % vacancy and 10 % coverage", () => {
    expect(evaluate({ ...base, vac: 11, cover: 10 }, t).pass).toBe(true);
  });
  it("never passes a block whose area is fully excluded", () => {
    expect(evaluate({ ...base, g: null }, t).pass).toBe(false);
  });
  it("uses the district value when the block's vacancy is missing", () => {
    const e = evaluate({ ...base, vac: null }, t);
    expect(e.vacancy.fromDistrict).toBe(true);
  });
  it("loosening the sliders never removes a matching block", () => {
    const n = (x: typeof t) => futureBlocks.filter((b) => evaluate(b, x).pass).length;
    expect(n({ living: 60, vacancy: 15, coverage: 20, onlyPlanned: false })).toBeGreaterThanOrEqual(
      n(t),
    );
  });
});

import { evaluate as ev2, futureBlocks as fb2 } from "@/lib/future";
describe.skipIf(city.name !== "Lüneburg")("land-use plan filter", () => {
  it("only keeps blocks with plan housing land when ticked", () => {
    const loose = { living: 70, vacancy: 25, coverage: 40, onlyPlanned: true };
    const hits = fb2.filter((b) => ev2(b, loose).pass);
    expect(hits.length).toBeGreaterThan(0);
    expect(hits.every((b) => b.fnpHa > 0)).toBe(true);
  });
});

import {
  edgeBlocks,
  edgeSuggestions,
  isEstimated,
  missingExclusions,
  tilesOutsideCity,
} from "@/lib/future";
describe("city-edge suggestions", () => {
  const T = { living: 50, vacancy: 11, coverage: 10, onlyPlanned: false };
  // 3x3 tiles: only the centre tile is surrounded on all sides
  const grid = [0, 1, 2].flatMap((x) =>
    [0, 1, 2].map((y) => ({ ...base, id: `D|${x}|${y}`, d: x === 0 ? "West" : "Rest" })),
  );
  const inGrid = (ix: number, iy: number) => ix >= 0 && ix <= 2 && iy >= 0 && iy <= 2;
  const OUT = tilesOutsideCity(grid, inGrid);
  it("does not take an unbuilt gap inside the city for the city edge", () => {
    // 5x5 city whose centre tile has no residents and therefore no block
    const five = (x: number, y: number) => x >= 0 && x <= 4 && y >= 0 && y <= 4;
    const ring = [0, 1, 2, 3, 4].flatMap((x) =>
      [0, 1, 2, 3, 4]
        .filter((y) => !(x === 2 && y === 2))
        .map((y) => ({ ...base, id: `D|${x}|${y}` })),
    );
    const e = edgeBlocks(ring, tilesOutsideCity(ring, five));
    expect(e.has("D|2|1")).toBe(false);
    expect(e.size).toBe(16);
  });
  it("treats only tiles next to the outside as edge", () => {
    const e = edgeBlocks(grid, OUT);
    expect(e.has("D|1|1")).toBe(false);
    expect(e.size).toBe(8);
  });
  it("never suggests an inner block and ranks districts by suitable ha", () => {
    const r = edgeSuggestions(grid, T, edgeBlocks(grid, OUT));
    expect(r.flatMap((s) => s.blockIds)).not.toContain("D|1|1");
    expect(r[0]!.district).toBe("Rest"); // 5 edge tiles vs 3
    expect(r[0]!.ha).toBe(50);
  });
});

describe("missing exclusion layers", () => {
  it("are named, so that no outward growth is recommended without them", () => {
    expect(missingExclusions({ landuse: true, nature: true, flood: true })).toEqual([]);
    expect(missingExclusions({ landuse: false, nature: true, flood: false })).toEqual([
      "landuse",
      "flood",
    ]);
  });
});

describe.skipIf(city.name !== "Lüneburg")("Lüneburg city edge and estimates", () => {
  it("does not count Kreideberg's inner block as city edge", () => {
    expect(edgeBlocks(futureBlocks).has("Kreideberg|11|36")).toBe(false);
  });
  it("has all exclusion layers", () => {
    expect(missingExclusions()).toEqual([]);
  });
  it("flags every default hit that borrows a district value", () => {
    const hits = futureBlocks.map((b) => evaluate(b, t)).filter((e) => e.pass);
    expect(hits.length).toBe(10);
    expect(hits.filter(isEstimated).length).toBe(10);
  });
});
