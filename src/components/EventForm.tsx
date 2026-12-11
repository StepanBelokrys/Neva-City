import { useState } from "react";
import { addDays, today } from "../game";
import type { CalEvent, Place } from "../types";
import Sheet from "./Sheet";

interface Props {
  initial: CalEvent;
  isNew: boolean;
  places: Place[];
  onSave: (e: CalEvent) => void;
  onCancel: () => void;
  onDelete: (e: CalEvent) => void;
}

const DUR = [
  { v: 0, label: "—" },
  { v: 30, label: "30 мин" },
  { v: 60, label: "1 ч" },
  { v: 120, label: "2 ч" },
];

/** Шторка события: название, день, время, длительность, метка. */
export default function EventForm({ initial, isNew, places, onSave, onCancel, onDelete }: Props) {
  const [title, setTitle] = useState(initial.title);
  const [date, setDate] = useState(initial.date);
  const [time, setTime] = useState(initial.time ?? "");
  const [duration, setDuration] = useState(initial.duration ?? 60);
  const [placeId, setPlaceId] = useState(initial.placeId ?? "");
  const [note, setNote] = useState(initial.note);
  const mode = date === today() ? "today" : date === addDays(1) ? "tomorrow" : "date";

  return (
    <Sheet label={isNew ? "Новое событие" : "Событие"} onClose={onCancel}>
      <form
        className="form"
        onSubmit={(e) => {
          e.preventDefault();
          const t = title.trim();
          if (t) onSave({ ...initial, title: t, date, time: time || undefined, duration: time ? duration || undefined : undefined, placeId: placeId || undefined, note: note.trim() });
        }}
      >
        <h1 className="form-title">{isNew ? "Новое событие" : "Событие"}</h1>
        <label className="field">
          <span className="caption">Что</span>
          <input value={title} onChange={(e) => setTitle(e.target.value)} placeholder="Например, стоматолог" maxLength={90} required autoFocus={isNew} />
        </label>
        <div className="field">
          <span className="caption">День</span>
          <div className="pill-grid three" role="radiogroup" aria-label="День">
            <button type="button" role="radio" aria-checked={mode === "today"} className={mode === "today" ? "on" : ""} onClick={() => setDate(today())}>
              Сегодня
            </button>
            <button type="button" role="radio" aria-checked={mode === "tomorrow"} className={mode === "tomorrow" ? "on" : ""} onClick={() => setDate(addDays(1))}>
              Завтра
            </button>
            <button type="button" role="radio" aria-checked={mode === "date"} className={mode === "date" ? "on" : ""} onClick={() => setDate(addDays(2))}>
              Дата
            </button>
          </div>
          {mode === "date" && <input className="date-input" type="date" value={date} onChange={(e) => setDate(e.target.value || today())} aria-label="Дата события" />}
        </div>
        <div className="field-row">
          <label className="field">
            <span className="caption">Время</span>
            <input type="time" value={time} onChange={(e) => setTime(e.target.value)} />
          </label>
          <div className="field">
            <span className="caption">Сколько</span>
            <div className="pill-grid four" role="radiogroup" aria-label="Длительность">
              {DUR.map((d) => (
                <button type="button" key={d.v} role="radio" aria-checked={d.v === duration} className={d.v === duration ? "on" : ""} onClick={() => setDuration(d.v)} disabled={!time}>
                  {d.label}
                </button>
              ))}
            </div>
          </div>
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
            {isNew ? "ДОБАВИТЬ" : "СОХРАНИТЬ"}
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
                if (confirm(`Удалить событие «${initial.title}»?`)) onDelete(initial);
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
