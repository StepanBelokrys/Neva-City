import { stateFor } from "../productivity";

const fmt = new Intl.NumberFormat("ru-RU");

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
  money: number;
  xp: number;
  rating: number;
  wanted: number;
  onEditMoney: () => void;
}

/** Угол как в игре: розыск (звёзды горят справа налево), деньги, XP и состояние — текстом с тенью, без плашки. */
export default function Hud({ money, xp, rating, wanted, onEditMoney }: Props) {
  const state = stateFor(rating);
  return (
    <div className="hud" aria-label={`Розыск ${wanted} из 6, деньги ${money} рублей, ${xp} XP, состояние ${stateFor(rating).name}`}>
      <div className="hud-stars">
        {[0, 1, 2, 3, 4, 5].map((i) => (
          <Star key={i} on={i >= 6 - wanted} />
        ))}
      </div>
      <button className="hud-line hud-money" onClick={onEditMoney} aria-label="Изменить сумму денег">
        <span className="hud-num">{fmt.format(money)} ₽</span>
        <i className="hud-badge money">₽</i>
      </button>
      <div className="hud-line">
        <span className="hud-num">{fmt.format(xp)}</span>
        <i className="hud-badge xp">XP</i>
      </div>
      <div className="hud-rank" style={{ color: state.color }}>
        {state.name}
      </div>
    </div>
  );
}
