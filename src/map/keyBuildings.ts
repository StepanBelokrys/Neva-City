import type { Map as MlMap, MapGeoJSONFeature, ExpressionSpecification } from "maplibre-gl";
import { tok } from "../tokens";
import type { Place } from "../types";

const LAYER = "building-3d";
const TARGET = { source: "openmaptiles", sourceLayer: "building" };

type Ring = number[][];

function inRing(x: number, y: number, ring: Ring): boolean {
  let inside = false;
  for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
    const [xi, yi] = ring[i];
    const [xj, yj] = ring[j];
    if (yi > y !== yj > y && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) inside = !inside;
  }
  return inside;
}

function inPolygon(x: number, y: number, rings: Ring[]): boolean {
  if (!rings.length || !inRing(x, y, rings[0])) return false;
  for (let k = 1; k < rings.length; k++) if (inRing(x, y, rings[k])) return false;
  return true;
}

function outerRings(f: { geometry: MapGeoJSONFeature["geometry"] }): Ring[][] {
  const g = f.geometry;
  if (g.type === "Polygon") return [g.coordinates];
  if (g.type === "MultiPolygon") return g.coordinates;
  return [];
}

function area(ring: Ring): number {
  let a = 0;
  for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) a += ring[j][0] * ring[i][1] - ring[i][0] * ring[j][1];
  return Math.abs(a / 2);
}

function centre(ring: Ring): [number, number] {
  let x = 0, y = 0;
  const n = ring.length - 1 || 1;
  for (let i = 0; i < n; i++) {
    x += ring[i][0];
    y += ring[i][1];
  }
  return [x / n, y / n];
}

function contains(f: MapGeoJSONFeature, lon: number, lat: number): boolean {
  const g = f.geometry;
  if (g.type === "Polygon") return inPolygon(lon, lat, g.coordinates);
  if (g.type === "MultiPolygon") return g.coordinates.some((p: Ring[]) => inPolygon(lon, lat, p));
  return false;
}

/**
 * Дом в OSM часто состоит из общего контура и отдельных частей (building:part).
 * Контур с частями помечен hide_3d и в 3D не рисуется, поэтому подсвечиваем
 * все видимые части, чей центр лежит внутри контура, — дом темнеет целиком.
 *
 * Подсветка зданий под метками дома, работы и миссий цветом map-building-key.
 * Здание ищется через queryRenderedFeatures на слое building-3d (контур должен
 * содержать точку метки) и красится через feature-state. Найденный id
 * запоминается, так что подсветка держится и после ухода здания за экран.
 */
export class KeyBuildings {
  /** placeId → координаты, по которым искали, и id всех частей здания. */
  private found = new Map<string, { key: string; ids: (string | number)[] }>();
  private lit = new Set<string | number>();
  private places: Place[] = [];
  private map: MlMap;

  constructor(map: MlMap) {
    this.map = map;
    const base = map.getPaintProperty(LAYER, "fill-extrusion-color") as ExpressionSpecification;
    map.setPaintProperty(LAYER, "fill-extrusion-color", [
      "case",
      ["boolean", ["feature-state", "key"], false],
      tok("map-building-key"),
      base,
    ]);
    map.on("idle", () => this.scan());
  }

  setPlaces(places: Place[]) {
    this.places = places;
    const alive = new Map(places.map((p) => [p.id, `${p.lat},${p.lon}`]));
    for (const [id, v] of this.found) if (alive.get(id) !== v.key) this.found.delete(id);
    this.apply();
    if (this.map.loaded()) this.scan();
  }

  private scan() {
    const map = this.map;
    if (map.getZoom() < 14) return;
    const canvas = map.getCanvas();
    const w = canvas.clientWidth;
    const h = canvas.clientHeight;
    let changed = false;
    for (const p of this.places) {
      const key = `${p.lat},${p.lon}`;
      if (this.found.get(p.id)?.key === key) continue;
      const pt = map.project([p.lon, p.lat]);
      if (pt.x < 0 || pt.y < 0 || pt.x > w || pt.y > h) continue;
      // Все здания из загруженных тайлов, а не только видимые рядом с меткой:
      // иначе корпуса длинного дома за краем поиска оставались светлыми.
      const all = map.querySourceFeatures(TARGET.source, { sourceLayer: TARGET.sourceLayer }) as MapGeoJSONFeature[];
      // Самый маленький контур здания (с частями или без), внутри которого метка.
      let outline: Ring[] | null = null;
      let best = Infinity;
      for (const f of all) {
        for (const rings of outerRings(f as MapGeoJSONFeature)) {
          if (!inPolygon(p.lon, p.lat, rings)) continue;
          const a = area(rings[0]);
          if (a < best) {
            best = a;
            outline = rings;
          }
        }
      }
      const ids = new Set<string | number>();
      for (const f of all) {
        if (f.id === undefined || f.properties?.hide_3d === true) continue;
        if (contains(f, p.lon, p.lat)) {
          ids.add(f.id);
          continue;
        }
        if (outline && outerRings(f).some((rings) => inPolygon(...centre(rings[0]), outline!))) ids.add(f.id);
      }
      if (!ids.size) continue;
      this.found.set(p.id, { key, ids: [...ids] });
      changed = true;
    }
    if (changed) this.apply();
  }

  private apply() {
    const want = new Set<string | number>();
    for (const p of this.places) {
      const f = this.found.get(p.id);
      if (f) for (const id of f.ids) want.add(id);
    }
    for (const id of this.lit) if (!want.has(id)) this.map.setFeatureState({ ...TARGET, id }, { key: false });
    for (const id of want) if (!this.lit.has(id)) this.map.setFeatureState({ ...TARGET, id }, { key: true });
    this.lit = want;
  }
}
