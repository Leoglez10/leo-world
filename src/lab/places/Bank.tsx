import { useState, type FormEvent } from 'react';
import { contentOf } from '../../content/places';
import { capture, CAPTURE_EXAMPLE, money, type Movement } from './capture';
import { Links, Panel } from './Panel';

const content = contentOf('banco');
/** Sample money, labelled as such on screen. */
const START_CENTS = 500_000;

type Props = { movements: Movement[]; onRecord: (movement: Movement) => void; onClose: () => void };

export default function Bank({ movements, onRecord, onClose }: Props) {
  const [line, setLine] = useState('');
  const [error, setError] = useState('');
  const left = movements.reduce((sum, { cents }) => sum - cents, START_CENTS);

  const submit = (event: FormEvent) => {
    event.preventDefault();
    const result = capture(line);
    if ('error' in result) return setError(result.error);
    setError('');
    setLine('');
    onRecord(result);
  };

  return (
    <Panel title={content.title} note="con dinero de ejemplo" onClose={onClose}>
      <p className="lead">{content.lead}</p>
      <p className="figure" role="status">{left < 0 ? 'Te pasaste por' : 'Libre este mes'} <strong>{money(Math.abs(left))}</strong></p>
      {movements.length > 0 && (
        <ul className="movements" aria-label="Movimientos">
          {movements.slice(-3).reverse().map(({ payee, cents, note }, i) => (
            <li key={movements.length - i}><span>{payee}{note && <small> {note}</small>}</span> <span>{money(-cents)}</span></li>
          ))}
        </ul>
      )}
      <form onSubmit={submit}>
        <label htmlFor="capture">Registra un gasto en una línea</label>
        <input
          data-first id="capture" value={line} onChange={(event) => setLine(event.target.value)} placeholder={CAPTURE_EXAMPLE}
          autoComplete="off" enterKeyHint="done" aria-invalid={!!error || undefined} aria-describedby="capture-error"
        />
        <button type="submit" className="main">Registrar</button>
      </form>
      <p id="capture-error" className="error" role="alert">{error}</p>
      <Links content={content} />
    </Panel>
  );
}
