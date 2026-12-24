import { useEffect, useRef, useState, type FormEvent } from 'react';
import { contentOf } from '../../content/places';
import { EXAMPLE, run } from './aws';
import { Links, Panel } from './Panel';

type Entry = { command?: string; output: string; ok: boolean };
type Props = { buckets: string[]; onCreate: (name: string) => void; onClose: () => void };

const welcome = (buckets: string[]): Entry => ({
  ok: true,
  output: buckets.length ? `En la nube: ${buckets.join(', ')}` : 'La nube está vacía. Crea un bucket para encender el planeta.',
});

export default function Terminal({ buckets, onCreate, onClose }: Props) {
  const [entries, setEntries] = useState<Entry[]>(() => [welcome(buckets)]);
  const [line, setLine] = useState('');
  const input = useRef<HTMLInputElement>(null);
  const log = useRef<HTMLDivElement>(null);
  const done = buckets.length > 0;

  useEffect(() => void log.current?.scrollTo({ top: log.current.scrollHeight }), [entries]);

  const submit = (event: FormEvent) => {
    event.preventDefault();
    if (!line.trim()) return;
    const { ok, output, bucket } = run(line, buckets);
    setEntries((all) => [...all, { command: line, ok, output }]);
    if (!ok) return;
    setLine('');
    if (bucket) {
      onCreate(bucket);
      input.current?.blur(); // Puts the phone keyboard away so the planet can be seen waking up.
    }
  };

  return (
    <Panel title="Nubi" note="terminal simulada" onClose={onClose}>
      <div ref={log} className="log" role="log" tabIndex={0} aria-label="Salida de la terminal">
        {entries.map(({ command, output, ok }, i) => (
          <div key={i}>
            {command && <p className="command">{command}</p>}
            <pre data-error={!ok || undefined}>{output}</pre>
          </div>
        ))}
      </div>
      <form onSubmit={submit}>
        <label htmlFor="command">Comando</label>
        <input
          data-first ref={input} id="command" value={line} onChange={(event) => setLine(event.target.value)} placeholder={EXAMPLE}
          autoCapitalize="none" autoComplete="off" autoCorrect="off" spellCheck={false} enterKeyHint="go"
        />
        <button type="submit" className="main">Ejecutar</button>
      </form>
      {done ? (
        <>
          <p>Así enseña Nubi: practicas AWS en tu computadora, sin cuenta ni cobros.</p>
          <Links content={contentOf('nubi')} />
        </>
      ) : (
        <p><button type="button" onClick={() => { setLine(EXAMPLE); input.current?.focus(); }}>Escribir el ejemplo</button></p>
      )}
    </Panel>
  );
}
