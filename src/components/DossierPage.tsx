import { useMemo, useState } from "react";
import { SPHERE_LABELS, byDeadline, fmtDay, isOverdue, levelFor, today, type Summary } from "../game";
import { STATES, stateFor } from "../productivity";
import { doneOn, dueToday, isScheduled } from "../habits";
import type { Achievement } from "../achievements";
import { allSkills, type SkillInfo } from "../skills";
import type { Habit, Mission, Place, Settings } from "../types";
import { HabitCircle, HabitEvidenceRow } from "./Habits";
import MissionCard from "./MissionCard";
import Hideout from "./Hideout";
import type { useHideout } from "../store";
import { Fab, SkillGlyph, SphereGlyph, TextTabs, WantedStars, faceUrl, plural } from "./ui";

type Sub = "summary" | "skills" | "hideout";

interface Props {
  summary: Summary;
  missions: Mission[];
  places: Place[];
  settings: Settings;
  onToggle: (m: Mission) => void;
  onOpen: (m: Mission) => void;
  onAdd: () => void;
  onAllMissions: () => void;
  onVacation: (on: boolean) => void;
  habits: Habit[];
  onToggleHabit: (h: Habit) => void;
  onOpenHabit: (h: Habit) => void;
  achievements: Achievement[];
  earned: Record<string, string>;
  onAddSkill: () => void;
  onOpenSkill: (id: string) => void;
  /** Три главные на сегодня из брифинга. */
  focus: string[];
  onBriefing: () => void;
  onShift: () => void;
  hideout: ReturnType<typeof useHideout>;
  /** XP на награды: заработанный минус потраченный. */
  balance: number;
  onCooked: (r: import("../types").Recipe) => void;
  onShowPlace: (p: Place) => void;
}

const fmt = new Intl.NumberFormat("ru-RU");
/** Сколько обычных заданий показывать в сводке под уликами. */
const TODAY_LIMIT = 5;

/**
 * Главный экран без лишних подписей: справа звёзды розыска и улики, ниже лицо и состояние
 * со шкалой, дальше строки заданий. Больничный спрятан в меню «⋯».
 */
export default function DossierPage(p: Props) {
  const [sub, setSub] = useState<Sub>("summary");
  const [menu, setMenu] = useState(false);
  return (
    <section className="page game-page" aria-label="Досье">
      <div className="page-head">
        <TextTabs
          label="Подразделы досье"
          value={sub}
          onChange={setSub}
          tabs={[
            { id: "summary", label: "СВОДКА" },
            { id: "skills", label: "НАВЫКИ" },
            { id: "hideout", label: "УБЕЖИЩЕ" },
          ]}
        />
        {p.settings.vacation && <span className="vac-badge">БОЛЬНИЧНЫЙ</span>}
        <button className="icon-btn" aria-label="Меню досье" aria-expanded={menu} onClick={() => setMenu((v) => !v)}>
          <svg width="22" height="22" viewBox="0 0 24 24" aria-hidden="true">
            <path d="M5 12h.01M12 12h.01M19 12h.01" stroke="currentColor" strokeWidth="3.2" strokeLinecap="round" />
          </svg>
        </button>
        {menu && (
          <>
            <div className="menu-scrim" onClick={() => setMenu(false)} />
            <div className="menu-pop" role="dialog" aria-label="Меню досье">
              <button
                className="menu-item"
                onClick={() => {
                  setMenu(false);
                  p.onBriefing();
                }}
              >
                Брифинг
              </button>
              <button
                className="menu-item"
                onClick={() => {
                  setMenu(false);
                  p.onShift();
                }}
              >
                Конец смены
              </button>
              <label className="switch-row">
                <span>
                  <span className="switch-title">Больничный / отпуск</span>
                  <span className="switch-text">Замораживает штрафы и розыск</span>
                </span>
                <input type="checkbox" role="switch" checked={p.settings.vacation} onChange={(e) => p.onVacation(e.target.checked)} />
              </label>
            </div>
          </>
        )}
      </div>
      {sub === "summary" && <SummaryView {...p} />}
      {sub === "skills" && <SkillsView summary={p.summary} achievements={p.achievements} earned={p.earned} onOpenSkill={p.onOpenSkill} />}
      {sub === "hideout" && <Hideout h={p.hideout} places={p.places} balance={p.balance} onCooked={p.onCooked} onShowPlace={p.onShowPlace} />}
      {sub !== "hideout" && (
        <div className="page-fab">
          {sub === "summary" ? <Fab label="Новая миссия" onClick={p.onAdd} /> : <Fab label="Новый навык" onClick={p.onAddSkill} />}
        </div>
      )}
    </section>
  );
}

function SummaryView({ summary, missions, places, settings, onToggle, onOpen, onAllMissions, habits, onToggleHabit, onOpenHabit, focus }: Props) {
  const placeById = useMemo(() => new Map(places.map((x) => [x.id, x])), [places]);
  const byId = useMemo(() => new Map(missions.map((m) => [m.id, m])), [missions]);
  const habitById = useMemo(() => new Map(habits.map((h) => [h.id, h])), [habits]);
  const state = stateFor(summary.rating);
  const pos = STATES.length - 1 - STATES.indexOf(state); // 0 слева (худшее) … 4 справа (лучшее)
  const ev = summary.evidences;
  const t = today();
  const pinnedFirst = (a: Mission, b: Mission) => Number(focus.includes(b.id)) - Number(focus.includes(a.id)) || byDeadline(a, b);
  const upcoming = missions.filter((m) => !m.done && !isOverdue(m, t)).sort(pinnedFirst).slice(0, TODAY_LIMIT);
  const missionEv = ev.filter((e) => e.source === "mission").length;
  const hidden = summary.active - missionEv - upcoming.length;
  // Ежедневки на сегодня: что нужно сделать и что уже отмечено.
  const todayHabits = habits.filter((h) => h.kind === "good" && (dueToday(h, t) || (doneOn(h, t) && (h.freq.type === "weekly" || isScheduled(h, t)))));

  return (
    <>
      <section className="hero" aria-label="Розыск и продуктивность">
        <WantedStars wanted={summary.wanted} size={32} className={`wanted-stars${settings.vacation ? " frozen" : ""}`} />
        {ev.length > 0 && (
          <div className="ev-row" aria-label={`Улик: ${ev.length}`}>
            {ev.map((e) => {
              const m = byId.get(e.id);
              const h = habitById.get(e.id);
              return (
                <button
                  key={e.id}
                  className="ev-hit"
                  aria-label={`Улика: ${SPHERE_LABELS[e.sphere]}, ${m?.title ?? h?.title ?? ""}`}
                  onClick={() => (m ? onOpen(m) : h && onOpenHabit(h))}
                >
                  <span className="ev-dot small">
                    <SphereGlyph sphere={e.sphere} size={14} />
                  </span>
                </button>
              );
            })}
          </div>
        )}

        <div className="prod">
          <img src={faceUrl(state)} alt="" className="prod-face" />
          <div className="prod-main">
            <div className="prod-name" style={{ color: state.color }}>
              {state.name.toUpperCase()}
            </div>
            <div className="prod-scale" role="img" aria-label={`Продуктивность: ${state.name}, деление ${pos + 1} из 5`}>
              {[...STATES].reverse().map((s, i) => (
                <i key={s.name} className={i === pos ? "cur" : i > pos ? "dim" : ""} style={i > pos ? undefined : { background: s.color, color: s.color }} />
              ))}
            </div>
          </div>
        </div>
      </section>

      {todayHabits.length > 0 && (
        <section className="habit-strip" aria-label="Ежедневки на сегодня">
          {todayHabits.map((h) => (
            <HabitCircle key={h.id} habit={h} size="small" onToggle={onToggleHabit} onOpen={onOpenHabit} />
          ))}
        </section>
      )}

      <section className="rows" aria-label="Задания">
        {ev.map((e) => {
          const m = byId.get(e.id);
          if (m) return <MissionCard key={m.id} mission={m} evidence={e} pinned={focus.includes(m.id)} place={m.placeId ? placeById.get(m.placeId) : undefined} onToggle={onToggle} onOpen={onOpen} />;
          const h = habitById.get(e.id);
          return h ? <HabitEvidenceRow key={h.id} habit={h} evidence={e} onToggle={onToggleHabit} onOpen={onOpenHabit} /> : null;
        })}
        {upcoming.map((m) => (
          <MissionCard key={m.id} mission={m} pinned={focus.includes(m.id)} place={m.placeId ? placeById.get(m.placeId) : undefined} onToggle={onToggle} onOpen={onOpen} />
        ))}
        {!ev.length && !upcoming.length && <p className="empty">Заданий нет. Нажми «+», и досье оживёт.</p>}
      </section>
      {hidden > 0 && (
        <button className="more-link" onClick={onAllMissions}>
          Ещё {hidden} {plural(hidden, "миссия", "миссии", "миссий")}
        </button>
      )}
    </>
  );
}

function Medal({ on }: { on: boolean }) {
  return (
    <svg width="22" height="22" viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="2" strokeLinejoin="round">
      <path d="M8 3h8l-2 6h-4z" fill={on ? "currentColor" : "none"} />
      <circle cx="12" cy="15" r="5.5" fill={on ? "currentColor" : "none"} />
    </svg>
  );
}

function SkillsView({
  summary,
  achievements,
  earned,
  onOpenSkill,
}: {
  summary: Summary;
  achievements: Achievement[];
  earned: Record<string, string>;
  onOpenSkill: (id: string) => void;
}) {
  const got = achievements.filter((a) => earned[a.id]);
  const left = achievements.filter((a) => !earned[a.id]).sort((a, b) => b.progress / b.goal - a.progress / a.goal);
  const row = (k: SkillInfo) => {
    const L = levelFor(summary.xpBySkill[k.id] ?? 0);
    const body = (
      <>
        <span className="mrow-glyph" aria-hidden="true">
          <SkillGlyph glyph={k.glyph} />
        </span>
        <span className="skill-main">
          <span className="skill-top">
            <span className="skill-name">{k.name}</span>
            <span className="skill-lvl">
              <small>ур.</small> {L.level}
            </span>
          </span>
          <span className="skill-bar" role="img" aria-label={`${k.name}: уровень ${L.level}, ${L.into} из ${L.need} XP`}>
            <i style={{ width: `${Math.round((L.into / L.need) * 100)}%` }} />
          </span>
        </span>
      </>
    );
    return k.builtin ? (
      <div className="skill" key={k.id}>
        {body}
      </div>
    ) : (
      <button className="skill" key={k.id} onClick={() => onOpenSkill(k.id)} aria-label={`Настроить навык ${k.name}`}>
        {body}
      </button>
    );
  };
  return (
    <section className="skills" aria-label="Навыки">
      <div className="skills-total">
        <span className="skills-xp">{fmt.format(summary.totalXp)}</span>
        <span className="skills-unit">XP</span>
        <span className="skills-meta">
          серия {summary.streak} {plural(summary.streak, "день", "дня", "дней")}
        </span>
      </div>
      <div className="rows">{allSkills().map(row)}</div>

      <h2 className="overline">
        ДОСТИЖЕНИЯ <span>{got.length} из {achievements.length}</span>
      </h2>
      <div className="rows ach-list">
        {[...got, ...left].map((a) => {
          const on = !!earned[a.id];
          return (
            <div className={`ach${on ? " on" : ""}`} key={a.id}>
              <span className="ach-medal">
                <Medal on={on} />
              </span>
              <span className="ach-main">
                <span className="ach-title">{a.title}</span>
                <span className="ach-desc">{on ? `Получено ${fmtDay(earned[a.id])}` : a.desc}</span>
              </span>
              {!on && (
                <span className="ach-prog">
                  {Math.min(a.progress, a.goal)}/{a.goal}
                </span>
              )}
            </div>
          );
        })}
      </div>
    </section>
  );
}
