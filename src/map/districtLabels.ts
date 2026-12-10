import * as maplibregl from "maplibre-gl";
type MlMap = maplibregl.Map;

/**
 * Названия районов, как на карте в игре: крупно, белым, с тёмной обводкой,
 * и больше никакого текста на карте (улиц, рек, магазинов нет).
 *
 * Берём из слоя place класс suburb: в Петербурге это исторические районы
 * (Коломна, Пески, Петроградская сторона, Охта…). Названия, однажды
 * увиденные, запоминаются: на сильном приближении тайлы их уже не отдают.
 * Подписи раскладываются без наложений: крупные районы первыми.
 */

const MIN_ZOOM = 11.5;
const MAX_ZOOM = 16.8;
const PAD = 10; // зазор между подписями, px

interface Known {
  name: string;
  lngLat: [number, number];
  rank: number;
}

export class DistrictLabels {
  private map: MlMap;
  private known = new Map<string, Known>();
  private shown = new Map<string, maplibregl.Marker>();
  private timer: number | undefined;

  constructor(map: MlMap) {
    this.map = map;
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

  private collect() {
    for (const f of this.map.querySourceFeatures("openmaptiles", { sourceLayer: "place" })) {
      if (f.properties?.class !== "suburb" || f.geometry.type !== "Point") continue;
      const name = String(f.properties["name:ru"] ?? f.properties.name ?? "").trim();
      if (!name || this.known.has(name)) continue;
      const [lng, lat] = f.geometry.coordinates;
      this.known.set(name, { name, lngLat: [lng, lat], rank: Number(f.properties.rank ?? 10) });
    }
  }

  private update() {
    const map = this.map;
    this.collect();
    const z = map.getZoom();
    const want = new Set<string>();
    if (z >= MIN_ZOOM && z <= MAX_ZOOM) {
      const size = z < 13 ? 15 : z < 15 ? 18 : 20;
      const { width, height } = map.getContainer().getBoundingClientRect();
      const boxes: [number, number, number, number][] = [];
      const list = [...this.known.values()].sort((a, b) => a.rank - b.rank || a.name.length - b.name.length);
      for (const k of list) {
        const p = map.project(k.lngLat);
        const w = k.name.length * size * 0.62 + PAD * 2;
        const x0 = p.x - w / 2, x1 = p.x + w / 2, y0 = p.y - 14, y1 = p.y + 14;
        const hits = (r: number[]) => x0 < r[2] && x1 > r[0] && y0 < r[3] && y1 > r[1];
        // Не на экране целиком — пропускаем; не под панелями: фильтры слева, розыск и деньги
        // справа сверху, кнопки справа, «+ Метка» снизу.
        if (x0 < 4 || x1 > width - 4 || y0 < 6 || y1 > height - 6) continue;
        if (hits([0, 0, 72, 380]) || hits([width - 140, 0, width, 165]) || hits([width - 70, 330, width, 560]) || hits([width / 2 - 90, height - 90, width / 2 + 90, height])) continue;
        const h = size * 1.3 + PAD * 2;
        const box: [number, number, number, number] = [p.x - w / 2, p.y - h / 2, p.x + w / 2, p.y + h / 2];
        if (boxes.some((o) => box[0] < o[2] && box[2] > o[0] && box[1] < o[3] && box[3] > o[1])) continue;
        boxes.push(box);
        want.add(k.name);
        let m = this.shown.get(k.name);
        if (!m) {
          const el = document.createElement("div");
          el.className = "district-label";
          el.textContent = k.name;
          m = new maplibregl.Marker({ element: el, anchor: "center" }).setLngLat(k.lngLat).addTo(map);
          this.shown.set(k.name, m);
        }
        m.getElement().style.fontSize = `${size}px`;
      }
    }
    for (const [name, m] of this.shown) {
      if (!want.has(name)) {
        m.remove();
        this.shown.delete(name);
      }
    }
  }
}
