export const PLACE_TYPES = [
  "home",
  "work",
  "mission",
  "grocery",
  "cafe",
  "cooking",
  "health",
  "gym",
  "gift",
  "wish",
  "money",
  "study",
  "social",
  "clothes",
  "bar",
] as const;

export type PlaceType = (typeof PLACE_TYPES)[number];

/**
 * Что можно выбрать при постановке метки: типы, для которых Степан нарисовал иконку,
 * и капля-заглушка. Остальные типы остаются только для старых меток и рисуются каплей.
 */
export const PICKABLE_TYPES: PlaceType[] = ["home", "grocery", "cafe", "bar", "clothes", "mission"];

export const PLACE_LABELS: Record<PlaceType, string> = {
  home: "Дом",
  work: "Работа",
  mission: "Метка",
  grocery: "Магазин",
  cafe: "Еда",
  cooking: "Готовка",
  health: "Здоровье",
  gym: "Спорт",
  gift: "Подарок",
  wish: "Хочу сюда",
  money: "Финансы",
  study: "Учёба",
  social: "Общение",
  clothes: "Одежда",
  bar: "Бар",
};


export interface Place {
  id: string;
  type: PlaceType;
  name: string;
  lat: number;
  lon: number;
  note: string;
  /** Когда поставлена: свежие метки помечены «НОВАЯ». */
  createdAt?: number;
  /** Временно, пока нет миссий: у дома есть задание, метка розовая. */
  hasTask?: boolean;
}
