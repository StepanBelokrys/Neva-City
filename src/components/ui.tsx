import type { Sphere } from "../game";
import { skillInfo } from "../skills";
import type { Glyph, Skill } from "../types";
import { STATES, type ProductivityState } from "../productivity";

const STAR = "M12 2.5l2.9 6.1 6.6.8-4.9 4.6 1.3 6.6L12 17.3l-5.9 3.3 1.3-6.6-4.9-4.6 6.6-.8z";

/** Звёзды уровня миссии; цвет берётся из CSS (серые в списке, жёлтые в форме). */
export function TierStars({ n, size = 12 }: { n: number; size?: number }) {
  return (
    <span className="tier-stars" aria-hidden="true">
      {Array.from({ length: n }, (_, i) => (
        <svg key={i} width={size} height={size} viewBox="0 0 24 24">
          <path d={STAR} fill="currentColor" />
        </svg>
      ))}
    </span>
  );
}

/**
 * Шесть звёзд розыска, как в игре: набираются справа налево,
 * горящие белые с тёмной обводкой, пустые приглушённые.
 */
export function WantedStars({ wanted, size, className }: { wanted: number; size: number; className?: string }) {
  return (
    <span className={className} role="img" aria-label={`Розыск: ${wanted} из 6`}>
      {[0, 1, 2, 3, 4, 5].map((i) => {
        const on = i >= 6 - wanted;
        return (
          <svg key={i} width={size} height={size} viewBox="0 0 24 24" aria-hidden="true">
            <path
              d={STAR}
              fill={on ? "#ffffff" : "#4a5470"}
              fillOpacity={on ? 1 : 0.55}
              stroke={on ? "#15161a" : "none"}
              strokeWidth="1.3"
              strokeLinejoin="round"
            />
          </svg>
        );
      })}
    </span>
  );
}

/** Значок сферы улики: белый контур на бордовом круге. */
export function SphereGlyph({ sphere, size = 17 }: { sphere: Sphere; size?: number }) {
  const common = {
    width: size,
    height: size,
    viewBox: "0 0 24 24",
    fill: "none",
    stroke: "#ffffff",
    strokeWidth: 2,
    strokeLinecap: "round" as const,
    strokeLinejoin: "round" as const,
    "aria-hidden": true,
  };
  switch (sphere) {
    case "work":
      return (
        <svg {...common}>
          <rect x="3.5" y="7.5" width="17" height="12" rx="2" />
          <path d="M9 7.5V5.5A1.5 1.5 0 0 1 10.5 4h3A1.5 1.5 0 0 1 15 5.5v2M3.5 12.5h17" />
        </svg>
      );
    case "love":
      return (
        <svg {...common}>
          <path d="M12 20s-7.5-4.4-7.5-10A4.2 4.2 0 0 1 12 7.4 4.2 4.2 0 0 1 19.5 10c0 5.6-7.5 10-7.5 10z" />
        </svg>
      );
    case "health":
      return (
        <svg {...common}>
          <path d="M3 12h4l2-5 4 10 2-5h6" />
        </svg>
      );
    case "money":
      return (
        <svg {...common}>
          <path d="M8 20V4h5.5a4 4 0 0 1 0 8H6M6 16h8" />
        </svg>
      );
    default:
      return (
        <svg {...common}>
          <path d="M4 11.5L12 5l8 6.5M6.5 9.5V19h11V9.5M10 19v-5h4v5" />
        </svg>
      );
  }
}

const faces = import.meta.glob("../../design/faces/*.svg", {
  eager: true,
  query: "?url",
  import: "default",
}) as Record<string, string>;

/** Иконка-лицо состояния: state-1 лучшее, state-5 худшее. */
export function faceUrl(state: ProductivityState): string {
  const i = STATES.indexOf(state) + 1;
  return faces[`../../design/faces/state-${i}.svg`];
}

/** Галочка в круглой кнопке выполнения. */
export function CheckIcon() {
  return (
    <svg width="20" height="20" viewBox="0 0 24 24" aria-hidden="true">
      <path d="M5 12.5l4.5 4.5L19 7.5" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

/** «улика / улики / улик» для числа. */
export function plural(n: number, one: string, few: string, many: string): string {
  const a = n % 10;
  const b = n % 100;
  if (a === 1 && b !== 11) return one;
  if (a >= 2 && a <= 4 && (b < 12 || b > 14)) return few;
  return many;
}

export const GLYPH_PATHS: Record<Glyph, string> = {
  health: "M3 12h4l2-5 4 10 2-5h6",
  career: "M3.5 9.5a2 2 0 0 1 2-2h13a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2h-13a2 2 0 0 1-2-2zM9 7.5V5.5A1.5 1.5 0 0 1 10.5 4h3A1.5 1.5 0 0 1 15 5.5v2M3.5 12.5h17",
  home: "M4 11.5L12 5l8 6.5M6.5 9.5V19h11V9.5M10 19v-5h4v5",
  money: "M8 20V4h5.5a4 4 0 0 1 0 8H6M6 16h8",
  cook: "M4 11h16M5 11v3a5 5 0 0 0 5 5h4a5 5 0 0 0 5-5v-3M9.5 8c0-1.2 1-1.6 1-3M14 8c0-1.2 1-1.6 1-3",
  social: "M5 5.5h14v9.5H10.5L6.5 18.5V15H5z",
  book: "M4 5.5c2.5-1 5.5-1 8 .8 2.5-1.8 5.5-1.8 8-.8v13c-2.5-1-5.5-1-8 .8-2.5-1.8-5.5-1.8-8-.8zM12 6.3v13",
  dumbbell: "M7 8v8M4 10v4M17 8v8M20 10v4M7 12h10",
  music: "M9 18V6l10-2v12M9 18a2.5 2.5 0 1 1-5 0 2.5 2.5 0 0 1 5 0zM19 16a2.5 2.5 0 1 1-5 0 2.5 2.5 0 0 1 5 0z",
  code: "M8.5 7L3.5 12l5 5M15.5 7l5 5-5 5M13.5 5l-3 14",
  brush: "M14.5 4.5l5 5-8 8-5-5zM6.5 12.5c-2 .5-3 2-3 4.5 2 0 4-1 4.5-3",
  plane: "M3 13l18-8-6 15-3-6zM12 14l9-9",
};

/** Серый контурный значок навыка для строк списка. */
export function SkillGlyph({ skill, glyph, size = 20 }: { skill?: Skill; glyph?: Glyph; size?: number }) {
  const g = glyph ?? skillInfo(skill ?? "home").glyph;
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d={GLYPH_PATHS[g]} />
    </svg>
  );
}

/** Главная круглая кнопка «+»: подпись не нужна, смысл в aria-label. */
export function Fab({ label, onClick }: { label: string; onClick: () => void }) {
  return (
    <button className="fab" aria-label={label} title={label} onClick={onClick}>
      <svg width="26" height="26" viewBox="0 0 24 24" aria-hidden="true">
        <path d="M12 5v14M5 12h14" stroke="#ffffff" strokeWidth="2.6" strokeLinecap="round" />
      </svg>
    </button>
  );
}

/** Подвкладки простым текстом, без плашки: активная белая. */
export function TextTabs<T extends string>({
  tabs,
  value,
  onChange,
  label,
}: {
  tabs: { id: T; label: string; count?: number; hot?: boolean }[];
  value: T;
  onChange: (id: T) => void;
  label: string;
}) {
  return (
    <div className="texttabs" role="tablist" aria-label={label}>
      {tabs.map((t) => (
        <button key={t.id} role="tab" aria-selected={value === t.id} onClick={() => onChange(t.id)}>
          {t.label}
          {!!t.count && <span className={t.hot ? "hot" : ""}>{t.count}</span>}
        </button>
      ))}
    </div>
  );
}
