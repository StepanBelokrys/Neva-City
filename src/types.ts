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
export type BuiltinSkill = (typeof SKILLS)[number];
/** id навыка: один из встроенных или свой (`s-…`). Подписи и значки — через `src/skills.ts`. */
export type Skill = string;

export const SKILL_LABELS: Record<BuiltinSkill, string> = {
  health: "Здоровье",
  career: "Карьера",
  home: "Дом",
  money: "Финансы",
  cook: "Готовка",
  social: "Общение",
};

/** Иконка навыка, когда у миссии нет метки. */
export const SKILL_ICONS: Record<BuiltinSkill, PlaceType> = {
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
  /** Время в день срока, "HH:MM": тогда миссия стоит на ленте дня. */
  time?: string;
  /** День выполнения, "YYYY-MM-DD". */
  doneAt?: string;
  /** Время выполнения для сортировки журнала. */
  doneTs?: number;
  createdAt: string;
}

export interface Settings {
  /** Больничный или отпуск: штрафы и розыск заморожены. */
  vacation: boolean;
  /** День, когда последний раз показан утренний брифинг. */
  briefingDay?: string;
  /** День, когда закрыта смена (вечерний итог). */
  shiftDay?: string;
  /** Три главные миссии дня из брифинга. */
  focus?: { day: string; ids: string[] };
}

/** Событие календаря: встреча, запись, поезд. Без XP и улик, просто стоит на ленте дня. */
export interface CalEvent {
  id: string;
  title: string;
  date: string;
  /** "HH:MM"; без времени — на весь день. */
  time?: string;
  /** Минуты. */
  duration?: number;
  placeId?: string;
  note: string;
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

/** Значки навыков: встроенные плюс набор для своих. */
export const GLYPHS = ["health", "career", "home", "money", "cook", "social", "book", "dumbbell", "music", "code", "brush", "plane"] as const;
export type Glyph = (typeof GLYPHS)[number];

/** Свой навык, который завёл пользователь. */
export interface CustomSkill {
  id: string;
  name: string;
  glyph: Glyph;
  /** В какую сферу идут улики за просрочку. */
  sphere: "work" | "home" | "love" | "health" | "money";
}

// ---------- Убежище ----------

export interface Recipe {
  id: string;
  title: string;
  servings?: number;
  minutes?: number;
  /** По строке на ингредиент. */
  ingredients: string[];
  steps: string;
  /** Дни, когда готовил. */
  cooked: string[];
  createdAt: string;
}

export interface ShopItem {
  id: string;
  text: string;
  done: boolean;
  recipeId?: string;
}

export interface Wish {
  id: string;
  title: string;
  kind: "wish" | "gift";
  /** Для кого подарок. */
  forWhom?: string;
  price?: number;
  link?: string;
  done: boolean;
}

/** Своя награда из магазина: покупается за накопленный XP. */
export interface Reward {
  id: string;
  title: string;
  cost: number;
}

export interface Purchase {
  id: string;
  rewardId: string;
  title: string;
  cost: number;
  day: string;
}
