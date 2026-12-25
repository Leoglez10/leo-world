import { contentOf, linksOf } from '../../content/places';
import type { Room } from '../world/rooms';
import { Links, Panel } from './Panel';

type Props = { room: Room; open: string; onVisit: (stop: string) => void; onClose: () => void };

/** What a stop says about the project, and the way to the next one. */
export default function Tour({ room, open, onVisit, onClose }: Props) {
  const index = room.stops.findIndex((stop) => stop.id === open);
  const stop = room.stops[index]!;
  const previous = room.stops[index - 1];
  const next = room.stops[index + 1];
  const content = contentOf(room.id);
  return (
    <Panel title={stop.title} note={`${content.title} · ${index + 1} de ${room.stops.length}`} wide onClose={onClose}>
      {typeof stop.show === 'object' && (
        <a className="picture" href={stop.show.src} target="_blank" rel="noreferrer" aria-label={`Ver la imagen completa: ${stop.show.alt}`}>
          <img {...stop.show} alt={stop.show.alt} data-tall={stop.show.height > stop.show.width || undefined} />
        </a>
      )}
      {stop.text.map((paragraph) => <p key={paragraph}>{paragraph}</p>)}
      {stop.facts && <dl>{stop.facts.map(([term, fact]) => <div key={term}><dt>{term}</dt><dd>{fact}</dd></div>)}</dl>}
      <Links links={linksOf(content, stop)} />
      <footer>
        {previous && <button type="button" onClick={() => onVisit(previous.id)}>Anterior</button>}
        {next
          ? <button type="button" className="main" onClick={() => onVisit(next.id)}>Siguiente: {next.name} <kbd>E</kbd></button>
          : <button type="button" className="main" onClick={onClose}>Terminar <kbd>E</kbd></button>}
      </footer>
    </Panel>
  );
}
