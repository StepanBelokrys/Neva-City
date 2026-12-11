import { isLate, levelFor, starsOf, type Summary } from "./game";
import { habitState } from "./habits";
import { SKILLS, type Habit, type Mission, type Place } from "./types";

/**
 * Достижения с автоусловием: считаются из данных на лету,
 * а дата получения запоминается (IndexedDB, ключ `achievements`), чтобы не пропадали.
 */

export interface Achievement {
  id: string;
  title: string;
  desc: string;
  progress: number;
  goal: number;
}

export interface AchData {
  missions: Mission[];
  habits: Habit[];
  places: Place[];
  summary: Summary;
}

export function evaluate({ missions, habits, places, summary }: AchData): Achievement[] {
  const done = missions.filter((m) => m.done);
  const onTime = done.filter((m) => m.deadline && !isLate(m)).length;
  const cleared = done.filter((m) => isLate(m)).length;
  const story = done.filter((m) => starsOf(m) === 4).length;
  const levels = Object.values(summary.xpBySkill).map((x) => levelFor(x).level);
  const maxLevel = Math.max(1, ...levels);
  const builtinAt2 = SKILLS.filter((s) => levelFor(summary.xpBySkill[s] ?? 0).level >= 2).length;
  const good = habits.filter((h) => h.kind === "good");
  const bestStreak = Math.max(0, ...good.filter((h) => h.freq.type !== "weekly").map((h) => habitState(h).streak));

  const list: Achievement[] = [
    { id: "first_mission", title: "Первое дело", desc: "Пройди первую миссию", progress: done.length, goal: 1 },
    { id: "missions_10", title: "Десятка", desc: "Пройди 10 миссий", progress: done.length, goal: 10 },
    { id: "missions_50", title: "Профессионал", desc: "Пройди 50 миссий", progress: done.length, goal: 50 },
    { id: "story_1", title: "Сюжетный поворот", desc: "Пройди сюжетную миссию", progress: story, goal: 1 },
    { id: "on_time_10", title: "Точно в срок", desc: "10 миссий со сроком без опозданий", progress: onTime, goal: 10 },
    { id: "cleared_5", title: "Замёл следы", desc: "Сними 5 улик", progress: cleared, goal: 5 },
    { id: "days_7", title: "Семь дней в деле", desc: "7 дней подряд хоть что-то сделано", progress: summary.streak, goal: 7 },
    { id: "streak_7", title: "Неделя без перерыва", desc: "Серия любой ежедневки 7 дней", progress: bestStreak, goal: 7 },
    { id: "streak_30", title: "Железная воля", desc: "Серия любой ежедневки 30 дней", progress: bestStreak, goal: 30 },
    { id: "level_5", title: "Мастер", desc: "Любой навык 5 уровня", progress: maxLevel, goal: 5 },
    { id: "all_skills_2", title: "Разносторонний", desc: "Все шесть основных навыков 2 уровня", progress: builtinAt2, goal: SKILLS.length },
    { id: "places_10", title: "Свой город", desc: "Поставь 10 меток", progress: places.length, goal: 10 },
  ];

  // Свои достижения у каждой привычки: «10 подряд» для полезной, «30 дней без» для вредной.
  for (const h of habits) {
    const st = habitState(h);
    if (h.kind === "good") {
      const goal = h.freq.type === "weekly" ? 4 : 10;
      list.push({
        id: `habit_${h.id}`,
        title: `${h.title}: ${goal} подряд`,
        desc: h.freq.type === "weekly" ? "4 недели подряд без недобора" : `${goal} раз подряд без пропусков`,
        progress: st.streak,
        goal,
      });
    } else {
      list.push({ id: `habit_${h.id}`, title: `${h.title}: 30 дней`, desc: "30 дней без срывов", progress: st.streak, goal: 30 });
    }
  }
  return list;
}

export const isMet = (a: Achievement) => a.progress >= a.goal;
