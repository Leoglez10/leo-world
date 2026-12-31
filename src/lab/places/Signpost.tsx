import { CONTENT, contentOf, type PlaceId } from '../../content/places';
import { Panel } from './Panel';

const content = contentOf('senal');
const stops = CONTENT.filter((place) => place.id !== 'senal');

type Props = { onGoTo: (id: PlaceId) => void; onClose: () => void };

/** Street signpost outdoors: introduces Leo, gives the world tour, and points the way to Casa. */
export default function Signpost({ onGoTo, onClose }: Props) {
  return (
    <Panel title={content.title} note="Recorrido al mundo" wide onClose={onClose}>
      <p className="lead">{content.lead}</p>
      <p>Camina por el camino de piedra para recorrer el planeta. Cada lugar guarda un proyecto:</p>
      <dl>
        {stops.map(({ id, place, title }) => (
          <div key={id}>
            <dt>{place}</dt>
            <dd>{title}</dd>
          </div>
        ))}
      </dl>
      <footer>
        <button type="button" className="main" onClick={() => onGoTo('casa')}>
          Conoce más de mí · Ir a Casa <kbd>E</kbd>
        </button>
      </footer>
    </Panel>
  );
}
