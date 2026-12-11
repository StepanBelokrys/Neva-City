import { GLYPH } from "../map/pin";
import type { PlaceType } from "../types";

/** Контурный значок типа метки, тот же, что внутри капли на карте. Цвет берётся из color. */
export default function PlaceGlyph({ type, size = 24, className }: { type: PlaceType; size?: number; className?: string }) {
  return (
    <svg viewBox="0 0 24 24" width={size} height={size} className={className} aria-hidden="true">
      <path d={GLYPH[type]} fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}
