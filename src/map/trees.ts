import type { Map as MlMap, GeoJSONSource, ExpressionSpecification } from "maplibre-gl";
import type { Feature, FeatureCollection, Geometry, Polygon, Position } from "geojson";
import { tok } from "../tokens";

/**
 * Низкополигональные 3D-деревья в парках и лесах.
 * Точки раскладываются по глобальной сетке с детерминированным сдвигом, поэтому
 * при сдвиге карты деревья не прыгают. Крона — восьмигранник на «ножке»,
 * ствол — тонкий квадрат; оба слоя fill-extrusion.
 */

const SOURCE = "trees";
const MIN_ZOOM = 15;
const STEP_M = 13; // шаг сетки, метров
const MAX_TREES = 2600;
const M_PER_DEG = 111_320;
// Городские парки и сады в OpenMapTiles лежат в слое landcover (подкласс park, garden),
// леса — там же с классом wood. Слой park — это заповедники и охраняемые зоны.
const TREE_SUBCLASS = ["park", "garden", "forest", "wood", "village_green", "recreation_ground", "cemetery"];

const empty: FeatureCollection = { type: "FeatureCollection", features: [] };

function hash(i: number, j: number, k: number): number {
  let h = (i * 374761393 + j * 668265263 + k * 2147483647) | 0;
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
}

function inRing(x: number, y: number, ring: Position[]): boolean {
  let inside = false;
  for (let a = 0, b = ring.length - 1; a < ring.length; b = a++) {
    const [xa, ya] = ring[a];
    const [xb, yb] = ring[b];
    if (ya > y !== yb > y && x < ((xb - xa) * (y - ya)) / (yb - ya) + xa) inside = !inside;
  }
  return inside;
}

function inPoly(x: number, y: number, rings: Position[][]): boolean {
  if (!inRing(x, y, rings[0])) return false;
  for (let k = 1; k < rings.length; k++) if (inRing(x, y, rings[k])) return false;
  return true;
}

function shape(lon: number, lat: number, r: number, sides: number, turn: number): Polygon {
  const kx = 1 / (M_PER_DEG * Math.cos((lat * Math.PI) / 180));
  const ky = 1 / M_PER_DEG;
  const ring: Position[] = [];
  for (let s = 0; s <= sides; s++) {
    const a = turn + (s / sides) * Math.PI * 2;
    ring.push([lon + Math.cos(a) * r * kx, lat + Math.sin(a) * r * ky]);
  }
  return { type: "Polygon", coordinates: [ring] };
}

export class Trees {
  private map: MlMap;
  private timer: number | undefined;

  constructor(map: MlMap, beforeId?: string) {
    this.map = map;
    map.addSource(SOURCE, { type: "geojson", data: empty });
    const before = beforeId && map.getLayer(beforeId) ? beforeId : undefined;
    // Деревья «вырастают» при приближении. Выражение с zoom в MapLibre должно быть
    // верхним interpolate, а не множителем внутри "*", иначе слой отбрасывается.
    const grow = (prop: string): ExpressionSpecification => [
      "interpolate",
      ["linear"],
      ["zoom"],
      MIN_ZOOM,
      0,
      MIN_ZOOM + 0.8,
      ["get", prop],
    ];
    map.addLayer(
      {
        id: "tree-trunk",
        type: "fill-extrusion",
        source: SOURCE,
        minzoom: MIN_ZOOM,
        filter: ["==", ["get", "k"], "t"],
        paint: {
          "fill-extrusion-color": tok("map-tree-trunk"),
          "fill-extrusion-height": grow("h"),
          "fill-extrusion-base": 0,
        },
      },
      before,
    );
    map.addLayer(
      {
        id: "tree-crown",
        type: "fill-extrusion",
        source: SOURCE,
        minzoom: MIN_ZOOM,
        filter: ["==", ["get", "k"], "c"],
        paint: {
          "fill-extrusion-color": ["case", ["get", "light"], tok("map-tree-crown-light"), tok("map-tree-crown")],
          "fill-extrusion-height": grow("h"),
          "fill-extrusion-base": grow("b"),
          "fill-extrusion-vertical-gradient": true,
        },
      },
      before,
    );
    const later = () => {
      window.clearTimeout(this.timer);
      this.timer = window.setTimeout(() => this.update(), 120);
    };
    map.on("moveend", later);
    map.on("sourcedata", (e) => {
      if (e.sourceId === "openmaptiles" && e.isSourceLoaded) later();
    });
    later();
  }

  private update() {
    const map = this.map;
    const src = map.getSource(SOURCE) as GeoJSONSource | undefined;
    if (!src) return;
    if (map.getZoom() < MIN_ZOOM - 0.3) {
      src.setData(empty);
      return;
    }
    const b = map.getBounds();
    const west = b.getWest();
    const east = b.getEast();
    const south = b.getSouth();
    const north = b.getNorth();
    const lat0 = (south + north) / 2;
    const dLat = STEP_M / M_PER_DEG;
    const dLon = STEP_M / (M_PER_DEG * Math.cos((lat0 * Math.PI) / 180));

    const polys: Position[][][] = [];
    const take = (geom: Geometry) => {
      if (geom.type === "Polygon") polys.push(geom.coordinates);
      else if (geom.type === "MultiPolygon") for (const p of geom.coordinates) polys.push(p);
    };
    for (const f of map.querySourceFeatures("openmaptiles", { sourceLayer: "landcover" })) {
      const c = String(f.properties?.class ?? "");
      const sc = String(f.properties?.subclass ?? "");
      if (c === "wood" || TREE_SUBCLASS.includes(sc)) take(f.geometry);
    }
    for (const f of map.querySourceFeatures("openmaptiles", { sourceLayer: "landuse" })) {
      if (f.properties?.class === "cemetery") take(f.geometry);
    }

    const seen = new Set<string>();
    const spots: { i: number; j: number; lon: number; lat: number }[] = [];
    for (const rings of polys) {
      let x0 = Infinity, x1 = -Infinity, y0 = Infinity, y1 = -Infinity;
      for (const [x, y] of rings[0]) {
        if (x < x0) x0 = x;
        if (x > x1) x1 = x;
        if (y < y0) y0 = y;
        if (y > y1) y1 = y;
      }
      x0 = Math.max(x0, west);
      x1 = Math.min(x1, east);
      y0 = Math.max(y0, south);
      y1 = Math.min(y1, north);
      if (x0 > x1 || y0 > y1) continue;
      for (let i = Math.floor(x0 / dLon); i <= Math.ceil(x1 / dLon); i++) {
        for (let j = Math.floor(y0 / dLat); j <= Math.ceil(y1 / dLat); j++) {
          const key = `${i},${j}`;
          if (seen.has(key)) continue;
          if (hash(i, j, 1) < 0.22) continue; // поляны
          const lon = (i + (hash(i, j, 2) - 0.5) * 0.8) * dLon;
          const lat = (j + (hash(i, j, 3) - 0.5) * 0.8) * dLat;
          if (!inPoly(lon, lat, rings)) continue;
          seen.add(key);
          spots.push({ i, j, lon, lat });
        }
      }
    }

    // Если деревьев слишком много, прореживаем равномерно, а не обрезаем первый парк.
    const keep = Math.min(1, MAX_TREES / Math.max(spots.length, 1));
    const features: Feature[] = [];
    for (const { i, j, lon, lat } of spots) {
      if (keep < 1 && hash(i, j, 7) > keep) continue;
      const size = 0.75 + hash(i, j, 4) * 0.5;
      const base = 2.6 * size;
      const top = base + 7 * size;
      const turn = hash(i, j, 5) * Math.PI;
      features.push({
        type: "Feature",
        properties: { k: "c", h: top, b: base, light: hash(i, j, 6) > 0.6 },
        geometry: shape(lon, lat, 3.1 * size, 7, turn),
      });
      features.push({
        type: "Feature",
        properties: { k: "t", h: base + 0.5 },
        geometry: shape(lon, lat, 0.45, 4, turn),
      });
    }
    src.setData({ type: "FeatureCollection", features });
  }
}
