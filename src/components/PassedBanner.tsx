interface Props {
  xp: number;
  skill: string;
  /** Миссия была просрочена: вместе с ней снята улика. */
  cleared: boolean;
  onUndo: () => void;
}

/** Заставка «МИССИЯ ПРОЙДЕНА» поперёк экрана, как в игре, с наградой и кнопкой «Отменить». */
export default function PassedBanner({ xp, skill, cleared, onUndo }: Props) {
  return (
    <div className="passed" role="status" aria-live="polite">
      <div className="passed-band">
        <div className="passed-title">МИССИЯ ПРОЙДЕНА</div>
        <div className="passed-sub">
          +{xp} XP · {skill}
          {cleared && " · улика снята"}
        </div>
        <button className="passed-undo" onClick={onUndo}>
          ОТМЕНИТЬ
        </button>
      </div>
    </div>
  );
}
