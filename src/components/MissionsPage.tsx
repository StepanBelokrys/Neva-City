import { useMemo, useState } from "react";
import { byDeadline, isOverdue, today, type Evidence } from "../game";
import type { Mission, Place } from "../types";
import MissionCard from "./MissionCard";
import { Fab, TextTabs } from "./ui";

type Seg = "active" | "over" | "done";

interface Props {
  missions: Mission[];
  places: Place[];
  evidences: Evidence[];
  onToggle: (m: Mission) => void;
  onOpen: (m: Mission) => void;
  onAdd: () => void;
}

const EMPTY: Record<Seg, string> = {
  active: "Активных миссий нет. Нажми «+», чтобы взять новую.",
  over: "Просрочек нет, улик на тебя нет.",
  done: "Здесь появятся пройденные миссии.",
};

/** Вкладка МИССИИ: «В работе / Просрочено / Пройдено». Просроченные идут первыми как «Снять улику». */
export default function MissionsPage({ missions, places, evidences, onToggle, onOpen, onAdd }: Props) {
  const [seg, setSeg] = useState<Seg>("active");
  const placeById = useMemo(() => new Map(places.map((p) => [p.id, p])), [places]);
  const evById = useMemo(() => new Map(evidences.map((e) => [e.missionId, e])), [evidences]);

  const t = today();
  const active = missions.filter((m) => !m.done);
  const over = active.filter((m) => isOverdue(m, t));
  const done = missions.filter((m) => m.done);

  let list: Mission[];
  if (seg === "done") list = done.slice().sort((a, b) => (b.doneTs ?? 0) - (a.doneTs ?? 0)).slice(0, 60);
  else {
    // Улики по порядку их давности, потом остальное по сроку.
    const order = new Map(evidences.map((e, i) => [e.missionId, i]));
    const ev = (seg === "over" ? over : active).filter((m) => order.has(m.id)).sort((a, b) => order.get(a.id)! - order.get(b.id)!);
    const rest = seg === "over" ? [] : active.filter((m) => !order.has(m.id)).sort(byDeadline);
    list = [...ev, ...rest];
  }

  return (
    <section className="page game-page" aria-label="Миссии">
      <div className="page-head">
        <TextTabs
          label="Список миссий"
          value={seg}
          onChange={setSeg}
          tabs={[
            { id: "active", label: "В РАБОТЕ", count: active.length },
            { id: "over", label: "ПРОСРОЧЕНО", count: over.length, hot: true },
            { id: "done", label: "ПРОЙДЕНО", count: done.length },
          ]}
        />
      </div>

      <div className="rows">
        {list.length ? (
          list.map((m) => (
            <MissionCard
              key={m.id}
              mission={m}
              place={m.placeId ? placeById.get(m.placeId) : undefined}
              evidence={evById.get(m.id)}
              onToggle={onToggle}
              onOpen={onOpen}
            />
          ))
        ) : (
          <p className="empty">{EMPTY[seg]}</p>
        )}
      </div>

      <div className="page-fab">
        <Fab label="Новая миссия" onClick={onAdd} />
      </div>
    </section>
  );
}
