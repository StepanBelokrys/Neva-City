import { stateFor } from "../productivity";

function Star({ on }: { on: boolean }) {
  return (
    <svg width="15" height="15" viewBox="0 0 24 24" aria-hidden="true">
      <path
        d="M12 2.5l2.9 6.1 6.6.8-4.9 4.6 1.3 6.6L12 17.3l-5.9 3.3 1.3-6.6-4.9-4.6 6.6-.8z"
        fill={on ? "#ffffff" : "none"}
        stroke="#ffffff"
        strokeOpacity={on ? 1 : 0.7}
        strokeWidth="1.8"
        strokeLinejoin="round"
      />
    </svg>
  );
}

interface Props {
  rating: number;
  wanted: number;
}

/** Угол как в игре: розыск и состояние текстом с тенью, без плашки. Деньги и XP пока убраны. */
export default function Hud({ rating, wanted }: Props) {
  const state = stateFor(rating);
  return (
    <div className="hud" aria-label={`Розыск ${wanted} из 6, состояние ${state.name}`}>
      <div className="hud-stars">
        {[0, 1, 2, 3, 4, 5].map((i) => (
          <Star key={i} on={i < wanted} />
        ))}
      </div>
      <div className="hud-rank" style={{ color: state.color }}>
        {state.name}
      </div>
    </div>
  );
}
