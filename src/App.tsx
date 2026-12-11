import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import MapView from "./map/MapView";
import PlaceForm from "./components/PlaceForm";
import PlaceSheet from "./components/PlaceSheet";
import Hud from "./components/Hud";
import MapFilters, { FILTERS } from "./components/MapFilters";
import DossierPage from "./components/DossierPage";
import MissionsPage from "./components/MissionsPage";
import MissionForm from "./components/MissionForm";
import PassedBanner from "./components/PassedBanner";
import { Fab } from "./components/ui";
import { newId, useAchievements, useCustomSkills, useEvents, useHabits, useHideout, useMissions, usePlaces, useSettings, useWallet } from "./store";
import QuickAdd, { type QuickKind } from "./components/QuickAdd";
import EventForm from "./components/EventForm";
import { Briefing, EndOfShift } from "./components/Rituals";
import { addDays } from "./game";
import SkillForm from "./components/SkillForm";
import { evaluate, isMet } from "./achievements";
import HabitForm from "./components/HabitForm";
import { toggleToday } from "./habits";
import { isOverdue, summarize, today, xpFor } from "./game";
import type { CalEvent, CustomSkill, Habit, Mission, Place } from "./types";
import { setCustomSkills, skillLabel } from "./skills";

type Tab = "map" | "dossier" | "missions";

// Три вкладки, Досье по центру.
const TABS: { id: Tab; label: string }[] = [
  { id: "map", label: "КАРТА" },
  { id: "dossier", label: "ДОСЬЕ" },
  { id: "missions", label: "МИССИИ" },
];

function distanceKm(a: [number, number], b: [number, number]): number {
  const R = 6371;
  const r = Math.PI / 180;
  const dLat = (b[1] - a[1]) * r;
  const dLon = (b[0] - a[0]) * r;
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(a[1] * r) * Math.cos(b[1] * r) * Math.sin(dLon / 2) ** 2;
  return 2 * R * Math.asin(Math.sqrt(h));
}

export default function App() {
  const [tab, setTab] = useState<Tab>("dossier");
  const { places, upsert, remove, loaded: placesLoaded } = usePlaces();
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

  // ---------- Миссии ----------
  const { missions, upsert: upsertMission, remove: removeMission, loaded: missionsLoaded } = useMissions();
  const { settings, save: saveSettings, loaded: settingsLoaded } = useSettings();
  const { habits, upsert: upsertHabit, remove: removeHabit, loaded: habitsLoaded } = useHabits();
  const { customSkills, upsert: upsertSkill, remove: removeSkill } = useCustomSkills();
  // Реестр навыков читают формулы и компоненты: обновляем до расчёта сводки.
  setCustomSkills(customSkills);
  const [editingSkill, setEditingSkill] = useState<{ skill: CustomSkill; isNew: boolean } | null>(null);
  const summary = useMemo(() => summarize(missions, habits, settings.vacation), [missions, habits, settings.vacation, customSkills]);
  const [editingHabit, setEditingHabit] = useState<{ habit: Habit; isNew: boolean } | null>(null);
  const toggleHabit = useCallback((h: Habit) => upsertHabit(toggleToday(h)), [upsertHabit]);
  const openHabit = useCallback((h: Habit) => setEditingHabit({ habit: h, isNew: false }), []);
  const newHabit = useCallback(
    () => setEditingHabit({ habit: { id: newId(), title: "", skill: "health", kind: "good", freq: { type: "daily" }, log: [], createdAt: today() }, isNew: true }),
    [],
  );
  const [editingMission, setEditingMission] = useState<{ mission: Mission; isNew: boolean } | null>(null);
  const [passed, setPassed] = useState<{ before: Mission; xp: number; cleared: boolean } | null>(null);

  const missionCount = useCallback((placeId: string) => missions.filter((m) => !m.done && m.placeId === placeId).length, [missions]);

  const newMission = useCallback((placeId?: string) => {
    setEditingMission({
      mission: { id: newId(), title: "", stars: 2, skill: "home", note: "", done: false, createdAt: today(), placeId },
      isNew: true,
    });
  }, []);

  const toggleMission = useCallback(
    (m: Mission) => {
      setEditingMission(null);
      if (m.done) {
        upsertMission({ ...m, done: false, doneAt: undefined, doneTs: undefined });
        setPassed(null);
        return;
      }
      const cleared = isOverdue(m);
      const doneM: Mission = { ...m, done: true, doneAt: today(), doneTs: Date.now() };
      upsertMission(doneM);
      setPassed({ before: m, xp: xpFor(doneM), cleared });
    },
    [upsertMission],
  );

  // ---------- День: события, быстрый ввод, брифинг и конец смены ----------
  const { events, upsert: upsertEvent, remove: removeEvent, loaded: eventsLoaded } = useEvents();
  const [editingEvent, setEditingEvent] = useState<{ event: CalEvent; isNew: boolean } | null>(null);
  const [quick, setQuick] = useState<QuickKind | null>(null);
  const [ritual, setRitual] = useState<"briefing" | "shift" | null>(null);
  const focus = settings.focus?.day === today() ? settings.focus.ids : [];

  // Утром (5–14 ч) первый раз за день — брифинг, вечером (с 19 ч) — конец смены. Только если уже есть дела.
  useEffect(() => {
    if (!settingsLoaded || !missionsLoaded || !habitsLoaded || !eventsLoaded || ritual) return;
    if (!missions.length && !habits.length) return;
    const h = new Date().getHours();
    const t = today();
    if (h >= 5 && h < 14 && settings.briefingDay !== t) setRitual("briefing");
    else if (h >= 19 && settings.shiftDay !== t) setRitual("shift");
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [settingsLoaded, missionsLoaded, habitsLoaded, eventsLoaded]);

  const quickMission = useCallback(
    (p: { title: string; date?: string; time?: string; stars?: 1 | 2 | 3 | 4; skill?: string; placeId?: string }, more: boolean) => {
      const m: Mission = {
        id: newId(),
        title: p.title,
        stars: p.stars ?? 2,
        skill: p.skill ?? "home",
        deadline: p.date,
        time: p.date ? p.time : undefined,
        placeId: p.placeId,
        note: "",
        done: false,
        createdAt: today(),
      };
      setQuick(null);
      if (more) setEditingMission({ mission: m, isNew: true });
      else upsertMission(m);
    },
    [upsertMission],
  );
  const quickEvent = useCallback(
    (p: { title: string; date?: string; time?: string; placeId?: string }, more: boolean) => {
      const e: CalEvent = { id: newId(), title: p.title, date: p.date ?? today(), time: p.time, duration: p.time ? 60 : undefined, placeId: p.placeId, note: "" };
      setQuick(null);
      if (more) setEditingEvent({ event: e, isNew: true });
      else upsertEvent(e);
    },
    [upsertEvent],
  );

  // ---------- Убежище ----------
  const hideout = useHideout();
  const balance = summary.totalXp - hideout.purchases.items.reduce((a, p) => a + p.cost, 0);

  // Достижения: новые сразу запоминаются с датой и показываются плашкой сверху.
  const { earned, loaded: achLoaded, add: addAch } = useAchievements();
  const achievements = useMemo(() => evaluate({ missions, habits, places, summary }), [missions, habits, places, summary]);
  const [achToast, setAchToast] = useState<string | null>(null);
  useEffect(() => {
    if (!achLoaded || !missionsLoaded || !habitsLoaded || !placesLoaded) return;
    const fresh = achievements.filter((a) => isMet(a) && !earned[a.id]);
    if (!fresh.length) return;
    addAch(
      fresh.map((a) => a.id),
      today(),
    );
    setAchToast(fresh.length === 1 ? fresh[0].title : `Новых достижений: ${fresh.length}`);
  }, [achievements, earned, achLoaded, missionsLoaded, habitsLoaded, placesLoaded, addAch]);
  // Плашка ждёт, пока закроют брифинг или конец смены, и висит 3,5 секунды.
  useEffect(() => {
    if (!achToast || ritual) return;
    const id = setTimeout(() => setAchToast(null), 3500);
    return () => clearTimeout(id);
  }, [achToast, ritual]);

  // Заставка висит три секунды, потом «Отменить» уже не нужен.
  useEffect(() => {
    if (!passed) return;
    const id = setTimeout(() => setPassed(null), 3200);
    return () => clearTimeout(id);
  }, [passed]);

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

        <Hud money={money} xp={summary.totalXp} rating={summary.rating} wanted={summary.wanted} onEditMoney={editMoney} />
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
              <Fab label="Поставить метку в прицел" onClick={() => pickCenter.current?.()} />
            )}
          </div>
        )}

        {selected && !editing && (
          <PlaceSheet
            place={selected}
            missions={missions.filter((m) => m.placeId === selected.id && !m.done)}
            evidences={summary.evidences}
            onToggleMission={toggleMission}
            onOpenMission={(m) => setEditingMission({ mission: m, isNew: false })}
            onAddMission={() => newMission(selected.id)}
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

        {tab === "dossier" && (
          <DossierPage
            summary={summary}
            missions={missions}
            places={places}
            settings={settings}
            onToggle={toggleMission}
            onOpen={(m) => setEditingMission({ mission: m, isNew: false })}
            onAdd={() => setQuick("mission")}
            onAllMissions={() => setTab("missions")}
            onVacation={(on) => saveSettings({ vacation: on })}
            habits={habits}
            onToggleHabit={toggleHabit}
            onOpenHabit={openHabit}
            achievements={achievements}
            earned={earned}
            onAddSkill={() => setEditingSkill({ skill: { id: `s-${newId()}`, name: "", glyph: "book", sphere: "work" }, isNew: true })}
            focus={focus}
            hideout={hideout}
            balance={balance}
            onCooked={(r) =>
              toggleMission({ id: newId(), title: `Приготовить: ${r.title}`, stars: 2, skill: "cook", deadline: today(), note: "", done: false, createdAt: today() })
            }
            onShowPlace={(pl) => {
              setTab("map");
              setSelectedId(pl.id);
            }}
            onBriefing={() => setRitual("briefing")}
            onShift={() => setRitual("shift")}
            onOpenSkill={(id) => {
              const sk = customSkills.find((x) => x.id === id);
              if (sk) setEditingSkill({ skill: sk, isNew: false });
            }}
          />
        )}

        {editingSkill && (
          <div className="overlay" onClick={(e) => e.target === e.currentTarget && setEditingSkill(null)}>
            <SkillForm
              key={editingSkill.skill.id}
              initial={editingSkill.skill}
              isNew={editingSkill.isNew}
              usedBy={missions.filter((m) => m.skill === editingSkill.skill.id).length + habits.filter((h) => h.skill === editingSkill.skill.id).length}
              onCancel={() => setEditingSkill(null)}
              onSave={(sk) => {
                upsertSkill(sk);
                setEditingSkill(null);
              }}
              onDelete={(sk) => {
                removeSkill(sk.id);
                setEditingSkill(null);
              }}
            />
          </div>
        )}

        {achToast && !ritual && (
          <div className="ach-toast" role="status" aria-live="polite">
            <svg width="26" height="26" viewBox="0 0 24 24" aria-hidden="true" fill="currentColor">
              <path d="M8 3h8l-2 6h-4z" />
              <circle cx="12" cy="15" r="5.5" />
            </svg>
            <span>
              <span className="ach-toast-kicker">ДОСТИЖЕНИЕ</span>
              <span className="ach-toast-title">{achToast}</span>
            </span>
          </div>
        )}

        {tab === "missions" && (
          <MissionsPage
            missions={missions}
            places={places}
            evidences={summary.evidences}
            onToggle={toggleMission}
            onOpen={(m) => setEditingMission({ mission: m, isNew: false })}
            habits={habits}
            onToggleHabit={toggleHabit}
            onOpenHabit={openHabit}
            onAddHabit={newHabit}
            events={events}
            onOpenEvent={(e) => setEditingEvent({ event: e, isNew: false })}
            onQuick={setQuick}
          />
        )}

        {quick && (
          <div className="overlay" onClick={(e) => e.target === e.currentTarget && setQuick(null)}>
            <QuickAdd places={places} initialKind={quick} onMission={quickMission} onEvent={quickEvent} onCancel={() => setQuick(null)} />
          </div>
        )}

        {editingEvent && (
          <div className="overlay" onClick={(e) => e.target === e.currentTarget && setEditingEvent(null)}>
            <EventForm
              key={editingEvent.event.id}
              initial={editingEvent.event}
              isNew={editingEvent.isNew}
              places={places}
              onCancel={() => setEditingEvent(null)}
              onSave={(ev) => {
                upsertEvent(ev);
                setEditingEvent(null);
              }}
              onDelete={(ev) => {
                removeEvent(ev.id);
                setEditingEvent(null);
              }}
            />
          </div>
        )}

        {ritual === "briefing" && (
          <Briefing
            summary={summary}
            missions={missions}
            habits={habits}
            events={events}
            focus={focus}
            onDone={(ids) => {
              saveSettings({ briefingDay: today(), focus: { day: today(), ids } });
              setRitual(null);
              setTab("dossier");
            }}
          />
        )}
        {ritual === "shift" && (
          <EndOfShift
            missions={missions}
            habits={habits}
            onMove={(m) => upsertMission({ ...m, deadline: addDays(1) })}
            onDone={() => {
              saveSettings({ shiftDay: today() });
              setRitual(null);
            }}
          />
        )}

        {editingHabit && (
          <div className="overlay" onClick={(e) => e.target === e.currentTarget && setEditingHabit(null)}>
            <HabitForm
              key={editingHabit.habit.id}
              initial={editingHabit.habit}
              isNew={editingHabit.isNew}
              onCancel={() => setEditingHabit(null)}
              onSave={(h) => {
                upsertHabit(h);
                setEditingHabit(null);
              }}
              onDelete={(h) => {
                removeHabit(h.id);
                setEditingHabit(null);
              }}
            />
          </div>
        )}

        {editingMission && (
          <div className="overlay" onClick={(e) => e.target === e.currentTarget && setEditingMission(null)}>
            <MissionForm
              key={editingMission.mission.id}
              initial={editingMission.mission}
              isNew={editingMission.isNew}
              places={places}
              onCancel={() => setEditingMission(null)}
              onSave={(m) => {
                upsertMission(m);
                setEditingMission(null);
              }}
              onToggle={toggleMission}
              onDelete={(m) => {
                removeMission(m.id);
                setEditingMission(null);
              }}
            />
          </div>
        )}

        {passed && (
          <PassedBanner
            xp={passed.xp}
            skill={skillLabel(passed.before.skill)}
            cleared={passed.cleared}
            onUndo={() => {
              upsertMission(passed.before);
              setPassed(null);
            }}
          />
        )}
      </main>
    </div>
  );
}
