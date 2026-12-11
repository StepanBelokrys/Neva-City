import { addDays, dayNum, today } from "./game";
import type { Habit } from "./types";

/**
 * Ежедневки: серии, заморозка и сорванные серии.
 * Заморозка как у Duolingo, но без покупки: один пропуск в 7 дней серию не рвёт.
 */

/** XP навыку за отметку полезной ежедневки. */
export const HABIT_XP = 5;

const weekday = (d: string) => {
  const [a, b, c] = d.split("-").map(Number);
  return (new Date(a, b - 1, c).getDay() + 6) % 7; // 0 = пн
};
const shift = (d: string, n: number) => {
  const [a, b, c] = d.split("-").map(Number);
  return addDays(n, new Date(a, b - 1, c));
};
/** Понедельник недели, в которую попадает день. */
export const weekStart = (d: string) => shift(d, -weekday(d));

export function isScheduled(h: Habit, d: string): boolean {
  if (h.freq.type === "days") return h.freq.days.includes(weekday(d));
  return true;
}

export const doneOn = (h: Habit, d: string) => h.log.includes(d);

/** Сколько раз отмечена на этой неделе (для «N раз в неделю»). */
export function weekCount(h: Habit, d = today()): number {
  const ws = weekStart(d);
  return h.log.filter((x) => x >= ws && x <= d).length;
}

/** Нужно ли сделать сегодня: запланирована и ещё не сделана (для недельных — пока не набрано N). */
export function dueToday(h: Habit, t = today()): boolean {
  if (h.kind === "bad") return false;
  if (h.freq.type === "weekly") return weekCount(h, t) < h.freq.times;
  return isScheduled(h, t) && !doneOn(h, t);
}

/** Запланированные дни до сегодняшнего (новые первыми), начиная с дня создания. */
function pastScheduled(h: Habit, t: string, limit = 400): string[] {
  const out: string[] = [];
  for (let i = 1; i <= limit; i++) {
    const d = shift(t, -i);
    if (d < h.createdAt) break;
    if (isScheduled(h, d)) out.push(d);
  }
  return out;
}

export interface HabitState {
  /** Серия: дни (недели для «N раз в неделю», чистые дни для вредной). */
  streak: number;
  unit: "дн." | "нед.";
  /** Последний пропуск закрыт заморозкой. */
  frozen: boolean;
  /** Серия сорвана: последний запланированный день пропущен без заморозки, сегодня ещё не сделано. */
  broken: boolean;
  /** Дней с момента срыва (для улики). */
  daysLate: number;
}

export function habitState(h: Habit, t = today()): HabitState {
  if (h.kind === "bad") {
    const slips = h.log.filter((d) => d <= t).sort();
    const from = slips.length ? slips[slips.length - 1] : shift(h.createdAt, -1);
    return { streak: Math.max(0, dayNum(t) - dayNum(from)), unit: "дн.", frozen: false, broken: false, daysLate: 0 };
  }

  if (h.freq.type === "weekly") {
    const need = h.freq.times;
    const cur = weekStart(t);
    const metThis = weekCount(h, t) >= need;
    let streak = metThis ? 1 : 0;
    let ws = shift(cur, -7);
    while (ws >= weekStart(h.createdAt)) {
      const n = h.log.filter((x) => x >= ws && x < shift(ws, 7)).length;
      if (n < need) break;
      streak++;
      ws = shift(ws, -7);
    }
    const prev = shift(cur, -7);
    const prevN = h.log.filter((x) => x >= prev && x < cur).length;
    const broken = h.createdAt <= prev && prevN < need && weekCount(h, t) === 0;
    return { streak, unit: "нед.", frozen: false, broken, daysLate: broken ? dayNum(t) - dayNum(cur) + 1 : 0 };
  }

  // Ежедневные и по дням недели: идём назад по запланированным дням.
  const days = pastScheduled(h, t);
  const doneToday = doneOn(h, t);
  let streak = doneToday ? 1 : 0;
  let lastFreeze: string | null = null;
  let frozen = false;
  let broken = false;
  let daysLate = 0;
  for (let i = 0; i < days.length; i++) {
    const d = days[i];
    if (doneOn(h, d)) {
      streak++;
      continue;
    }
    // Пропуск: заморозка, если в предыдущие 7 дней пропусков не было и заморозка не тратилась.
    const prevMiss = days.slice(i + 1).some((x) => dayNum(d) - dayNum(x) <= 7 && !doneOn(h, x));
    const canFreeze = !prevMiss && (!lastFreeze || dayNum(lastFreeze) - dayNum(d) > 7);
    if (canFreeze) {
      lastFreeze = d;
      if (i === 0) frozen = true;
      continue;
    }
    if (i === 0 && !doneToday) {
      broken = true;
      daysLate = dayNum(t) - dayNum(d);
    }
    break;
  }
  return { streak, unit: "дн.", frozen, broken, daysLate };
}

/** Отметить или снять отметку за сегодня. */
export function toggleToday(h: Habit, t = today()): Habit {
  return { ...h, log: doneOn(h, t) ? h.log.filter((d) => d !== t) : [...h.log, t] };
}

export const FREQ_DAYS = ["Пн", "Вт", "Ср", "Чт", "Пт", "Сб", "Вс"];

export function freqLabel(h: Habit): string {
  if (h.kind === "bad") return "Вредная";
  if (h.freq.type === "daily") return "Каждый день";
  if (h.freq.type === "weekly") return `${h.freq.times} раз в неделю`;
  return h.freq.days.map((d) => FREQ_DAYS[d]).join(", ");
}

