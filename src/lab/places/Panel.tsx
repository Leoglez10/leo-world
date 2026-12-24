import { useEffect, useRef, type ReactNode } from 'react';
import type { PlaceContent } from '../../content/places';

type Props = { title: string; note?: string; onClose: () => void; children: ReactNode };

/** The sheet every place opens. Focus moves in on opening; Escape, touching the world or walking away closes it. */
export function Panel({ title, note, onClose, children }: Props) {
  const panel = useRef<HTMLElement>(null);

  useEffect(() => {
    const target = panel.current!.querySelector<HTMLElement>('[data-first]') ?? panel.current!;
    target.focus({ preventScroll: true });
  }, []);

  // Phones lay the keyboard over the page: lift the panel by whatever it covers.
  useEffect(() => {
    const viewport = window.visualViewport;
    if (!viewport) return;
    const lift = () => panel.current?.style.setProperty('--keyboard', `${Math.max(0, window.innerHeight - viewport.height - viewport.offsetTop)}px`);
    const scope = new AbortController();
    viewport.addEventListener('resize', lift, { signal: scope.signal });
    viewport.addEventListener('scroll', lift, { signal: scope.signal });
    lift();
    return () => scope.abort();
  }, []);

  return (
    <section ref={panel} className="panel" tabIndex={-1} aria-labelledby="panel-title" onKeyDown={(event) => event.key === 'Escape' && onClose()}>
      <header>
        <h2 id="panel-title">{title} {note && <span>{note}</span>}</h2>
        <button type="button" onClick={onClose}>Cerrar</button>
      </header>
      {children}
    </section>
  );
}

export const Links = ({ content }: { content: PlaceContent }) => (
  <p className="links">{content.links.map(({ label, href }) => <a key={href} href={href}>{label}</a>)}</p>
);
