import { PLACE_LABELS, type Place } from "../types";

interface Props {
  place: Place;
  district: string | null;
  distance: string | null;
}

const DAY = 24 * 60 * 60 * 1000;

/**
 * Боковая плашка метки по эскизу Степана: тёмно-синяя, розовая полоса сверху,
 * квадрат с буквой, заголовок заглавными, строка награды, описание, адрес.
 * Висит справа от метки; тап по плашке открывает шторку с маршрутом и правкой.
 */
export default function PinCard({ place, district, distance }: Props) {
  const label = PLACE_LABELS[place.type];
  const isNew = place.createdAt !== undefined && Date.now() - place.createdAt < DAY;
  return (
    <>
      <div className="pin-card" role="button" aria-label={`${place.name}: подробнее`}>
        {isNew && <span className="pin-card-tag">НОВАЯ</span>}
        <div className="pin-card-head">
          <span className="pin-card-letter">{label[0]}</span>
          <h2 className="pin-card-title">{place.name || label}</h2>
        </div>
        <div className="pin-card-reward">
          <span className="pin-card-plus">+</span>
          <svg viewBox="0 0 24 24" width="15" height="15" aria-hidden="true">
            <path d="M12 21C3.5 15.6 1.7 10.2 4.7 7.2c2.4-2.4 5.6-1.6 7.3 1.2 1.7-2.8 4.9-3.6 7.3-1.2 3 3 1.2 8.4-7.3 13.8z" fill="var(--pin-heart)" />
          </svg>
          <span>{label}</span>
        </div>
        {place.note && <p className="pin-card-note">{place.note}</p>}
        {district && (
          <div className="pin-card-foot">
            <svg viewBox="0 0 24 24" width="13" height="13" aria-hidden="true">
              <path d="M12 21s-6.5-6.2-6.5-11a6.5 6.5 0 0 1 13 0c0 4.8-6.5 11-6.5 11z" fill="none" stroke="currentColor" strokeWidth="2" />
              <circle cx="12" cy="10" r="2.2" fill="currentColor" />
            </svg>
            {district}
          </div>
        )}
      </div>
      {distance && <div className="pin-distance">{distance}</div>}
    </>
  );
}
