/**
 * Состояния продуктивности по рейтингу 0–100 (названия черновые).
 * Цвета — тона иконок-лиц, для текста на карте и в меню.
 */
export interface ProductivityState {
  min: number;
  name: string;
  color: string;
}

export const STATES: ProductivityState[] = [
  { min: 80, name: "Продуктивный 2", color: "#fddb8b" },
  { min: 60, name: "Продуктивный 1", color: "#feb885" },
  { min: 40, name: "Средний", color: "#d6a3f5" },
  { min: 20, name: "Прокрастинатор 1", color: "#c9c0e6" },
  { min: 0, name: "Прокрастинатор 2", color: "#a9b8ca" },
];

export function stateFor(rating: number): ProductivityState {
  return STATES.find((s) => rating >= s.min) ?? STATES[STATES.length - 1];
}
