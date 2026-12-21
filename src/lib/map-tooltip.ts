import type { Layer, LeafletMouseEvent, Map as LeafletMap, TooltipOptions } from "leaflet";

const isTouch = () =>
  typeof window !== "undefined" && window.matchMedia?.("(hover: none)").matches === true;

const tapHtml = new WeakMap<Layer, string>();

/**
 * Bind (or replace) a tooltip. With a mouse this is Leaflet's normal tooltip. On touch screens
 * browsers send a "mouseout" right after a tap, which closes Leaflet's tooltip at once, so there a
 * tap opens a tooltip that stays until the next tap on the map or until zooming starts.
 */
export function setTooltip(layer: Layer, html: string, options: TooltipOptions = {}) {
  if (!isTouch()) {
    layer.unbindTooltip().bindTooltip(html, options);
    return;
  }
  const known = tapHtml.has(layer);
  tapHtml.set(layer, html);
  if (known) return;
  layer.on("click", (e: LeafletMouseEvent) => {
    const map = (layer as Layer & { _map?: LeafletMap })._map;
    const text = tapHtml.get(layer);
    if (!map || !text) return;
    void import("leaflet").then((mod) => {
      const L = (mod.default ?? mod) as typeof import("leaflet");
      const tip = L.tooltip({ direction: "auto" }).setLatLng(e.latlng).setContent(text).addTo(map);
      map.once("preclick zoomstart", () => tip.remove());
    });
  });
}
