import type { Sphere } from "../game";
import { STATES, type ProductivityState } from "../productivity";

const STAR = "M12 2.5l2.9 6.1 6.6.8-4.9 4.6 1.3 6.6L12 17.3l-5.9 3.3 1.3-6.6-4.9-4.6 6.6-.8z";

/** Звезда уровня миссии (жёлтая) для карточек и формы. */
export function TierStars({ n, size = 12 }: { n: number; size?: number }) {
  return (
    <span className="tier-stars" aria-hidden="true">
      {Array.from({ length: n }, (_, i) => (
        <svg key={i} width={size} height={size} viewBox="0 0 24 24">
          <path d={STAR} fill="var(--icon-yellow)" />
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
