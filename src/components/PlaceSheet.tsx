import PlaceGlyph from "./PlaceGlyph";
import { ROUTE_LABELS, yandexRoute, type RouteMode } from "../routes";
import { PLACE_LABELS, type Place } from "../types";
import Sheet from "./Sheet";

interface Props {
  place: Place;
  distanceKm: number | null;
  onClose: () => void;
  onEdit: () => void;
  onDelete: () => void;
}

function fmtKm(km: number): string {
  return km < 1 ? `${Math.round(km * 1000)} м` : `${km.toFixed(1).replace(".", ",")} км`;
}

export default function PlaceSheet({ place, distanceKm, onClose, onEdit, onDelete }: Props) {
  const extra: RouteMode[] = ["mt", "pd"];
  return (
    <Sheet label="Метка" onClose={onClose}>
      <div className="sheet-head">
        <span className="sheet-icon">
          <PlaceGlyph type={place.type} size={24} />
        </span>
        <div className="sheet-title">
          <div className="caption">{PLACE_LABELS[place.type]}</div>
          <h1>{place.name}</h1>
        </div>
      </div>
      <div className="chips">
        {distanceKm !== null && <span className="chip">{fmtKm(distanceKm)} от тебя</span>}
        <span className="chip">
          {place.lat.toFixed(5)}, {place.lon.toFixed(5)}
        </span>
      </div>
      {place.note && <p className="note">{place.note}</p>}
      <div className="sheet-section">
        <div className="caption">Миссии здесь</div>
        <p className="muted">Пока пусто. Миссии появятся на следующем этапе.</p>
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
