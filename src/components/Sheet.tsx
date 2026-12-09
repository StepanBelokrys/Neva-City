import type { ReactNode } from "react";

/** Тёмная шторка снизу, как в макете. */
export default function Sheet({ label, children, onClose }: { label: string; children: ReactNode; onClose?: () => void }) {
  return (
    <section className="sheet" aria-label={label}>
      <button className="sheet-grip" aria-label="Закрыть" onClick={onClose} />
      {children}
    </section>
  );
}
