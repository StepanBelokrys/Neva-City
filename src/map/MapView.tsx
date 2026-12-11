import { useEffect, useRef, useState } from "react";
import * as maplibregl from "maplibre-gl";
import type { StyleSpecification } from "maplibre-gl";
import "maplibre-gl/dist/maplibre-gl.css";
import workerUrl from "maplibre-gl/dist/maplibre-gl-worker.mjs?url";
import mapStyle from "../../design/map-style.json";
import { iconUrl } from "../icons";
import type { Place } from "../types";
import { Trees } from "./trees";
import { Districts } from "./districts";
import { DistrictLabels } from "./districtLabels";

// Vite не знает, где лежит воркер MapLibre 6: даём ему ссылку явно.
maplibregl.setWorkerUrl(workerUrl);

const PALACE_SQUARE: [number, number] = [30.3141, 59.9386];
const LONG_PRESS_MS = 550;
const NEAR_ZOOM = 17;

/** Наклон камеры по масштабу, как в игре: издалека плоско, вблизи сильный наклон. */
function pitchFor(zoom: number): number {
  if (zoom <= 12.5) return 0;
  if (zoom <= 15) return ((zoom - 12.5) / 2.5) * 35;
  if (zoom <= 17) return 35 + ((zoom - 15) / 2) * 17;
  return 52;
}
const BEARING = -17;

interface Props {
  places: Place[];
  selectedId: string | null;
  addMode: boolean;
  draft: { lat: number; lon: number } | null;
  missionCount: (placeId: string) => number;
  /** Какие типы меток показывать; null — все. */
  visibleTypes: Set<string> | null;
  /** Сюда MapView кладёт функцию «поставить метку в прицел». */
  pickCenterRef?: { current: (() => void) | null };
  onSelect: (id: string | null) => void;
  onPick: (lat: number, lon: number) => void;
  onLocate?: (lonLat: [number, number]) => void;
}

/**
 * Корень маркера — пустой div: его позиционирует сам MapLibre (position: absolute
 * и transform). Никаких своих position/transform/transition на корне, иначе
 * метки съезжают с координат и «плывут» при движении камеры.
 */
/** Цвет плашки иконки: им же красится квадратик метки при отдалении. */
const TYPE_COLOR: Record<string, string> = {
  home: "#5fd7c8", money: "#7fd68a", work: "#5fd7c8", mission: "#f5c84c", story: "#f5c84c",
  grocery: "#cddcf4", cafe: "#cddcf4", social: "#cddcf4", cooking: "#ffcf9e", health: "#ffffff",
  gym: "#ff9f94", gift: "#f8c3cb", wish: "#f8c3cb", study: "#d6c8f5",
};
const FAR_ZOOM = 14.5;

function markerEl(place: Place, count: number): { root: HTMLElement; button: HTMLElement } {
  const root = document.createElement("div");
  root.className = "place-pin";
  const el = document.createElement("button");
  el.type = "button";
  el.className = "place-marker";
  el.style.setProperty("--c", TYPE_COLOR[place.type] ?? "#ffffff");
  el.setAttribute("aria-label", place.name);
  const img = document.createElement("img");
  img.src = iconUrl(place.type);
  img.alt = "";
  img.draggable = false;
  el.appendChild(img);
  if (count > 0) {
    const b = document.createElement("span");
    b.className = "place-badge";
    b.textContent = String(count);
    el.appendChild(b);
  }
  root.appendChild(el);
  return { root, button: el };
}

/** Если тапнули по зданию — точка в центре его контура, иначе null. */
function buildingCenter(map: maplibregl.Map, point: maplibregl.PointLike): { lat: number; lng: number } | null {
  const f = map.queryRenderedFeatures(point, { layers: ["building-3d"] })[0];
  if (!f) return null;
  const g = f.geometry;
  const ring = g.type === "Polygon" ? g.coordinates[0] : g.type === "MultiPolygon" ? g.coordinates[0][0] : null;
  if (!ring || ring.length < 3) return null;
  // Центр масс многоугольника.
  let a = 0, cx = 0, cy = 0;
  for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
    const [x0, y0] = ring[j];
    const [x1, y1] = ring[i];
    const k = x0 * y1 - x1 * y0;
    a += k;
    cx += (x0 + x1) * k;
    cy += (y0 + y1) * k;
  }
  if (Math.abs(a) < 1e-14) return null;
  return { lng: cx / (3 * a), lat: cy / (3 * a) };
}

export default function MapView({ places, selectedId, addMode, draft, missionCount, visibleTypes, pickCenterRef, onSelect, onPick, onLocate }: Props) {
  const box = useRef<HTMLDivElement>(null);
  const mapRef = useRef<maplibregl.Map | null>(null);
  const markers = useRef(new Map<string, { marker: maplibregl.Marker; sig: string }>());
  const draftMarker = useRef<maplibregl.Marker | null>(null);
  const playerMarker = useRef<maplibregl.Marker | null>(null);
  const watchId = useRef<number | null>(null);
  const lastFix = useRef<[number, number] | null>(null);
  const [ready, setReady] = useState(false);
  const [near, setNear] = useState(false);
  const [far, setFar] = useState(false);
  const flat = useRef(false);
  const [is2d, setIs2d] = useState(false);
  const [geoError, setGeoError] = useState<string | null>(null);
  const districts = useRef<Districts | null>(null);
  const [area, setArea] = useState<string | null>(null);

  // Свежие колбэки для обработчиков карты, которые вешаются один раз.
  const cb = useRef({ onSelect, onPick, addMode, onLocate });
  cb.current = { onSelect, onPick, addMode, onLocate };

  useEffect(() => {
    const map = new maplibregl.Map({
      container: box.current!,
      style: mapStyle as unknown as StyleSpecification,
      center: PALACE_SQUARE,
      zoom: 15.5,
      pitch: pitchFor(15.5),
      bearing: BEARING,
      maxPitch: 70,
      attributionControl: { compact: true },
    });
    mapRef.current = map;
    if (pickCenterRef)
      pickCenterRef.current = () => {
        const c = map.getContainer();
        const point: [number, number] = [c.clientWidth / 2, c.clientHeight / 2];
        const at = map.unproject(point); // ровно под прицелом, без привязки к зданию
        cb.current.onPick(at.lat, at.lng);
      };
    // Для проверок из браузера (скриншоты на разных масштабах).
    (window as unknown as { __map?: maplibregl.Map }).__map = map;

    map.on("load", () => {
      // Авторство карты свёрнуто в кнопку «i»: развёрнутая строка налезала на «+ Метка».
      // MapLibre раскрывает её, когда приходят тайлы, поэтому сворачиваем после первой отрисовки.
      map.once("idle", () => {
        const el = map.getContainer().querySelector(".maplibregl-ctrl-attrib");
        el?.classList.remove("maplibregl-compact-show");
        el?.removeAttribute("open");
      });
      new Trees(map);
      new DistrictLabels(map);
      districts.current = new Districts(map, setArea);
      setReady(true);
    });
    // После зума камера плавно принимает наклон для нового масштаба (если не выбран 2D).
    map.on("zoomend", (e) => {
      if (flat.current || (e as { fromPitch?: boolean }).fromPitch) return;
      const target = pitchFor(map.getZoom());
      if (Math.abs(map.getPitch() - target) > 2) map.easeTo({ pitch: target, duration: 450 }, { fromPitch: true });
    });
    map.on("zoom", () => {
      setNear(map.getZoom() >= NEAR_ZOOM);
      setFar(map.getZoom() < FAR_ZOOM);
    });

    map.on("click", (e) => {
      if (cb.current.addMode) {
        const at = buildingCenter(map, e.point) ?? e.lngLat;
        cb.current.onPick(at.lat, at.lng);
      }
      else cb.current.onSelect(null);
    });

    // Долгое нажатие: на телефоне таймер по touchstart, на компьютере правая кнопка.
    let timer: number | undefined;
    let start: { x: number; y: number } | null = null;
    let suppressContextUntil = 0;
    const cancel = () => {
      window.clearTimeout(timer);
      timer = undefined;
      start = null;
    };
    map.on("touchstart", (e) => {
      if (e.originalEvent.touches.length !== 1) return cancel();
      start = { x: e.point.x, y: e.point.y };
      const point = e.point;
      const fallback = e.lngLat;
      timer = window.setTimeout(() => {
        const at = buildingCenter(map, point) ?? fallback;
        suppressContextUntil = Date.now() + 1000;
        navigator.vibrate?.(30);
        cb.current.onPick(at.lat, at.lng);
        cancel();
      }, LONG_PRESS_MS);
    });
    map.on("touchmove", (e) => {
      if (!start) return;
      const dx = e.point.x - start.x;
      const dy = e.point.y - start.y;
      if (dx * dx + dy * dy > 100 || e.originalEvent.touches.length !== 1) cancel();
    });
    map.on("touchend", cancel);
    map.on("touchcancel", cancel);
    map.on("movestart", (e) => {
      if ((e as { originalEvent?: Event }).originalEvent) cancel();
    });
    map.on("contextmenu", (e) => {
      e.preventDefault();
      if (Date.now() < suppressContextUntil) return;
      const at = buildingCenter(map, e.point) ?? e.lngLat;
      cb.current.onPick(at.lat, at.lng);
    });

    // Если доступ к геопозиции уже выдан, сразу показываем «Я».
    navigator.permissions
      ?.query({ name: "geolocation" as PermissionName })
      .then((s) => {
        if (s.state === "granted") startWatch(false);
      })
      .catch(() => {});

    const markersMap = markers.current;
    return () => {
      if (watchId.current !== null) navigator.geolocation.clearWatch(watchId.current);
      markersMap.clear();
      playerMarker.current = null;
      draftMarker.current = null;
      watchId.current = null;
      setReady(false);
      map.remove();
      mapRef.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  function startWatch(fly: boolean) {
    if (!("geolocation" in navigator)) {
      setGeoError("Геопозиция недоступна в этом браузере");
      return;
    }
    let first = fly;
    if (watchId.current !== null) {
      if (fly && lastFix.current) mapRef.current?.flyTo({ center: lastFix.current, zoom: 16.5 });
      return;
    }
    watchId.current = navigator.geolocation.watchPosition(
      (pos) => {
        const map = mapRef.current;
        if (!map) return;
        const ll: [number, number] = [pos.coords.longitude, pos.coords.latitude];
        lastFix.current = ll;
        districts.current?.visit(ll[0], ll[1]);
        cb.current.onLocate?.(ll);
        setGeoError(null);
        if (!playerMarker.current) {
          const el = document.createElement("div");
          el.className = "player-marker";
          const img = document.createElement("img");
          img.src = iconUrl("player");
          img.alt = "Я";
          el.appendChild(img);
          playerMarker.current = new maplibregl.Marker({ element: el, rotationAlignment: "map", pitchAlignment: "map" })
            .setLngLat(ll)
            .addTo(map);
        } else playerMarker.current.setLngLat(ll);
        const heading = pos.coords.heading;
        if (heading !== null && !Number.isNaN(heading)) playerMarker.current.setRotation(heading);
        if (first) {
          first = false;
          map.flyTo({ center: ll, zoom: 16.5 });
        }
      },
      (err) => {
        setGeoError(err.code === err.PERMISSION_DENIED ? "Доступ к геопозиции запрещён" : "Не удалось определить, где ты");
        if (watchId.current !== null) navigator.geolocation.clearWatch(watchId.current);
        watchId.current = null;
      },
      { enableHighAccuracy: true, maximumAge: 10_000 },
    );
  }

  // Метки открывают свои округа из тумана.
  useEffect(() => {
    if (ready) districts.current?.setPlaces(places.map((p) => [p.lon, p.lat]));
  }, [places, ready]);

  // Синхронизация маркеров с метками.
  useEffect(() => {
    const map = mapRef.current;
    if (!map || !ready) return;
    const seen = new Set<string>();
    for (const p of places) {
      seen.add(p.id);
      const count = missionCount(p.id);
      const sig = `${p.type}|${p.name}|${count}`;
      const cur = markers.current.get(p.id);
      if (cur && cur.sig === sig) {
        cur.marker.setLngLat([p.lon, p.lat]);
        continue;
      }
      cur?.marker.remove();
      const { root, button: el } = markerEl(p, count);
      el.addEventListener("click", (ev) => {
        ev.stopPropagation();
        cb.current.onSelect(p.id);
      });
      const marker = new maplibregl.Marker({ element: root, anchor: "bottom" }).setLngLat([p.lon, p.lat]).addTo(map);
      markers.current.set(p.id, { marker, sig });
    }
    for (const [id, m] of markers.current) {
      if (!seen.has(id)) {
        m.marker.remove();
        markers.current.delete(id);
      }
    }
    applyFilter();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [places, ready, missionCount]);

  function applyFilter() {
    for (const p of places) {
      const m = markers.current.get(p.id);
      if (m) m.marker.getElement().style.visibility = !visibleTypes || visibleTypes.has(p.type) ? "" : "hidden";
    }
  }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  useEffect(applyFilter, [visibleTypes]);

  // Выбранная метка крупнее и поверх остальных.
  useEffect(() => {
    for (const [id, m] of markers.current) {
      m.marker.getElement().classList.toggle("selected", id === selectedId);
    }
    const p = places.find((x) => x.id === selectedId);
    const map = mapRef.current;
    if (p && map) {
      const pt = map.project([p.lon, p.lat]);
      const h = map.getCanvas().clientHeight;
      // Метка не должна прятаться под шторкой.
      if (pt.y > h * 0.5 || pt.y < 40) map.easeTo({ center: [p.lon, p.lat], offset: [0, -h * 0.18], duration: 500 });
    }
  }, [selectedId, places, ready]);

  // Временная точка, пока заполняется форма новой метки.
  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;
    if (!draft) {
      draftMarker.current?.remove();
      draftMarker.current = null;
      return;
    }
    if (!draftMarker.current) {
      const el = document.createElement("div");
      el.className = "draft-marker";
      const img = document.createElement("img");
      img.src = iconUrl("waypoint");
      img.alt = "";
      el.appendChild(img);
      draftMarker.current = new maplibregl.Marker({ element: el, anchor: "bottom" });
    }
    draftMarker.current.setLngLat([draft.lon, draft.lat]).addTo(map);
  }, [draft]);

  return (
    <div className={`map-wrap${near ? " near" : ""}${far ? " far" : ""}${addMode ? " adding" : ""}`}>
      <div ref={box} className="map" />
      {/* Прицел в центре карты, как в меню карты в игре: «+ Метка» ставит метку сюда. */}
      {area && <div className="area-name">{area}</div>}
      <svg className="reticle" viewBox="0 0 30 30" aria-hidden="true">
        <g fill="none" strokeLinecap="round">
          <path d="M15 4 A11 11 0 0 1 24.5 9.5 M26 15 A11 11 0 0 1 20.5 24.5 M15 26 A11 11 0 0 1 5.5 20.5 M4 15 A11 11 0 0 1 9.5 5.5" stroke="#1d1622" strokeOpacity=".35" strokeWidth="3" />
          <path d="M15 4 A11 11 0 0 1 24.5 9.5 M26 15 A11 11 0 0 1 20.5 24.5 M15 26 A11 11 0 0 1 5.5 20.5 M4 15 A11 11 0 0 1 9.5 5.5" stroke="#fbf6ea" strokeWidth="1.5" />
        </g>
        <circle cx="15" cy="15" r="2" fill="#fbf6ea" stroke="#1d1622" strokeOpacity=".45" strokeWidth="1" />
      </svg>
      <div className="map-buttons">
        <button aria-label="Приблизить" onClick={() => mapRef.current?.zoomIn()}>
          +
        </button>
        <button aria-label="Отдалить" onClick={() => mapRef.current?.zoomOut()}>
          −
        </button>
        <button aria-label="Где я" onClick={() => startWatch(true)}>
          <img src={iconUrl("player")} alt="" width={26} height={26} />
        </button>
        <button
          aria-label={is2d ? "Включить 3D" : "Включить 2D"}
          className="compass"
          onClick={() => {
            const map = mapRef.current;
            if (!map) return;
            flat.current = !flat.current;
            setIs2d(flat.current);
            map.easeTo({ bearing: flat.current ? 0 : BEARING, pitch: flat.current ? 0 : pitchFor(map.getZoom()) }, { fromPitch: true });
          }}
          title={is2d ? "Объёмный вид" : "Плоский вид"}
        >
          {is2d ? "3D" : "2D"}
        </button>
      </div>
      {geoError && (
        <div className="toast" role="status" onClick={() => setGeoError(null)}>
          {geoError}
        </div>
      )}
    </div>
  );
}
