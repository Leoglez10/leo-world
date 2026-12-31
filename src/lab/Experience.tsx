import { Canvas, useFrame, useThree } from '@react-three/fiber';
import { Suspense, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { WebGPURenderer } from 'three/webgpu';
import { createGame } from './core/game';
import { world } from './core/shading';
import Sky from './core/Sky';
import Traveller from './core/Traveller';
import { useControls } from './core/useControls';
import { CONTENT, contentOf, type PlaceId } from '../content/places';
import Mailbox from './places/Mailbox';
import Signpost from './places/Signpost';
import Tour from './places/Tour';
import { PLACES } from './world/layout';
import Planet from './world/Planet';
import Room from './world/Room';
import { EXIT, roomOf, type Room as Plan } from './world/rooms';

/** Screen points per drawn pixel: the world is drawn small and enlarged without smoothing, as pixel art. */
const pixelSize = () => Math.min(4, Math.max(2, Math.round(innerHeight / 420)));
/** Milliseconds the curtain takes to close, as in site.css, and a little more for the room to be drawn behind it. */
const CURTAIN = 380;
const BEHIND = 160;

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

const Seen = () => <span className="done"> <span aria-hidden="true">✓</span><span className="visually-hidden">visitado</span></span>;

export default function Experience() {
  const device = useMemo(readDevice, []);
  const game = useMemo(createGame, []);
  const stage = useRef<HTMLDivElement>(null);
  const stick = useRef<HTMLDivElement>(null);
  const labels = useRef<HTMLDivElement>(null);
  const prompt = useRef<HTMLDivElement>(null);
  const opener = useRef<HTMLButtonElement>(null);
  const crossing = useRef(false);
  const [ready, setReady] = useState(false);
  const [covered, setCovered] = useState(false);
  const [room, setRoom] = useState<Plan | null>(null);
  /** A place of the planet or a stop of the room: within reach, and with its panel open. */
  const [near, setNear] = useState<string | null>(null);
  const [open, setOpen] = useState<string | null>(null);
  const [visited, setVisited] = useState<ReadonlySet<string>>(new Set());
  useControls(stage, stick, game);

  /** Day comes on leaving Nubi, and stays. */
  const [awake, setAwake] = useState(false);
  /** What a screen reader hears on coming out of a building. */
  const [news, setNews] = useState('');
  const mark = (id: string) => setVisited((all) => new Set(all).add(id));
  const onReady = useCallback(() => setReady(true), []);
  const onNear = useCallback((spot: string | null) => {
    setNear(spot);
    if (!spot && !game.guided) setOpen(null); // Walking away closes the panel.
    else if (game.autoOpen(spot)) {
      setOpen(spot);
      mark(spot);
    }
  }, [game]);
  const onLeave = useCallback(() => setOpen(null), []);

  /** Changes planet for room, or back, behind a curtain. */
  const cross = useCallback((change: () => void) => {
    if (crossing.current) return;
    const swap = () => {
      change();
      setOpen(null);
      setNear(null);
      setRoom(game.room);
      requestAnimationFrame(() => prompt.current?.focus({ preventScroll: true }));
    };
    if (device.calm) return swap();
    crossing.current = true;
    setCovered(true);
    setTimeout(() => {
      swap();
      setTimeout(() => {
        setCovered(false);
        crossing.current = false;
      }, BEHIND);
    }, CURTAIN);
  }, [device, game]);
  const exit = useCallback(() => cross(() => {
    const dawn = game.room?.id === 'nubi' && !awake;
    if (dawn) setAwake(true);
    setNews(dawn ? 'Se hizo de día en el planeta.' : 'Estás de vuelta en el planeta.');
    game.exit();
  }), [awake, cross, game]);
  /** Walks to a stop with its panel already open. */
  const visit = useCallback((stop: string) => {
    game.route = [game.spots.find((spot) => spot.id === stop)!.front.clone()];
    game.guided = stop;
    setOpen(stop);
    mark(stop);
  }, [game]);
  const enter = useCallback((spot: string) => {
    if (spot === EXIT) return exit();
    if (game.room) return visit(spot);
    const plan = roomOf(spot as PlaceId);
    if (plan) cross(() => { game.enter(plan); mark(spot); });
    else {
      game.route = [];
      setOpen(spot);
      mark(spot);
    }
  }, [cross, exit, game, visit]);
  const goTo = useCallback((id: PlaceId) => {
    setOpen(null);
    game.goTo(PLACES.find((place) => place.id === id)!);
  }, [game]);
  const close = useCallback(() => {
    game.rest();
    setOpen(null);
    requestAnimationFrame(() => (opener.current ?? prompt.current)?.focus({ preventScroll: true }));
  }, [game]);

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.repeat || event.metaKey || event.ctrlKey || event.altKey) return;
      if (event.key === 'Escape' && room) return open ? close() : exit();
      if (event.code !== 'KeyE') return;
      if (!room && open === 'senal') return goTo('casa');
      if (room && open) {
        const next = room.stops[room.stops.findIndex((stop) => stop.id === open) + 1];
        if (next) visit(next.id);
        else close();
      } else if (near && !open) enter(near);
      else if (room && !open) visit(room.stops[0]!.id);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [near, open, room, enter, exit, visit, close, goTo]);

  const dpr = useMemo(() => 1 / pixelSize(), []);

  if (!device.supported) {
    return <p className="notice">Este navegador no puede dibujar el planeta en 3D. <a href="#texto">Lee sobre los proyectos aquí abajo</a>.</p>;
  }

  const inside = room && contentOf(room.id);
  const main = !near ? (room ? 'Empezar el recorrido' : null)
    : near === EXIT ? 'Salir'
    : room ? `Ver: ${room.stops.find((stop) => stop.id === near)?.name}`
    : near === 'buzon' ? 'Abrir el buzón'
    : near === 'senal' ? 'Leer la señal' : `Entrar: ${contentOf(near as PlaceId).place}`;

  return (
    <>
      <div ref={stage} className="stage" data-ready={ready || undefined} data-awake={awake || undefined} data-room={room?.id}>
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
            <Traveller game={game} calm={device.calm} open={open} labels={labels} onNear={onNear} onArrive={enter} onLeave={onLeave} onExit={exit} />
            <group visible={!room}>
              <Sky />
              <Planet game={game} calm={device.calm} high={device.high} awake={awake} visited={visited} />
            </group>
            {room && <Room key={room.id} plan={room} calm={device.calm} />}
            <KeepPace />
            <Ready onReady={onReady} />
          </Suspense>
        </Canvas>
        <div ref={labels} className="labels" aria-hidden="true">
          {room
            ? room.stops.map(({ id, name }) => <span key={id}>{name}</span>)
            : PLACES.map(({ id }) => <span key={id}>{contentOf(id).place}</span>)}
        </div>
        <div ref={stick} className="stick" aria-hidden="true" />
      </div>
      <div className="curtain" data-on={covered || undefined} aria-hidden="true" />

      {ready && !open && (
        <div ref={prompt} className="prompt" tabIndex={-1}>
          {main ? (
            <button ref={opener} type="button" className="main" onClick={() => enter(near ?? room!.stops[0]!.id)}>{main} <kbd>E</kbd></button>
          ) : (
            <p>
              <span className="keys">Camina con WASD o las flechas, corre con Shift.</span>
              <span className="touch">Toca el suelo para caminar, o arrastra para dirigir.</span>
            </p>
          )}
          {room ? (
            <nav aria-label={`Recorrido: ${inside!.title}`}>
              {room.stops.map(({ id, name }) => (
                <button key={id} type="button" aria-current={near === id ? 'location' : undefined} onClick={() => visit(id)}>{name}{visited.has(id) && <Seen />}</button>
              ))}
              {near !== EXIT && <button type="button" onClick={exit}>Salir</button>}
            </nav>
          ) : (
            <nav aria-label="Lugares del planeta">
              {CONTENT.map(({ id, place }) => (
                <button key={id} type="button" aria-current={near === id ? 'location' : undefined} onClick={() => goTo(id)}>{place}{visited.has(id) && <Seen />}</button>
              ))}
            </nav>
          )}
        </div>
      )}
      {room && open && <Tour key={open} room={room} open={open} onVisit={visit} onClose={close} />}
      {!room && open === 'senal' && <Signpost onGoTo={goTo} onClose={close} />}
      {!room && open === 'buzon' && <Mailbox onClose={close} />}

      <p className="visually-hidden" role="status">{inside ? `Estás dentro: ${inside.title}. ${inside.lead}` : news}</p>
    </>
  );
}
