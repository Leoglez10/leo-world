import { useFrame } from '@react-three/fiber';
import { useEffect, useMemo, useRef, useState } from 'react';
import { BoxGeometry, SRGBColorSpace, TextureLoader, type BufferGeometry, type Group, type Texture } from 'three';
import { mergeVertices } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import type { Picture, PlaceId, Prop } from '../../content/places';
import { seeded } from '../core/ground';
import { Part } from '../core/Instances';
import { useModels } from '../core/models';
import { bricks, cloudMaterial, floorboards, glow, matte, outline, photo, world } from '../core/shading';
import { ROOM_RADIUS, type Room as Plan } from './rooms';
import { languageLogoMaterial, type LanguageLogo } from './pixelLogos';

type Look = { floor: [string, string, number, number]; wall: string; trim: string; rug: string; beyond: string };

/** Floor: two colours and the size of each board or tile. */
const LOOKS: Record<Exclude<PlaceId, 'buzon' | 'senal'>, Look> = {
  casa: { floor: ['#b9834f', '#a87343', 0.32, 40], wall: '#ead9b5', trim: '#8a5a3c', rug: '#c2574a', beyond: '#2a2035' },
  banco: { floor: ['#e8e1d2', '#b9c4d6', 0.7, 0.7], wall: '#cfd9e6', trim: '#f2bd4a', rug: '#345f9c', beyond: '#1a2440' },
  gym: { floor: ['#474b59', '#3d414e', 0.9, 0.9], wall: '#c9705a', trim: '#4b5468', rug: '#2f3340', beyond: '#241d27' },
  nubi: { floor: ['#ffffff', '#e6f1fb', 1.1, 1.1], wall: '#ffffff', trim: '#ff9a55', rug: '#bfdcf3', beyond: '#8fc4e8' },
  pulse: { floor: ['#d3dbe4', '#c2ccd8', 0.6, 0.6], wall: '#e4eaf0', trim: '#4b5468', rug: '#79b8d1', beyond: '#16283a' },
  escuela: { floor: ['#d9c7a8', '#cbb796', 0.55, 0.55], wall: '#efe6d2', trim: '#a8533f', rug: '#3c6e5c', beyond: '#222838' },
  arcade: { floor: ['#282c4a', '#202440', 0.7, 0.7], wall: '#31375c', trim: '#f2bd4a', rug: '#4f7fbd', beyond: '#14172b' },
};

const LINE = outline('#2c2a3f');
const once = <K, V>(make: (key: K) => V) => {
  const made = new Map<K, V>();
  return (key: K) => made.get(key) ?? (made.set(key, make(key)), made.get(key)!);
};
const paint = once(matte);
const light = once((hex: string) => glow(hex));
const box = once((key: string) => {
  const [w, h, d] = key.split(' ').map(Number);
  const shape = new BoxGeometry(w, h, d);
  // The outline grows along the normals, so its corners must be shared or they would come apart.
  const hull = new BoxGeometry(w, h, d);
  hull.deleteAttribute('uv');
  hull.deleteAttribute('normal');
  const line = mergeVertices(hull);
  line.computeVertexNormals();
  return { shape, line };
});

type BlockProps = { size: [number, number, number]; at: [number, number, number]; color: string; shine?: boolean; tilt?: number };
function Block({ size, at, color, shine, tilt = 0 }: BlockProps) {
  const { shape, line } = box(size.join(' '));
  return (
    <group position={at} rotation={[0, 0, tilt]}>
      <mesh geometry={shape} material={shine ? light(color) : paint(color)} />
      {!shine && <mesh geometry={line} material={LINE} />}
    </group>
  );
}

function Desk() {
  return (
    <>
      <Block size={[1.5, 0.07, 0.62]} at={[0, 0.76, 0.42]} color="#a8733f" />
      {[-0.66, 0.66].map((x) => <Block key={x} size={[0.1, 0.72, 0.52]} at={[x, 0.36, 0.42]} color="#8a5a3c" />)}
      <Block size={[0.12, 0.2, 0.1]} at={[0, 0.88, 0.3]} color="#4b5468" />
      <Block size={[0.98, 0.62, 0.07]} at={[0, 1.24, 0.32]} color="#4b5468" />
      <Block shine size={[0.88, 0.52, 0.02]} at={[0, 1.24, 0.36]} color="#14233f" />
      {[[0.34, '#ff9a55'], [0.52, '#7de0a6'], [0.26, '#a9b8e0'], [0.44, '#7de0a6'], [0.3, '#ff9a55']].map(([width, color], i) => (
        <Block key={i} shine size={[width as number, 0.04, 0.01]} at={[-0.36 + (width as number) / 2 + (i % 3) * 0.05, 1.42 - i * 0.085, 0.375]} color={color as string} />
      ))}
      <Block size={[0.6, 0.03, 0.2]} at={[0, 0.81, 0.6]} color="#e4eaf0" />
      <Block size={[0.1, 0.13, 0.1]} at={[0.56, 0.86, 0.5]} color="#d8503f" />
    </>
  );
}

const SPINES = ['#d8503f', '#4f7fbd', '#f2bd4a', '#5da845', '#e4eaf0', '#7a5aa8'];
function Shelf() {
  const books = useMemo(() => {
    const random = seeded(12);
    return [0.42, 0.92, 1.42].flatMap((y) => {
      let x = -0.62;
      return Array.from({ length: 9 }, () => {
        const wide = 0.07 + random() * 0.05, tall = 0.24 + random() * 0.12;
        x += wide + 0.012;
        return { size: [wide, tall, 0.22] as [number, number, number], at: [x - wide / 2, y + tall / 2, 0.24] as [number, number, number], color: SPINES[Math.floor(random() * SPINES.length)]! };
      });
    });
  }, []);
  return (
    <>
      <Block size={[1.56, 2, 0.08]} at={[0, 1, 0.06]} color="#7a4d30" />
      {[-0.75, 0.75].map((x) => <Block key={x} size={[0.08, 2, 0.4]} at={[x, 1, 0.22]} color="#a8733f" />)}
      {[0.06, 0.4, 0.9, 1.4, 1.98].map((y) => <Block key={y} size={[1.5, 0.06, 0.4]} at={[0, y, 0.22]} color="#a8733f" />)}
      {books.map((book, i) => <Block key={i} {...book} />)}
      <Block size={[0.24, 0.24, 0.2]} at={[0.5, 0.55, 0.26]} color="#ff8a3a" />
      <Block shine size={[0.14, 0.2, 0.14]} at={[0.52, 1.56, 0.26]} color="#ffc46b" />
    </>
  );
}

/** A slate with three questions, two of them ticked. */
function Board() {
  return (
    <>
      <Block size={[1.8, 1.24, 0.07]} at={[0, 1.4, 0.05]} color="#a8733f" />
      <Block size={[1.64, 1.08, 0.04]} at={[0, 1.4, 0.09]} color="#2f5548" />
      {[0, 1, 2].map((i) => (
        <group key={i} position={[0, 1.7 - i * 0.3, 0.12]}>
          <Block shine size={[0.17, 0.17, 0.01]} at={[-0.6, 0, 0]} color={i < 2 ? '#7de0a6' : '#ff7a5c'} />
          <Block shine size={[[0.86, 0.6, 0.74][i]!, 0.05, 0.01]} at={[-0.4 + [0.86, 0.6, 0.74][i]! / 2, 0.035, 0]} color="#dfe5ec" />
          <Block shine size={[[0.5, 0.72, 0.4][i]!, 0.05, 0.01]} at={[-0.4 + [0.5, 0.72, 0.4][i]! / 2, -0.055, 0]} color="#8fb0a3" />
        </group>
      ))}
    </>
  );
}

/** One step for every rank, from Recluta to Dios. */
function Ranks() {
  return (
    <>
      {Array.from({ length: 8 }, (_, i) => {
        const tall = 0.18 + i * 0.2;
        return <Block key={i} size={[0.2, tall, 0.34]} at={[-0.77 + i * 0.22, tall / 2, 0.3]} color={i === 7 ? '#f2bd4a' : i % 2 ? '#7f8aa0' : '#5d6880'} />;
      })}
      <Block shine size={[0.14, 0.14, 0.14]} at={[0.77, 1.76, 0.3]} color="#ffd873" tilt={Math.PI / 4} />
    </>
  );
}

const PROPS: Record<Prop, () => React.JSX.Element> = { desk: Desk, shelf: Shelf, board: Board, ranks: Ranks };

function Photo({ src, width, height }: { src: string; width: number; height: number }) {
  // Not useLoader: a picture that fails to load would throw and take the whole world with it.
  const [material, setMaterial] = useState<ReturnType<typeof photo> | null>(null);
  useEffect(() => {
    let gone = false;
    let map: Texture | undefined;
    new TextureLoader().loadAsync(src).then((loaded) => {
      if (gone) return loaded.dispose();
      map = loaded;
      map.colorSpace = SRGBColorSpace;
      setMaterial(photo(map));
    }, () => {}); // The frame stays empty; the panel still tells the story.
    return () => {
      gone = true;
      map?.dispose();
    };
  }, [src]);
  return material && <mesh material={material} position={[0, 0, 0.055]}><planeGeometry args={[width, height]} /></mesh>;
}

/** A picture in its frame, with a lamp over it. */
function Frame({ show, trim }: { show: Picture; trim: string }) {
  const tall = Math.min(1.5, (1.72 * show.height) / show.width);
  const wide = (tall * show.width) / show.height;
  return (
    <group position={[0, 1.42, 0.05]}>
      <Block size={[Number((wide + 0.14).toFixed(2)), Number((tall + 0.14).toFixed(2)), 0.08]} at={[0, 0, 0]} color={trim} />
      <Photo src={show.src} width={wide} height={tall} />
      <Block shine size={[0.5, 0.05, 0.1]} at={[0, tall / 2 + 0.17, 0.12]} color="#ffe2a8" />
    </group>
  );
}

/** What tells one room from another, against the walls and out of the way. */
function Decor({ id, half, back, calm }: { id: PlaceId; half: number; back: number; calm: boolean }) {
  const model = useModels();
  const moving = useRef<Group>(null);
  const cloud = useMemo(() => cloudMaterial(1), []);
  useFrame(({ clock }, delta) => {
    if (!moving.current || calm) return;
    if (id === 'banco') moving.current.rotation.y += delta;
    if (id === 'nubi') moving.current.position.y = Math.sin(clock.elapsedTime * 0.7) * 0.08;
  });
  const part = (shape: BufferGeometry, color: string) => <Part geometry={shape} material={paint(color)} line={LINE} />;
  const side = half - 0.55;
  const plant = (x: number, z: number) => (
    <group position={[x, 0, z]}>
      <group scale={0.62} position={[0, 0.02, 0]}>{part(model('Bucket'), '#d0705a')}</group>
      <group scale={0.8} position={[0, 0.42, 0]}>{part(model('Bush'), '#5da845')}</group>
    </group>
  );

  if (id === 'casa') return <>{plant(-side, back + 0.6)}{plant(side, back + 0.6)}<Block size={[0.5, 0.42, 1]} at={[-side, 0.21, 0.2]} color="#4f7fbd" /><Block size={[0.16, 0.8, 1.1]} at={[-side - 0.3, 0.4, 0.2]} color="#446fa6" /></>;
  if (id === 'banco') return (
    <>
      {[-side, side].map((x) => [back + 0.45, 0.4].map((z) => (
        <group key={`${x} ${z}`} position={[x, 0, z]}>
          <Block size={[0.62, 0.16, 0.62]} at={[0, 0.08, 0]} color="#ece6d8" />
          <Block size={[0.4, 2.3, 0.4]} at={[0, 1.3, 0]} color="#ece6d8" />
          <Block size={[0.62, 0.16, 0.62]} at={[0, 2.5, 0]} color="#ece6d8" />
        </group>
      )))}
      <group position={[side, 0, -0.9]}>
        <Block size={[0.6, 0.5, 0.6]} at={[0, 0.25, 0]} color="#345f9c" />
        <group ref={moving} position={[0, 0.85, 0]} scale={1.4}>{part(model('Coin'), '#f2bd4a')}</group>
      </group>
    </>
  );
  if (id === 'gym') return (
    <>
      <group position={[-side, 0.62, -0.7]} rotation={[0, Math.PI / 2, 0]}>
        {part(model('BarbellBar'), '#7f8aa0')}{part(model('BarbellPlates'), '#d8503f')}
      </group>
      {[-1.05, -0.35].map((z) => <Block key={z} size={[0.3, 0.6, 0.1]} at={[-side, 0.3, z]} color="#4b5468" />)}
      <Block size={[0.5, 0.12, 1.4]} at={[side, 0.46, -0.7]} color="#d8503f" />
      {[-1.2, -0.2].map((z) => <Block key={z} size={[0.4, 0.4, 0.1]} at={[side, 0.2, z]} color="#4b5468" />)}
    </>
  );
  if (id === 'nubi') return (
    <>
      <group ref={moving}>
        {[-1, 1].map((x) => <mesh key={x} geometry={model('CloudMain')} material={cloud} position={[x * (half + 0.2), 0.3, back - 0.4]} scale={0.95} />)}
        {[-0.62, 0, 0.62].map((x, i) => <mesh key={x} geometry={model(i % 2 ? 'CloudSmallA' : 'CloudSmallB')} material={cloud} position={[x * half, 0.1, back - 1.3]} scale={1.8} />)}
      </group>
      <group position={[-side, 0.1, -0.5]} scale={1.1}>{part(model('Bucket'), '#f08a3c')}</group>
      <group position={[side, 0.1, -0.5]} scale={1.1}>{part(model('Bucket'), '#f08a3c')}</group>
    </>
  );
  if (id === 'escuela') return (
    <>
      {plant(-side, back + 0.6)}
      {plant(side, back + 0.6)}
      {/* Classroom lockers on the left, supply shelf on the right. */}
      <Block size={[0.5, 1.65, 0.85]} at={[-side, 0.825, 0.1]} color="#4f7fbd" />
      <Block size={[0.45, 0.75, 0.85]} at={[side, 0.375, 0.1]} color="#a8733f" />
    </>
  );
  if (id === 'arcade') {
    const wallLogos: [LanguageLogo, number][] = [['java', -1.8], ['js', -0.6], ['ts', 0.6], ['py', 1.8]];
    return (
      <>
        {/* Side retro arcade cabinets displaying pixel-art language logos on their screens and sides. */}
        {([[-side, 'java', 'js'], [side, 'py', 'ts']] as [number, LanguageLogo, LanguageLogo][]).map(([x, screenLogo, sideLogo]) => (
          <group key={x} position={[x, 0, -0.35]}>
            <Block size={[0.58, 1.52, 0.64]} at={[0, 0.76, 0]} color="#4b5468" />
            <Block shine size={[0.44, 0.12, 0.04]} at={[0, 1.4, 0.32]} color="#f2bd4a" />
            <Block size={[0.6, 0.1, 0.24]} at={[0, 0.78, 0.4]} color="#d8503f" />
            <mesh position={[0, 1.12, 0.335]} material={languageLogoMaterial(screenLogo)}>
              <planeGeometry args={[0.38, 0.38]} />
            </mesh>
            <mesh position={[x < 0 ? 0.3 : -0.3, 1.08, 0]} rotation={[0, x < 0 ? Math.PI / 2 : -Math.PI / 2, 0]} material={languageLogoMaterial(sideLogo)}>
              <planeGeometry args={[0.34, 0.34]} />
            </mesh>
          </group>
        ))}
        {/* Framed pixel-art language plaques across the upper back wall. */}
        {wallLogos.map(([logo, x]) => (
          <group key={logo} position={[x, 2.38, back + 0.03]}>
            <Block size={[0.46, 0.46, 0.05]} at={[0, 0, 0]} color="#f2bd4a" />
            <mesh position={[0, 0, 0.032]} material={languageLogoMaterial(logo)}>
              <planeGeometry args={[0.38, 0.38]} />
            </mesh>
          </group>
        ))}
        {/* Side-wall pixel-art language posters. */}
        {([[-half + 0.03, Math.PI / 2, 'js', 'ts'], [half - 0.03, -Math.PI / 2, 'java', 'py']] as [number, number, LanguageLogo, LanguageLogo][]).map(([x, rot, top, bottom]) => (
          <group key={x} position={[x, 0, 0]} rotation={[0, rot, 0]}>
            <group position={[1.2, 1.75, 0]}>
              <Block size={[0.62, 0.62, 0.05]} at={[0, 0, 0]} color="#f2bd4a" />
              <mesh position={[0, 0, 0.032]} material={languageLogoMaterial(top)}>
                <planeGeometry args={[0.52, 0.52]} />
              </mesh>
            </group>
            <group position={[-0.2, 1.75, 0]}>
              <Block size={[0.62, 0.62, 0.05]} at={[0, 0, 0]} color="#f2bd4a" />
              <mesh position={[0, 0, 0.032]} material={languageLogoMaterial(bottom)}>
                <planeGeometry args={[0.52, 0.52]} />
              </mesh>
            </group>
          </group>
        ))}
      </>
    );
  }
  return (
    <>
      {[-1, 0].map((z) => (
        <group key={z} position={[side, 0, z]}>
          <Block size={[0.6, 1.7, 0.7]} at={[0, 0.85, 0]} color="#4b5468" />
          {[0.4, 0.7, 1, 1.3].map((y, i) => <Block key={y} shine size={[0.02, 0.06, 0.4]} at={[-0.31, y, 0]} color={i % 2 ? '#7de0a6' : '#79b8d1'} />)}
        </group>
      ))}
      {plant(-side, 0.2)}
    </>
  );
}

/** A building from the inside, open towards the camera like a doll's house. Each stop of the tour hangs or stands at the back. */
export default function Room({ plan, calm }: { plan: Plan; calm: boolean }) {
  const { id, half, back, front, stops } = plan;
  const look = LOOKS[id as keyof typeof LOOKS];
  const floor = useMemo(() => floorboards(...look.floor), [look]);
  const brick = useMemo(() => (id === 'gym' ? bricks() : null), [id]);
  const depth = front + 0.4 - back;
  const middle = (front + 0.4 + back) / 2;

  useFrame(() => {
    world.wave.value = 4; // Indoors the lamps are on.
    world.sky.value.set(look.beyond);
  });

  return (
    <group position={[0, ROOM_RADIUS, 0]}>
      <mesh material={floor} position={[0, -0.15, middle]}><boxGeometry args={[half * 2, 0.3, depth]} /></mesh>
      <Block size={[half * 0.9, 0.02, 1.5]} at={[0, 0.01, 0]} color={look.rug} />
      <Block size={[1.1, 0.03, 0.5]} at={[0, 0.02, front - 0.05]} color={look.trim} />
      {id !== 'nubi' && (
        <>
          <mesh material={brick ?? paint(look.wall)} position={[0, 1.4, back - 0.1]}><boxGeometry args={[half * 2 + 0.4, 2.8, 0.2]} /></mesh>
          {[-1, 1].map((x) => (
            <group key={x}>
              <mesh material={brick ?? paint(look.wall)} position={[x * (half + 0.1), 1.4, middle - 0.7]}><boxGeometry args={[0.2, 2.8, depth - 1.4]} /></mesh>
              <Block size={[0.3, 0.12, Number((depth - 1.3).toFixed(2))]} at={[x * (half + 0.1), 2.84, middle - 0.7]} color={look.trim} />
            </group>
          ))}
          <Block size={[Number((half * 2 + 0.5).toFixed(2)), 0.12, 0.3]} at={[0, 2.84, back - 0.1]} color={look.trim} />
          <Block size={[Number((half * 2).toFixed(2)), 0.14, 0.05]} at={[0, 0.07, back + 0.02]} color={look.trim} />
        </>
      )}
      {stops.map(({ id: stop, x, show }) => {
        const Furniture = typeof show === 'string' ? PROPS[show] : null;
        return <group key={stop} position={[x, 0, back]}>{Furniture ? <Furniture /> : <Frame show={show as Picture} trim={look.trim} />}</group>;
      })}
      <Decor id={id} half={half} back={back} calm={calm} />
    </group>
  );
}
