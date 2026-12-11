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


export interface Place {
  id: string;
  type: PlaceType;
  name: string;
  lat: number;
  lon: number;
  note: string;
}

/** Навыки, которые качают миссии. */
export const SKILLS = ["health", "career", "home", "money", "cook", "social"] as const;
export type Skill = (typeof SKILLS)[number];

export const SKILL_LABELS: Record<Skill, string> = {
  health: "Здоровье",
  career: "Карьера",
  home: "Дом",
  money: "Финансы",
  cook: "Готовка",
  social: "Общение",
};

/** Иконка навыка, когда у миссии нет метки. */
export const SKILL_ICONS: Record<Skill, PlaceType> = {
  health: "health",
  career: "work",
  home: "home",
  money: "money",
  cook: "cooking",
  social: "social",
};

export type Stars = 1 | 2 | 3 | 4;

/** Уровни миссий по звёздам; индекс 0 не используется. */
export const TIER_LABELS = ["", "Мелкое дело", "Задание", "Миссия", "Сюжетная"] as const;

export interface Mission {
  id: string;
  title: string;
  stars: Stars;
  skill: Skill;
  /** Срок, "YYYY-MM-DD". Без срока миссия не просрочивается. */
  deadline?: string;
  placeId?: string;
  note: string;
  done: boolean;
  /** День выполнения, "YYYY-MM-DD". */
  doneAt?: string;
  /** Время выполнения для сортировки журнала. */
  doneTs?: number;
  createdAt: string;
}

export interface Settings {
  /** Больничный или отпуск: штрафы и розыск заморожены. */
  vacation: boolean;
}

/** Частота ежедневки. Дни недели: 0 = понедельник … 6 = воскресенье. */
export type HabitFreq = { type: "daily" } | { type: "days"; days: number[] } | { type: "weekly"; times: number };

export interface Habit {
  id: string;
  title: string;
  skill: Skill;
  /** Полезная: отмечаешь, когда сделал. Вредная: отмечаешь, когда сорвался. */
  kind: "good" | "bad";
  freq: HabitFreq;
  /** Дни "YYYY-MM-DD": для полезной — выполнено, для вредной — срыв. */
  log: string[];
  createdAt: string;
}
