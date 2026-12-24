import { useFrame, useThree } from '@react-three/fiber';
import { useEffect, useMemo, useRef } from 'react';
import { CircleGeometry, CylinderGeometry, MathUtils, Matrix4, type Group, type Mesh } from 'three';
import type { Game } from '../core/game';
import { groundGeometry, standing, tangentAt } from '../core/ground';
import { Instances, Part } from '../core/Instances';
import { useModels } from '../core/models';
import { awning, bricks, cloudMaterial, DAY, DUSK, glow, groundMaterial, leaves, matte, outline, planks, shadowMaterial, tiles, tufts, windows, world } from '../core/shading';
import { BANK_MATRIX, BUSHES, CLOUDS, GYM_MATRIX, HOUSE_MATRIX, PATH, POND, ROCKS, SHADOWS, STALL_MATRIX, STATION, STATION_MATRIX, TREES, TUFTS } from './layout';

type Props = { game: Game; calm: boolean; high: boolean; awake: boolean; movements: number; streak: number };

/** A small green planet at dusk. The first bucket brings the day: it leaves the main cloud and goes all the way round. */
export default function Planet({ game, calm, high, awake, movements, streak }: Props) {
  const model = useModels();
  const size = useThree((state) => state.size);
  const dpr = useThree((state) => state.viewport.dpr);
  const ground = useMemo(() => groundGeometry(high ? 48 : 30), [high]);
  const materials = useMemo(() => ({
    ground: groundMaterial(PATH, POND), shadow: shadowMaterial(), tuft: tufts('#4f9440'),
    leaf: leaves('#5da845'), bush: leaves('#6cb14a'), bark: matte('#8a5a3c'), rock: matte('#a59a8c'),
    wall: matte('#efe3c6'), wood: matte('#a8733f'), door: planks('#96622f'), roof: tiles(), window: windows(), stone: matte('#9a9a9c'),
    cloth: awning(), counter: matte('#b9793f'), cloud: cloudMaterial(0.42), small: cloudMaterial(0.85),
    marble: matte('#ece6d8'), blueRoof: matte('#4f7fbd'), gold: matte('#f2bd4a'), brick: bricks(), steel: matte('#4b5468'), shutter: matte('#7f8aa0'),
    bucket: matte('#f08a3c'), thread: glow('#ff9a55'),
    green: outline('#1f5140'), brown: outline('#4a2a24'),
  }), []);

  const clouds = useMemo(() => CLOUDS.map((cloud) => ({ ...cloud, matrix: standing(new Matrix4(), cloud.up, tangentAt(cloud.up, cloud.spin), 1.7) })), []);
  const threadShape = useMemo(() => new CylinderGeometry(0.02, 0.02, 60, 5, 1, true).translate(0, 30, 0), []);
  const disc = useMemo(() => new CircleGeometry(1, 20).rotateX(-Math.PI / 2), []);
  const floating = useRef<(Group | null)[]>([]);
  const bucket = useRef<Group>(null!);
  const thread = useRef<Mesh>(null!);
  const coin = useRef<Group>(null!);
  const barbell = useRef<Group>(null!);
  /** Seconds since the last movement recorded and the last day that counted. */
  const since = useRef({ coin: 9, lift: 9 }).current;
  useEffect(() => { if (movements) since.coin = 0; }, [movements, since]);
  useEffect(() => { if (streak) since.lift = 0; }, [streak, since]);

  useFrame(({ clock, camera }, frame) => {
    const delta = Math.min(frame, 0.05);
    if (awake) game.awakeFor = Math.max(0, game.awakeFor) + delta;
    const t = game.awakeFor;

    world.origin.value.copy(STATION.up);
    world.sway.value = calm ? 0 : 1;
    // Past pi the wave has met itself on the far side; the extra covers its soft edge.
    world.wave.value = t < 0 ? -1 : calm ? 4 : Math.min(4, Math.max(0, t - 0.9) * 0.95);
    world.sky.value.lerpColors(DUSK, DAY, t < 0 ? 0 : calm ? 1 : MathUtils.smoothstep(t, 1, 3.4));
    // One drawn pixel, at the distance of the traveller.
    const metres = 2 * Math.tan(MathUtils.degToRad(19)) * camera.position.distanceTo(world.feet.value);
    world.line.value = (metres / (size.height * dpr)) * 1.15;

    const grown = t < 0 ? 0 : calm ? 1 : MathUtils.smootherstep(t, 0, 0.9);
    bucket.current.visible = grown > 0;
    bucket.current.scale.setScalar(Math.max(grown * 1.25, 0.001));
    if (!calm) bucket.current.rotation.y = clock.elapsedTime * 0.35;

    // The broken thread to the other planets comes back.
    const drawn = t < 0 ? 0 : calm ? 1 : MathUtils.smoothstep(t, 2.2, 4.4);
    thread.current.visible = drawn > 0;
    thread.current.scale.y = Math.max(drawn, 0.001);

    // A coin jumps out of the bank with every movement; the barbell goes up for every day that counts.
    since.coin += delta;
    since.lift += delta;
    const jump = calm ? 0 : Math.max(0, 1 - Math.abs(since.coin * 1.6 - 1));
    coin.current.visible = movements > 0;
    coin.current.position.y = 1.72 + jump * 0.7;
    if (!calm) coin.current.rotation.y += delta * (1.2 + jump * 14);
    barbell.current.position.y = 1.32 + (calm ? 0 : Math.sin(Math.min(1, since.lift / 1.8) * Math.PI) * 0.75);

    if (!calm) floating.current.forEach((cloud, i) => cloud && (cloud.position.y = Math.sin(clock.elapsedTime * 0.7 + i * 1.9) * 0.05));
  });

  return (
    <>
      <Part geometry={ground} material={materials.ground} line={materials.green} />
      <Instances matrices={SHADOWS} geometry={disc} material={materials.shadow} />
      <Instances matrices={TREES} geometry={model('Trunk')} material={materials.bark} line={materials.brown} />
      <Instances matrices={TREES} geometry={model('Crown')} material={materials.leaf} line={materials.green} />
      <Instances matrices={BUSHES} geometry={model('Bush')} material={materials.bush} line={materials.green} />
      <Instances matrices={ROCKS} geometry={model('Rock')} material={materials.rock} line={materials.brown} />
      <Instances matrices={TUFTS} geometry={model('Tuft')} material={materials.tuft} />

      <group matrix={HOUSE_MATRIX} matrixAutoUpdate={false}>
        <Part geometry={model('HouseWall')} material={materials.wall} line={materials.brown} />
        <Part geometry={model('HouseRoof')} material={materials.roof} line={materials.brown} />
        <Part geometry={model('HouseWood')} material={materials.wood} line={materials.brown} />
        <Part geometry={model('HouseStone')} material={materials.stone} line={materials.brown} />
        <mesh geometry={model('HouseDoor')} material={materials.door} />
        <mesh geometry={model('HouseDark')} material={materials.window} />
      </group>
      <group matrix={BANK_MATRIX} matrixAutoUpdate={false}>
        <Part geometry={model('BankStone')} material={materials.marble} line={materials.brown} />
        <Part geometry={model('BankColumns')} material={materials.marble} line={materials.brown} />
        <Part geometry={model('BankRoof')} material={materials.blueRoof} line={materials.brown} />
        <mesh geometry={model('BankDoor')} material={materials.door} />
        <mesh geometry={model('BankWindows')} material={materials.window} />
        <group position={[0, 1.12, -0.6]}><Part geometry={model('Coin')} material={materials.gold} line={materials.brown} /></group>
        <group ref={coin} scale={1.7} visible={false}><Part geometry={model('Coin')} material={materials.gold} line={materials.brown} /></group>
      </group>
      <group matrix={GYM_MATRIX} matrixAutoUpdate={false}>
        <Part geometry={model('GymWall')} material={materials.brick} line={materials.brown} />
        <Part geometry={model('GymTrim')} material={materials.steel} line={materials.brown} />
        <mesh geometry={model('GymDoor')} material={materials.shutter} />
        <mesh geometry={model('GymWindows')} material={materials.window} />
        <group ref={barbell}>
          <Part geometry={model('BarbellBar')} material={materials.shutter} line={materials.brown} />
          <Part geometry={model('BarbellPlates')} material={materials.steel} line={materials.brown} />
        </group>
      </group>
      <group matrix={STALL_MATRIX} matrixAutoUpdate={false}>
        <Part geometry={model('StallWood')} material={materials.counter} line={materials.brown} />
        <Part geometry={model('StallCloth')} material={materials.cloth} line={materials.brown} />
      </group>

      <group matrix={STATION_MATRIX} matrixAutoUpdate={false}>
        <group ref={(group) => void (floating.current[0] = group)}>
          <group ref={bucket} position={[-0.2, 0.55, 0]} visible={false}>
            <Part geometry={model('Bucket')} material={materials.bucket} line={materials.brown} />
          </group>
          <mesh geometry={model('CloudMain')} material={materials.cloud} />
        </group>
        <mesh ref={thread} geometry={threadShape} material={materials.thread} position={[-0.2, 1.88, 0]} rotation={[0, 0, -0.95]} visible={false} />
      </group>
      {clouds.map(({ matrix, scale }, i) => (
        <group key={i} matrix={matrix} matrixAutoUpdate={false}>
          <group ref={(group) => void (floating.current[i + 1] = group)} scale={scale}>
            <mesh geometry={model(i % 2 ? 'CloudSmallA' : 'CloudSmallB')} material={materials.small} />
          </group>
        </group>
      ))}
    </>
  );
}
