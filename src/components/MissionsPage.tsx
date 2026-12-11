import { useMemo, useState } from "react";
import { byDeadline, type Evidence } from "../game";
import { dueToday } from "../habits";
import type { CalEvent, Habit, Mission, Place } from "../types";
import DayView from "./DayView";
import { HabitsGrid } from "./Habits";
import MissionCard from "./MissionCard";
import { Fab, TextTabs } from "./ui";

type Seg = "day" | "active" | "habits" | "done";

interface Props {
  missions: Mission[];
  habits: Habit[];
  places: Place[];
  evidences: Evidence[];
  onToggle: (m: Mission) => void;
  onOpen: (m: Mission) => void;
  onToggleHabit: (h: Habit) => void;
  onOpenHabit: (h: Habit) => void;
  onAddHabit: () => void;
  events: CalEvent[];
  onOpenEvent: (e: CalEvent) => void;
  /** Быстрый ввод: на ленте дня по умолчанию событие, иначе миссия. */
  onQuick: (kind: "mission" | "event") => void;
}

/**
 * Вкладка МИССИИ: «Миссии / Ежедневки / Пройдено».
 * Просроченные миссии стоят первыми как улики, отдельная вкладка для них не нужна.
 */
export default function MissionsPage({ missions, habits, places, evidences, onToggle, onOpen, onToggleHabit, onOpenHabit, onAddHabit, events, onOpenEvent, onQuick }: Props) {
  const [seg, setSeg] = useState<Seg>("active");
  const placeById = useMemo(() => new Map(places.map((p) => [p.id, p])), [places]);
  const evById = useMemo(() => new Map(evidences.map((e) => [e.id, e])), [evidences]);

  const active = missions.filter((m) => !m.done);
  const done = missions.filter((m) => m.done);
  const dueHabits = habits.filter((h) => dueToday(h)).length;

  let list: Mission[] = [];
  if (seg === "done") list = done.slice().sort((a, b) => (b.doneTs ?? 0) - (a.doneTs ?? 0)).slice(0, 60);
  else if (seg === "active") {
    const order = new Map(evidences.map((e, i) => [e.id, i]));
    const ev = active.filter((m) => order.has(m.id)).sort((a, b) => order.get(a.id)! - order.get(b.id)!);
    list = [...ev, ...active.filter((m) => !order.has(m.id)).sort(byDeadline)];
  }

  return (
    <section className="page game-page" aria-label="Миссии">
      <div className="page-head">
        <TextTabs
          label="Разделы миссий"
          value={seg}
          onChange={setSeg}
          tabs={[
            { id: "day", label: "ДЕНЬ" },
            { id: "active", label: "МИССИИ", count: active.length },
            { id: "habits", label: "ЕЖЕДНЕВКИ", count: dueHabits, hot: true },
            { id: "done", label: "ПРОЙДЕНО", count: done.length },
          ]}
        />
      </div>

      {seg === "day" ? (
        <DayView
          missions={missions}
          habits={habits}
          events={events}
          places={places}
          evidences={evidences}
          onToggle={onToggle}
          onOpen={onOpen}
          onToggleHabit={onToggleHabit}
          onOpenHabit={onOpenHabit}
          onOpenEvent={onOpenEvent}
        />
      ) : seg === "habits" ? (
        <HabitsGrid habits={habits} onToggle={onToggleHabit} onOpen={onOpenHabit} />
      ) : (
        <div className="rows">
          {list.length ? (
            list.map((m) => (
              <MissionCard key={m.id} mission={m} place={m.placeId ? placeById.get(m.placeId) : undefined} evidence={evById.get(m.id)} onToggle={onToggle} onOpen={onOpen} />
            ))
          ) : (
            <p className="empty">{seg === "active" ? "Активных миссий нет. Нажми «+», чтобы взять новую." : "Здесь появятся пройденные миссии."}</p>
          )}
        </div>
      )}

      <div className="page-fab">
        <Fab
          label={seg === "habits" ? "Новая ежедневка" : seg === "day" ? "Новое событие или миссия" : "Новая миссия"}
          onClick={seg === "habits" ? onAddHabit : () => onQuick(seg === "day" ? "event" : "mission")}
        />
      </div>
    </section>
  );
}
