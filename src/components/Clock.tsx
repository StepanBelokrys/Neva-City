import { useEffect, useState } from "react";

function now(): string {
  const d = new Date();
  return `${String(d.getHours()).padStart(2, "0")}:${String(d.getMinutes()).padStart(2, "0")}`;
}

/** Текущее время в углу верхней панели, обновляется каждые 15 секунд. */
export default function Clock() {
  const [t, setT] = useState(now);
  useEffect(() => {
    const id = window.setInterval(() => setT(now()), 15_000);
    return () => window.clearInterval(id);
  }, []);
  return (
    <time className="clock" aria-label={`Время ${t}`}>
      {t}
    </time>
  );
}
