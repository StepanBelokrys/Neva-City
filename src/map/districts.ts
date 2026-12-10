import * as maplibregl from "maplibre-gl";
import { get, set } from "idb-keyval";

/**
 * Муниципальные округа Петербурга (OSM, `public/districts.json`):
 * туман войны над неоткрытыми и белая обводка того, что под прицелом.
 * Округ открыт, если в нём была геопозиция «Я» (запоминается) или стоит метка.
 */

const EXPLORED_KEY = "explored-districts";
const SRC = "districts";

type Ring = [number, number][];
type District = { id: number; name: string; polys: Ring[][]; bbox: [number, number, number, number] };

function inRing(x: number, y: number, r: Ring): boolean {
  let inside = false;
  for (let i = 0, j = r.length - 1; i < r.length; j = i++) {
    const [xi, yi] = r[i];
    const [xj, yj] = r[j];
    if (yi > y !== yj > y && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) inside = !inside;
  }
  return inside;
}

export class Districts {
  private list: District[] = [];
  private visited = new Set<number>();
  private byPlaces = new Set<number>();
  private current: number | null = null;
  private raf = 0;

  constructor(
    private map: maplibregl.Map,
    private onCurrent: (name: string | null) => void,
  ) {
    this.load();
  }

  private async load() {
    const [geo, saved] = await Promise.all([
      fetch(`${import.meta.env.BASE_URL}districts.json`).then((r) => r.json()),
      get<number[]>(EXPLORED_KEY).catch(() => undefined),
    ]);
    saved?.forEach((id) => this.visited.add(id));
    for (const f of geo.features) {
      const polys: Ring[][] = f.geometry.type === "Polygon" ? [f.geometry.coordinates] : f.geometry.coordinates;
      let [a, b, c, d] = [Infinity, Infinity, -Infinity, -Infinity];
      for (const p of polys)
        for (const [x, y] of p[0]) {
          a = Math.min(a, x); b = Math.min(b, y); c = Math.max(c, x); d = Math.max(d, y);
        }
      this.list.push({ id: f.properties.id, name: f.properties.name, polys, bbox: [a, b, c, d] });
    }

    const map = this.map;
    map.addSource(SRC, { type: "geojson", data: geo, promoteId: "id" });
    // Туман: поверх зданий, чтобы неоткрытые кварталы целиком уходили в дымку.
    map.addLayer({
      id: "fog",
      type: "fill",
      source: SRC,
      filter: this.fogFilter(),
      paint: {
        "fill-color": "#c3c8d4",
        "fill-opacity": ["interpolate", ["linear"], ["zoom"], 10, 0.82, 15, 0.74],
        "fill-antialias": false,
      },
    });
    map.addLayer({
      id: "district-glow",
      type: "line",
      source: SRC,
      filter: ["==", ["get", "id"], -1],
      layout: { "line-join": "round" },
      paint: { "line-color": "#ffffff", "line-opacity": 0.35, "line-width": ["interpolate", ["linear"], ["zoom"], 11, 6, 16, 12], "line-blur": 5 },
    });
    map.addLayer({
      id: "district-line",
      type: "line",
      source: SRC,
      filter: ["==", ["get", "id"], -1],
      layout: { "line-join": "round" },
      paint: { "line-color": "#ffffff", "line-width": ["interpolate", ["linear"], ["zoom"], 11, 1.6, 16, 3] },
    });

    map.on("move", () => this.schedule());
    this.update();
  }

  private fogFilter(): maplibregl.FilterSpecification {
    const open = [...new Set([...this.visited, ...this.byPlaces])];
    return ["!", ["in", ["get", "id"], ["literal", open]]];
  }

  private refreshFog() {
    if (this.map.getLayer("fog")) this.map.setFilter("fog", this.fogFilter());
  }

  find(lng: number, lat: number): District | null {
    for (const d of this.list) {
      const [a, b, c, e] = d.bbox;
      if (lng < a || lng > c || lat < b || lat > e) continue;
      for (const p of d.polys) if (inRing(lng, lat, p[0]) && !p.slice(1).some((h) => inRing(lng, lat, h))) return d;
    }
    return null;
  }

  private schedule() {
    if (this.raf) return;
    this.raf = requestAnimationFrame(() => {
      this.raf = 0;
      this.update();
    });
  }

  /** Округ под прицелом (центр карты): обводка и название. */
  private update() {
    const c = this.map.getCenter();
    const d = this.find(c.lng, c.lat);
    const id = d?.id ?? null;
    if (id === this.current) return;
    this.current = id;
    const f: maplibregl.FilterSpecification = ["==", ["get", "id"], id ?? -1];
    this.map.setFilter("district-line", f);
    this.map.setFilter("district-glow", f);
    this.onCurrent(d?.name ?? null);
  }

  /** Метки открывают свои округа. */
  setPlaces(points: [number, number][]) {
    if (!this.list.length) {
      // Данные ещё грузятся: повторим, когда придут.
      setTimeout(() => this.setPlaces(points), 300);
      return;
    }
    this.byPlaces = new Set(points.map(([x, y]) => this.find(x, y)?.id).filter((v): v is number => v != null));
    this.refreshFog();
  }

  /** Геопозиция открывает округ навсегда. */
  visit(lng: number, lat: number) {
    const d = this.find(lng, lat);
    if (!d || this.visited.has(d.id)) return;
    this.visited.add(d.id);
    set(EXPLORED_KEY, [...this.visited]).catch(() => {});
    this.refreshFog();
  }
}
