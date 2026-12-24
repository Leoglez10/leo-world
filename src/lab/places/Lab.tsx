import { useState } from 'react';
import { contentOf } from '../../content/places';
import { Links, Panel } from './Panel';
import { rebuild, type Worker } from './swap';

const content = contentOf('pulse');

type Props = { worker: Worker; onSwap: (worker: Worker) => void; onClose: () => void };

export default function Lab({ worker, onSwap, onClose }: Props) {
  const [draft, setDraft] = useState('');
  return (
    <Panel title={content.title} note="idea simulada" onClose={onClose}>
      <p className="lead">{content.lead}</p>
      <label htmlFor="draft">Escribe algo y luego cambia el backend</label>
      <input data-first id="draft" className="wide" value={draft} onChange={(event) => setDraft(event.target.value)} placeholder="Un texto a medias" autoComplete="off" />
      <p role="status">
        Responde el backend <strong>versión {worker.version}</strong>.
        {worker.failed ? ' La nueva versión falló y no entró.' : worker.version > 1 && ' Entró sin cerrar la ventana.'}
        {(worker.failed || worker.version > 1) && draft && ' Tu texto sigue ahí.'}
      </p>
      <div className="answers">
        <button type="button" className="main" onClick={() => onSwap(rebuild(worker, true))}>Cambiar el backend</button>
        <button type="button" onClick={() => onSwap(rebuild(worker, false))}>Cambiar por uno roto</button>
      </div>
      <Links content={content} />
    </Panel>
  );
}
