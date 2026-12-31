import { useState } from "react";
import PlaceGlyph from "./PlaceGlyph";
import { hasBubble } from "../map/pin";
import { PICKABLE_TYPES, PLACE_LABELS, type Place, type PlaceType } from "../types";
import Sheet from "./Sheet";

interface Props {
  initial: Place;
  isNew: boolean;
  onSave: (p: Place) => void;
  onCancel: () => void;
}

export default function PlaceForm({ initial, isNew, onSave, onCancel }: Props) {
  const [type, setType] = useState<PlaceType>(initial.type);
  const [name, setName] = useState(initial.name);
  const [note, setNote] = useState(initial.note);
  const [hasTask, setHasTask] = useState(!!initial.hasTask);

  function submit(e: React.FormEvent) {
    e.preventDefault();
    onSave({ ...initial, type, name: name.trim() || PLACE_LABELS[type], note: note.trim(), hasTask: hasBubble(type) ? hasTask : undefined });
  }

  return (
    <Sheet label={isNew ? "Новая метка" : "Изменить метку"} onClose={onCancel}>
      <form onSubmit={submit} className="form">
        <h1 className="form-title">{isNew ? "Новая метка" : "Метка"}</h1>
        <label className="field">
          <span className="caption">Название</span>
          <input value={name} onChange={(e) => setName(e.target.value)} placeholder={PLACE_LABELS[type]} maxLength={80} />
        </label>
        <div className="field">
          <span className="caption">Тип</span>
          <div className="type-grid" role="radiogroup" aria-label="Тип метки">
            {PICKABLE_TYPES.map((t) => (
              <button
                type="button"
                key={t}
                role="radio"
                aria-checked={t === type}
                aria-label={PLACE_LABELS[t]}
                className={t === type ? "on" : ""}
                onClick={() => setType(t)}
              >
                <PlaceGlyph type={t} size={22} />
                <span>{PLACE_LABELS[t]}</span>
              </button>
            ))}
          </div>
        </div>
        {hasBubble(type) && (
          <label className="check">
            <input type="checkbox" checked={hasTask} onChange={(e) => setHasTask(e.target.checked)} />
            <span>Есть задание (метка розовая)</span>
          </label>
        )}
        <label className="field">
          <span className="caption">Заметка</span>
          <textarea value={note} onChange={(e) => setNote(e.target.value)} rows={2} maxLength={500} />
        </label>
        <div className="btn-grid">
          <button type="submit" className="btn btn-accent">
            СОХРАНИТЬ
          </button>
          <button type="button" className="btn btn-ghost" onClick={onCancel}>
            ОТМЕНА
          </button>
        </div>
      </form>
    </Sheet>
  );
}
