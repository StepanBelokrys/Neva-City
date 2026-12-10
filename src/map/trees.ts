import type { Map as MlMap, GeoJSONSource, ExpressionSpecification } from "maplibre-gl";
import type { Feature, FeatureCollection, Geometry, Polygon, Position } from "geojson";
import { tok } from "../tokens";

/**
 * 3D-деревья в парках, садах и лесах.
 *
 * Каждое дерево привязано к ячейке глобальной сетки с постоянным шагом
 * (широта Петербурга, а не центр экрана), поэтому его место не меняется,
 * как ни двигай камеру. Сгенерированные деревья копятся в кэше и не
 * пересоздаются. При отдалении часть деревьев скрывается фильтром слоя
 * по «ярусу» дерева: на z15 видна половина, на z16 большинство, с z17 все.
 *
 * Крона круглая: несколько поставленных стопкой 12-угольников разного
 * радиуса, как низкополигональный шар. Ствол — тонкий 6-угольник.
 */

const SOURCE = "trees";
const MIN_ZOOM = 16.2;
const STEP_M = 14; // шаг сетки, метров
const MAX_TREES = 1500; // в кэше; лишние вне экрана выбрасываются
const M_PER_DEG = 111_320;
const REF_LAT = 59.94; // постоянная широта для шага сетки
const D_LAT = STEP_M / M_PER_DEG;
const D_LON = STEP_M / (M_PER_DEG * Math.cos((REF_LAT * Math.PI) / 180));

// Городские парки и сады в OpenMapTiles лежат в слое landcover (подкласс park, garden),
// леса — там же с классом wood. Слой park — это заповедники и охраняемые зоны.
const TREE_SUBCLASS = ["park", "garden", "forest", "wood", "village_green", "recreation_ground", "cemetery"];

/** Профиль кроны: [низ, верх] в долях высоты кроны и радиус в долях радиуса. */
const CROWN: [number, number, number][] = [
  [0.0, 0.1, 0.58],
  [0.1, 0.24, 0.84],
  [0.24, 0.4, 0.97],
  [0.4, 0.57, 1.0],
  [0.57, 0.72, 0.93],
  [0.72, 0.85, 0.76],
  [0.85, 0.95, 0.52],
  [0.95, 1.0, 0.26],
];

/** Сколько метров держать ствол от оси дороги: полширины дороги плюс радиус кроны (до 4 м). */
const ROAD_GAP: Record<string, number> = {
  path: 5.5,
  track: 6,
  service: 7,
  minor: 8,
  tertiary: 10,
  secondary: 11,
  primary: 12,
  trunk: 14,
  motorway: 14,
  rail: 6,
  transit: 6,
};
const MAX_GAP = 14;
const CELL_M = 24; // ячейка индекса дорог, метров
const MX = M_PER_DEG * Math.cos((REF_LAT * Math.PI) / 180); // метров в градусе долготы
const MY = M_PER_DEG;

/** Дороги и дорожки рядом с экраном, разложенные по ячейкам для быстрого поиска. */
class RoadIndex {
  private cells = new Map<string, [number, number, number, number, number][]>();

  add(line: Position[], gap: number) {
    for (let k = 1; k < line.length; k++) {
      const ax = line[k - 1][0] * MX, ay = line[k - 1][1] * MY;
      const bx = line[k][0] * MX, by = line[k][1] * MY;
      const seg: [number, number, number, number, number] = [ax, ay, bx, by, gap];
      const cx0 = Math.floor((Math.min(ax, bx) - gap) / CELL_M);
      const cx1 = Math.floor((Math.max(ax, bx) + gap) / CELL_M);
      const cy0 = Math.floor((Math.min(ay, by) - gap) / CELL_M);
      const cy1 = Math.floor((Math.max(ay, by) + gap) / CELL_M);
      if ((cx1 - cx0) * (cy1 - cy0) > 400) continue; // длинный кусок за экраном
      for (let cx = cx0; cx <= cx1; cx++)
        for (let cy = cy0; cy <= cy1; cy++) {
          const key = `${cx},${cy}`;
          const list = this.cells.get(key);
          if (list) list.push(seg);
          else this.cells.set(key, [seg]);
        }
    }
  }

  /** Точка (в градусах) слишком близко к какой-нибудь дороге? */
  near(lon: number, lat: number): boolean {
    const x = lon * MX, y = lat * MY;
    const list = this.cells.get(`${Math.floor(x / CELL_M)},${Math.floor(y / CELL_M)}`);
    if (!list) return false;
    for (const [ax, ay, bx, by, gap] of list) {
      const dx = bx - ax, dy = by - ay;
      const len = dx * dx + dy * dy;
      const t = len ? Math.max(0, Math.min(1, ((x - ax) * dx + (y - ay) * dy) / len)) : 0;
      const px = ax + t * dx - x, py = ay + t * dy - y;
      if (px * px + py * py < gap * gap) return true;
    }
    return false;
  }
}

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

function circle(lon: number, lat: number, r: number, sides: number, turn: number): Polygon {
  const kx = 1 / (M_PER_DEG * Math.cos((lat * Math.PI) / 180));
  const ky = 1 / M_PER_DEG;
  const ring: Position[] = [];
  for (let s = 0; s <= sides; s++) {
    const a = turn + (s / sides) * Math.PI * 2;
    ring.push([lon + Math.cos(a) * r * kx, lat + Math.sin(a) * r * ky]);
  }
  return { type: "Polygon", coordinates: [ring] };
}

/** Одно дерево: ствол и ярусы кроны. Всё детерминировано от ячейки (i, j). */
export function makeTree(i: number, j: number, lon: number, lat: number): Feature[] {
  const size = 0.8 + hash(i, j, 4) * 0.45;
  const trunkH = 2.2 * size;
  const crownH = 6.2 * size;
  const radius = 3.2 * size;
  const turn = hash(i, j, 5) * Math.PI;
  const r = hash(i, j, 7);
  const tier = r < 0.5 ? 0 : r < 0.8 ? 1 : 2;
  const shade = hash(i, j, 6) > 0.62 ? 1 : 0;
  const out: Feature[] = [
    {
      type: "Feature",
      properties: { k: "t", b: 0, h: trunkH + 0.6, tier },
      geometry: circle(lon, lat, 0.35 * size, 6, turn),
    },
  ];
  CROWN.forEach(([t0, t1, rr], n) => {
    out.push({
      type: "Feature",
      properties: { k: "c", b: trunkH + t0 * crownH, h: trunkH + t1 * crownH, tier, shade, top: n >= 4 ? 1 : 0 },
      geometry: circle(lon, lat, radius * rr, 14, turn),
    });
  });
  return out;
}

export class Trees {
  private map: MlMap;
  private timer: number | undefined;
  /** ключ ячейки → готовые фичи дерева. */
  private cache = new Map<string, Feature[]>();

  constructor(map: MlMap, beforeId?: string) {
    this.map = map;
    map.addSource(SOURCE, { type: "geojson", data: empty, buffer: 16, tolerance: 0 });
    const before = beforeId && map.getLayer(beforeId) ? beforeId : undefined;
    // Деревья «вырастают» при приближении. Выражение с zoom в MapLibre должно быть
    // верхним interpolate, а не множителем внутри "*", иначе слой отбрасывается.
    const grow = (prop: string): ExpressionSpecification => [
      "interpolate",
      ["linear"],
      ["zoom"],
      MIN_ZOOM,
      0,
      MIN_ZOOM + 0.6,
      ["get", prop],
    ];
    // Деревья только вблизи: с z16.2 видны деревья яруса 0, с z17 — 0 и 1, с z17.8 все.
    const byZoom: ExpressionSpecification = ["<=", ["get", "tier"], ["step", ["zoom"], 0, 17, 1, 17.8, 2]];
    map.addLayer(
      {
        id: "tree-trunk",
        type: "fill-extrusion",
        source: SOURCE,
        minzoom: MIN_ZOOM,
        filter: ["all", ["==", ["get", "k"], "t"], byZoom],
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
        filter: ["all", ["==", ["get", "k"], "c"], byZoom],
        paint: {
          // Верхние ярусы светлее: крона выглядит освещённой сверху.
          "fill-extrusion-color": [
            "case",
            ["==", ["get", "top"], 1],
            ["case", ["==", ["get", "shade"], 1], tok("map-tree-crown-light"), tok("map-tree-crown")],
            ["case", ["==", ["get", "shade"], 1], tok("map-tree-crown"), tok("map-tree-crown-dark")],
          ],
          "fill-extrusion-height": grow("h"),
          "fill-extrusion-base": grow("b"),
          "fill-extrusion-vertical-gradient": false,
        },
      },
      before,
    );
    const later = () => {
      window.clearTimeout(this.timer);
      this.timer = window.setTimeout(() => this.update(), 150);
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
    if (!src || map.getZoom() < MIN_ZOOM - 0.5) return;

    const b = map.getBounds();
    const padX = (b.getEast() - b.getWest()) * 0.15;
    const padY = (b.getNorth() - b.getSouth()) * 0.15;
    const west = b.getWest() - padX;
    const east = b.getEast() + padX;
    const south = b.getSouth() - padY;
    const north = b.getNorth() + padY;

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

    // Вода: пруды и озёра в парках не вырезаны из контура парка, поэтому
    // проверяем каждую точку ещё и по слою воды.
    const water: { rings: Position[][]; x0: number; x1: number; y0: number; y1: number }[] = [];
    for (const f of map.querySourceFeatures("openmaptiles", { sourceLayer: "water" })) {
      const g = f.geometry;
      const list = g.type === "Polygon" ? [g.coordinates] : g.type === "MultiPolygon" ? g.coordinates : [];
      for (const rings of list) {
        let x0 = Infinity, x1 = -Infinity, y0 = Infinity, y1 = -Infinity;
        for (const [x, y] of rings[0]) {
          if (x < x0) x0 = x;
          if (x > x1) x1 = x;
          if (y < y0) y0 = y;
          if (y > y1) y1 = y;
        }
        if (x1 < west || x0 > east || y1 < south || y0 > north) continue;
        water.push({ rings, x0, x1, y0, y1 });
      }
    }
    const inWater = (x: number, y: number) =>
      water.some((w) => x >= w.x0 && x <= w.x1 && y >= w.y0 && y <= w.y1 && inPoly(x, y, w.rings));

    // Дорожки и дороги: дерево не ставим ближе ROAD_GAP метров к их оси.
    const roads = new RoadIndex();
    const pad = MAX_GAP / MY;
    for (const f of map.querySourceFeatures("openmaptiles", { sourceLayer: "transportation" })) {
      const gap = ROAD_GAP[String(f.properties?.class ?? "")];
      if (!gap) continue;
      const g = f.geometry;
      const lines = g.type === "LineString" ? [g.coordinates] : g.type === "MultiLineString" ? g.coordinates : [];
      for (const line of lines) {
        if (line.every(([x, y]) => x < west - pad || x > east + pad || y < south - pad || y > north + pad)) continue;
        roads.add(line, gap);
      }
    }

    let added = 0;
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
      for (let i = Math.floor(x0 / D_LON); i <= Math.ceil(x1 / D_LON); i++) {
        for (let j = Math.floor(y0 / D_LAT); j <= Math.ceil(y1 / D_LAT); j++) {
          const key = `${i},${j}`;
          if (this.cache.has(key)) continue; // дерево уже стоит
          if (hash(i, j, 1) < 0.62) continue; // поляны: деревья примерно в каждой третьей ячейке
          const lon = (i + (hash(i, j, 2) - 0.5) * 0.7) * D_LON;
          const lat = (j + (hash(i, j, 3) - 0.5) * 0.7) * D_LAT;
          if (!inPoly(lon, lat, rings) || inWater(lon, lat) || roads.near(lon, lat)) continue;
          this.cache.set(key, makeTree(i, j, lon, lat));
          added++;
        }
      }
    }

    // Кэш переполнен — выбрасываем деревья далеко за экраном.
    let removed = 0;
    if (this.cache.size > MAX_TREES) {
      for (const key of [...this.cache.keys()]) {
        const [i, j] = key.split(",").map(Number);
        const lon = i * D_LON;
        const lat = j * D_LAT;
        if (lon < west || lon > east || lat < south || lat > north) {
          this.cache.delete(key);
          removed++;
        }
      }
    }

    if (!added && !removed) return; // ничего не изменилось — карту не трогаем
    const features: Feature[] = [];
    for (const feats of this.cache.values()) for (const f of feats) features.push(f);
    src.setData({ type: "FeatureCollection", features });
  }
}
