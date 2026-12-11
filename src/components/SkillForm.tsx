import { useState } from "react";
import { GLYPHS, type CustomSkill, type Glyph } from "../types";
import Sheet from "./Sheet";
import { SkillGlyph } from "./ui";

const SPHERES: { id: CustomSkill["sphere"]; label: string }[] = [
  { id: "work", label: "Работа" },
  { id: "home", label: "Дом" },
  { id: "love", label: "Отношения" },
  { id: "health", label: "Здоровье" },
  { id: "money", label: "Деньги" },
];

interface Props {
  initial: CustomSkill;
  isNew: boolean;
  /** Сколько миссий и ежедневок на этом навыке: удалить можно только пустой. */
  usedBy: number;
  onSave: (s: CustomSkill) => void;
  onCancel: () => void;
  onDelete: (s: CustomSkill) => void;
}

/** Шторка своего навыка: название, значок, сфера улик. */
export default function SkillForm({ initial, isNew, usedBy, onSave, onCancel, onDelete }: Props) {
  const [name, setName] = useState(initial.name);
  const [glyph, setGlyph] = useState<Glyph>(initial.glyph);
  const [sphere, setSphere] = useState(initial.sphere);

  function submit(e: React.FormEvent) {
    e.preventDefault();
    const n = name.trim();
    if (n) onSave({ ...initial, name: n, glyph, sphere });
  }

  return (
    <Sheet label={isNew ? "Новый навык" : "Навык"} onClose={onCancel}>
      <form onSubmit={submit} className="form">
        <h1 className="form-title">{isNew ? "Новый навык" : "Навык"}</h1>
        <label className="field">
          <span className="caption">Название</span>
          <input value={name} onChange={(e) => setName(e.target.value)} placeholder="Например, английский или гитара" maxLength={24} required autoFocus={isNew} />
        </label>

        <div className="field">
          <span className="caption">Значок</span>
          <div className="pill-grid six" role="radiogroup" aria-label="Значок">
            {GLYPHS.map((g) => (
              <button type="button" key={g} role="radio" aria-checked={g === glyph} aria-label={g} className={g === glyph ? "on" : ""} onClick={() => setGlyph(g)}>
                <SkillGlyph glyph={g} size={20} />
              </button>
            ))}
          </div>
        </div>

        <div className="field">
          <span className="caption">Сфера улик</span>
          <div className="pill-grid three" role="radiogroup" aria-label="Сфера улик">
            {SPHERES.map((s) => (
              <button type="button" key={s.id} role="radio" aria-checked={s.id === sphere} className={s.id === sphere ? "on" : ""} onClick={() => setSphere(s.id)}>
                {s.label}
              </button>
            ))}
          </div>
          <span className="field-hint">Куда попадёт улика, если просрочишь миссию этого навыка.</span>
        </div>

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
                if (usedBy > 0) alert(`На навыке ${usedBy} миссий и ежедневок. Сначала переведи их на другой навык.`);
                else if (confirm(`Удалить навык «${initial.name}»?`)) onDelete(initial);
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
