import { useState } from "react";
import { FREQ_DAYS } from "../habits";
import { type Habit, type HabitFreq, type Skill } from "../types";
import Sheet from "./Sheet";
import { allSkills } from "../skills";

interface Props {
  initial: Habit;
  isNew: boolean;
  onSave: (h: Habit) => void;
  onCancel: () => void;
  onDelete: (h: Habit) => void;
}

/** Шторка ежедневки: название, полезная или вредная, частота, навык. */
export default function HabitForm({ initial, isNew, onSave, onCancel, onDelete }: Props) {
  const [title, setTitle] = useState(initial.title);
  const [kind, setKind] = useState(initial.kind);
  const [type, setType] = useState<HabitFreq["type"]>(initial.freq.type);
  const [days, setDays] = useState<number[]>(initial.freq.type === "days" ? initial.freq.days : [0, 2, 4]);
  const [times, setTimes] = useState(initial.freq.type === "weekly" ? initial.freq.times : 3);
  const [skill, setSkill] = useState<Skill>(initial.skill);

  function submit(e: React.FormEvent) {
    e.preventDefault();
    const t = title.trim();
    if (!t) return;
    const freq: HabitFreq = type === "days" ? { type, days: days.length ? [...days].sort() : [0] } : type === "weekly" ? { type, times } : { type: "daily" };
    onSave({ ...initial, title: t, kind, freq: kind === "bad" ? { type: "daily" } : freq, skill });
  }

  const radio = <T,>(v: T, cur: T, set: (v: T) => void, label: string) => (
    <button type="button" key={String(v)} role="radio" aria-checked={v === cur} className={v === cur ? "on" : ""} onClick={() => set(v)}>
      {label}
    </button>
  );

  return (
    <Sheet label={isNew ? "Новая ежедневка" : "Ежедневка"} onClose={onCancel}>
      <form onSubmit={submit} className="form">
        <h1 className="form-title">{isNew ? "Новая ежедневка" : "Ежедневка"}</h1>
        <label className="field">
          <span className="caption">Привычка</span>
          <input value={title} onChange={(e) => setTitle(e.target.value)} placeholder="Например, пробежка или без сладкого" maxLength={40} required autoFocus={isNew} />
        </label>

        <div className="field">
          <span className="caption">Тип</span>
          <div className="pill-grid two" role="radiogroup" aria-label="Тип">
            {radio("good" as const, kind, setKind, "Полезная")}
            {radio("bad" as const, kind, setKind, "Вредная")}
          </div>
          <span className="field-hint">{kind === "good" ? "Отмечаешь, когда сделал. Пропуск рвёт серию и даёт улику." : "Отмечаешь, когда сорвался. Серия — дни без срывов, улик не даёт."}</span>
        </div>

        {kind === "good" && (
          <div className="field">
            <span className="caption">Как часто</span>
            <div className="pill-grid three" role="radiogroup" aria-label="Как часто">
              {radio("daily" as const, type, setType, "Каждый день")}
              {radio("days" as const, type, setType, "По дням")}
              {radio("weekly" as const, type, setType, "Раз в неделю")}
            </div>
            {type === "days" && (
              <div className="pill-grid seven" role="group" aria-label="Дни недели">
                {FREQ_DAYS.map((d, i) => (
                  <button type="button" key={d} aria-pressed={days.includes(i)} className={days.includes(i) ? "on" : ""} onClick={() => setDays((v) => (v.includes(i) ? v.filter((x) => x !== i) : [...v, i]))}>
                    {d}
                  </button>
                ))}
              </div>
            )}
            {type === "weekly" && (
              <div className="pill-grid six" role="radiogroup" aria-label="Сколько раз в неделю">
                {[1, 2, 3, 4, 5, 6].map((n) => radio(n, times, setTimes, `${n}×`))}
              </div>
            )}
          </div>
        )}

        <div className="field">
          <span className="caption">Навык</span>
          <div className="pill-grid three" role="radiogroup" aria-label="Навык">
            {allSkills().map((k) => radio(k.id, skill, setSkill, k.name))}
          </div>
        </div>

        <div className="btn-grid">
          <button type="submit" className="btn btn-accent">
            {isNew ? "ЗАВЕСТИ" : "СОХРАНИТЬ"}
          </button>
          <button type="button" className="btn btn-ghost" onClick={onCancel}>
            ОТМЕНА
          </button>
        </div>
        {!isNew && (
          <div className="route-row">
            <button
              type="button"
              className="danger"
              onClick={() => {
                if (confirm(`Удалить ежедневку «${initial.title}» вместе с историей?`)) onDelete(initial);
              }}
            >
              Удалить
            </button>
          </div>
        )}
      </form>
    </Sheet>
  );
}
