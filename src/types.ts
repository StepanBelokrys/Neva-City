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
] as const;

export type PlaceType = (typeof PLACE_TYPES)[number];

export const PLACE_LABELS: Record<PlaceType, string> = {
  home: "Дом",
  work: "Работа",
  mission: "Миссия",
  grocery: "Продукты",
  cafe: "Кафе",
  cooking: "Готовка",
  health: "Здоровье",
  gym: "Спорт",
  gift: "Подарок",
  wish: "Хочу сюда",
  money: "Финансы",
  study: "Учёба",
  social: "Общение",
};

/** Типы, у которых здание под меткой подсвечивается map-building-key. */
export const KEY_BUILDING_TYPES: PlaceType[] = ["home", "work", "mission"];

export interface Place {
  id: string;
  type: PlaceType;
  name: string;
  lat: number;
  lon: number;
  note: string;
}
