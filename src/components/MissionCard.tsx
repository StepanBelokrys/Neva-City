import { SPHERE_LABELS, deadlineLabel, starsOf, xpFor, type Evidence } from "../game";
import { iconUrl } from "../icons";
import { SKILL_ICONS, SKILL_LABELS, TIER_LABELS, type Mission, type Place } from "../types";
import { CheckIcon, SphereGlyph, TierStars } from "./ui";

interface Props {
  mission: Mission;
  place?: Place;
  /** Есть, если миссия просрочена: карточка становится «Снять улику». */
  evidence?: Evidence;
  onToggle: (m: Mission) => void;
  onOpen: (m: Mission) => void;
}

/** Карточка миссии: значок, уровень и навык, название, срок и награда, кнопка выполнения. */
export default function MissionCard({ mission: m, place, evidence: ev, onToggle, onOpen }: Props) {
  const s = starsOf(m);
  const dl = deadlineLabel(m);
  return (
    <article className={`mcard${ev ? " ev" : ""}${m.done ? " done" : ""}`}>
      {ev ? (
        <span className="ev-dot big" aria-hidden="true">
          <SphereGlyph sphere={ev.sphere} size={18} />
        </span>
      ) : (
        <img className="mcard-icon" src={iconUrl(place?.type ?? (s === 4 ? "story" : SKILL_ICONS[m.skill]))} alt="" />
      )}
      <button className="mcard-body" onClick={() => onOpen(m)} aria-label={`Открыть: ${m.title}`}>
        {ev ? (
          <span className="mcard-tag ev-tag">СНЯТЬ УЛИКУ · {SPHERE_LABELS[ev.sphere].toUpperCase()}</span>
        ) : (
          <span className="mcard-tag">
            <TierStars n={s} />
            {TIER_LABELS[s]} · {SKILL_LABELS[m.skill]}
          </span>
        )}
        <span className="mcard-title">{m.title}</span>
        {ev && <span className="mcard-joke">{ev.joke}</span>}
        <span className="mcard-meta">
          {dl.text && <span className={`dl ${dl.tone}`}>{dl.text}</span>}
          {place && <span className="mcard-place">{place.name}</span>}
          {!m.done && <span className="mcard-xp">+{xpFor(m)} XP</span>}
        </span>
      </button>
      <button
        className="check"
        aria-label={m.done ? "Вернуть в работу" : "Отметить выполненной"}
        aria-pressed={m.done}
        onClick={() => onToggle(m)}
      >
        {m.done && <CheckIcon />}
      </button>
    </article>
  );
}
