import type { ReactNode } from "react";
import { PLACE_TYPES, type PlaceType } from "../types";

export interface FilterGroup {
  id: string;
  label: string;
  types: PlaceType[] | null;
  icon: ReactNode;
}

const s = { fill: "none", stroke: "currentColor", strokeWidth: 2.2, strokeLinecap: "round", strokeLinejoin: "round" } as const;

export const FILTERS: FilterGroup[] = [
  { id: "all", label: "Все метки", types: null, icon: <path d="M12 3l7 17-7-4-7 4z" fill="currentColor" /> },
  { id: "home", label: "Дом", types: ["home"], icon: <path {...s} d="M4 11l8-7 8 7M6.5 9.5V20h11V9.5" /> },
  {
    id: "pins",
    label: "Метки",
    types: PLACE_TYPES.filter((t) => t !== "home"),
    icon: <path {...s} d="M12 21s-6.5-6.2-6.5-11a6.5 6.5 0 0 1 13 0c0 4.8-6.5 11-6.5 11z" />,
  },
];

interface Props {
  active: string;
  onChange: (id: string) => void;
}

/** Вертикальная полоса фильтров слева, как в меню карты игры. */
export default function MapFilters({ active, onChange }: Props) {
  return (
    <div className="filters" role="toolbar" aria-label="Фильтр меток">
      {FILTERS.map((f) => (
        <button
          key={f.id}
          className="filter"
          aria-label={f.label}
          title={f.label}
          aria-pressed={active === f.id}
          onClick={() => onChange(f.id)}
        >
          <svg width="22" height="22" viewBox="0 0 24 24" aria-hidden="true">
            {f.icon}
          </svg>
        </button>
      ))}
    </div>
  );
}
