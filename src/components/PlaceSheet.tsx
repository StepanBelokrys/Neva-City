import { iconUrl } from "../icons";
import { ROUTE_LABELS, yandexRoute, type RouteMode } from "../routes";
import type { Evidence } from "../game";
import { PLACE_LABELS, type Mission, type Place } from "../types";
import MissionCard from "./MissionCard";
import Sheet from "./Sheet";

interface Props {
  place: Place;
  distanceKm: number | null;
  onClose: () => void;
  onEdit: () => void;
  onDelete: () => void;
  /** Активные миссии на этой метке. */
  missions: Mission[];
  evidences: Evidence[];
  onToggleMission: (m: Mission) => void;
  onOpenMission: (m: Mission) => void;
  onAddMission: () => void;
}

function fmtKm(km: number): string {
  return km < 1 ? `${Math.round(km * 1000)} м` : `${km.toFixed(1).replace(".", ",")} км`;
}

export default function PlaceSheet({ place, distanceKm, onClose, onEdit, onDelete, missions, evidences, onToggleMission, onOpenMission, onAddMission }: Props) {
  const extra: RouteMode[] = ["mt", "pd"];
  return (
    <Sheet label="Метка" onClose={onClose}>
      <div className="sheet-head">
        <img src={iconUrl(place.type)} alt="" className="sheet-icon" />
        <div className="sheet-title">
          <div className="caption">{PLACE_LABELS[place.type]}</div>
          <h1>{place.name}</h1>
        </div>
      </div>
      {distanceKm !== null && (
        <div className="chips">
          <span className="chip">{fmtKm(distanceKm)} от тебя</span>
        </div>
      )}
      {place.note && <p className="note">{place.note}</p>}
      <div className="sheet-section">
        <div className="sheet-section-head">
          <span className="caption">Миссии здесь</span>
          <button className="icon-btn accent" aria-label="Новая миссия здесь" title="Новая миссия здесь" onClick={onAddMission}>
            <svg width="22" height="22" viewBox="0 0 24 24" aria-hidden="true">
              <path d="M12 5v14M5 12h14" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" />
            </svg>
          </button>
        </div>
        {missions.length ? (
          <div className="rows">
            {missions.map((m) => (
              <MissionCard
                key={m.id}
                mission={m}
                evidence={evidences.find((e) => e.missionId === m.id)}
                onToggle={onToggleMission}
                onOpen={onOpenMission}
              />
            ))}
          </div>
        ) : (
          <p className="muted">Пока пусто.</p>
        )}
      </div>
      <div className="btn-grid">
        <a className="btn btn-accent" href={yandexRoute(place.lat, place.lon, "auto")} target="_blank" rel="noreferrer">
          МАРШРУТ
        </a>
        <button className="btn btn-ghost" onClick={onEdit}>
          ИЗМЕНИТЬ
        </button>
      </div>
      <div className="route-row">
        {extra.map((m) => (
          <a key={m} href={yandexRoute(place.lat, place.lon, m)} target="_blank" rel="noreferrer">
            {ROUTE_LABELS[m]}
          </a>
        ))}
        <button
          className="danger"
          onClick={() => {
            if (confirm(`Удалить метку «${place.name}»?`)) onDelete();
          }}
        >
          Удалить
        </button>
      </div>
    </Sheet>
  );
}
