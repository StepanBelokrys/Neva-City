export type RouteMode = "auto" | "mt" | "pd";

export const ROUTE_LABELS: Record<RouteMode, string> = {
  auto: "На машине",
  mt: "Транспортом",
  pd: "Пешком",
};

/** Ссылка на маршрут в Яндекс Картах (без API, просто URL). */
export function yandexRoute(lat: number, lon: number, mode: RouteMode = "auto"): string {
  return `https://yandex.ru/maps/?rtext=~${lat},${lon}&rtt=${mode}`;
}
