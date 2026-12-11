import { useState } from "react";
import { addDays, byDeadline, dayNum, fmtDay, isOverdue, today, xpFor, type Summary } from "../game";
import { HABIT_XP, doneOn, dueToday, isScheduled } from "../habits";
import { stateFor } from "../productivity";
import type { CalEvent, Habit, Mission } from "../types";
import { SkillGlyph, WantedStars } from "./ui";

const WD = ["воскресенье", "понедельник", "вторник", "среда", "четверг", "пятница", "суббота"];
const dateLine = () => {
  const d = new Date();
  return `${WD[d.getDay()]}, ${fmtDay(today())}`;
};

function PinIcon({ on }: { on: boolean }) {
  return (
    <svg width="20" height="20" viewBox="0 0 24 24" aria-hidden="true">
      <circle cx="12" cy="12" r="9" fill={on ? "var(--ui-accent)" : "none"} stroke={on ? "var(--ui-accent)" : "#4a5878"} strokeWidth="2" />
      {on && <path d="M7.5 12.5l3 3 6-6.5" fill="none" stroke="#fff" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" />}
    </svg>
  );
}

interface BriefingProps {
  summary: Summary;
  missions: Mission[];
  habits: Habit[];
  events: CalEvent[];
  focus: string[];
  onDone: (focus: string[]) => void;
}

/**
 * Утренний брифинг, как планирование дня в Sunsama: розыск и состояние,
 * выбор трёх главных миссий на сегодня, что сегодня по времени, сколько ежедневок.
 */
export function Briefing({ summary, missions, habits, events, focus: initial, onDone }: BriefingProps) {
  const t = today();
  const [focus, setFocus] = useState<string[]>(initial);
  const state = stateFor(summary.rating);
  const soon = addDays(3);
  const candidates = [
    ...missions.filter((m) => isOverdue(m, t)),
    ...missions.filter((m) => !m.done && !isOverdue(m, t) && m.deadline && m.deadline <= soon).sort(byDeadline),
    ...missions.filter((m) => !m.done && !m.deadline).sort((a, b) => b.stars - a.stars),
  ].slice(0, 8);
  const timed = [
    ...events.filter((e) => e.date === t && e.time).map((e) => ({ id: e.id, time: e.time!, title: e.title })),
    ...missions.filter((m) => !m.done && m.deadline === t && m.time).map((m) => ({ id: m.id, time: m.time!, title: m.title })),
  ].sort((a, b) => a.time.localeCompare(b.time));
  const habitsToday = habits.filter((h) => dueToday(h, t)).length;
  const toggle = (id: string) => setFocus((f) => (f.includes(id) ? f.filter((x) => x !== id) : f.length >= 3 ? f : [...f, id]));

  return (
    <div className="ritual" role="dialog" aria-label="Брифинг">
      <div className="ritual-scroll">
        <div className="ritual-kicker">{dateLine()}</div>
        <h1 className="ritual-title">БРИФИНГ</h1>
        <div className="ritual-status">
          <span style={{ color: state.color }}>{state.name.toUpperCase()}</span>
          <WantedStars wanted={summary.wanted} size={20} className="wanted-stars" />
        </div>

        <h2 className="overline">
          ГЛАВНОЕ НА СЕГОДНЯ <span>{focus.length} из 3</span>
        </h2>
        <div className="rows">
          {candidates.length ? (
            candidates.map((m) => (
              <button key={m.id} className={`pick${focus.includes(m.id) ? " on" : ""}`} aria-pressed={focus.includes(m.id)} onClick={() => toggle(m.id)}>
                <span className="mrow-glyph" aria-hidden="true">
                  <SkillGlyph skill={m.skill} />
                </span>
                <span className="pick-main">
                  <span className="mrow-title">{m.title}</span>
                  <span className="mrow-sub">
                    {isOverdue(m, t) ? <b className="over">улика</b> : m.deadline ? (m.deadline === t ? <b className="soon">сегодня</b> : fmtDay(m.deadline)) : "без срока"}
                    {` · +${xpFor(m)} XP`}
                  </span>
                </span>
                <PinIcon on={focus.includes(m.id)} />
              </button>
            ))
          ) : (
            <p className="empty">Миссий нет. Добавь их через «+» и выбери главное завтра.</p>
          )}
        </div>

        {timed.length > 0 && (
          <>
            <h2 className="overline">ПО ВРЕМЕНИ</h2>
            <div className="rows">
              {timed.map((x) => (
                <div className="brief-time" key={x.id}>
                  <span className="tl-time">{x.time}</span>
                  <span className="mrow-title">{x.title}</span>
                </div>
              ))}
            </div>
          </>
        )}
        {habitsToday > 0 && <p className="ritual-note">Ежедневок на сегодня: {habitsToday}</p>}
      </div>
      <div className="ritual-actions">
        <button className="btn btn-accent" onClick={() => onDone(focus)}>
          В ДЕЛО
        </button>
      </div>
    </div>
  );
}

interface ShiftProps {
  missions: Mission[];
  habits: Habit[];
  onMove: (m: Mission) => void;
  onDone: () => void;
}

/** Вечерний «Конец смены»: что сделано за день и что не успел — перенести на завтра. */
export function EndOfShift({ missions, habits, onMove, onDone }: ShiftProps) {
  const t = today();
  const doneToday = missions.filter((m) => m.done && m.doneAt === t);
  const habitsDone = habits.filter((h) => h.kind === "good" && doneOn(h, t)).length;
  const habitsPlanned = habits.filter((h) => h.kind === "good" && (h.freq.type === "weekly" ? doneOn(h, t) || dueToday(h, t) : isScheduled(h, t) && dayNum(h.createdAt) <= dayNum(t))).length;
  const xp = doneToday.reduce((a, m) => a + xpFor(m), 0) + habitsDone * HABIT_XP;
  const left = missions.filter((m) => !m.done && m.deadline === t).sort(byDeadline);

  return (
    <div className="ritual" role="dialog" aria-label="Конец смены">
      <div className="ritual-scroll">
        <div className="ritual-kicker">{dateLine()}</div>
        <h1 className="ritual-title">КОНЕЦ СМЕНЫ</h1>
        <div className="shift-stats">
          <div>
            <b>{doneToday.length}</b>
            <span>пройдено</span>
          </div>
          <div>
            <b>
              {habitsDone}/{habitsPlanned}
            </b>
            <span>ежедневки</span>
          </div>
          <div>
            <b>+{xp}</b>
            <span>XP</span>
          </div>
        </div>

        {doneToday.length > 0 && (
          <>
            <h2 className="overline">СДЕЛАНО</h2>
            <div className="rows">
              {doneToday.map((m) => (
                <div className="brief-time" key={m.id}>
                  <span className="mrow-glyph" aria-hidden="true">
                    <SkillGlyph skill={m.skill} />
                  </span>
                  <span className="mrow-title">{m.title}</span>
                </div>
              ))}
            </div>
          </>
        )}

        <h2 className="overline">НЕ УСПЕЛ СЕГОДНЯ</h2>
        <div className="rows">
          {left.length ? (
            left.map((m) => (
              <div className="brief-time" key={m.id}>
                <span className="mrow-glyph" aria-hidden="true">
                  <SkillGlyph skill={m.skill} />
                </span>
                <span className="mrow-title">{m.title}</span>
                <button className="btn btn-ghost small move-btn" onClick={() => onMove(m)}>
                  ЗАВТРА
                </button>
              </div>
            ))
          ) : (
            <p className="empty">Всё со сроком на сегодня закрыто. Чисто.</p>
          )}
        </div>
        {left.length > 0 && <p className="ritual-note">Что не перенесёшь, завтра станет уликой.</p>}
      </div>
      <div className="ritual-actions">
        <button className="btn btn-accent" onClick={onDone}>
          ЗАКРЫТЬ СМЕНУ
        </button>
      </div>
    </div>
  );
}
