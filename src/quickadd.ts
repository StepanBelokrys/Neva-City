import { addDays, today } from "./game";
import { allSkills } from "./skills";
import type { Place, Stars } from "./types";

/**
 * Быстрый ввод одной строкой, как в Todoist:
 * «Купить молоко завтра в 18:00 !2 #дом @Перекрёсток».
 * Понимает: сегодня / завтра / послезавтра / дни недели / «12 дек» / «12.12», время «18:00» или «в 18.30»,
 * уровень «!1…!4», навык «#название», метку «@название». Остальное — название.
 */

export interface Parsed {
  title: string;
  date?: string;
  time?: string;
  stars?: Stars;
  skill?: string;
  placeId?: string;
}

const WEEK = ["пн", "вт", "ср", "чт", "пт", "сб", "вс"];
const WEEK_FULL = ["понедельник", "вторник", "среду", "четверг", "пятницу", "субботу", "воскресенье"];
const MON = ["янв", "фев", "мар", "апр", "мая", "июн", "июл", "авг", "сен", "окт", "ноя", "дек"];

function nextWeekday(i: number): string {
  const d = new Date();
  const cur = (d.getDay() + 6) % 7;
  let diff = (i - cur + 7) % 7;
  if (diff === 0) diff = 7;
  return addDays(diff);
}

function dateOf(day: number, month: number): string {
  const now = new Date();
  let y = now.getFullYear();
  const cand = new Date(y, month, day);
  if (cand < new Date(now.getFullYear(), now.getMonth(), now.getDate())) y++;
  return `${y}-${String(month + 1).padStart(2, "0")}-${String(day).padStart(2, "0")}`;
}

export function parseQuick(input: string, places: Place[]): Parsed {
  let s = ` ${input} `;
  const out: Parsed = { title: "" };
  const cut = (re: RegExp, fn: (m: RegExpMatchArray) => boolean | void) => {
    const m = s.match(re);
    if (m && fn(m) !== false) s = s.replace(m[0], " ");
  };

  // «18:00» всегда время; «18.30» — время, если есть «в» или это не похоже на дату (минуты 00 или больше 12).
  cut(/\s(в\s)?([01]?\d|2[0-3])([:.])([0-5]\d)(?=\s)/i, (m) => {
    const mm = Number(m[4]);
    if (m[3] === "." && !m[1] && mm >= 1 && mm <= 12) return false;
    out.time = `${m[2].padStart(2, "0")}:${m[4]}`;
  });
  cut(/\s!([1-4])(?=\s)/, (m) => {
    out.stars = Number(m[1]) as Stars;
  });
  cut(/\s(послезавтра|сегодня|завтра)(?=\s)/i, (m) => {
    const w = m[1].toLowerCase();
    out.date = w === "сегодня" ? today() : w === "завтра" ? addDays(1) : addDays(2);
  });
  if (!out.date)
    cut(/\s(?:в(?:о)?\s)?(понедельник|вторник|среду|четверг|пятницу|субботу|воскресенье|пн|вт|ср|чт|пт|сб|вс)(?=\s)/i, (m) => {
      const w = m[1].toLowerCase();
      const i = WEEK.indexOf(w) >= 0 ? WEEK.indexOf(w) : WEEK_FULL.indexOf(w);
      if (i < 0) return false;
      out.date = nextWeekday(i);
    });
  if (!out.date)
    cut(/\s(\d{1,2})\s(янв|фев|мар|апр|мая|мае|июн|июл|авг|сен|окт|ноя|дек)[а-я]*(?=\s)/i, (m) => {
      const mi = MON.indexOf(m[2].toLowerCase().replace("мае", "мая"));
      if (mi < 0) return false;
      out.date = dateOf(Number(m[1]), mi);
    });
  if (!out.date)
    cut(/\s(\d{1,2})\.(\d{1,2})(?=\s)/, (m) => {
      const d = Number(m[1]);
      const mo = Number(m[2]) - 1;
      if (d < 1 || d > 31 || mo < 0 || mo > 11) return false;
      out.date = dateOf(d, mo);
    });
  cut(/\s#([^\s#@!]+)(?=\s)/, (m) => {
    const q = m[1].toLowerCase();
    const sk = allSkills().find((k) => k.name.toLowerCase().startsWith(q));
    if (!sk) return false;
    out.skill = sk.id;
  });
  cut(/\s@([^\s#@!]+)(?=\s)/, (m) => {
    const q = m[1].toLowerCase();
    const p = places.find((x) => x.name.toLowerCase().startsWith(q)) ?? places.find((x) => x.name.toLowerCase().includes(q));
    if (!p) return false;
    out.placeId = p.id;
  });
  out.title = s.replace(/\s+/g, " ").trim();
  // Время без даты — на сегодня.
  if (out.time && !out.date) out.date = today();
  return out;
}
