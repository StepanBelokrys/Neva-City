import { useState, type ReactNode } from "react";
import type { PlaceType } from "../types";

export interface FilterGroup {
  id: string;
  label: string;
  types: PlaceType[] | null;
  icon: ReactNode;
}

const s = { fill: "none", stroke: "currentColor", strokeWidth: 2.2, strokeLinecap: "round", strokeLinejoin: "round" } as const;

export const FILTERS: FilterGroup[] = [
  { id: "all", label: "Все метки", types: null, icon: <path d="M12 3l7 17-7-4-7 4z" fill="currentColor" /> },
  { id: "missions", label: "Миссии", types: ["mission"], icon: <path {...s} d="M12 3.5l2.6 5.4 5.9.7-4.4 4.1 1.2 5.8L12 16.6l-5.3 2.9 1.2-5.8-4.4-4.1 5.9-.7z" /> },
  { id: "base", label: "Дом и работа", types: ["home", "work"], icon: <path {...s} d="M4 11l8-7 8 7M6.5 9.5V20h11V9.5" /> },
  { id: "shops", label: "Магазины и еда", types: ["grocery", "cafe", "cooking"], icon: <path {...s} d="M4 9h16l-2 11H6zM9 9l3-5 3 5" /> },
  { id: "health", label: "Здоровье и спорт", types: ["health", "gym"], icon: <path {...s} d="M7 8v8M4 10v4M17 8v8M20 10v4M7 12h10" /> },
  { id: "wish", label: "Желания и подарки", types: ["wish", "gift"], icon: <path {...s} d="M12 20c-7-4.5-8.5-9-6-11.5 2-2 4.6-1.3 6 1 1.4-2.3 4-3 6-1 2.5 2.5 1 7-6 11.5z" /> },
  { id: "other", label: "Финансы, учёба, общение", types: ["money", "study", "social"], icon: <path {...s} d="M5 12h.01M12 12h.01M19 12h.01" strokeWidth={3.4} /> },
];

interface Props {
  active: string;
  onChange: (id: string) => void;
}

/**
 * Фильтр меток одной кнопкой: показывает значок выбранной группы,
 * по нажатию раскрывается вертикальная полоса всех групп, выбор сворачивает её.
 */
export default function MapFilters({ active, onChange }: Props) {
  const [open, setOpen] = useState(false);
  const cur = FILTERS.find((f) => f.id === active) ?? FILTERS[0];
  if (!open) {
    return (
      <div className="filters">
        <button
          className={`filter${active !== "all" ? " on" : ""}`}
          aria-label={`Фильтр меток: ${cur.label}`}
          title={cur.label}
          aria-expanded={false}
          onClick={() => setOpen(true)}
        >
          <svg width="22" height="22" viewBox="0 0 24 24" aria-hidden="true">
            {cur.icon}
          </svg>
        </button>
      </div>
    );
  }
  return (
    <div className="filters" role="toolbar" aria-label="Фильтр меток">
      {FILTERS.map((f) => (
        <button
          key={f.id}
          className="filter"
          aria-label={f.label}
          title={f.label}
          aria-pressed={active === f.id}
          onClick={() => {
            onChange(f.id);
            setOpen(false);
          }}
        >
          <svg width="22" height="22" viewBox="0 0 24 24" aria-hidden="true">
            {f.icon}
          </svg>
        </button>
      ))}
    </div>
  );
}
