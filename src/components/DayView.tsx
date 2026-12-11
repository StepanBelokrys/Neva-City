import { useState } from "react";
import { addDays, isOverdue, today, type Evidence } from "../game";
import { doneOn, dueToday, isScheduled } from "../habits";
import type { CalEvent, Habit, Mission, Place } from "../types";
import { HabitCircle } from "./Habits";
import MissionCard from "./MissionCard";
import { CheckIcon, SkillGlyph } from "./ui";

const WD = ["вс", "пн", "вт", "ср", "чт", "пт", "сб"];
const MON = ["янв", "фев", "мар", "апр", "мая", "июн", "июл", "авг", "сен", "окт", "ноя", "дек"];

function dayTitle(d: string): string {
  const [y, m, dd] = d.split("-").map(Number);
  const date = new Date(y, m - 1, dd);
  const rel = d === today() ? "Сегодня" : d === addDays(1) ? "Завтра" : d === addDays(-1) ? "Вчера" : "";
  const label = `${WD[date.getDay()]}, ${dd} ${MON[m - 1]}`;
  return rel ? `${rel} · ${label}` : label;
}

function endTime(t: string, min?: number): string {
  if (!min) return "";
  const [h, m] = t.split(":").map(Number);
  const x = (h * 60 + m + min) % (24 * 60);
  return `${String(Math.floor(x / 60)).padStart(2, "0")}:${String(x % 60).padStart(2, "0")}`;
}

interface Props {
  missions: Mission[];
  habits: Habit[];
  events: CalEvent[];
  places: Place[];
  evidences: Evidence[];
  onToggle: (m: Mission) => void;
  onOpen: (m: Mission) => void;
  onToggleHabit: (h: Habit) => void;
  onOpenHabit: (h: Habit) => void;
  onOpenEvent: (e: CalEvent) => void;
}

type Item = { time: string; kind: "event"; e: CalEvent } | { time: string; kind: "mission"; m: Mission };

/** Лента дня, как в Structured: «весь день» сверху, дальше по времени с линией «сейчас». */
export default function DayView({ missions, habits, events, places, evidences, onToggle, onOpen, onToggleHabit, onOpenHabit, onOpenEvent }: Props) {
  const [d, setD] = useState(today());
  const t = today();
  const isToday = d === t;
  const placeName = (id?: string) => (id ? places.find((p) => p.id === id)?.name : undefined);
  const evById = new Map(evidences.map((e) => [e.id, e]));

  const allDay = missions.filter((m) => m.deadline === d && !m.time && (!m.done || m.doneAt === d));
  const tails = isToday ? missions.filter((m) => isOverdue(m, t)) : [];
  const dayEvents = events.filter((e) => e.date === d);
  const items: Item[] = [
    ...dayEvents.filter((e) => e.time).map((e) => ({ time: e.time!, kind: "event" as const, e })),
    ...missions.filter((m) => m.deadline === d && m.time && (!m.done || m.doneAt === d)).map((m) => ({ time: m.time!, kind: "mission" as const, m })),
  ].sort((a, b) => a.time.localeCompare(b.time));
  const habitsToday = isToday ? habits.filter((h) => h.kind === "good" && (dueToday(h, t) || (doneOn(h, t) && (h.freq.type === "weekly" || isScheduled(h, t))))) : [];

  const now = new Date();
  const nowStr = `${String(now.getHours()).padStart(2, "0")}:${String(now.getMinutes()).padStart(2, "0")}`;
  const nowIdx = isToday ? items.findIndex((x) => x.time > nowStr) : -1;
  const nowAt = !isToday ? -1 : nowIdx === -1 ? items.length : nowIdx;

  const shift = (n: number) => {
    const [y, m, dd] = d.split("-").map(Number);
    setD(addDays(n, new Date(y, m - 1, dd)));
  };

  const nowLine = (
    <div className="tl-now" key="now" aria-label={`Сейчас ${nowStr}`}>
      <span>{nowStr}</span>
      <i />
    </div>
  );

  return (
    <div className="day">
      <div className="day-nav">
        <button className="icon-btn" aria-label="Предыдущий день" onClick={() => shift(-1)}>
          <svg width="22" height="22" viewBox="0 0 24 24" aria-hidden="true">
            <path d="M14.5 6l-6 6 6 6" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
        </button>
        <button className="day-title" onClick={() => setD(t)} aria-label="Вернуться к сегодня">
          {dayTitle(d)}
        </button>
        <button className="icon-btn" aria-label="Следующий день" onClick={() => shift(1)}>
          <svg width="22" height="22" viewBox="0 0 24 24" aria-hidden="true">
            <path d="M9.5 6l6 6-6 6" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
        </button>
      </div>

      {habitsToday.length > 0 && (
        <section className="habit-strip" aria-label="Ежедневки на сегодня">
          {habitsToday.map((h) => (
            <HabitCircle key={h.id} habit={h} size="small" onToggle={onToggleHabit} onOpen={onOpenHabit} />
          ))}
        </section>
      )}

      {(tails.length > 0 || allDay.length > 0 || dayEvents.some((e) => !e.time)) && (
        <div className="rows day-allday">
          {tails.map((m) => (
            <MissionCard key={m.id} mission={m} evidence={evById.get(m.id)} onToggle={onToggle} onOpen={onOpen} />
          ))}
          {dayEvents
            .filter((e) => !e.time)
            .map((e) => (
              <button className="mrow event" key={e.id} onClick={() => onOpenEvent(e)}>
                <span className="ev-ring" aria-hidden="true" />
                <span className="mrow-body">
                  <span className="mrow-title">{e.title}</span>
                  <span className="mrow-sub">весь день{placeName(e.placeId) ? ` · ${placeName(e.placeId)}` : ""}</span>
                </span>
              </button>
            ))}
          {allDay.map((m) => (
            <MissionCard key={m.id} mission={m} onToggle={onToggle} onOpen={onOpen} />
          ))}
        </div>
      )}

      <div className="timeline">
        {items.length === 0 && !isToday && <p className="empty">День свободен.</p>}
        {items.map((x, i) => {
          const row =
            x.kind === "event" ? (
              <div className="tl-item" key={x.e.id}>
                <span className="tl-time">
                  {x.time}
                  {x.e.duration ? <small>{endTime(x.time, x.e.duration)}</small> : null}
                </span>
                <span className="tl-dot event" aria-hidden="true" />
                <button className="tl-body" onClick={() => onOpenEvent(x.e)}>
                  <span className="mrow-title">{x.e.title}</span>
                  {(x.e.duration || x.e.placeId) && (
                    <span className="mrow-sub">
                      {x.e.duration ? (x.e.duration >= 60 ? `${x.e.duration / 60} ч` : `${x.e.duration} мин`) : ""}
                      {x.e.duration && x.e.placeId ? " · " : ""}
                      {placeName(x.e.placeId) ?? ""}
                    </span>
                  )}
                </button>
              </div>
            ) : (
              <div className={`tl-item${x.m.done ? " done" : ""}`} key={x.m.id}>
                <span className="tl-time">{x.time}</span>
                <span className="tl-dot mission" aria-hidden="true">
                  <SkillGlyph skill={x.m.skill} size={14} />
                </span>
                <button className="tl-body" onClick={() => onOpen(x.m)}>
                  <span className="mrow-title">{x.m.title}</span>
                  {placeName(x.m.placeId) && <span className="mrow-sub">{placeName(x.m.placeId)}</span>}
                </button>
                <button className="check" aria-label={x.m.done ? "Вернуть в работу" : "Отметить выполненной"} aria-pressed={x.m.done} onClick={() => onToggle(x.m)}>
                  <span>{x.m.done && <CheckIcon />}</span>
                </button>
              </div>
            );
          return i === nowAt ? [nowLine, row] : row;
        })}
        {isToday && nowAt === items.length && nowLine}
        {isToday && items.length === 0 && <p className="empty">По времени на сегодня ничего. Добавь событие или миссию со временем через «+».</p>}
      </div>
    </div>
  );
}
