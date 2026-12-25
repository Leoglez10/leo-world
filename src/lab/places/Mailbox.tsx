import { contentOf } from '../../content/places';
import { Links, Panel } from './Panel';

const content = contentOf('buzon');

export default function Mailbox({ onClose }: { onClose: () => void }) {
  return (
    <Panel title={content.title} onClose={onClose}>
      <p className="lead">{content.lead}</p>
      <Links links={content.links} />
    </Panel>
  );
}
