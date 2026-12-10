import { useCallback, useMemo, useRef, useState } from "react";
import MapView from "./map/MapView";
import PlaceForm from "./components/PlaceForm";
import PlaceSheet from "./components/PlaceSheet";
import Hud from "./components/Hud";
import Clock from "./components/Clock";
import MapFilters, { FILTERS } from "./components/MapFilters";
import { newId, usePlaces, useWallet } from "./store";
import type { Place } from "./types";

type Tab = "map" | "dossier" | "missions";

// Три вкладки, Досье по центру.
const TABS: { id: Tab; label: string }[] = [
  { id: "map", label: "КАРТА" },
  { id: "dossier", label: "ДОСЬЕ" },
  { id: "missions", label: "МИССИИ" },
];

const SOON: Record<Exclude<Tab, "map">, { title: string; text: string }> = {
  dossier: {
    title: "Досье",
    text: "Состояние продуктивности, рейтинг, ближайшие задания, последние события и навыки. Скоро здесь.",
  },
  missions: { title: "Миссии", text: "Список дел с дедлайнами, звёздами и наградами. Скоро здесь." },
};

function distanceKm(a: [number, number], b: [number, number]): number {
  const R = 6371;
  const r = Math.PI / 180;
  const dLat = (b[1] - a[1]) * r;
  const dLon = (b[0] - a[0]) * r;
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(a[1] * r) * Math.cos(b[1] * r) * Math.sin(dLon / 2) ** 2;
  return 2 * R * Math.asin(Math.sqrt(h));
}

export default function App() {
  const [tab, setTab] = useState<Tab>("map");
  const { places, upsert, remove } = usePlaces();
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [addMode, setAddMode] = useState(false);
  const pickCenter = useRef<(() => void) | null>(null);
  const [editing, setEditing] = useState<{ place: Place; isNew: boolean } | null>(null);
  const [me, setMe] = useState<[number, number] | null>(null);
  const { money, setMoney } = useWallet();
  const [filter, setFilter] = useState("all");
  const visibleTypes = useMemo(() => {
    const t = FILTERS.find((f) => f.id === filter)?.types;
    return t ? new Set<string>(t) : null;
  }, [filter]);

  const editMoney = useCallback(() => {
    const v = window.prompt("Сколько сейчас денег, ₽?", String(money));
    if (v === null) return;
    const n = Number(v.replace(/\s/g, "").replace(",", "."));
    if (Number.isFinite(n) && n >= 0) setMoney(Math.round(n));
  }, [money, setMoney]);

  const selected = useMemo(() => places.find((p) => p.id === selectedId) ?? null, [places, selectedId]);
  // Миссии появятся на этапе 3, пока на метках нет бейджей.
  const missionCount = useCallback(() => 0, []);

  const onPick = useCallback((lat: number, lon: number) => {
    setAddMode(false);
    setSelectedId(null);
    setEditing({ place: { id: newId(), type: "mission", name: "", lat, lon, note: "" }, isNew: true });
  }, []);

  const onSelect = useCallback(
    (id: string | null) => {
      if (editing) return;
      setSelectedId(id);
    },
    [editing],
  );

  return (
    <div className="app">
      <nav className="topbar" aria-label="Разделы">
        <Clock />
        <div className="tabs">
        {TABS.map((t) => (
          <button
            key={t.id}
            className="tab"
            aria-current={tab === t.id ? "page" : undefined}
            onClick={() => setTab(t.id)}
          >
            {t.label}
          </button>
        ))}
        </div>
      </nav>

      <main className="screen">
        <MapView
          places={places}
          selectedId={selectedId}
          addMode={addMode}
          draft={editing?.isNew ? { lat: editing.place.lat, lon: editing.place.lon } : null}
          missionCount={missionCount}
          visibleTypes={visibleTypes}
          pickCenterRef={pickCenter}
          onSelect={onSelect}
          onPick={onPick}
          onLocate={setMe}
        />

        <Hud money={money} xp={0} rating={50} wanted={0} onEditMoney={editMoney} />
        <MapFilters active={filter} onChange={setFilter} />

        {!selected && !editing && (
          <div className="add-bar">
            {addMode ? (
              <>
                <span className="hint">Тапни по карте, где поставить метку</span>
                <button className="btn btn-ghost small" onClick={() => setAddMode(false)}>
                  ОТМЕНА
                </button>
              </>
            ) : (
              <button className="btn btn-accent add-btn" onClick={() => pickCenter.current?.()}>
                + МЕТКА
              </button>
            )}
          </div>
        )}

        {selected && !editing && (
          <PlaceSheet
            place={selected}
            distanceKm={me ? distanceKm(me, [selected.lon, selected.lat]) : null}
            onClose={() => setSelectedId(null)}
            onEdit={() => setEditing({ place: selected, isNew: false })}
            onDelete={() => {
              remove(selected.id);
              setSelectedId(null);
            }}
          />
        )}

        {editing && (
          <PlaceForm
            key={editing.place.id}
            initial={editing.place}
            isNew={editing.isNew}
            onCancel={() => setEditing(null)}
            onSave={(p) => {
              upsert(p);
              setEditing(null);
              setSelectedId(p.id);
            }}
          />
        )}

        {tab !== "map" && (
          <section className="page" aria-label={SOON[tab].title}>
            <h1 className="page-title">{SOON[tab].title}</h1>
            <p className="muted">{SOON[tab].text}</p>
          </section>
        )}
      </main>
    </div>
  );
}
