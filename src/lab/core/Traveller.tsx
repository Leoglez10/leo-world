import { useFrame, useThree } from '@react-three/fiber';
import { useMemo, useRef, type RefObject } from 'react';
import { MathUtils, Matrix4, Raycaster, Sphere, Vector3, type Group, type Mesh, type PerspectiveCamera } from 'three';
import type { PlaceId } from '../../content/places';
import { nearestPlace, OBSTACLES, PLACES, routeTo, type Place } from '../world/layout';
import type { Game } from './game';
import { groundAt, RADIUS, standing } from './ground';
import { Part } from './Instances';
import { useModels } from './models';
import { EMBER, glow, matte, outline, world } from './shading';
import { directionTo, pushOut, steer, walk } from './sphere';

/** Metres a second: a lap of the planet takes about 20 seconds. */
const SPEED = 2.2;
/** Running, by Shift or on the way to a place chosen by name. */
const RUN = 1.75;
/** How far above and behind the camera sits, on a landscape screen. */
const CAMERA = { above: 4.9, behind: 5.4 };

const planet = new Sphere(new Vector3(), RADIUS);
const raycaster = new Raycaster();
const matrix = new Matrix4();
const point = new Vector3();
const side = new Vector3();

type Props = {
  game: Game;
  calm: boolean;
  /** The place whose panel is open: the camera leans towards it. */
  open: PlaceId | null;
  labels: RefObject<HTMLElement | null>;
  onNear: (near: PlaceId | null) => void;
};

/** The building under the pointer. Buildings stand taller than the ground the ray would hit behind them. */
function clickedPlace(up: Vector3): Place | undefined {
  return PLACES.filter((place) => place.up.angleTo(up) < 1.3 && raycaster.ray.distanceSqToPoint(place.centre) < place.size ** 2)
    .sort((a, b) => a.up.angleTo(up) - b.up.angleTo(up))[0];
}

/** Keeps each name over its building, and hides those round the horizon. */
function placeLabels(list: HTMLElement | null, camera: PerspectiveCamera, up: Vector3, size: { width: number; height: number }, show: boolean) {
  if (!list) return;
  camera.updateMatrixWorld();
  PLACES.forEach((place, i) => {
    const label = list.children[i] as HTMLElement;
    const visible = show && place.up.angleTo(up) < 0.95;
    point.copy(place.up).multiplyScalar(place.centre.length() + place.size + 0.15).project(camera);
    const x = MathUtils.clamp(((point.x + 1) / 2) * size.width, 40, size.width - 40);
    const y = ((1 - point.y) / 2) * size.height;
    const overHeading = x < 360 && y < 180;
    label.toggleAttribute('data-on', visible && y > 40 && !overHeading);
    label.style.translate = `${x}px ${y}px`;
  });
}

/** The person walking, the camera that follows them and the lights they carry. */
export default function Traveller({ game, calm, open, labels, onNear }: Props) {
  const model = useModels();
  const camera = useThree((state) => state.camera) as PerspectiveCamera;
  const body = useRef<Group>(null!);
  const torso = useRef<Group>(null!);
  const legs = useRef<(Group | null)[]>([]);
  const freeArm = useRef<Group>(null!);
  const lantern = useRef<Group>(null!);
  const marker = useRef<Mesh>(null!);

  const materials = useMemo(() => ({
    skin: matte('#e0a078'), hair: matte('#3a3131'), shirt: matte('#e9ecf2'), jeans: matte('#7ba3cb'), trainers: matte('#eef0f4'),
    dark: matte('#23222a'), metal: matte('#4a4a58'), flame: glow('#ffc46b', 1.2), marker: glow(EMBER),
    line: outline('#2c2a3f'), warm: outline('#7a3a2c'),
  }), []);

  const motion = useRef({
    pace: 0, stride: 0, stuck: 0, near: null as PlaceId | null, focus: 0, shift: 0, focused: PLACES[0]!, haste: 1, zoom: calm ? 1 : 2.3, // Opens on the whole planet, then comes down to Leo.
    facing: game.walker.heading.clone(), up: game.walker.up.clone(), view: game.walker.view.clone(), last: new Vector3(),
  }).current;

  useFrame(({ clock, size }, frame) => {
    const delta = Math.min(frame, 0.05); // After a hidden tab, resume instead of leaping.
    const { walker } = game;

    if (game.tap) {
      raycaster.setFromCamera(game.tap, camera);
      const place = clickedPlace(walker.up);
      if (place) game.route = routeTo(walker.up, place);
      else if (raycaster.ray.intersectSphere(planet, point)) game.route = [point.clone().normalize()];
      game.tap = null;
      motion.stuck = 0;
    }

    // Hands on the controls beat a destination.
    const x = game.keys.x + game.stick.x;
    const y = game.keys.y + game.stick.y;
    const push = Math.min(1, Math.hypot(x, y));
    let direction = steer(walker, x, y);
    if (direction) game.route = [];
    else {
      if (motion.stuck > 0.5) game.route = [];
      while (game.route.length && walker.up.angleTo(game.route[0]!) < (game.route.length > 1 ? 0.05 : 0.02)) game.route.shift();
      if (game.route.length) direction = directionTo(walker.up, game.route[0]!);
    }
    motion.haste = MathUtils.damp(motion.haste, game.run || game.route.length > 1 ? RUN : 1, 6, delta);

    motion.pace = MathUtils.damp(motion.pace, direction ? (push || 1) : 0, 10, delta);
    if (direction) {
      const step = (SPEED * motion.haste * motion.pace * delta) / RADIUS;
      motion.last.copy(walker.up);
      walk(walker, direction, step);
      pushOut(walker, OBSTACLES);
      motion.stuck = walker.up.angleTo(motion.last) < step * 0.35 ? motion.stuck + delta : 0;
    }

    const near = nearestPlace(walker.up)?.id ?? null;
    if (near !== motion.near) onNear((motion.near = near));
    if (open) {
      motion.focused = PLACES.find((place) => place.id === open)!;
      if (!direction) walker.heading.copy(directionTo(walker.up, motion.focused.up)!);
    }

    // Body: turn towards the heading, swing the legs, let the lantern trail behind.
    motion.facing.addScaledVector(walker.heading, 1 - Math.exp(-12 * delta));
    motion.facing.addScaledVector(walker.up, -motion.facing.dot(walker.up));
    if (motion.facing.lengthSq() < 1e-4) motion.facing.crossVectors(walker.up, walker.heading); // Turning right round.
    motion.facing.normalize();
    motion.stride += delta * 10.5 * motion.pace * Math.sqrt(motion.haste);
    const swing = Math.sin(motion.stride);
    body.current.matrix.copy(standing(matrix, walker.up, motion.facing));
    body.current.matrixWorldNeedsUpdate = true;
    torso.current.position.y = Math.abs(Math.cos(motion.stride)) * 0.035 * motion.pace;
    torso.current.rotation.set(-0.07 * motion.pace * motion.haste ** 2, 0, swing * 0.03 * motion.pace);
    legs.current.forEach((leg, i) => leg && (leg.rotation.x = swing * (i ? -0.75 : 0.75) * motion.pace));
    freeArm.current.rotation.x = -swing * 0.6 * motion.pace;
    lantern.current.rotation.x = Math.sin(motion.stride - 0.9) * 0.28 * motion.pace + (calm ? 0 : Math.sin(clock.elapsedTime * 1.7) * 0.04);

    marker.current.visible = game.route.length > 0;
    if (game.route.length) {
      const end = game.route.at(-1)!;
      marker.current.position.copy(end).multiplyScalar(groundAt(end) + 0.04);
      marker.current.quaternion.setFromUnitVectors(point.set(0, 0, 1), end);
    }

    // Camera: carried by the same frame as the controls, so "up" on the keyboard is always up on the screen.
    const ease = calm ? 1 : 1 - Math.exp(-5 * delta);
    motion.up.lerp(walker.up, ease).normalize();
    motion.view.lerp(walker.view, ease).addScaledVector(motion.up, -motion.view.dot(motion.up)).normalize();
    const celebrating = !calm && game.awakeFor >= 0 && game.awakeFor < 5.5;
    motion.zoom = MathUtils.damp(motion.zoom, celebrating ? 1.75 : open ? 0.86 : 1, 1.6, delta);
    motion.focus = MathUtils.damp(motion.focus, open && !celebrating && !calm ? 0.35 : 0, 3, delta);
    // An open panel covers the right side, or the bottom on a phone: slide the picture into what is left.
    motion.shift = calm ? Number(!!open) : MathUtils.damp(motion.shift, open ? 1 : 0, 4, delta);
    if (motion.shift > 0.002) {
      const { width, height } = size;
      const phone = width <= 640;
      camera.setViewOffset(width, height, phone ? 0 : motion.shift * Math.min(230, width * 0.2), phone ? motion.shift * height * 0.24 : 0, width, height);
    } else if (camera.view?.enabled) camera.clearViewOffset();
    const narrow = MathUtils.clamp(1.25 / (size.width / size.height), 1, 1.55);
    camera.position.copy(motion.up).multiplyScalar(RADIUS + CAMERA.above * narrow * motion.zoom)
      .addScaledVector(motion.view, -CAMERA.behind * narrow * motion.zoom);
    camera.up.copy(motion.up);
    camera.lookAt(point.copy(motion.up).multiplyScalar(RADIUS / motion.zoom).addScaledVector(motion.view, 1.5 / motion.zoom).lerp(motion.focused.centre, motion.focus));
    placeLabels(labels.current, camera, walker.up, size, !open && !celebrating);

    // What every material reads.
    world.feet.value.copy(walker.up).multiplyScalar(groundAt(walker.up));
    side.crossVectors(motion.view, motion.up);
    world.sun.value.copy(motion.up).multiplyScalar(0.55).addScaledVector(side, -0.75).addScaledVector(motion.view, 0.45).normalize();
    lantern.current.updateWorldMatrix(true, false);
    world.lantern.value.set(0, -0.14, 0).applyMatrix4(lantern.current.matrixWorld);
  });

  return (
    <>
      <group ref={body} matrixAutoUpdate={false}>
        {[-0.078, 0.078].map((x, i) => (
          <group key={x} ref={(leg) => void (legs.current[i] = leg)} position={[x, 0.56, 0]}>
            <Part geometry={model('Trouser')} material={materials.jeans} line={materials.line} />
            <Part geometry={model('Trainer')} material={materials.trainers} line={materials.line} />
          </group>
        ))}
        <group ref={torso}>
          <Part geometry={model('Shirt')} material={materials.shirt} line={materials.line} />
          <Part geometry={model('Head')} material={materials.skin} line={materials.warm} />
          <Part geometry={model('Hair')} material={materials.hair} line={materials.line} />
          {[-0.045, 0.045].map((x) => (
            <group key={x} position={[x, 1.075, -0.118]}>
              <mesh material={materials.dark} scale={[1, 1.3, 0.6]}><sphereGeometry args={[0.018, 10, 8]} /></mesh>
              <mesh material={materials.hair} position={[0, 0.036, 0]} rotation={[0, 0, x * -3]}><boxGeometry args={[0.048, 0.014, 0.016]} /></mesh>
            </group>
          ))}
          <group ref={freeArm} position={[-0.155, 0.88, 0]}>
            <group rotation={[0, 0, -0.2]}>
              <Part geometry={model('Sleeve')} material={materials.shirt} line={materials.line} />
              <Part geometry={model('Forearm')} material={materials.skin} line={materials.warm} />
              <mesh geometry={model('Watch')} material={materials.dark} />
            </group>
          </group>
          <group position={[0.155, 0.88, 0]} rotation={[1.1, 0, 0.2]}>
            <Part geometry={model('Sleeve')} material={materials.shirt} line={materials.line} />
            <Part geometry={model('Forearm')} material={materials.skin} line={materials.warm} />
          </group>
          <group ref={lantern} position={[0.225, 0.73, -0.32]}>
            <Part geometry={model('LanternFrame')} material={materials.metal} line={materials.line} />
            <mesh geometry={model('LanternBase')} material={materials.metal} />
            <mesh geometry={model('LanternGlow')} material={materials.flame} />
          </group>
        </group>
      </group>

      <mesh ref={marker} material={materials.marker} visible={false}><ringGeometry args={[0.13, 0.165, 32]} /></mesh>
    </>
  );
}
