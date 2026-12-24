import { useFrame, useThree } from '@react-three/fiber';
import { useMemo, useRef } from 'react';
import { MathUtils, Matrix4, Raycaster, Sphere, Vector3, type Group, type Mesh, type PerspectiveCamera } from 'three';
import { OBSTACLES, REACH, STATION } from '../nubi/layout';
import type { Game } from './game';
import { groundAt, RADIUS, standing } from './ground';
import { useModels } from './models';
import { EMBER, glow, matte, world } from './shading';
import { directionTo, pushOut, steer, walk } from './sphere';

/** Metres a second: a lap of the planet takes about 20 seconds. */
const SPEED = 2.2;
/** How far above and behind the camera sits, on a landscape screen. */
const CAMERA = { above: 5.5, behind: 5.7 };

const planet = new Sphere(new Vector3(), RADIUS);
const raycaster = new Raycaster();
const matrix = new Matrix4();
const point = new Vector3();
const side = new Vector3();

type Props = { game: Game; calm: boolean; onNear: (near: boolean) => void };

/** The person walking, the camera that follows them and the lights they carry. */
export default function Traveller({ game, calm, onNear }: Props) {
  const model = useModels();
  const camera = useThree((state) => state.camera) as PerspectiveCamera;
  const body = useRef<Group>(null!);
  const torso = useRef<Group>(null!);
  const legs = useRef<(Mesh | null)[]>([]);
  const lantern = useRef<Group>(null!);
  const marker = useRef<Mesh>(null!);

  const materials = useMemo(() => ({
    coat: matte('#5c6b8f'), hood: matte('#8493b8'), dark: matte('#0b0f1a'), metal: matte('#2c3650'),
    flame: glow('#ffb066', 1.5), eyes: glow('#dfe9ff'), marker: glow(EMBER),
  }), []);

  const motion = useRef({
    pace: 0, stride: 0, stuck: 0, near: false, zoom: 1,
    facing: game.walker.heading.clone(), up: game.walker.up.clone(), view: game.walker.view.clone(), last: new Vector3(),
  }).current;

  useFrame(({ clock, size }, frame) => {
    const delta = Math.min(frame, 0.05); // After a hidden tab, resume instead of leaping.
    const { walker } = game;

    if (game.tap) {
      raycaster.setFromCamera(game.tap, camera);
      game.target = raycaster.ray.intersectSphere(planet, point) ? point.clone().normalize() : game.target;
      game.tap = null;
      motion.stuck = 0;
    }

    // Hands on the controls beat a destination.
    const x = game.keys.x + game.stick.x;
    const y = game.keys.y + game.stick.y;
    const push = Math.min(1, Math.hypot(x, y));
    let direction = steer(walker, x, y);
    if (direction) game.target = null;
    else if (game.target) {
      if (walker.up.angleTo(game.target) < 0.02 || motion.stuck > 0.5) game.target = null;
      else direction = directionTo(walker.up, game.target);
    }

    motion.pace = MathUtils.damp(motion.pace, direction ? (push || 1) : 0, 10, delta);
    if (direction) {
      const step = (SPEED * motion.pace * delta) / RADIUS;
      motion.last.copy(walker.up);
      walk(walker, direction, step);
      pushOut(walker, OBSTACLES);
      motion.stuck = walker.up.angleTo(motion.last) < step * 0.35 ? motion.stuck + delta : 0;
    }

    const near = walker.up.angleTo(STATION.up) < REACH;
    if (near !== motion.near) onNear((motion.near = near));
    if (near && game.target && game.target.angleTo(STATION.up) < STATION.radius) game.target = null; // Arrived at the cloud.

    // Body: turn towards the heading, swing the legs, let the lantern trail behind.
    motion.facing.addScaledVector(walker.heading, 1 - Math.exp(-12 * delta));
    motion.facing.addScaledVector(walker.up, -motion.facing.dot(walker.up));
    if (motion.facing.lengthSq() < 1e-4) motion.facing.crossVectors(walker.up, walker.heading); // Turning right round.
    motion.facing.normalize();
    motion.stride += delta * 10.5 * motion.pace;
    const swing = Math.sin(motion.stride);
    body.current.matrix.copy(standing(matrix, walker.up, motion.facing));
    body.current.matrixWorldNeedsUpdate = true;
    torso.current.position.y = Math.abs(Math.cos(motion.stride)) * 0.035 * motion.pace;
    torso.current.rotation.set(-0.1 * motion.pace, 0, swing * 0.045 * motion.pace);
    legs.current.forEach((leg, i) => leg && (leg.rotation.x = swing * (i ? -0.75 : 0.75) * motion.pace));
    lantern.current.rotation.x = Math.sin(motion.stride - 0.9) * 0.28 * motion.pace + (calm ? 0 : Math.sin(clock.elapsedTime * 1.7) * 0.04);

    marker.current.visible = !!game.target;
    if (game.target) {
      marker.current.position.copy(game.target).multiplyScalar(groundAt(game.target) + 0.04);
      marker.current.quaternion.setFromUnitVectors(point.set(0, 0, 1), game.target);
    }

    // Camera: carried by the same frame as the controls, so "up" on the keyboard is always up on the screen.
    const ease = calm ? 1 : 1 - Math.exp(-5 * delta);
    motion.up.lerp(walker.up, ease).normalize();
    motion.view.lerp(walker.view, ease).addScaledVector(motion.up, -motion.view.dot(motion.up)).normalize();
    const celebrating = !calm && game.awakeFor >= 0 && game.awakeFor < 5.5;
    motion.zoom = MathUtils.damp(motion.zoom, celebrating ? 1.75 : 1, 1.6, delta);
    const narrow = MathUtils.clamp(1.25 / (size.width / size.height), 1, 1.55);
    camera.position.copy(motion.up).multiplyScalar(RADIUS + CAMERA.above * narrow * motion.zoom)
      .addScaledVector(motion.view, -CAMERA.behind * narrow * motion.zoom);
    camera.up.copy(motion.up);
    camera.lookAt(point.copy(motion.up).multiplyScalar(RADIUS / motion.zoom).addScaledVector(motion.view, 1.5 / motion.zoom));

    // What every material reads.
    world.feet.value.copy(walker.up).multiplyScalar(groundAt(walker.up));
    side.crossVectors(motion.view, motion.up);
    world.moon.value.copy(motion.up).multiplyScalar(0.55).addScaledVector(side, -0.75).addScaledVector(motion.view, 0.45).normalize();
    lantern.current.updateWorldMatrix(true, false);
    world.lantern.value.set(0, -0.14, 0).applyMatrix4(lantern.current.matrixWorld);
  });

  return (
    <>
      <group ref={body} matrixAutoUpdate={false}>
        {[-0.085, 0.085].map((x, i) => (
          <mesh key={x} ref={(leg) => void (legs.current[i] = leg)} geometry={model('Leg')} material={materials.dark} position={[x, 0.22, 0]} />
        ))}
        <group ref={torso}>
          <mesh geometry={model('Coat')} material={materials.coat} />
          <mesh geometry={model('Hood')} material={materials.hood} />
          <mesh geometry={model('Face')} material={materials.dark} />
          {[-0.042, 0.042].map((x) => (
            <mesh key={x} material={materials.eyes} position={[x, 0.85, -0.186]}><sphereGeometry args={[0.014, 8, 6]} /></mesh>
          ))}
          <mesh geometry={model('Arm')} material={materials.coat} position={[-0.17, 0.6, 0]} rotation={[0, 0, -0.35]} />
          <mesh geometry={model('Arm')} material={materials.coat} position={[0.17, 0.6, -0.02]} rotation={[1.25, 0, 0.45]} />
          <group ref={lantern} position={[0.27, 0.55, -0.27]}>
            <mesh geometry={model('LanternFrame')} material={materials.metal} />
            <mesh geometry={model('LanternBase')} material={materials.metal} />
            <mesh geometry={model('LanternGlow')} material={materials.flame} />
          </group>
        </group>
      </group>
      <mesh ref={marker} material={materials.marker} visible={false}><ringGeometry args={[0.13, 0.165, 32]} /></mesh>
    </>
  );
}
