import { get, set } from "idb-keyval";
import { useCallback, useEffect, useState } from "react";
import type { CalEvent, CustomSkill, Habit, Mission, Place, Purchase, Recipe, Reward, Settings, ShopItem, Wish } from "./types";

const PLACES_KEY = "places";
const MISSIONS_KEY = "missions";
const SETTINGS_KEY = "settings";
const HABITS_KEY = "habits";
const SKILLS_KEY = "skills";
const ACH_KEY = "achievements";
const EVENTS_KEY = "events";

export function newId(): string {
  return crypto.randomUUID?.() ?? `${Date.now().toString(36)}-${Math.random().toString(36).slice(2)}`;
}

/** Список записей с id в IndexedDB. Состояние в памяти, каждая правка сразу пишется в базу. */
function useList<T extends { id: string }>(key: string, what: string) {
  const [items, setItems] = useState<T[]>([]);
  const [loaded, setLoaded] = useState(false);

  useEffect(() => {
    get<T[]>(key)
      .then((p) => setItems(p ?? []))
      .catch((e) => console.error(`Не удалось прочитать ${what}`, e))
      .finally(() => setLoaded(true));
  }, [key, what]);

  const commit = useCallback(
    (fn: (prev: T[]) => T[]) => {
      setItems((prev) => {
        const next = fn(prev);
        set(key, next).catch((e) => console.error(`Не удалось сохранить ${what}`, e));
        return next;
      });
    },
    [key, what],
  );

  const upsert = useCallback(
    (p: T) => commit((prev) => (prev.some((x) => x.id === p.id) ? prev.map((x) => (x.id === p.id ? p : x)) : [...prev, p])),
    [commit],
  );
  const remove = useCallback((id: string) => commit((prev) => prev.filter((x) => x.id !== id)), [commit]);

  return { items, loaded, upsert, remove, commit };
}

export function usePlaces() {
  const { items, loaded, upsert, remove } = useList<Place>(PLACES_KEY, "метки");
  return { places: items, loaded, upsert, remove };
}

export function useMissions() {
  const { items, loaded, upsert, remove, commit } = useList<Mission>(MISSIONS_KEY, "миссии");
  return { missions: items, loaded, upsert, remove, commit };
}

export function useHabits() {
  const { items, loaded, upsert, remove } = useList<Habit>(HABITS_KEY, "ежедневки");
  return { habits: items, loaded, upsert, remove };
}

/** Убежище: рецепты, покупки, желания и подарки, награды и покупки наград. */
export function useHideout() {
  const recipes = useList<Recipe>("recipes", "рецепты");
  const shop = useList<ShopItem>("shopping", "список покупок");
  const wishes = useList<Wish>("wishes", "желания");
  const rewards = useList<Reward>("rewards", "награды");
  const purchases = useList<Purchase>("purchases", "покупки наград");
  return { recipes, shop, wishes, rewards, purchases };
}

export function useEvents() {
  const { items, loaded, upsert, remove } = useList<CalEvent>(EVENTS_KEY, "события");
  return { events: items, loaded, upsert, remove };
}

export function useCustomSkills() {
  const { items, loaded, upsert, remove } = useList<CustomSkill>(SKILLS_KEY, "навыки");
  return { customSkills: items, loaded, upsert, remove };
}

/** Полученные достижения: id → день получения. */
export function useAchievements() {
  const [earned, setEarned] = useState<Record<string, string>>({});
  const [loaded, setLoaded] = useState(false);
  useEffect(() => {
    get<Record<string, string>>(ACH_KEY)
      .then((v) => v && setEarned(v))
      .catch(() => {})
      .finally(() => setLoaded(true));
  }, []);
  const add = useCallback((ids: string[], day: string) => {
    setEarned((prev) => {
      const next = { ...prev };
      for (const id of ids) next[id] = day;
      set(ACH_KEY, next).catch((e) => console.error("Не удалось сохранить достижения", e));
      return next;
    });
  }, []);
  return { earned, loaded, add };
}

export function useSettings() {
  const [settings, setSettings] = useState<Settings>({ vacation: false });
  const [loaded, setLoaded] = useState(false);
  useEffect(() => {
    get<Settings>(SETTINGS_KEY)
      .then((v) => v && setSettings((s) => ({ ...s, ...v })))
      .catch(() => {})
      .finally(() => setLoaded(true));
  }, []);
  const save = useCallback((patch: Partial<Settings>) => {
    setSettings((s) => {
      const next = { ...s, ...patch };
      set(SETTINGS_KEY, next).catch((e) => console.error("Не удалось сохранить настройки", e));
      return next;
    });
  }, []);
  return { settings, save, loaded };
}

const WALLET_KEY = "wallet";

/** Деньги вводятся вручную: банки пока не дают личным приложениям читать баланс. */
export function useWallet() {
  const [money, setMoney] = useState(0);
  useEffect(() => {
    get<number>(WALLET_KEY)
      .then((v) => setMoney(typeof v === "number" ? v : 0))
      .catch(() => {});
  }, []);
  const save = useCallback((v: number) => {
    setMoney(v);
    set(WALLET_KEY, v).catch((e) => console.error("Не удалось сохранить сумму", e));
  }, []);
  return { money, setMoney: save };
}
