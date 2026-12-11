import { useState } from "react";
import { XP, addDays, today } from "../game";
import { TIER_LABELS, type Mission, type Place, type Skill, type Stars } from "../types";
import Sheet from "./Sheet";
import { allSkills } from "../skills";
import { TierStars } from "./ui";

interface Props {
  initial: Mission;
  isNew: boolean;
  places: Place[];
  onSave: (m: Mission) => void;
  onCancel: () => void;
  onToggle: (m: Mission) => void;
  onDelete: (m: Mission) => void;
}

type DueMode = "none" | "today" | "tomorrow" | "date";

function dueModeOf(d?: string): DueMode {
  if (!d) return "none";
  if (d === today()) return "today";
  if (d === addDays(1)) return "tomorrow";
  return "date";
}

const DUE: { id: DueMode; label: string }[] = [
  { id: "none", label: "Без срока" },
  { id: "today", label: "Сегодня" },
  { id: "tomorrow", label: "Завтра" },
  { id: "date", label: "Дата" },
];

/** Шторка миссии: что сделать, уровень, навык, срок, метка, заметка. */
export default function MissionForm({ initial, isNew, places, onSave, onCancel, onToggle, onDelete }: Props) {
  const [title, setTitle] = useState(initial.title);
  const [stars, setStars] = useState<Stars>(initial.stars);
  const [skill, setSkill] = useState<Skill>(initial.skill);
  const [due, setDue] = useState<DueMode>(dueModeOf(initial.deadline));
  const [date, setDate] = useState(initial.deadline ?? addDays(2));
  const [placeId, setPlaceId] = useState(initial.placeId ?? "");
  const [time, setTime] = useState(initial.time ?? "");
  const [note, setNote] = useState(initial.note);

  function deadline(): string | undefined {
    if (due === "today") return today();
    if (due === "tomorrow") return addDays(1);
    if (due === "date") return date || undefined;
    return undefined;
  }

  function submit(e: React.FormEvent) {
    e.preventDefault();
    const t = title.trim();
    if (!t) return;
    const dl = deadline();
    onSave({ ...initial, title: t, stars, skill, deadline: dl, time: dl && time ? time : undefined, placeId: placeId || undefined, note: note.trim() });
  }

  return (
    <Sheet label={isNew ? "Новая миссия" : "Миссия"} onClose={onCancel}>
      <form onSubmit={submit} className="form">
        <h1 className="form-title">{isNew ? "Новая миссия" : "Миссия"}</h1>
        <label className="field">
          <span className="caption">Что сделать</span>
          <input
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="Например, записаться к стоматологу"
            maxLength={90}
            required
            autoFocus={isNew}
          />
        </label>

        <div className="field">
          <span className="caption">Уровень</span>
          <div className="tier-grid" role="radiogroup" aria-label="Уровень">
            {([1, 2, 3, 4] as Stars[]).map((n) => (
              <button type="button" key={n} role="radio" aria-checked={n === stars} className={n === stars ? "on" : ""} onClick={() => setStars(n)}>
                <TierStars n={n} size={13} />
                <span className="tier-name">{TIER_LABELS[n]}</span>
                <span className="tier-xp">+{XP[n]} XP</span>
              </button>
            ))}
          </div>
        </div>

        <div className="field">
          <span className="caption">Навык</span>
          <div className="pill-grid three" role="radiogroup" aria-label="Навык">
            {allSkills().map((k) => (
              <button type="button" key={k.id} role="radio" aria-checked={k.id === skill} className={k.id === skill ? "on" : ""} onClick={() => setSkill(k.id)}>
                {k.name}
              </button>
            ))}
          </div>
        </div>

        <div className="field">
          <span className="caption">Срок</span>
          <div className="pill-grid four" role="radiogroup" aria-label="Срок">
            {DUE.map((d) => (
              <button type="button" key={d.id} role="radio" aria-checked={d.id === due} className={d.id === due ? "on" : ""} onClick={() => setDue(d.id)}>
                {d.label}
              </button>
            ))}
          </div>
          {due === "date" && (
            <input className="date-input" type="date" value={date} min={today()} onChange={(e) => setDate(e.target.value)} aria-label="Дата срока" />
          )}
          {due !== "none" && (
            <input className="date-input" type="time" value={time} onChange={(e) => setTime(e.target.value)} aria-label="Время, необязательно" />
          )}
        </div>

        <label className="field">
          <span className="caption">Метка на карте</span>
          <select value={placeId} onChange={(e) => setPlaceId(e.target.value)}>
            <option value="">Без метки</option>
            {places.map((p) => (
              <option key={p.id} value={p.id}>
                {p.name}
              </option>
            ))}
          </select>
        </label>

        <label className="field">
          <span className="caption">Заметка</span>
          <textarea value={note} onChange={(e) => setNote(e.target.value)} rows={2} maxLength={500} />
        </label>

        <div className="btn-grid">
          <button type="submit" className="btn btn-accent">
            {isNew ? "ВЗЯТЬ МИССИЮ" : "СОХРАНИТЬ"}
          </button>
          <button type="button" className="btn btn-ghost" onClick={onCancel}>
            ОТМЕНА
          </button>
        </div>
        {!isNew && (
          <div className="route-row">
            <button type="button" onClick={() => onToggle(initial)}>
              {initial.done ? "Вернуть в работу" : "Выполнено"}
            </button>
            <button
              type="button"
              className="danger"
              onClick={() => {
                if (confirm(`Удалить миссию «${initial.title}»?`)) onDelete(initial);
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
