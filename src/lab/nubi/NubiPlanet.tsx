import { useFrame } from '@react-three/fiber';
import { useMemo, useRef } from 'react';
import { CylinderGeometry, MathUtils, Matrix4, type Group, type Mesh } from 'three';
import type { Game } from '../core/game';
import { groundGeometry, RADIUS, standing, tangentAt } from '../core/ground';
import { Instances } from '../core/Instances';
import { useModels } from '../core/models';
import { airMaterial, bulbMaterial, glassMaterial, glow, groundMaterial, matte, reedMaterial, world } from '../core/shading';
import { LAMP_MATRICES, LAMPS, REED_MATRICES, ROCK_MATRICES, SMALL_CLOUDS, STATION, STATION_FACING } from './layout';

type Props = { game: Game; calm: boolean; high: boolean; awake: boolean };

/** Glass clouds over dark stone. The first bucket wakes it: a wave of light leaves the main cloud and goes all the way round. */
export default function NubiPlanet({ game, calm, high, awake }: Props) {
  const model = useModels();
  const ground = useMemo(() => groundGeometry(high ? 48 : 30), [high]);
  const materials = useMemo(() => ({
    air: airMaterial(),
        ground: groundMaterial(LAMPS), rock: matte('#2f3a54'), reed: reedMaterial(), post: matte('#29334b'), bulb: bulbMaterial(),
    glass: glassMaterial({ refract: high, core: 0.22 }), small: glassMaterial({ refract: high }), bucket: glow('#ff9a4c', 1.2, 0.75), thread: glow('#ff9a55'),
  }), [high]);

  const station = useMemo(() => standing(new Matrix4(), STATION.up, STATION_FACING, 0.42), []);
  const clouds = useMemo(() => SMALL_CLOUDS.map((cloud) => ({ ...cloud, matrix: standing(new Matrix4(), cloud.up, tangentAt(cloud.up, cloud.spin), 0.25) })), []);
  const threadShape = useMemo(() => new CylinderGeometry(0.012, 0.012, 60, 5, 1, true).translate(0, 30, 0), []);
  const floating = useRef<(Group | null)[]>([]);
  const bucket = useRef<Mesh>(null!);
  const thread = useRef<Mesh>(null!);

  useFrame(({ clock }, frame) => {
    const delta = Math.min(frame, 0.05);
    if (awake) game.awakeFor = Math.max(0, game.awakeFor) + delta;
    const t = game.awakeFor;

    world.origin.value.copy(STATION.up);
    world.sway.value = calm ? 0 : 1;
    // Past pi the wave has met itself on the far side; the extra covers its soft edge.
    world.wave.value = t < 0 ? -1 : calm ? 4 : Math.min(4, Math.max(0, t - 0.9) * 0.95);

    const grown = t < 0 ? 0 : calm ? 1 : MathUtils.smootherstep(t, 0, 0.9);
    bucket.current.visible = grown > 0;
    bucket.current.scale.setScalar(Math.max(grown * 1.25, 0.001));
    if (!calm) bucket.current.rotation.y = clock.elapsedTime * 0.35;

    // The broken thread to the other planets comes back.
    const drawn = t < 0 ? 0 : calm ? 1 : MathUtils.smoothstep(t, 2.2, 4.4);
    thread.current.visible = drawn > 0;
    thread.current.scale.y = Math.max(drawn, 0.001);

    if (!calm) floating.current.forEach((cloud, i) => cloud && (cloud.position.y = Math.sin(clock.elapsedTime * 0.7 + i * 1.9) * 0.05));
  });

  return (
    <>
      <mesh geometry={ground} material={materials.ground} />
      <mesh material={materials.air}><sphereGeometry args={[RADIUS * 1.24, 64, 40]} /></mesh>
      <Instances matrices={ROCK_MATRICES} geometry={model('Rock')} material={materials.rock} />
      <Instances matrices={REED_MATRICES} geometry={model('Reed')} material={materials.reed} />
      <Instances matrices={LAMP_MATRICES} geometry={model('Post')} material={materials.post} />
      <Instances matrices={LAMP_MATRICES} geometry={model('Bulb')} material={materials.bulb} />

      <group matrix={station} matrixAutoUpdate={false}>
        <group ref={(group) => void (floating.current[0] = group)}>
          <mesh ref={bucket} geometry={model('Bucket')} material={materials.bucket} position={[-0.2, 0.55, 0]} visible={false} />
          <mesh geometry={model('CloudMain')} material={materials.glass} />
        </group>
        <mesh ref={thread} geometry={threadShape} material={materials.thread} position={[-0.2, 1.88, 0]} rotation={[0, 0, -0.95]} visible={false} />
      </group>

      {clouds.map(({ matrix, model: name, scale }, i) => (
        <group key={i} matrix={matrix} matrixAutoUpdate={false}>
          <group ref={(group) => void (floating.current[i + 1] = group)} scale={scale}>
            <mesh geometry={model(name)} material={materials.small} />
          </group>
        </group>
      ))}
    </>
  );
}
