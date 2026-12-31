import { useFrame, useThree } from '@react-three/fiber';
import { useEffect, useMemo, useRef } from 'react';
import { BoxGeometry, CircleGeometry, CylinderGeometry, ExtrudeGeometry, MathUtils, Matrix4, Shape, type BufferGeometry, type Group, type Mesh } from 'three';
import { mergeVertices } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import type { Game } from '../core/game';
import { groundGeometry, standing, tangentAt } from '../core/ground';
import { Instances, Part } from '../core/Instances';
import { useModels } from '../core/models';
import { awning, cloudMaterial, DAY, DUSK, glow, groundMaterial, leaves, matte, outline, planks, seeThrough, shadowMaterial, tiles, tufts, windows, world } from '../core/shading';
import { ARCADE_MATRIX, BANK_MATRIX, BUSHES, CLOUDS, HOUSE_MATRIX, MAILBOX_MATRIX, OFFICE_MATRIX, PALACE_MATRIX, PATH, POND, ROCKS, SCHOOL_MATRIX, SHADOWS, SIGN_MATRIX, STALL_MATRIX, STATION, STATION_MATRIX, TREES, TUFTS } from './layout';
import { languageLogoMaterial, type LanguageLogo } from './pixelLogos';

type Props = { game: Game; calm: boolean; high: boolean; awake: boolean; visited: ReadonlySet<string> };

/** A small green planet at dusk. A visit to Nubi brings the day: it leaves the main cloud and goes all the way round. */
export default function Planet({ game, calm, high, awake, visited }: Props) {
  const mail = visited.has('buzon'), bank = visited.has('banco');
  const model = useModels();
  const size = useThree((state) => state.size);
  const dpr = useThree((state) => state.viewport.dpr);
  const ground = useMemo(() => groundGeometry(high ? 48 : 30), [high]);
  const materials = useMemo(() => {
    const open = {
    ground: groundMaterial(PATH, POND), shadow: shadowMaterial(), tuft: tufts('#4f9440'),
    leaf: leaves('#5da845'), bush: leaves('#6cb14a'), bark: matte('#8a5a3c'), rock: matte('#a59a8c'),
    wall: matte('#efe3c6'), wood: matte('#a8733f'), door: planks('#96622f'), roof: tiles(), window: windows(), stone: matte('#9a9a9c'),
    cloth: awning(), counter: matte('#b9793f'), cloud: cloudMaterial(0.42), small: cloudMaterial(0.85),
    marble: matte('#ece6d8'), blueRoof: matte('#4f7fbd'), gold: matte('#f2bd4a'), steel: matte('#4b5468'), shutter: matte('#7f8aa0'),
    panel: matte('#dfe5ec'), red: matte('#d8503f'), signal: glow('#7de0a6'),
    bucket: matte('#f08a3c'), thread: glow('#ff9a55'),
    green: outline('#1f5140'), brown: outline('#4a2a24'),
    };
    // Everything that stands can hide the traveller; the ground and the clouds cannot.
    const { ground: soil, shadow, cloud, small, thread, ...solid } = open;
    Object.values(solid).forEach(seeThrough);
    return open;
  }, []);

  const clouds = useMemo(() => CLOUDS.map((cloud) => ({ ...cloud, matrix: standing(new Matrix4(), cloud.up, tangentAt(cloud.up, cloud.spin), 1.7) })), []);
  const threadShape = useMemo(() => new CylinderGeometry(0.02, 0.02, 60, 5, 1, true).translate(0, 30, 0), []);
  const disc = useMemo(() => new CircleGeometry(1, 20).rotateX(-Math.PI / 2), []);
  const props = useMemo(() => {
    const outlined = (shape: BufferGeometry) => {
      const hull = shape.clone();
      hull.deleteAttribute('uv');
      hull.deleteAttribute('normal');
      const line = mergeVertices(hull);
      line.computeVertexNormals();
      return { shape, line };
    };
    const box = (w: number, h: number, d: number) => outlined(new BoxGeometry(w, h, d));
    const arrow = (tail: number, neck: number, tip: number, body: number, head: number, depth: number) => {
      const contour = new Shape();
      contour.moveTo(tail, -body);
      contour.lineTo(neck, -body);
      contour.lineTo(neck, -head);
      contour.lineTo(tip, 0);
      contour.lineTo(neck, head);
      contour.lineTo(neck, body);
      contour.lineTo(tail, body);
      contour.closePath();
      // Extrudes along +Z, then rotateY(+PI/2) maps +X (tip) to -Z (towards Casa).
      return new ExtrudeGeometry(contour, { depth, bevelEnabled: false }).translate(0, 0, -depth / 2).rotateY(Math.PI / 2);
    };
    const gable = (wide: number, tall: number, depth: number) => {
      const roof = new Shape();
      roof.moveTo(-wide / 2, 0);
      roof.lineTo(wide / 2, 0);
      roof.lineTo(0, tall);
      roof.closePath();
      return outlined(new ExtrudeGeometry(roof, { depth, bevelEnabled: false }).translate(0, 0, -depth / 2));
    };
    return {
      sign: {
        base: box(0.24, 0.1, 0.24),
        post: box(0.13, 1.38, 0.13),
        cap: box(0.19, 0.08, 0.19),
        board: outlined(arrow(-0.34, 0.34, 0.84, 0.21, 0.32, 0.1)),
        chevron: arrow(-0.22, 0.26, 0.62, 0.075, 0.175, 0.124),
      },
      palace: {
        plinth: box(1.76, 0.16, 1.24),
        steps: box(0.86, 0.08, 0.24),
        body: box(1.62, 1.0, 1.06),
        cornice: box(1.72, 0.12, 1.16),
        column: box(0.14, 0.92, 0.14),
        pediment: gable(1.48, 0.36, 0.24),
        drum: box(0.62, 0.34, 0.62),
        domeCap: box(0.46, 0.22, 0.46),
        finial: box(0.1, 0.24, 0.1),
        door: box(0.42, 0.58, 0.05),
        window: box(0.24, 0.38, 0.05),
      },
      office: {
        plinth: box(1.52, 0.12, 1.12),
        body: box(1.38, 1.32, 0.98),
        parapet: box(1.46, 0.14, 1.06),
        glassBand: box(1.12, 0.26, 0.05),
        sideGlass: box(0.05, 0.26, 0.68),
        door: box(0.42, 0.54, 0.05),
        canopy: box(0.66, 0.08, 0.28),
        sign: box(0.56, 0.12, 0.05),
        rooftopUnit: box(0.48, 0.2, 0.38),
      },
      school: {
        plinth: box(1.66, 0.14, 1.12),
        body: box(1.54, 0.96, 1.0),
        roof: gable(1.74, 0.48, 1.16),
        tower: box(0.42, 0.44, 0.42),
        towerCap: gable(0.54, 0.24, 0.54),
        clock: box(0.22, 0.22, 0.04),
        door: box(0.38, 0.56, 0.05),
        steps: box(0.56, 0.08, 0.2),
        window: box(0.32, 0.32, 0.05),
      },
      arcade: {
        base: box(0.84, 0.1, 0.72),
        body: box(0.76, 1.44, 0.62),
        canopy: box(0.8, 0.24, 0.74),
        marquee: box(0.68, 0.16, 0.04),
        deck: box(0.78, 0.12, 0.32),
        screenFrame: box(0.64, 0.52, 0.05),
        screen: box(0.54, 0.42, 0.03),
        pixel: box(0.08, 0.08, 0.03),
        stick: box(0.05, 0.14, 0.05),
        knob: box(0.09, 0.09, 0.09),
        btn: box(0.07, 0.04, 0.07),
        badge: box(0.03, 0.18, 0.18),
        badgeStripe: box(0.04, 0.06, 0.12),
      },
    };
  }, []);
  const logos = useMemo(() => ({
    java: languageLogoMaterial('java'),
    js: languageLogoMaterial('js'),
    ts: languageLogoMaterial('ts'),
    py: languageLogoMaterial('py'),
  }), []);
  const floating = useRef<(Group | null)[]>([]);
  const bucket = useRef<Group>(null!);
  const thread = useRef<Mesh>(null!);
  const coin = useRef<Group>(null!);
  const flag = useRef<Group>(null!);
  /** Seconds outdoors since the bank was first visited. */
  const since = useRef({ coin: 9 }).current;
  useEffect(() => { if (bank) since.coin = 0; }, [bank, since]);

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
    if (game.room) return; // The planet waits, unseen, while someone is indoors.
    const grown = t < 0 ? 0 : calm ? 1 : MathUtils.smootherstep(t, 0, 0.9);
    bucket.current.visible = grown > 0;
    bucket.current.scale.setScalar(Math.max(grown * 1.25, 0.001));
    if (!calm) bucket.current.rotation.y = clock.elapsedTime * 0.35;

    // The broken thread to the other planets comes back.
    const drawn = t < 0 ? 0 : calm ? 1 : MathUtils.smoothstep(t, 2.2, 4.4);
    thread.current.visible = drawn > 0;
    thread.current.scale.y = Math.max(drawn, 0.001);

    // After a visit, a coin jumps out of the bank.
    since.coin += delta;
    const jump = calm ? 0 : Math.max(0, 1 - Math.abs(since.coin * 1.6 - 1));
    coin.current.visible = bank;
    coin.current.position.y = 1.72 + jump * 0.7;
    if (!calm) coin.current.rotation.y += delta * (1.2 + jump * 14);

    flag.current.rotation.x = calm ? (mail ? 0 : 1.45) : MathUtils.damp(flag.current.rotation.x, mail ? 0 : 1.45, 7, delta);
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
      {/* Civic palace for public websites (front faces -Z towards the path). */}
      <group matrix={PALACE_MATRIX} matrixAutoUpdate={false}>
        <group position={[0, 0.08, 0]}>
          <mesh geometry={props.palace.plinth.shape} material={materials.stone} />
          <mesh geometry={props.palace.plinth.line} material={materials.brown} />
        </group>
        <group position={[0, 0.04, -0.7]}>
          <mesh geometry={props.palace.steps.shape} material={materials.stone} />
          <mesh geometry={props.palace.steps.line} material={materials.brown} />
        </group>
        <group position={[0, 0.66, 0]}>
          <mesh geometry={props.palace.body.shape} material={materials.marble} />
          <mesh geometry={props.palace.body.line} material={materials.brown} />
        </group>
        <group position={[0, 1.22, 0]}>
          <mesh geometry={props.palace.cornice.shape} material={materials.marble} />
          <mesh geometry={props.palace.cornice.line} material={materials.brown} />
        </group>
        {[-0.64, -0.24, 0.24, 0.64].map((x) => (
          <group key={x} position={[x, 0.62, -0.56]}>
            <mesh geometry={props.palace.column.shape} material={materials.marble} />
            <mesh geometry={props.palace.column.line} material={materials.brown} />
          </group>
        ))}
        <group position={[0, 1.28, -0.46]}>
          <mesh geometry={props.palace.pediment.shape} material={materials.marble} />
          <mesh geometry={props.palace.pediment.line} material={materials.brown} />
        </group>
        <group position={[0, 1.45, 0.06]}>
          <mesh geometry={props.palace.drum.shape} material={materials.marble} />
          <mesh geometry={props.palace.drum.line} material={materials.brown} />
          <group position={[0, 0.28, 0]}>
            <mesh geometry={props.palace.domeCap.shape} material={materials.blueRoof} />
            <mesh geometry={props.palace.domeCap.line} material={materials.brown} />
          </group>
          <group position={[0, 0.5, 0]}>
            <mesh geometry={props.palace.finial.shape} material={materials.gold} />
            <mesh geometry={props.palace.finial.line} material={materials.brown} />
          </group>
        </group>
        <mesh position={[0, 0.45, -0.54]} geometry={props.palace.door.shape} material={materials.door} />
        {[-0.44, 0.44].map((x) => (
          <mesh key={x} position={[x, 0.72, -0.54]} geometry={props.palace.window.shape} material={materials.window} />
        ))}
      </group>
      {/* Modern Nexplea office building (front faces -Z towards the path). */}
      <group matrix={OFFICE_MATRIX} matrixAutoUpdate={false}>
        <group position={[0, 0.06, 0]}>
          <mesh geometry={props.office.plinth.shape} material={materials.stone} />
          <mesh geometry={props.office.plinth.line} material={materials.brown} />
        </group>
        <group position={[0, 0.78, 0]}>
          <mesh geometry={props.office.body.shape} material={materials.panel} />
          <mesh geometry={props.office.body.line} material={materials.brown} />
        </group>
        <group position={[0, 1.51, 0]}>
          <mesh geometry={props.office.parapet.shape} material={materials.blueRoof} />
          <mesh geometry={props.office.parapet.line} material={materials.brown} />
        </group>
        <group position={[0.28, 1.68, 0.14]}>
          <mesh geometry={props.office.rooftopUnit.shape} material={materials.steel} />
          <mesh geometry={props.office.rooftopUnit.line} material={materials.brown} />
        </group>
        <mesh position={[0, 1.51, -0.54]} geometry={props.office.sign.shape} material={materials.signal} />
        {[0.86, 1.22].map((y) => (
          <group key={y}>
            <mesh position={[0, y, -0.5]} geometry={props.office.glassBand.shape} material={materials.window} />
            <mesh position={[-0.7, y, 0]} geometry={props.office.sideGlass.shape} material={materials.window} />
            <mesh position={[0.7, y, 0]} geometry={props.office.sideGlass.shape} material={materials.window} />
          </group>
        ))}
        <mesh position={[0, 0.39, -0.5]} geometry={props.office.door.shape} material={materials.shutter} />
        <group position={[0, 0.68, -0.6]}>
          <mesh geometry={props.office.canopy.shape} material={materials.steel} />
          <mesh geometry={props.office.canopy.line} material={materials.brown} />
        </group>
      </group>
      <group matrix={MAILBOX_MATRIX} matrixAutoUpdate={false}>
        <Part geometry={model('MailPost')} material={materials.wood} line={materials.brown} />
        <Part geometry={model('MailBody')} material={materials.blueRoof} line={materials.brown} />
        <Part geometry={model('MailTop')} material={materials.blueRoof} line={materials.brown} />
        <mesh geometry={model('MailDoor')} material={materials.steel} />
        <group ref={flag} position={[0.17, 0.74, 0.05]}><mesh geometry={model('MailFlag')} material={materials.red} /></group>
      </group>
      <group matrix={STALL_MATRIX} matrixAutoUpdate={false}>
        <Part geometry={model('StallWood')} material={materials.counter} line={materials.brown} />
        <Part geometry={model('StallCloth')} material={materials.cloth} line={materials.brown} />
      </group>
      {/* Street signpost pointing along -Z toward Casa. */}
      <group matrix={SIGN_MATRIX} matrixAutoUpdate={false}>
        <group position={[0, 0.05, 0]}>
          <mesh geometry={props.sign.base.shape} material={materials.stone} />
          <mesh geometry={props.sign.base.line} material={materials.brown} />
        </group>
        <group position={[0, 0.69, 0]}>
          <mesh geometry={props.sign.post.shape} material={materials.wood} />
          <mesh geometry={props.sign.post.line} material={materials.brown} />
        </group>
        <group position={[0, 1.4, 0]}>
          <mesh geometry={props.sign.cap.shape} material={materials.gold} />
          <mesh geometry={props.sign.cap.line} material={materials.brown} />
        </group>
        <group position={[0, 1.0, 0]}>
          <mesh geometry={props.sign.board.shape} material={materials.wall} />
          <mesh geometry={props.sign.board.line} material={materials.brown} />
          <mesh geometry={props.sign.chevron} material={materials.bucket} />
        </group>
      </group>
      {/* School building for Preparatoria 15 apps (front faces -Z towards the path). */}
      <group matrix={SCHOOL_MATRIX} matrixAutoUpdate={false}>
        <group position={[0, 0.07, 0]}>
          <mesh geometry={props.school.plinth.shape} material={materials.stone} />
          <mesh geometry={props.school.plinth.line} material={materials.brown} />
        </group>
        <group position={[0, 0.62, 0]}>
          <mesh geometry={props.school.body.shape} material={materials.wall} />
          <mesh geometry={props.school.body.line} material={materials.brown} />
        </group>
        <group position={[0, 1.1, 0]}>
          <mesh geometry={props.school.roof.shape} material={materials.red} />
          <mesh geometry={props.school.roof.line} material={materials.brown} />
        </group>
        <group position={[0, 1.56, -0.18]}>
          <mesh geometry={props.school.tower.shape} material={materials.wall} />
          <mesh geometry={props.school.tower.line} material={materials.brown} />
          <group position={[0, 0.22, 0]}>
            <mesh geometry={props.school.towerCap.shape} material={materials.blueRoof} />
            <mesh geometry={props.school.towerCap.line} material={materials.brown} />
          </group>
          <mesh position={[0, 0.02, -0.22]} geometry={props.school.clock.shape} material={materials.gold} />
        </group>
        <mesh position={[0, 0.42, -0.51]} geometry={props.school.door.shape} material={materials.door} />
        <group position={[0, 0.04, -0.62]}>
          <mesh geometry={props.school.steps.shape} material={materials.stone} />
          <mesh geometry={props.school.steps.line} material={materials.brown} />
        </group>
        {[-0.48, 0.48].map((x) => (
          <mesh key={x} position={[x, 0.66, -0.51]} geometry={props.school.window.shape} material={materials.window} />
        ))}
      </group>
      {/* Retro arcade cabinet with programming-language badges for Code Kingdoms (front faces -Z). */}
      <group matrix={ARCADE_MATRIX} matrixAutoUpdate={false}>
        <group position={[0, 0.05, 0]}>
          <mesh geometry={props.arcade.base.shape} material={materials.steel} />
          <mesh geometry={props.arcade.base.line} material={materials.brown} />
        </group>
        <group position={[0, 0.82, 0]}>
          <mesh geometry={props.arcade.body.shape} material={materials.steel} />
          <mesh geometry={props.arcade.body.line} material={materials.brown} />
        </group>
        <group position={[0, 1.58, -0.06]}>
          <mesh geometry={props.arcade.canopy.shape} material={materials.blueRoof} />
          <mesh geometry={props.arcade.canopy.line} material={materials.brown} />
          <mesh position={[0, 0, -0.38]} geometry={props.arcade.marquee.shape} material={materials.gold} />
        </group>
        <group position={[0, 1.12, -0.32]}>
          <mesh geometry={props.arcade.screenFrame.shape} material={materials.brown} />
          <mesh position={[0, 0, -0.028]} rotation={[0, Math.PI, 0]} material={logos.java}>
            <planeGeometry args={[0.48, 0.48]} />
          </mesh>
        </group>
        <group position={[0, 0.78, -0.44]}>
          <mesh geometry={props.arcade.deck.shape} material={materials.blueRoof} />
          <mesh geometry={props.arcade.deck.line} material={materials.brown} />
          <mesh position={[-0.2, 0.11, -0.02]} geometry={props.arcade.stick.shape} material={materials.panel} />
          <mesh position={[-0.2, 0.19, -0.02]} geometry={props.arcade.knob.shape} material={materials.red} />
          <mesh position={[0.06, 0.08, -0.04]} geometry={props.arcade.btn.shape} material={materials.gold} />
          <mesh position={[0.18, 0.08, 0.02]} geometry={props.arcade.btn.shape} material={materials.signal} />
          <mesh position={[0.28, 0.08, -0.04]} geometry={props.arcade.btn.shape} material={materials.red} />
        </group>
        {/* Front lower kickplate pixel-art language logos. */}
        {(['js', 'ts', 'py'] as LanguageLogo[]).map((logo, i) => (
          <mesh key={logo} position={[-0.22 + i * 0.22, 0.42, -0.32]} rotation={[0, Math.PI, 0]} material={logos[logo]}>
            <planeGeometry args={[0.18, 0.18]} />
          </mesh>
        ))}
        {/* Pixel-art language logos along both cabinet sides. */}
        {([-1, 1] as const).map((dir) => (
          <group key={dir} position={[dir * 0.39, 0, 0]} rotation={[0, dir * (Math.PI / 2), 0]}>
            {(['java', 'js', 'py', 'ts'] as LanguageLogo[]).map((logo, i) => (
              <mesh key={logo} position={[(i % 2 ? 0.13 : -0.13), i < 2 ? 1.12 : 0.74, 0.005]} material={logos[logo]}>
                <planeGeometry args={[0.22, 0.22]} />
              </mesh>
            ))}
          </group>
        ))}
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
