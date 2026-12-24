import { useEffect, useRef, useState, type FormEvent } from 'react';
import { EXAMPLE, run } from './aws';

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
  const panel = useRef<HTMLElement>(null);
  const log = useRef<HTMLDivElement>(null);
  const done = buckets.length > 0;

  useEffect(() => input.current?.focus({ preventScroll: true }), []);
  useEffect(() => void log.current?.scrollTo({ top: log.current.scrollHeight }), [entries]);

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
    <section ref={panel} className="terminal" aria-labelledby="terminal-title" onKeyDown={(event) => event.key === 'Escape' && onClose()}>
      <header>
        <h2 id="terminal-title">Nubi <span>terminal simulada</span></h2>
        <button type="button" onClick={onClose}>Cerrar</button>
      </header>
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
          ref={input} id="command" value={line} onChange={(event) => setLine(event.target.value)} placeholder={EXAMPLE}
          autoCapitalize="none" autoComplete="off" autoCorrect="off" spellCheck={false} enterKeyHint="go"
        />
        <button type="submit" className="main">Ejecutar</button>
      </form>
      {done ? (
        <p className="after">
          Así enseña Nubi: practicas AWS en tu computadora, sin cuenta ni cobros.{' '}
          <a href="https://leoglez10.github.io/nubi/">Conocer Nubi</a> <a href="https://github.com/Leoglez10/nubi">Ver el código</a>
        </p>
      ) : (
        <p className="after"><button type="button" onClick={() => { setLine(EXAMPLE); input.current?.focus(); }}>Escribir el ejemplo</button></p>
      )}
    </section>
  );
}
