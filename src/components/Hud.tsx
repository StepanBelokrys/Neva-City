import { stateFor } from "../productivity";
import { WantedStars } from "./ui";

const fmt = new Intl.NumberFormat("ru-RU");

interface Props {
  money: number;
  xp: number;
  rating: number;
  wanted: number;
  onEditMoney: () => void;
}

/** Угол как в игре: звёзды розыска (горят справа налево), деньги, XP и состояние — белым текстом с тенью, без плашек и значков. */
export default function Hud({ money, xp, rating, wanted, onEditMoney }: Props) {
  const state = stateFor(rating);
  return (
    <div className="hud" aria-label={`Розыск ${wanted} из 6, деньги ${money} рублей, ${xp} XP, состояние ${stateFor(rating).name}`}>
      <WantedStars wanted={wanted} size={17} className="hud-stars" />
      <button className="hud-line hud-money" onClick={onEditMoney} aria-label="Изменить сумму денег">
        <span className="hud-num">{fmt.format(money)}</span>
        <span className="hud-unit">₽</span>
      </button>
      <div className="hud-line">
        <span className="hud-num">{fmt.format(xp)}</span>
        <span className="hud-unit">XP</span>
      </div>
      <div className="hud-rank" style={{ color: state.color }}>
        {state.name}
      </div>
    </div>
  );
}
