import type { PlaceType } from "../types";

/**
 * Метка-капля по эскизу Степана: тёмно-синяя капля, белый контурный значок внутри,
 * розовое сердечко сверху справа. У выбранной метки вокруг головы белое кольцо из двух дуг.
 * Значки контурные, 24×24, линия 2, скруглённые концы.
 */
export const GLYPH: Record<PlaceType, string> = {
  home: "M4.5 11 12 4.5l7.5 6.5M6.5 9.5V19.5h11V9.5M10 19.5v-5h4v5",
  work: "M4 8h16v11H4zM9 8V5h6v3M4 13h16",
  mission: "M12 21s-6.5-6.2-6.5-11a6.5 6.5 0 0 1 13 0c0 4.8-6.5 11-6.5 11zM12 8.5v3",
  grocery: "M4 10h16l-2 9H6zM8 10l4-6 4 6",
  cafe: "M5 9h11v5a5 5 0 0 1-5 5h-1a5 5 0 0 1-5-5zM16 10.5h1.5a2.5 2.5 0 0 1 0 5H16M8.5 3.5V6M12 3.5V6",
  cooking: "M4 11h16M5.5 11v5a4 4 0 0 0 4 4h5a4 4 0 0 0 4-4v-5M9.5 8c0-1.5 1-2 1-3.5M14 8c0-1.5 1-2 1-3.5",
  health: "M9.5 4h5v5.5H20v5h-5.5V20h-5v-5.5H4v-5h5.5z",
  gym: "M7 7v10M4 9.5v5M17 7v10M20 9.5v5M7 12h10",
  gift: "M4 9h16v4H4zM5.5 13v7h13v-7M12 9v11M12 9C10.5 5 6 5 7 8c.4 1 2.5 1 5 1zm0 0c1.5-4 6-4 5-1-.4 1-2.5 1-5 1z",
  wish: "M12 19.5c-7-4.5-8.5-9-6-11.5 2-2 4.6-1.3 6 1 1.4-2.3 4-3 6-1 2.5 2.5 1 7-6 11.5z",
  money: "M9 20V4h4.5a4 4 0 0 1 0 8H7M7 16h8",
  study: "M4 5.5c3-1 5.5-.7 8 1 2.5-1.7 5-2 8-1V19c-3-1-5.5-.7-8 1-2.5-1.7-5-2-8-1zM12 6.5V20",
  social:
    "M9 11a3 3 0 1 0 0-6 3 3 0 0 0 0 6zM3.5 19c.5-3.5 2.6-5 5.5-5s5 1.5 5.5 5M16 11a2.5 2.5 0 1 0 0-5M17.5 14c1.8.4 2.8 1.8 3 4.5",
};

/** Голова капли в координатах viewBox 0 0 40 50. Остриё в (20, 48). */
export const HEAD = { x: 20, y: 18, r: 14 };

const DROP = "M20 48C14.5 40 6 31.5 6 18a14 14 0 0 1 28 0c0 13.5-8.5 22-14 30z";
const HEART = "M31 13.2c-4.2-2.7-5.1-5.4-3.6-6.9 1.2-1.2 2.8-.8 3.6.6.8-1.4 2.4-1.8 3.6-.6 1.5 1.5.6 4.2-3.6 6.9z";

/**
 * Метка дома по рисунку Степана (design/icons/v2): квадрат-выноска с хвостом,
 * бирюзовая без задания, розовая с заданием. viewBox 0 0 100 114.6, остриё внизу по центру.
 */
export const HOME_BOX = { w: 100, h: 114.6, cx: 50, cy: 49 };
const HOME_BODY =
  "M24 2.3H76A21.7 21.7 0 0 1 97.7 24V78A17.7 17.7 0 0 1 80 95.7H65.55L50 111.25L34.45 95.7H20A17.7 17.7 0 0 1 2.3 78V24A21.7 21.7 0 0 1 24 2.3z";
const HOME_HOUSE = "M50 15.8L82.8 42.7V83.2H62.7V60.2H37.3V83.2H17.2V42.7z";

export function homeSvg(hasTask: boolean): string {
  const { cx, cy } = HOME_BOX;
  return `<svg class="pin-svg" viewBox="0 0 100 114.6" aria-hidden="true">
  <circle class="pin-ring-shadow" cx="${cx}" cy="${cy}" r="64"/>
  <circle class="pin-ring" cx="${cx}" cy="${cy}" r="64"/>
  <path d="${HOME_BODY}" fill="${hasTask ? "var(--home-task)" : "var(--home-idle)"}" stroke="var(--home-ink)" stroke-width="4.6" stroke-linejoin="round"/>
  <path d="${HOME_HOUSE}" fill="var(--home-ink)"/>
</svg>`;
}

/** Капля-заглушка: пока без значка, только белая точка. Значки придут с рисунками Степана. */
export function pinSvg(type: PlaceType): string {
  void type;
  return `<svg class="pin-svg" viewBox="0 0 40 50" aria-hidden="true">
  <circle class="pin-ring-shadow" cx="${HEAD.x}" cy="${HEAD.y}" r="19.5"/>
  <circle class="pin-ring" cx="${HEAD.x}" cy="${HEAD.y}" r="19.5"/>
  <path d="${DROP}" fill="var(--pin-body)"/>
  <circle cx="${HEAD.x}" cy="${HEAD.y}" r="4.2" fill="#fff"/>
  <path d="${HEART}" fill="var(--pin-heart)" stroke="#fff" stroke-width="1.3" stroke-linejoin="round"/>
</svg>`;
}
