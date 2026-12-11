import { useMemo, useState } from "react";
import { fmtDay, today, addDays } from "../game";
import { parseQuick } from "../quickadd";
import { skillLabel } from "../skills";
import type { Place } from "../types";
import Sheet from "./Sheet";
import { TierStars } from "./ui";

export type QuickKind = "mission" | "event";

interface Props {
  places: Place[];
  initialKind?: QuickKind;
  onMission: (p: ReturnType<typeof parseQuick>, more: boolean) => void;
  onEvent: (p: ReturnType<typeof parseQuick>, more: boolean) => void;
  onCancel: () => void;
}

function dayWord(d: string): string {
  if (d === today()) return "Сегодня";
  if (d === addDays(1)) return "Завтра";
  return fmtDay(d);
}

/** Быстрый ввод одной строкой: под полем видно, что понято (срок, время, уровень, навык, метка). */
export default function QuickAdd({ places, initialKind = "mission", onMission, onEvent, onCancel }: Props) {
  const [text, setText] = useState("");
  const [kind, setKind] = useState<QuickKind>(initialKind);
  const p = useMemo(() => parseQuick(text, places), [text, places]);
  const place = p.placeId ? places.find((x) => x.id === p.placeId) : undefined;

  function go(more: boolean) {
    if (!p.title && !more) return;
    (kind === "mission" ? onMission : onEvent)(p, more);
  }

  return (
    <Sheet label="Быстрый ввод" onClose={onCancel}>
      <form
        className="form quick"
        onSubmit={(e) => {
          e.preventDefault();
          go(false);
        }}
      >
        <div className="pill-grid two" role="radiogroup" aria-label="Что добавить">
          <button type="button" role="radio" aria-checked={kind === "mission"} className={kind === "mission" ? "on" : ""} onClick={() => setKind("mission")}>
            Миссия
          </button>
          <button type="button" role="radio" aria-checked={kind === "event"} className={kind === "event" ? "on" : ""} onClick={() => setKind("event")}>
            Событие
          </button>
        </div>
        <input
          className="quick-input"
          value={text}
          onChange={(e) => setText(e.target.value)}
          placeholder={kind === "mission" ? "Купить молоко завтра в 18:00 !2 #дом" : "Встреча с Аней в пятницу 19:30 @кафе"}
          aria-label={kind === "mission" ? "Миссия одной строкой" : "Событие одной строкой"}
          autoFocus
          maxLength={120}
        />
        <div className="quick-chips" aria-live="polite">
          {p.date && <span className="qchip">{dayWord(p.date)}</span>}
          {p.time && <span className="qchip">{p.time}</span>}
          {kind === "mission" && p.stars && (
            <span className="qchip">
              <TierStars n={p.stars} size={11} />
            </span>
          )}
          {kind === "mission" && p.skill && <span className="qchip">{skillLabel(p.skill)}</span>}
          {place && <span className="qchip">{place.name}</span>}
          {!text && <span className="quick-hint">Срок, время, !1–!4 уровень, #навык, @метка</span>}
        </div>
        <div className="btn-grid">
          <button type="submit" className="btn btn-accent" disabled={!p.title}>
            ДОБАВИТЬ
          </button>
          <button type="button" className="btn btn-ghost" onClick={() => go(true)}>
            ПОДРОБНЕЕ
          </button>
        </div>
      </form>
    </Sheet>
  );
}
