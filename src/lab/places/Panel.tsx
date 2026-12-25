import { useEffect, useRef, type ReactNode } from 'react';
import type { Link } from '../../content/places';

type Props = { title: string; note?: string; wide?: boolean; onClose: () => void; children: ReactNode };

/** The sheet every place opens. Focus moves in on opening; Escape, touching the world or walking away closes it. */
export function Panel({ title, note, wide, onClose, children }: Props) {
  const panel = useRef<HTMLElement>(null);
  useEffect(() => panel.current!.focus({ preventScroll: true }), []);

  return (
    <section
      ref={panel} className="panel" data-wide={wide || undefined} tabIndex={-1} aria-labelledby="panel-title"
      onKeyDown={(event) => {
        if (event.key !== 'Escape') return;
        event.stopPropagation(); // Or the same key would also leave the building.
        onClose();
      }}
    >
      <header>
        <h2 id="panel-title">{title} {note && <span>{note}</span>}</h2>
        <button type="button" onClick={onClose}>Cerrar</button>
      </header>
      {children}
    </section>
  );
}

export const Links = ({ links }: { links: Link[] }) => links.length > 0 && (
  <p className="links">{links.map(({ label, href }) => <a key={href} href={href}>{label}</a>)}</p>
);
