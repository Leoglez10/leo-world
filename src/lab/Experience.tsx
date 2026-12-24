import { Canvas, useFrame, useThree } from '@react-three/fiber';
import { Suspense, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { WebGPURenderer } from 'three/webgpu';
import { createGame } from './core/game';
import { world } from './core/shading';
import Sky from './core/Sky';
import Traveller from './core/Traveller';
import { useControls } from './core/useControls';
import { CONTENT, contentOf, type PlaceId } from '../content/places';
import Bank from './places/Bank';
import type { Movement } from './places/capture';
import Gym from './places/Gym';
import Home from './places/Home';
import Lab from './places/Lab';
import Mailbox from './places/Mailbox';
import { FIRST_WORKER } from './places/swap';
import Terminal from './places/Terminal';
import { PLACES, routeTo } from './world/layout';
import Planet from './world/Planet';

/** Screen points per drawn pixel: the world is drawn small and enlarged without smoothing, as pixel art. */
const pixelSize = () => Math.min(4, Math.max(2, Math.round(innerHeight / 420)));

function readDevice() {
  const query = new URLSearchParams(location.search);
  const weak = matchMedia('(pointer: coarse)').matches || navigator.hardwareConcurrency <= 4;
  const asked = query.get('quality');
  return {
    high: asked ? asked === 'high' : !weak,
    forceWebGL: query.get('backend') === 'webgl2' || !navigator.gpu,
    supported: !!document.createElement('canvas').getContext('webgl2'),
    calm: matchMedia('(prefers-reduced-motion: reduce)').matches,
  };
}

/** Makes the pixels bigger when frames run long. ponytail: it never goes back up; reload to retry. */
function KeepPace() {
  const setDpr = useThree((state) => state.setDpr);
  const seen = useRef({ frames: 0, time: 0 });
  useFrame(({ gl, viewport }, delta) => {
    if (delta > 0.25) return; // A hidden tab or a shader compiling, not a slow device.
    const { current } = seen;
    current.frames++;
    current.time += delta;
    if (current.frames < 90) return;
    const average = (current.time / current.frames) * 1000;
    gl.domElement.dataset.ms = average.toFixed(1);
    if (average > 21 && viewport.dpr > 0.26) setDpr(1 / (Math.round(1 / viewport.dpr) + 1));
    seen.current = { frames: 0, time: 0 };
  });
  return null;
}

/** Runs once everything inside Suspense has loaded. */
function Ready({ onReady }: { onReady: () => void }) {
  useEffect(onReady, [onReady]);
  return null;
}

export default function Experience() {
  const device = useMemo(readDevice, []);
  const game = useMemo(createGame, []);
  const stage = useRef<HTMLDivElement>(null);
  const stick = useRef<HTMLDivElement>(null);
  const labels = useRef<HTMLDivElement>(null);
  const opener = useRef<HTMLButtonElement>(null);
  const [ready, setReady] = useState(false);
  const [near, setNear] = useState<PlaceId | null>(null);
  const [open, setOpen] = useState<PlaceId | null>(null);
  const [buckets, setBuckets] = useState<string[]>([]);
  const [movements, setMovements] = useState<Movement[]>([]);
  const [worker, setWorker] = useState(FIRST_WORKER);
  const [streak, setStreak] = useState(0);
  const [visited, setVisited] = useState<ReadonlySet<PlaceId>>(new Set());
  useControls(stage, stick, game);

  const awake = buckets.length > 0;
  const onReady = useCallback(() => setReady(true), []);
  const onNear = useCallback((place: PlaceId | null) => {
    setNear(place);
    if (!place) setOpen(null); // Walking away closes the panel.
  }, []);
  const onLeave = useCallback(() => setOpen(null), []);
  const enter = useCallback((place: PlaceId) => {
    game.route = [];
    setOpen(place);
    setVisited((all) => new Set(all).add(place));
  }, [game]);
  const goTo = (id: PlaceId) => {
    game.route = routeTo(game.walker.up, PLACES.find((place) => place.id === id)!);
  };
  const close = useCallback(() => {
    setOpen(null);
    requestAnimationFrame(() => opener.current?.focus());
  }, []);

  useEffect(() => {
    if (!near || open) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.code !== 'KeyE' || event.repeat || event.metaKey || event.ctrlKey || event.altKey) return;
      event.preventDefault(); // Or the letter lands in the panel's input.
      enter(near);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [near, open, enter]);

  const dpr = useMemo(() => 1 / pixelSize(), []);

  if (!device.supported) {
    return <p className="notice">Este navegador no puede dibujar el planeta en 3D. <a href="#texto">Lee sobre los proyectos aquí abajo</a>.</p>;
  }

  return (
    <>
      <div ref={stage} className="stage" data-ready={ready || undefined} data-awake={awake || undefined}>
        <Canvas
          flat dpr={dpr} aria-hidden="true" scene={{ background: world.sky.value }}
          camera={{ fov: 38, near: 0.5, far: 200, position: [0, 15, 6] }}
          gl={async ({ canvas }) => {
            const renderer = new WebGPURenderer({ canvas: canvas as HTMLCanvasElement, antialias: false, forceWebGL: device.forceWebGL, powerPreference: 'high-performance' });
            await renderer.init();
            (canvas as HTMLCanvasElement).dataset.backend = 'isWebGPUBackend' in renderer.backend ? 'webgpu' : 'webgl2';
            return renderer;
          }}
        >
          <Suspense fallback={null}>
            <Sky />
            <Traveller game={game} calm={device.calm} open={open} labels={labels} onNear={onNear} onLeave={onLeave} />
            <Planet game={game} calm={device.calm} high={device.high} awake={awake} movements={movements.length} streak={streak} worker={worker} mail={visited.has('buzon')} />
            <KeepPace />
            <Ready onReady={onReady} />
          </Suspense>
        </Canvas>
        <div ref={labels} className="labels" aria-hidden="true">
          {PLACES.map(({ id }) => <span key={id}>{contentOf(id).place}</span>)}
        </div>
        <div ref={stick} className="stick" aria-hidden="true" />
      </div>

      {ready && !open && (
        <div className="prompt">
          {near ? (
            <button ref={opener} type="button" className="main" onClick={() => enter(near)}>
              {near === 'nubi' ? 'Abrir la terminal de Nubi' : `Entrar: ${contentOf(near).place}`} <kbd>E</kbd>
            </button>
          ) : (
            <p>
              <span className="keys">Camina con WASD o las flechas, corre con Shift.</span>
              <span className="touch">Toca el suelo para caminar, o arrastra para dirigir.</span>
            </p>
          )}
          <nav aria-label="Lugares del planeta">
            {CONTENT.map(({ id, place }) => (
              <button key={id} type="button" aria-current={near === id ? 'location' : undefined} onClick={() => goTo(id)}>
                {place}{visited.has(id) && <span className="done"> <span aria-hidden="true">✓</span><span className="visually-hidden">visitado</span></span>}
              </button>
            ))}
          </nav>
        </div>
      )}
      {open === 'casa' && <Home onClose={close} />}
      {open === 'banco' && <Bank movements={movements} onRecord={(movement) => setMovements((all) => [...all, movement])} onClose={close} />}
      {open === 'gym' && <Gym streak={streak} onDay={(counts) => setStreak((days) => (counts ? days + 1 : 0))} onClose={close} />}
      {open === 'pulse' && <Lab worker={worker} onSwap={setWorker} onClose={close} />}
      {open === 'buzon' && <Mailbox onClose={close} />}
      {open === 'nubi' && <Terminal buckets={buckets} onCreate={(name) => setBuckets((all) => [...all, name])} onClose={close} />}

      <p className="visually-hidden" role="status">{awake && 'Bucket creado. Se hizo de día en el planeta.'}</p>
    </>
  );
}
