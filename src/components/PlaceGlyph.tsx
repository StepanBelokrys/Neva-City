import { BUBBLE_GLYPH, GLYPH } from "../map/pin";
import type { PlaceType } from "../types";

/**
 * Значок типа метки для меню и шторок. Для типов с рисунком Степана — тот же силуэт, что внутри
 * выноски на карте; для остальных — контурный значок. Цвет берётся из color.
 */
export default function PlaceGlyph({ type, size = 24, className }: { type: PlaceType; size?: number; className?: string }) {
  const bubble = BUBBLE_GLYPH[type];
  if (bubble)
    return <svg viewBox="12 12 76 76" width={size} height={size} className={className} aria-hidden="true" dangerouslySetInnerHTML={{ __html: bubble }} />;
  return (
    <svg viewBox="0 0 24 24" width={size} height={size} className={className} aria-hidden="true">
      <path d={GLYPH[type]} fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}
