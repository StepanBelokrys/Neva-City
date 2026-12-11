import { deadlineLabel, starsOf, type Evidence } from "../game";
import type { Mission, Place } from "../types";
import { CheckIcon, SkillGlyph, SphereGlyph, TierStars } from "./ui";

interface Props {
  mission: Mission;
  place?: Place;
  /** Есть, если миссия просрочена: строка становится уликой. */
  evidence?: Evidence;
  onToggle: (m: Mission) => void;
  onOpen: (m: Mission) => void;
}

/**
 * Строка миссии без карточки: слева серый значок навыка (или бордовая точка улики),
 * название, одна серая строка подробностей, справа кружок выполнения.
 * Награда XP в списке не показывается: она видна в форме и в заставке «Миссия пройдена».
 */
export default function MissionCard({ mission: m, place, evidence: ev, onToggle, onOpen }: Props) {
  const dl = deadlineLabel(m);
  return (
    <article className={`mrow${ev ? " ev" : ""}${m.done ? " done" : ""}`}>
      <span className={ev ? "ev-dot" : "mrow-glyph"} aria-hidden="true">
        {ev ? <SphereGlyph sphere={ev.sphere} size={15} /> : <SkillGlyph skill={m.skill} />}
      </span>
      <button className="mrow-body" onClick={() => onOpen(m)} aria-label={`Открыть: ${m.title}`}>
        <span className="mrow-title">{m.title}</span>
        <span className="mrow-sub">
          {ev ? (
            <>
              <b className="over">{ev.daysLate} дн.</b>
              <span className="dot">·</span>
              {ev.joke}
            </>
          ) : (
            <>
              <TierStars n={starsOf(m)} size={11} />
              {dl.text && (
                <>
                  <span className="dot">·</span>
                  <b className={dl.tone}>{dl.text}</b>
                </>
              )}
              {place && (
                <>
                  <span className="dot">·</span>
                  {place.name}
                </>
              )}
            </>
          )}
        </span>
      </button>
      <button className="check" aria-label={m.done ? "Вернуть в работу" : "Отметить выполненной"} aria-pressed={m.done} onClick={() => onToggle(m)}>
        <span>{m.done && <CheckIcon />}</span>
      </button>
    </article>
  );
}
