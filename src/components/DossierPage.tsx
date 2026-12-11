import { useMemo, useState } from "react";
import { SPHERE_LABELS, byDeadline, isOverdue, levelFor, today, type Summary } from "../game";
import { STATES, stateFor } from "../productivity";
import { SKILLS, SKILL_LABELS, type Mission, type Place, type Settings } from "../types";
import MissionCard from "./MissionCard";
import { SphereGlyph, WantedStars, faceUrl, plural } from "./ui";

type Sub = "summary" | "skills";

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
}

const fmt = new Intl.NumberFormat("ru-RU");
/** Сколько обычных заданий показывать в сводке под уликами. */
const TODAY_LIMIT = 5;

/** Главный экран: розыск с уликами, шкала продуктивности, задания дня; подвкладка навыков. */
export default function DossierPage(p: Props) {
  const [sub, setSub] = useState<Sub>("summary");
  return (
    <section className="page game-page" aria-label="Досье">
      <div className="segs two" role="tablist" aria-label="Подразделы досье">
        <button role="tab" aria-selected={sub === "summary"} onClick={() => setSub("summary")}>
          СВОДКА
        </button>
        <button role="tab" aria-selected={sub === "skills"} onClick={() => setSub("skills")}>
          НАВЫКИ
        </button>
      </div>
      {sub === "summary" ? <SummaryView {...p} /> : <SkillsView summary={p.summary} />}
    </section>
  );
}

function SummaryView({ summary, missions, places, settings, onToggle, onOpen, onAdd, onAllMissions, onVacation }: Props) {
  const placeById = useMemo(() => new Map(places.map((x) => [x.id, x])), [places]);
  const byId = useMemo(() => new Map(missions.map((m) => [m.id, m])), [missions]);
  const state = stateFor(summary.rating);
  const pos = STATES.length - 1 - STATES.indexOf(state); // 0 слева (худшее) … 4 справа (лучшее)
  const ev = summary.evidences;
  const t = today();
  const upcoming = missions.filter((m) => !m.done && !isOverdue(m, t)).sort(byDeadline).slice(0, TODAY_LIMIT);

  let caption: string;
  if (settings.vacation) caption = "Больничный: розыск заморожен, улики подождут.";
  else if (!ev.length) caption = "Улик нет, розыск чист.";
  else caption = `Тебя опознали по ${ev.length} ${plural(ev.length, "улике", "уликам", "уликам")}. Сними их особыми заданиями.`;

  return (
    <>
      <section className="wanted-panel" aria-label="Розыск">
        <div className="wanted-head">
          <h1>РОЗЫСК</h1>
          {settings.vacation && <span className="vac-badge">БОЛЬНИЧНЫЙ</span>}
        </div>
        <WantedStars wanted={summary.wanted} size={38} className={`wanted-stars${settings.vacation ? " frozen" : ""}`} />
        {ev.length > 0 && (
          <div className="ev-row">
            {ev.map((e) => {
              const m = byId.get(e.missionId);
              return (
                <button key={e.missionId} className="ev-hit" aria-label={`Улика: ${SPHERE_LABELS[e.sphere]}, ${m?.title ?? ""}`} onClick={() => m && onOpen(m)}>
                  <span className="ev-dot">
                    <SphereGlyph sphere={e.sphere} />
                  </span>
                </button>
              );
            })}
          </div>
        )}
        <p className="wanted-caption">{caption}</p>

        <div className="wanted-rule" />

        <div className="prod">
          <img src={faceUrl(state)} alt="" className="prod-face" />
          <div className="prod-main">
            <div className="prod-top">
              <span className="prod-label">Продуктивность</span>
              <span className="prod-name" style={{ color: state.color }}>
                {state.name.toUpperCase()}
              </span>
            </div>
            <div className="prod-scale" role="img" aria-label={`Шкала продуктивности: ${state.name}, деление ${pos + 1} из 5`}>
              {[...STATES].reverse().map((s, i) => (
                <i key={s.name} className={i === pos ? "cur" : i > pos ? "dim" : ""} style={{ background: s.color, color: s.color }} />
              ))}
              <svg className="prod-marker" style={{ left: `${(pos + 0.5) * 20}%` }} width="10" height="7" viewBox="0 0 10 7" aria-hidden="true">
                <path d="M0 0h10L5 6z" fill={state.color} />
              </svg>
            </div>
            <div className="prod-legend">
              <span>Прокрастинатор</span>
              <span>Продуктивный</span>
            </div>
          </div>
        </div>
      </section>

      <section className="tasks" aria-label="Задания">
        <div className="tasks-head">
          <h2>ЗАДАНИЯ</h2>
          <button className="btn btn-ghost small" onClick={onAdd}>
            + НОВАЯ
          </button>
        </div>
        <div className="mlist">
          {ev.map((e) => {
            const m = byId.get(e.missionId);
            return m ? (
              <MissionCard key={m.id} mission={m} evidence={e} place={m.placeId ? placeById.get(m.placeId) : undefined} onToggle={onToggle} onOpen={onOpen} />
            ) : null;
          })}
          {upcoming.map((m) => (
            <MissionCard key={m.id} mission={m} place={m.placeId ? placeById.get(m.placeId) : undefined} onToggle={onToggle} onOpen={onOpen} />
          ))}
          {!ev.length && !upcoming.length && <p className="empty">Заданий нет. Возьми первую миссию, и досье оживёт.</p>}
        </div>
        {summary.active > 0 && (
          <button className="link-btn" onClick={onAllMissions}>
            ВСЕ МИССИИ ({summary.active})
          </button>
        )}
      </section>

      <label className="switch-row">
        <span>
          <span className="switch-title">Больничный / отпуск</span>
          <span className="switch-text">Замораживает штрафы и розыск, улики остаются.</span>
        </span>
        <input type="checkbox" role="switch" checked={settings.vacation} onChange={(e) => onVacation(e.target.checked)} />
      </label>
    </>
  );
}

function SkillsView({ summary }: { summary: Summary }) {
  return (
    <section className="skills" aria-label="Навыки">
      <p className="skills-total">
        Всего <b>{fmt.format(summary.totalXp)} XP</b> · за неделю пройдено {summary.doneWeek} · серия {summary.streak}{" "}
        {plural(summary.streak, "день", "дня", "дней")}
      </p>
      {SKILLS.map((k) => {
        const L = levelFor(summary.xpBySkill[k]);
        return (
          <div className="skill" key={k}>
            <div className="skill-top">
              <span className="skill-name">{SKILL_LABELS[k]}</span>
              <span className="skill-lvl">УР. {L.level}</span>
            </div>
            <div className="skill-bar" role="img" aria-label={`${SKILL_LABELS[k]}: уровень ${L.level}, ${L.into} из ${L.need} XP`}>
              <i style={{ width: `${Math.round((L.into / L.need) * 100)}%` }} />
            </div>
            <div className="skill-xp">
              {L.into} / {L.need} XP до следующего уровня
            </div>
          </div>
        );
      })}
    </section>
  );
}
