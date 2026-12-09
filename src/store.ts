import { get, set } from "idb-keyval";
import { useCallback, useEffect, useState } from "react";
import type { Place } from "./types";

const PLACES_KEY = "places";

export function newId(): string {
  return crypto.randomUUID?.() ?? `${Date.now().toString(36)}-${Math.random().toString(36).slice(2)}`;
}

/** Метки в IndexedDB. Состояние в памяти, каждая правка сразу пишется в базу. */
export function usePlaces() {
  const [places, setPlaces] = useState<Place[]>([]);
  const [loaded, setLoaded] = useState(false);

  useEffect(() => {
    get<Place[]>(PLACES_KEY)
      .then((p) => setPlaces(p ?? []))
      .catch((e) => console.error("Не удалось прочитать метки", e))
      .finally(() => setLoaded(true));
  }, []);

  const commit = useCallback((fn: (prev: Place[]) => Place[]) => {
    setPlaces((prev) => {
      const next = fn(prev);
      set(PLACES_KEY, next).catch((e) => console.error("Не удалось сохранить метки", e));
      return next;
    });
  }, []);

  const upsert = useCallback(
    (p: Place) => commit((prev) => (prev.some((x) => x.id === p.id) ? prev.map((x) => (x.id === p.id ? p : x)) : [...prev, p])),
    [commit],
  );
  const remove = useCallback((id: string) => commit((prev) => prev.filter((x) => x.id !== id)), [commit]);

  return { places, loaded, upsert, remove };
}
