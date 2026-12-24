import { contentOf } from '../../content/places';
import { Links, Panel } from './Panel';

const content = contentOf('casa');

export default function Home({ onClose }: { onClose: () => void }) {
  return (
    <Panel title={content.title} onClose={onClose}>
      <p className="lead">{content.lead}</p>
      <p>{content.body[0]}</p>
      <dl>{content.facts.map(([term, fact]) => <div key={term}><dt>{term}</dt><dd>{fact}</dd></div>)}</dl>
      <Links content={content} />
    </Panel>
  );
}
