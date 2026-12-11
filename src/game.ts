import { HABIT_XP, habitState } from "./habits";
import { SKILLS, type Habit, type Mission, type Skill, type Stars } from "./types";

/**
 * Игровые формулы Нева Сити (перенесены из reference/prototype.html).
 * Всё считается из списка миссий на лету, отдельно ничего не хранится.
 */

// ---------- Даты ----------

const MON = ["янв", "фев", "мар", "апр", "мая", "июн", "июл", "авг", "сен", "окт", "ноя", "дек"];

export function ymd(d: Date): string {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}
export const today = () => ymd(new Date());
/** Номер дня, чтобы считать разницу в днях без часовых поясов. */
export function dayNum(s: string): number {
  const [a, b, c] = s.split("-").map(Number);
  return Math.round(new Date(a, b - 1, c).getTime() / 864e5);
}
export function addDays(n: number, from = new Date()): string {
  const d = new Date(from);
  d.setDate(d.getDate() + n);
  return ymd(d);
}
export function fmtDay(s: string): string {
  const p = s.split("-");
  return p.length === 3 ? `${+p[2]} ${MON[+p[1] - 1]}` : "";
}

// ---------- Награды ----------

/** Прибавка к рейтингу за выполнение по звёздам. */
export const GAIN = [0, 1, 2, 4, 8] as const;
/** XP навыку за выполнение по звёздам. */
export const XP = [0, 10, 25, 50, 120] as const;

export const starsOf = (m: Mission): Stars => Math.max(1, Math.min(4, Number(m.stars) || 1)) as Stars;
export const isLate = (m: Mission) => !!(m.deadline && m.doneAt && m.doneAt > m.deadline);
export const isOverdue = (m: Mission, t = today()) => !m.done && !!m.deadline && m.deadline < t;

/** Сколько XP даст (или дала) миссия: половина при опоздании. */
export function xpFor(m: Mission, t = today()): number {
  const x = XP[starsOf(m)];
  const late = m.done ? isLate(m) : isOverdue(m, t);
  return late ? Math.ceil(x / 2) : x;
}

/** Уровень навыка: первый порог 100 XP, каждый следующий в 1,25 раза больше. */
export function levelFor(xp: number): { level: number; into: number; need: number } {
  let level = 1;
  let need = 100;
  let x = xp;
  while (x >= need) {
    x -= need;
    level++;
    need = Math.round(need * 1.25);
  }
  return { level, into: x, need };
}

// ---------- Улики ----------

export type Sphere = "work" | "home" | "love" | "health" | "money";

export const SPHERE_LABELS: Record<Sphere, string> = {
  work: "Работа",
  home: "Дом",
  love: "Отношения",
  health: "Здоровье",
  money: "Деньги",
};

const SPHERE_OF: Record<Skill, Sphere> = {
  career: "work",
  home: "home",
  cook: "home",
  social: "love",
  health: "health",
  money: "money",
};

/** Подписи улик: чем тебя «опознали». Выбираются по id миссии, чтобы не прыгали. */
const JOKES: Record<Sphere, string[]> = {
  work: [
    "Начальник запомнил тебя по сорванному дедлайну",
    "В рабочем чате осталось твоё «щас сделаю»",
    "Коллеги слышали, как ты обещал «до пятницы»",
  ],
  home: [
    "Соседи опознали тебя по горе посуды",
    "Пыль на полке сняла твои отпечатки",
    "Свидетель: пакет с мусором у двери третий день",
  ],
  love: [
    "Свидетели в семейном чате: три дня без ответа",
    "Тебя запомнили по «давай на неделе созвонимся»",
    "Мама видела, что ты был в сети",
  ],
  health: [
    "Кроссовки дали показания: пылятся у двери",
    "Тренер запомнил тебя в лицо, а ты его уже нет",
    "Запись к врачу существует только в твоих мыслях",
  ],
  money: [
    "Банк видел, как ты обещал отложить",
    "Квитанция лежит на столе третью неделю",
    "Подписки списали деньги, пока ты не смотрел",
  ],
};

function hash(s: string): number {
  let h = 0;
  for (let i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) | 0;
  return Math.abs(h);
}

export interface Evidence {
  /** id миссии или ежедневки, от которой улика. */
  id: string;
  source: "mission" | "habit";
  sphere: Sphere;
  joke: string;
  /** Сколько звёзд розыска даёт: 2 за миссии от 3 звёзд. */
  weight: 1 | 2;
  daysLate: number;
}

export function evidenceFor(m: Mission, t = today()): Evidence {
  const sphere = SPHERE_OF[m.skill] ?? "home";
  const list = JOKES[sphere];
  return {
    id: m.id,
    source: "mission",
    sphere,
    joke: list[hash(m.id) % list.length],
    weight: starsOf(m) >= 3 ? 2 : 1,
    daysLate: dayNum(t) - dayNum(m.deadline ?? t),
  };
}

/** Улика от сорванной серии ежедневки: одна звезда, снимается выполнением сегодня. */
export function habitEvidence(h: Habit, daysLate: number): Evidence {
  const sphere = SPHERE_OF[h.skill] ?? "home";
  const list = JOKES[sphere];
  return { id: h.id, source: "habit", sphere, joke: list[hash(h.id) % list.length], weight: 1, daysLate };
}

// ---------- Сводка ----------

export interface Summary {
  /** Рейтинг 0–100, на экран не выводится, только состояние. */
  rating: number;
  /** Звёзды розыска 0–6. */
  wanted: number;
  evidences: Evidence[];
  xpBySkill: Record<Skill, number>;
  totalXp: number;
  active: number;
  overdue: number;
  doneWeek: number;
  /** Дней подряд с хотя бы одной выполненной миссией. */
  streak: number;
}

export function summarize(missions: Mission[], habits: Habit[], vacation: boolean, t = today()): Summary {
  const tn = dayNum(t);
  let rating = 50;
  let wanted = 0;
  let active = 0;
  let overdue = 0;
  let doneWeek = 0;
  const xpBySkill = Object.fromEntries(SKILLS.map((s) => [s, 0])) as Record<Skill, number>;
  const days = new Set<string>();
  const evidences: Evidence[] = [];

  for (const m of missions) {
    const s = starsOf(m);
    if (m.done && m.doneAt) {
      const late = isLate(m);
      if (m.skill in xpBySkill) xpBySkill[m.skill] += xpFor(m, t);
      const gain = late ? Math.ceil(GAIN[s] / 2) : GAIN[s] + (m.deadline ? 1 : 0);
      const ago = tn - dayNum(m.doneAt);
      days.add(m.doneAt);
      if (ago <= 13) rating += gain;
      if (ago <= 6) doneWeek++;
    } else if (!m.done) {
      active++;
      if (isOverdue(m, t)) {
        overdue++;
        const ev = evidenceFor(m, t);
        evidences.push(ev);
        if (!vacation) {
          rating -= 2 * s + Math.min(ev.daysLate, 7);
          wanted += ev.weight;
        }
      }
    }
  }

  // Ежедневки: +5 XP навыку за отметку, по полбалла рейтинга за отметку за 14 дней (не больше +10),
  // сорванная серия — улика как у мелкого дела.
  let habitGain = 0;
  for (const h of habits) {
    if (h.kind === "good") {
      for (const d of h.log) {
        if (h.skill in xpBySkill) xpBySkill[h.skill] += HABIT_XP;
        if (tn - dayNum(d) <= 13) habitGain += 0.5;
        days.add(d);
      }
      const st = habitState(h, t);
      if (st.broken) {
        const ev = habitEvidence(h, st.daysLate);
        evidences.push(ev);
        if (!vacation) {
          rating -= 2 + Math.min(st.daysLate, 7);
          wanted += 1;
        }
      }
    }
  }
  rating += Math.min(10, Math.floor(habitGain));

  // Самые старые улики первыми: их снимать в первую очередь.
  evidences.sort((a, b) => b.daysLate - a.daysLate);

  let streak = 0;
  const d = new Date();
  if (!days.has(t)) d.setDate(d.getDate() - 1);
  while (days.has(ymd(d))) {
    streak++;
    d.setDate(d.getDate() - 1);
  }

  return {
    rating: Math.max(5, Math.min(100, rating)),
    wanted: Math.min(6, wanted),
    evidences,
    xpBySkill,
    totalXp: Object.values(xpBySkill).reduce((a, b) => a + b, 0),
    active,
    overdue,
    doneWeek,
    streak,
  };
}

/** Подпись срока для карточки. */
export function deadlineLabel(m: Mission, t = today()): { text: string; tone: "" | "soon" | "over" } {
  if (m.done) return { text: m.doneAt ? `Пройдено ${fmtDay(m.doneAt)}` : "Пройдено", tone: "" };
  if (!m.deadline) return { text: "", tone: "" };
  const diff = dayNum(m.deadline) - dayNum(t);
  if (diff < 0) return { text: `Просрочено на ${-diff} дн.`, tone: "over" };
  if (diff === 0) return { text: "Сегодня", tone: "soon" };
  if (diff === 1) return { text: "Завтра", tone: "soon" };
  return { text: `До ${fmtDay(m.deadline)}`, tone: "" };
}

/** Порядок в списке «В работе»: просроченные и ближайшие сверху, без срока в конце. */
export function byDeadline(a: Mission, b: Mission): number {
  const da = a.deadline ?? "9999";
  const db = b.deadline ?? "9999";
  if (da !== db) return da < db ? -1 : 1;
  return starsOf(b) - starsOf(a);
}
