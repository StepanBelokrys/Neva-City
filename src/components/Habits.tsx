import { today as todayStr, type Evidence } from "../game";
import { doneOn, habitState, weekCount, type HabitState } from "../habits";
import type { Habit } from "../types";
import { CheckIcon, SkillGlyph, SphereGlyph } from "./ui";

function Snowflake() {
  return (
    <svg width="12" height="12" viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round">
      <path d="M12 3v18M4.2 7.5l15.6 9M4.2 16.5l15.6-9M9.5 4.5L12 7l2.5-2.5M9.5 19.5L12 17l2.5 2.5" />
    </svg>
  );
}

interface CircleProps {
  habit: Habit;
  size: "big" | "small";
  onToggle: (h: Habit) => void;
  onOpen: (h: Habit) => void;
}

/** Круглая кнопка ежедневки, как в Streaks: тап отмечает сегодня, название открывает настройки. */
export function HabitCircle({ habit: h, size, onToggle, onOpen }: CircleProps) {
  const st: HabitState = habitState(h);
  const today = doneOn(h, todayStr());
  const weekly = h.freq.type === "weekly" ? { n: weekCount(h), need: h.freq.times } : null;
  const bad = h.kind === "bad";
  const filled = bad ? today : weekly ? weekly.n >= weekly.need : today;
  const ring = weekly && !filled && weekly.n > 0 ? `conic-gradient(var(--ui-accent) ${(weekly.n / weekly.need) * 360}deg, #2c3650 0)` : undefined;
  const label = bad
    ? today
      ? `${h.title}: срыв сегодня, нажми, чтобы отменить`
      : `${h.title}: отметить срыв`
    : today
      ? `${h.title}: выполнено сегодня, нажми, чтобы снять`
      : `${h.title}: отметить выполнение`;
  return (
    <div className={`habit ${size}${bad ? " bad" : ""}${filled ? " on" : ""}`}>
      <button className="habit-circle" aria-label={label} aria-pressed={today} onClick={() => onToggle(h)} style={ring ? { background: ring, boxShadow: "none" } : undefined}>
        <span className="habit-core">{filled && !bad ? <CheckIcon /> : <SkillGlyph skill={h.skill} size={size === "big" ? 26 : 20} />}</span>
        {st.broken && <i className="habit-ev" aria-hidden="true" />}
        {st.frozen && (
          <i className="habit-frost" aria-hidden="true">
            <Snowflake />
          </i>
        )}
      </button>
      <button className="habit-name" onClick={() => onOpen(h)} aria-label={`Настроить: ${h.title}`}>
        <span className="habit-title">{h.title}</span>
        {size === "big" && (
          <span className="habit-streak">
            {weekly ? `${weekly.n}/${weekly.need} · ` : ""}
            {bad ? `${st.streak} ${st.unit} без срывов` : `серия ${st.streak} ${st.unit}`}
          </span>
        )}
      </button>
    </div>
  );
}

interface GridProps {
  habits: Habit[];
  onToggle: (h: Habit) => void;
  onOpen: (h: Habit) => void;
}

/** Сетка ежедневок по три в ряд: сначала полезные, потом вредные. */
export function HabitsGrid({ habits, onToggle, onOpen }: GridProps) {
  if (!habits.length) return <p className="empty">Ежедневок нет. Нажми «+», чтобы завести первую привычку.</p>;
  const sorted = [...habits].sort((a, b) => (a.kind === b.kind ? a.createdAt.localeCompare(b.createdAt) : a.kind === "good" ? -1 : 1));
  return (
    <div className="habit-grid">
      {sorted.map((h) => (
        <HabitCircle key={h.id} habit={h} size="big" onToggle={onToggle} onOpen={onOpen} />
      ))}
    </div>
  );
}

/** Строка улики от сорванной серии: снимается, если сделать привычку сегодня. */
export function HabitEvidenceRow({ habit: h, evidence: ev, onToggle, onOpen }: { habit: Habit; evidence: Evidence; onToggle: (h: Habit) => void; onOpen: (h: Habit) => void }) {
  return (
    <article className="mrow ev">
      <span className="ev-dot" aria-hidden="true">
        <SphereGlyph sphere={ev.sphere} size={15} />
      </span>
      <button className="mrow-body" onClick={() => onOpen(h)} aria-label={`Настроить: ${h.title}`}>
        <span className="mrow-title">{h.title}</span>
        <span className="mrow-sub">
          <b className="over">серия сорвана</b>
          <span className="dot">·</span>
          {ev.joke}
        </span>
      </button>
      <button className="check" aria-label={`${h.title}: сделать сегодня и снять улику`} aria-pressed={false} onClick={() => onToggle(h)}>
        <span />
      </button>
    </article>
  );
}
