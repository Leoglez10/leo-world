import { useFrame, useThree } from '@react-three/fiber';
import { useMemo, useRef, type RefObject } from 'react';
import { MathUtils, Matrix4, Raycaster, Sphere, Vector3, type Group, type Mesh, type PerspectiveCamera } from 'three';
import { OBSTACLES, type Place, type Spot } from '../world/layout';
import { keepInside, nearestSpot, ROOM_RADIUS } from '../world/rooms';
import Dust from './Dust';
import type { Game } from './game';
import { ANKLE, gait, KNEE, phasePerMetre, RUN, WALK } from './gait';
import { groundAt, RADIUS, standing } from './ground';
import { Part } from './Instances';
import { useModels } from './models';
import { EMBER, glow, matte, outline, world } from './shading';
import { directionTo, pushOut, steer, turnTowards, walk } from './sphere';

/** Shoulder to elbow: the same 0.17 as in assets-src/planet.js. */
const ELBOW = 0.17;
/** How far above and behind the camera sits, on a landscape screen. */
const CAMERA = { above: 4.9, behind: 5.4 };
/** The same inside a room. */
const INDOORS = { above: 3, behind: 6.3 };

const planet = new Sphere(new Vector3(), RADIUS);
const raycaster = new Raycaster();
const matrix = new Matrix4();
const point = new Vector3();
const side = new Vector3();

type Props = {
  game: Game;
  calm: boolean;
  /** The spot whose panel is open: the camera leans towards it. */
  open: string | null;
  labels: RefObject<HTMLElement | null>;
  onNear: (near: string | null) => void;
  /** Someone got to the place they were sent to. */
  onArrive: (spot: string) => void;
  /** The world was touched while a panel was open. */
  onLeave: () => void;
  /** Someone walked out of the room. */
  onExit: () => void;
};

/** The spot under the pointer. Buildings stand taller than the ground the ray would hit behind them. */
function clicked(spots: readonly Spot[], up: Vector3): Spot | undefined {
  return spots.filter((place) => place.up.angleTo(up) < 1.3 && raycaster.ray.distanceSqToPoint(place.centre) < place.size ** 2)
    .sort((a, b) => a.up.angleTo(up) - b.up.angleTo(up))[0];
}

/** Keeps each name over its building, and hides those round the horizon. */
function placeLabels(list: HTMLElement | null, spots: readonly Spot[], camera: PerspectiveCamera, up: Vector3, size: { width: number; height: number }, show: boolean, indoors: boolean) {
  if (!list) return;
  camera.updateMatrixWorld();
  spots.forEach((place, i) => {
    const label = list.children[i] as HTMLElement | undefined;
    if (!label) return; // React has yet to catch up with a change of room.
    const visible = show && place.up.angleTo(up) < 0.95;
    point.copy(place.up).multiplyScalar(place.centre.length() + place.size + 0.15).project(camera);
    const across = ((point.x + 1) / 2) * size.width;
    const x = MathUtils.clamp(across, 40, size.width - 40);
    const y = ((1 - point.y) / 2) * size.height;
    // The heading: larger outdoors, a small plate indoors (site.css).
    const overHeading = indoors ? x < 290 && y < 125 : x < 360 && y < 180;
    // Outdoors a name waits at the edge to say what is that way; indoors it would land on the next one.
    label.toggleAttribute('data-on', visible && y > 40 && !overHeading && (!indoors || x === across));
    label.style.translate = `${x}px ${y}px`;
  });
}

/** The person walking, the camera that follows them and the lights they carry. */
export default function Traveller({ game, calm, open, labels, onNear, onArrive, onLeave, onExit }: Props) {
  const model = useModels();
  const camera = useThree((state) => state.camera) as PerspectiveCamera;
  const body = useRef<Group>(null!);
  const hips = useRef<Group>(null!);
  const torso = useRef<Group>(null!);
  const head = useRef<Group>(null!);
  const eyes = useRef<Group>(null!);
  const thighs = useRef<(Group | null)[]>([]);
  const shins = useRef<(Group | null)[]>([]);
  const feet = useRef<(Group | null)[]>([]);
  const freeArm = useRef<Group>(null!);
  const freeElbow = useRef<Group>(null!);
  const lampArm = useRef<Group>(null!);
  const lampElbow = useRef<Group>(null!);
  const lantern = useRef<Group>(null!);
  const marker = useRef<Mesh>(null!);

  const materials = useMemo(() => ({
    skin: matte('#e0a078'), hair: matte('#3a3131'), shirt: matte('#e9ecf2'), jeans: matte('#7ba3cb'), trainers: matte('#eef0f4'),
    dark: matte('#23222a'), metal: matte('#4a4a58'), flame: glow('#ffc46b', 1.2), marker: glow(EMBER),
    line: outline('#2c2a3f'), warm: outline('#7a3a2c'),
  }), []);

  const motion = useRef({
    speed: 0, phase: 0, stuck: 0, turn: 0, bank: 0, raise: 0, hang: 0, hangSpeed: 0, near: null as string | null, room: game.room, focus: 0, shift: 0, focused: game.spots[0]!, zoom: calm ? 1 : 2.3, // Opens on the whole planet, then comes down to Leo.
    up: game.walker.up.clone(), view: game.walker.view.clone(), last: new Vector3(),
  }).current;

  useFrame(({ clock, size }, frame) => {
    const delta = Math.min(frame, 0.05); // After a hidden tab, resume instead of leaping.
    const { walker, room, spots } = game;
    const radius = room ? ROOM_RADIUS : RADIUS;
    const height = (up: Vector3) => (room ? ROOM_RADIUS : groundAt(up));
    if (motion.room !== room) {
      // Nothing carries over from one world to the other.
      Object.assign(motion, { room, speed: 0, turn: 0, near: null, focus: 0, focused: spots[0]!, zoom: calm ? 1 : room ? 1.3 : 0.8 });
      motion.up.copy(walker.up);
      motion.view.copy(walker.view);
    }

    if (game.tap) {
      game.guided = null;
      if (open) onLeave();
      raycaster.setFromCamera(game.tap, camera);
      const spot = clicked(spots, walker.up);
      planet.radius = radius;
      game.going = null;
      if (spot && !room) game.goTo(spot as Place);
      else if (spot) game.route = [spot.front.clone()];
      else if (raycaster.ray.intersectSphere(planet, point)) {
        const goal = point.clone().normalize();
        if (room) keepInside(goal, room);
        game.route = [goal];
      }
      game.tap = null;
      motion.stuck = 0;
    }

    // Hands on the controls beat a destination.
    const x = game.keys.x + game.stick.x;
    const y = game.keys.y + game.stick.y;
    const push = Math.min(1, Math.hypot(x, y));
    let direction = steer(walker, x, y);
    if (direction) {
      game.route = [];
      if (game.guided && !motion.near) onLeave();
      game.guided = null;
    } else {
      if (motion.stuck > 0.5) game.route = [];
      while (game.route.length && walker.up.angleTo(game.route[0]!) < (game.route.length > 1 ? 0.35 : 0.14) / radius) game.route.shift();
      if (game.route.length) direction = directionTo(walker.up, game.route[0]!);
    }
    // Speed builds up and dies down, and the heading swings round, so nothing starts, turns or stops dead.
    const left = game.route.length === 1 ? walker.up.angleTo(game.route[0]!) * radius : Infinity;
    const hurry = game.run || game.route.length > 1 || (motion.speed > WALK && left > 1);
    const wanted = !direction ? 0 : (hurry ? RUN : WALK) * (push || 1) * MathUtils.clamp(left / 0.7, 0.3, 1);
    motion.speed = MathUtils.damp(motion.speed, wanted, wanted > motion.speed ? 6 : 9, delta);
    if (motion.speed < 0.02 && !direction) motion.speed = 0;
    const turned = direction ? turnTowards(walker, direction, 1 - Math.exp(-13 * delta)) : 0;
    motion.turn = MathUtils.damp(motion.turn, delta ? turned / delta : 0, 10, delta);
    if (motion.speed > 0) {
      const step = (motion.speed * delta) / radius;
      motion.last.copy(walker.up);
      walk(walker, walker.heading.clone(), step);
      if (!room) pushOut(walker, OBSTACLES);
      else if (keepInside(walker.up, room) && direction && direction.z > 0.5 && !game.route.length) {
        onExit();
        if (game.room !== room) return; // Already outside: the rest of this frame belongs to the room.
      }
      const moved = walker.up.angleTo(motion.last);
      motion.stuck = direction && moved < step * 0.35 ? motion.stuck + delta : 0;
    }

    const near = nearestSpot(spots, walker.up)?.id ?? null;
    if (near === game.guided) game.guided = null;
    if (near !== motion.near) onNear((motion.near = near));
    if (game.arrives(near)) onArrive(near!);
    const shown = open ? spots.find((spot) => spot.id === open) : null;
    if (shown) {
      motion.focused = shown;
      if (!direction) turnTowards(walker, directionTo(walker.up, motion.focused.up)!, 1 - Math.exp(-7 * delta));
    }

    // Body. The steps follow the metres covered, so the feet do not slide.
    const now = clock.elapsedTime;
    const run = MathUtils.smoothstep(motion.speed, WALK, RUN);
    const pace = MathUtils.smoothstep(motion.speed, 0, WALK * 0.7);
    motion.phase += motion.speed * delta * phasePerMetre(run);
    const pose = gait(motion.phase, pace, run);
    const idle = calm ? 0 : 1 - pace;
    body.current.matrix.copy(standing(matrix, walker.up, walker.heading, 0, height(walker.up)));
    body.current.matrixWorldNeedsUpdate = true;
    motion.bank = MathUtils.damp(motion.bank, MathUtils.clamp(motion.turn * motion.speed * 0.018, -0.22, 0.22), 9, delta);
    hips.current.position.y = pose.rise;
    hips.current.rotation.z = motion.bank;
    pose.legs.forEach(({ hip, knee, foot }, i) => {
      thighs.current[i]!.rotation.x = hip;
      shins.current[i]!.rotation.x = knee;
      feet.current[i]!.rotation.x = foot;
    });
    torso.current.rotation.set(-pose.lean, pose.twist, 0);
    torso.current.scale.y = 1 + Math.sin(now * 2.1) * 0.008 * idle;
    // The head stays level, leads the turns and looks around when there is nothing else to do.
    const glance = Math.sin(now * 0.43) * Math.sin(now * 0.29 + 1);
    head.current.rotation.set(pose.lean * 0.8, MathUtils.clamp(motion.turn * 0.09, -0.5, 0.5) - pose.twist + glance * 0.75 * idle * (open ? 0 : 1), 0);
    eyes.current.scale.y = !calm && now % 3.7 < 0.12 ? 0.1 : 1;
    freeArm.current.rotation.x = pose.shoulder;
    freeElbow.current.rotation.x = pose.elbow + 0.12;
    // Holds the lantern out, and up when visiting a place. The lantern itself hangs, and swings with every change of pace.
    motion.raise = MathUtils.damp(motion.raise, open ? 1 : 0, 6, delta);
    const reach = 0.42 + motion.raise * 0.6 + pose.shoulder * -0.18;
    const bend = 0.8 + run * 0.2;
    lampArm.current.rotation.x = reach;
    lampElbow.current.rotation.x = bend;
    const rest = Math.sin(motion.phase * 2) * 0.22 * pace + (calm ? 0 : Math.sin(now * 1.7) * 0.05) - motion.turn * 0.01;
    motion.hangSpeed += ((rest - motion.hang) * 60 - motion.hangSpeed * 5) * delta;
    motion.hang += motion.hangSpeed * delta;
    lantern.current.rotation.x = -(reach + bend - pose.lean) + motion.hang;

    marker.current.visible = game.route.length > 0;
    if (game.route.length) {
      const end = game.route.at(-1)!;
      marker.current.position.copy(end).multiplyScalar(height(end) + 0.04);
      marker.current.quaternion.setFromUnitVectors(point.set(0, 0, 1), end);
    }
    // Camera: carried by the same frame as the controls, so "up" on the keyboard is always up on the screen.
    const ease = calm ? 1 : 1 - Math.exp(-5 * delta);
    motion.up.lerp(walker.up, ease).normalize();
    motion.view.lerp(walker.view, ease).addScaledVector(motion.up, -motion.view.dot(motion.up)).normalize();
    const celebrating = !calm && !room && game.awakeFor >= 0 && game.awakeFor < 5.5;
    motion.zoom = MathUtils.damp(motion.zoom, celebrating ? 1.75 : open ? (room ? 0.8 : 0.86) : 1, room ? 2.6 : 1.6, delta);
    motion.focus = MathUtils.damp(motion.focus, open && !celebrating && !calm ? (room ? 0.6 : 0.35) : 0, 3, delta);
    // An open panel covers the right side, or the bottom on a phone: slide the picture into what is left.
    motion.shift = calm ? Number(!!open) : MathUtils.damp(motion.shift, open ? 1 : 0, 4, delta);
    if (motion.shift > 0.002) {
      const { width, height } = size;
      const phone = width <= 640;
      camera.setViewOffset(width, height, phone ? 0 : motion.shift * Math.min(room ? 280 : 230, width * 0.2), phone ? motion.shift * height * 0.24 : 0, width, height);
    } else if (camera.view?.enabled) camera.clearViewOffset();
    const narrow = MathUtils.clamp(1.25 / (size.width / size.height), 1, 1.55);
    const view = room ? INDOORS : CAMERA;
    camera.position.copy(motion.up).multiplyScalar(radius + view.above * narrow * motion.zoom)
      .addScaledVector(motion.view, -view.behind * narrow * motion.zoom);
    camera.up.copy(motion.up);
    // Indoors, at eye level and a little ahead; outdoors, at the ground, or at the whole planet from afar.
    if (room) point.copy(motion.up).multiplyScalar(radius + 1).addScaledVector(motion.view, 0.8);
    else point.copy(motion.up).multiplyScalar(RADIUS / motion.zoom).addScaledVector(motion.view, 1.5 / motion.zoom).addScaledVector(walker.heading, calm ? 0 : motion.speed * 0.12);
    camera.lookAt(point.lerp(motion.focused.centre, motion.focus));
    placeLabels(labels.current, spots, camera, walker.up, size, !open && !celebrating, !!room);

    // What every material reads.
    world.eye.value.copy(camera.position);
    world.chest.value.copy(walker.up).multiplyScalar(height(walker.up) + 0.75);
    world.feet.value.copy(walker.up).multiplyScalar(height(walker.up));
    side.crossVectors(motion.view, motion.up);
    // Indoors the light comes from the side of the camera, or the back wall would be in the shade.
    if (room) world.sun.value.copy(motion.up).multiplyScalar(0.6).addScaledVector(side, -0.6).addScaledVector(motion.view, -0.55).normalize();
    else world.sun.value.copy(motion.up).multiplyScalar(0.55).addScaledVector(side, -0.75).addScaledVector(motion.view, 0.45).normalize();
    lantern.current.updateWorldMatrix(true, false);
    world.lantern.value.set(0, -0.14, 0).applyMatrix4(lantern.current.matrixWorld);
  });

  return (
    <>
      <group ref={body} matrixAutoUpdate={false}>
        <group ref={hips}>
          {[-0.078, 0.078].map((x, i) => (
            <group key={x} ref={(part) => void (thighs.current[i] = part)} position={[x, 0.56, 0]}>
              <Part geometry={model('Thigh')} material={materials.jeans} line={materials.line} />
              <group ref={(part) => void (shins.current[i] = part)} position={[0, -KNEE, 0]}>
                <Part geometry={model('Shin')} material={materials.jeans} line={materials.line} />
                <group ref={(part) => void (feet.current[i] = part)} position={[0, -ANKLE, 0]}>
                  <Part geometry={model('Trainer')} material={materials.trainers} line={materials.line} />
                </group>
              </group>
            </group>
          ))}
          {/* Leans from the waist: the outer group stands on the hips, the inner one undoes the height. */}
          <group ref={torso} position={[0, 0.56, 0]}>
            <group position={[0, -0.56, 0]}>
              <Part geometry={model('Shirt')} material={materials.shirt} line={materials.line} />
              <group ref={head} position={[0, 0.96, 0]}>
                <group position={[0, -0.96, 0]}>
                  <Part geometry={model('Head')} material={materials.skin} line={materials.warm} />
                  <Part geometry={model('Hair')} material={materials.hair} line={materials.line} />
                </group>
                <group ref={eyes} position={[0, 0.115, -0.118]}>
                  {[-0.045, 0.045].map((x) => (
                    <mesh key={x} material={materials.dark} position={[x, 0, 0]} scale={[1, 1.3, 0.6]}><sphereGeometry args={[0.018, 10, 8]} /></mesh>
                  ))}
                </group>
                {[-0.045, 0.045].map((x) => (
                  <mesh key={x} material={materials.hair} position={[x, 0.151, -0.118]} rotation={[0, 0, x * -3]}><boxGeometry args={[0.048, 0.014, 0.016]} /></mesh>
                ))}
              </group>
              <group position={[-0.155, 0.88, 0]} rotation={[0, 0, -0.16]}>
                <group ref={freeArm}>
                  <Part geometry={model('Sleeve')} material={materials.shirt} line={materials.line} />
                  <group ref={freeElbow} position={[0, -ELBOW, 0]}>
                    <Part geometry={model('Forearm')} material={materials.skin} line={materials.warm} />
                    <mesh geometry={model('Watch')} material={materials.dark} />
                  </group>
                </group>
              </group>
              <group position={[0.155, 0.88, 0]} rotation={[0, 0, 0.16]}>
                <group ref={lampArm}>
                  <Part geometry={model('Sleeve')} material={materials.shirt} line={materials.line} />
                  <group ref={lampElbow} position={[0, -ELBOW, 0]}>
                    <Part geometry={model('Forearm')} material={materials.skin} line={materials.warm} />
                    <group ref={lantern} position={[0, -0.185, -0.02]}>
                      <Part geometry={model('LanternFrame')} material={materials.metal} line={materials.line} />
                      <mesh geometry={model('LanternBase')} material={materials.metal} />
                      <mesh geometry={model('LanternGlow')} material={materials.flame} />
                    </group>
                  </group>
                </group>
              </group>
            </group>
          </group>
        </group>
      </group>
      <Dust motion={motion} walker={game.walker} calm={calm || !!game.room} />
      <mesh ref={marker} material={materials.marker} visible={false}><ringGeometry args={[0.13, 0.165, 32]} /></mesh>
    </>
  );
}
