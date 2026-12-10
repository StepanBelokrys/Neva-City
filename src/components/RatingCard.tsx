import { stateFor } from "../productivity";

/** Название состояния продуктивности для рейтинга (раньше здесь были звания). */
export function rankFor(rating: number): string {
  return stateFor(rating).name;
}

function Star({ on }: { on: boolean }) {
  return (
    <svg width="14" height="14" viewBox="0 0 24 24" aria-hidden="true">
      <path
        d="M12 2.5l2.9 6.1 6.6.8-4.9 4.6 1.3 6.6L12 17.3l-5.9 3.3 1.3-6.6-4.9-4.6 6.6-.8z"
        fill={on ? "var(--icon-yellow)" : "none"}
        stroke={on ? "var(--icon-yellow)" : "var(--ui-bar-ink)"}
        strokeOpacity={on ? 1 : 0.45}
        strokeWidth="1.8"
        strokeLinejoin="round"
      />
    </svg>
  );
}

/** Рейтинг и розыск в углу карты. Формулы подключаются на этапе 3. */
export default function RatingCard({ rating, wanted }: { rating: number; wanted: number }) {
  return (
    <div className="rating-card" aria-label={`Рейтинг ${rating}, розыск ${wanted} из 6`}>
      <div className="stars">
        {[0, 1, 2, 3, 4, 5].map((i) => (
          <Star key={i} on={i < wanted} />
        ))}
      </div>
      <div className="rating-line">
        <span className="rank">{rankFor(rating)}</span>
        <span className="score">{rating}</span>
      </div>
    </div>
  );
}
