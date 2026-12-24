import { Canvas, useFrame, useThree } from '@react-three/fiber';
import { Suspense, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { WebGPURenderer } from 'three/webgpu';
import { createGame } from './core/game';
import { NIGHT } from './core/shading';
import Sky from './core/Sky';
import Traveller from './core/Traveller';
import { useControls } from './core/useControls';
import { STATION } from './nubi/layout';
import NubiPlanet from './nubi/NubiPlanet';
import Terminal from './nubi/Terminal';

/** Most pixels a frame may have, by device: a big screen gets fewer pixels per point, not a slower game. */
const PIXELS = { high: 3.4e6, low: 1.5e6 };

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

/** Lowers the resolution when frames run long. ponytail: it never goes back up; reload to retry. */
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
    if (average > 21 && viewport.dpr > 0.6) setDpr(Math.max(0.6, viewport.dpr * 0.85));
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
  const opener = useRef<HTMLButtonElement>(null);
  const [ready, setReady] = useState(false);
  const [near, setNear] = useState(false);
  const [open, setOpen] = useState(false);
  const [buckets, setBuckets] = useState<string[]>([]);
  useControls(stage, stick, game);

  const awake = buckets.length > 0;
  const onReady = useCallback(() => setReady(true), []);
  const onNear = useCallback((isNear: boolean) => {
    setNear(isNear);
    if (!isNear) setOpen(false); // Walking away puts the terminal down.
  }, []);
  const close = useCallback(() => {
    setOpen(false);
    requestAnimationFrame(() => opener.current?.focus());
  }, []);

  useEffect(() => {
    if (!near || open) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.code !== 'KeyE' || event.metaKey || event.ctrlKey || event.altKey) return;
      event.preventDefault(); // Or the letter lands in the terminal's input.
      setOpen(true);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [near, open]);

  const dpr = useMemo(() => {
    const budget = device.high ? PIXELS.high : PIXELS.low;
    return Math.min(devicePixelRatio, 2, Math.sqrt(budget / (innerWidth * innerHeight)));
  }, [device]);

  if (!device.supported) {
    return <p className="notice">Este navegador no puede dibujar el planeta en 3D. <a href="#nubi">Lee sobre Nubi aquí abajo</a>.</p>;
  }

  return (
    <>
      <div ref={stage} className="stage" data-ready={ready || undefined} data-awake={awake || undefined}>
        <Canvas
          flat dpr={dpr} aria-hidden="true" scene={{ background: NIGHT }}
          camera={{ fov: 38, near: 0.5, far: 200, position: [0, 15, 6] }}
          gl={async ({ canvas }) => {
            const renderer = new WebGPURenderer({ canvas: canvas as HTMLCanvasElement, antialias: device.high, forceWebGL: device.forceWebGL, powerPreference: 'high-performance' });
            await renderer.init();
            (canvas as HTMLCanvasElement).dataset.backend = 'isWebGPUBackend' in renderer.backend ? 'webgpu' : 'webgl2';
            return renderer;
          }}
        >
          <Suspense fallback={null}>
            <Sky />
            <Traveller game={game} calm={device.calm} onNear={onNear} />
            <NubiPlanet game={game} calm={device.calm} high={device.high} awake={awake} />
            <KeepPace />
            <Ready onReady={onReady} />
          </Suspense>
        </Canvas>
        <div ref={stick} className="stick" aria-hidden="true" />
      </div>

      {ready && !open && (
        <div className="prompt">
          {near ? (
            <button ref={opener} type="button" className="main" onClick={() => setOpen(true)}>
              {awake ? 'Volver a la terminal' : 'Abrir la terminal'} <kbd>E</kbd>
            </button>
          ) : (
            <>
              <p>
                {awake ? 'El planeta está encendido. Dale la vuelta.' : <>
                  <span className="keys">Camina con las flechas o WASD, o haz clic en el suelo.</span>
                  <span className="touch">Toca el suelo para caminar, o arrastra para dirigir.</span>
                </>}
              </p>
              <button ref={opener} type="button" onClick={() => void (game.target = STATION.up.clone())}>Ir a la nube</button>
            </>
          )}
        </div>
      )}
      {open && <Terminal buckets={buckets} onCreate={(name) => setBuckets((all) => [...all, name])} onClose={close} />}
      <p className="visually-hidden" role="status">{awake && 'Bucket creado. El planeta de Nubi se encendió.'}</p>
    </>
  );
}
