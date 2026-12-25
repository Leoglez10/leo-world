import {
  abs, acos, clamp, color, dot, float, floor, Fn, fract, length, max, min, mix, mod, mx_noise_float, mx_worley_noise_float, normalize,
  normalLocal, normalView, normalWorld, positionGeometry, positionLocal, positionViewDirection, positionWorld, screenCoordinate, sin, smoothstep, step, texture, time, uniform, vec3,
} from 'three/tsl';
import { BackSide, Color, DoubleSide, MeshBasicNodeMaterial, Vector3, type Node, type Texture } from 'three/webgpu';

/** The sky before and after the planet wakes. */
export const DUSK = new Color('#22355c');
export const DAY = new Color('#a8d3ea');

/** Written once a frame; every material reads them. */
export const world = {
  lantern: uniform(new Vector3(0, 8, 0)),
  sun: uniform(new Vector3(0, 1, 0)),
  /** Centre of the wave of daylight, and how far (radians) it has spread. */
  origin: uniform(new Vector3(0, 1, 0)),
  wave: uniform(-1),
  /** 0 with reduced motion. */
  sway: uniform(1),
  /** Where the traveller stands, for their shadow. */
  feet: uniform(new Vector3(0, 7, 0)),
  /** The line of sight: from the camera to the traveller's chest. */
  eye: uniform(new Vector3(0, 15, 6)),
  chest: uniform(new Vector3(0, 7.8, 0)),
  sky: uniform(DUSK.clone()),
  /** Width of the outlines in metres: about one drawn pixel. */
  line: uniform(0.015),
};

type Vec3 = Node<'vec3'>;
type Float = Node<'float'>;

export const EMBER = '#ff8a3a';
/** Colours as plain vectors, so they mix with everything else. */
const tone = (hex: string) => vec3(color(hex) as unknown as Vec3);

/** Dusk is 0 and day is 1, with a hard, slightly ragged edge where the wave passes. */
const awake = Fn(() => {
  const up = normalize(positionWorld);
  const angle = acos(clamp(dot(up, world.origin), -1, 1)).add(mx_noise_float(up.mul(12)).mul(0.05));
  return step(angle, world.wave).mul(0.5).add(step(angle, world.wave.sub(0.14)).mul(0.5));
});

/** Everything is lit in flat steps, like pixel art: highlight, base and shade, then the time of day and the lantern. */
const lit = (albedo: Vec3, grain: Float | number = 0) => {
  const light = dot(normalWorld, world.sun).add(grain);
  const shaded = mix(albedo.mul(vec3(0.36, 0.5, 0.62)), albedo, step(-0.05, light));
  const base = mix(shaded, albedo.mul(vec3(1.3, 1.24, 1.05)), step(0.62, light));
  const day = awake();
  const distance = length(world.lantern.sub(positionWorld));
  const reach = step(distance, 0.75).mul(0.35).add(step(distance, 1.35).mul(0.3)).add(step(distance, 2.1).mul(0.2)).mul(day.oneMinus());
  return base.mul(mix(vec3(0.36, 0.47, 0.72), vec3(1), day)).add(albedo.mul(tone('#ffb870')).mul(reach));
};

const paint = (albedo: Vec3, grain?: Float) => {
  const material = new MeshBasicNodeMaterial();
  material.colorNode = lit(albedo, grain);
  return material;
};

export const matte = (hex: string) => paint(tone(hex));

/** Clusters of leaves: the noise breaks the edges of the light steps. */
export const leaves = (hex: string) => paint(tone(hex), mx_noise_float(positionWorld.mul(9)).mul(0.75));

export function tufts(hex: string) {
  const material = matte(hex);
  material.side = DoubleSide;
  const bend = sin(time.mul(1.6).mul(world.sway).add(positionWorld.x.mul(2))).mul(0.02);
  material.positionNode = positionLocal.add(vec3(1, 0, 1).mul(bend).mul(smoothstep(0, 0.2, positionGeometry.y)));
  return material;
}

/** Something that gives light. */
export function glow(hex: string, strength = 1) {
  const material = new MeshBasicNodeMaterial();
  material.colorNode = tone(hex).mul(strength);
  return material;
}

/** Overlapping rows of tiles, following the slope of the roof. */
export function tiles() {
  const row = positionGeometry.y.div(0.085);
  const across = fract(positionGeometry.z.div(0.15).add(floor(row).mul(0.5)));
  const gap = max(step(fract(row), 0.22), step(across, 0.13));
  return paint(mix(tone('#d0543f'), tone('#a43a35'), gap));
}

/** The stall's cloth: cream on top, red stripes on the front. */
export function awning() {
  const stripe = step(0.5, fract(positionGeometry.x.div(0.22))).mul(step(positionGeometry.y, 0.86));
  return paint(mix(tone('#ece0b4'), tone('#d9574a'), stripe));
}

export function planks(hex: string) {
  return paint(mix(tone(hex), tone(hex).mul(0.5), step(fract(positionGeometry.x.div(0.083)), 0.18)));
}

/** Windows: someone is home until the day arrives. */
export function windows() {
  const material = new MeshBasicNodeMaterial();
  material.colorNode = mix(tone('#ffc873'), lit(tone('#4a3b3a')), awake());
  return material;
}

/** A dark line around a shape: the same shape, a pixel larger and seen from the inside. */
export function outline(hex: string) {
  const material = new MeshBasicNodeMaterial({ side: BackSide });
  material.positionNode = positionLocal.add(normalize(normalLocal).mul(world.line));
  material.colorNode = tone(hex).mul(mix(vec3(0.4, 0.5, 0.75), vec3(1), awake()));
  return material;
}

export function shadowMaterial() {
  const material = new MeshBasicNodeMaterial({ transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4 });
  material.colorNode = tone('#1d4a3c');
  material.opacityNode = float(0.42);
  return material;
}

/** Soft cloud, translucent so that the bucket shows through. */
export function cloudMaterial(opacity: number) {
  const material = new MeshBasicNodeMaterial({ transparent: true });
  const light = dot(normalWorld, world.sun);
  const puff = mix(mix(tone('#b4d0ec'), tone('#dcebf8'), step(-0.05, light)), tone('#ffffff'), step(0.55, light));
  // An outline shape would show through the back, so the edge is found from the angle of view.
  const edge = step(dot(normalView, positionViewDirection), 0.3);
  material.colorNode = mix(puff, tone('#5b86bd'), edge).mul(mix(vec3(0.3, 0.42, 0.75), vec3(1), awake()));
  material.opacityNode = mix(float(opacity), float(1), edge);
  return material;
}

type Pond = { up: Vector3; radius: number };

/** Grass, the cobbled path and the pond, all painted on the ground: positions are directions from the planet's centre. */
export function groundMaterial(path: readonly Vector3[], pond: Pond) {
  const material = new MeshBasicNodeMaterial();
  const up = normalize(positionWorld);
  const at = (v: Vector3) => vec3(v.x, v.y, v.z);

  const patches = mx_noise_float(up.mul(5)).add(mx_noise_float(up.mul(22)).mul(0.35));
  const blades = step(0.52, mx_noise_float(up.mul(vec3(95, 60, 95))));
  let ground: Vec3 = mix(tone('#76b244'), tone('#93c653'), step(0.12, patches));
  ground = mix(ground, tone('#5d9f42'), step(patches, -0.3));
  ground = mix(ground, tone('#5a9a40'), blades);

  // Path: distance to a closed line of short segments.
  let away: Float = float(10);
  path.forEach((start, i) => {
    const run = path[(i + 1) % path.length]!.clone().sub(start);
    const offset = up.sub(at(start));
    const along = clamp(dot(offset, at(run)).div(run.lengthSq()), 0, 1);
    away = min(away, length(offset.sub(at(run).mul(along))));
  });
  away = away.add(mx_noise_float(up.mul(30)).mul(0.008));
  const stones = mx_worley_noise_float(up.mul(27));
  const shade = mx_noise_float(up.mul(16));
  const cobble = mix(mix(tone('#c9b797'), tone('#dccdb0'), step(0.1, shade)), tone('#a08a6e'), step(0.52, stones));
  ground = mix(ground, tone('#4c8a3c'), step(away, 0.066));
  ground = mix(ground, cobble, step(away, 0.056));

  // Pond: a wobbly circle with an earth bank, a pale edge and drifting glints.
  const shore = length(up.sub(at(pond.up))).add(mx_noise_float(up.mul(7)).mul(0.055)).sub(pond.radius);
  const drift = time.mul(0.12).mul(world.sway);
  const ripple = step(0.42, mx_noise_float(vec3(up.x.mul(16).add(drift), up.y.mul(16), up.z.mul(60))));
  let water: Vec3 = mix(tone('#4a92d2'), tone('#66b3e2'), step(shore.add(mx_noise_float(up.mul(9)).mul(0.05)), -0.075));
  water = mix(water, tone('#a5dbf2'), max(ripple, step(-0.014, shore)));
  ground = mix(ground, tone('#4c8a3c'), step(shore, 0.026));
  ground = mix(ground, tone('#8a5a3a'), step(shore, 0.018));

  const feet = step(length(world.feet.sub(positionWorld)), 0.24).mul(0.45).oneMinus();
  const front = step(abs(acos(clamp(dot(up, world.origin), -1, 1)).sub(world.wave)), 0.03).mul(step(0.02, world.wave));
  material.colorNode = mix(lit(ground, patches.mul(0.12)).mul(feet), lit(water, 0.3), step(shore, 0)).add(tone('#fff0b0').mul(front).mul(0.6));
  return material;
}

/** Stars and far planets fade into the sky as it brightens. */
export function distant(hex: string, fade: number) {
  const material = new MeshBasicNodeMaterial();
  const day = smoothstep(0.3, 2.6, world.wave);
  material.colorNode = mix(tone(hex), vec3(world.sky as unknown as Vec3), day.mul(fade));
  return material;
}

/** Rows of bricks, measured along whichever wall faces out. */
export function bricks() {
  const row = positionGeometry.y.div(0.1);
  const across = fract(positionGeometry.x.add(positionGeometry.z).div(0.22).add(floor(row).mul(0.5)));
  const gap = max(step(fract(row), 0.16), step(across, 0.08));
  return paint(mix(tone('#c9705a'), tone('#a4513f'), gap));
}

/** Opens a dotted window, in whole pixels, in whatever stands between the camera and the traveller. */
export function seeThrough<M extends MeshBasicNodeMaterial>(material: M): M {
  const sight = world.chest.sub(world.eye);
  const offset = positionWorld.sub(world.eye);
  const along = dot(offset, sight).div(dot(sight, sight));
  const away = length(offset.sub(sight.mul(along)));
  const pixel = floor(screenCoordinate.xy);
  // Metres from the line of sight: one pixel in four stays in the middle, every other one in the rim, all of them outside.
  const middle = 0.72;
  const rim = 0.95;
  const half = mod(pixel.x.add(pixel.y), 2).equal(0);
  const quarter = half.and(mod(pixel.x, 2).equal(0));
  const inFront = along.lessThan(0.94); // Stops short of the traveller, so nothing beside them opens.
  material.maskNode = inFront.not().or(away.greaterThan(rim)).or(away.greaterThan(middle).and(half)).or(quarter);
  return material;
}

/** Boards or tiles in two colours, `across` by `along` metres, with the traveller's shadow. For flat floors indoors. */
export function floorboards(one: string, other: string, across: number, along: number) {
  const at = positionGeometry;
  const odd = mod(floor(at.x.div(across)).add(floor(at.z.div(along))), 2);
  const joint = max(step(fract(at.x.div(across)), 0.05), step(fract(at.z.div(along)), 0.05));
  const colour = mix(mix(tone(one), tone(other), odd), tone(other).mul(0.82), joint);
  const material = new MeshBasicNodeMaterial();
  const feet = step(length(world.feet.xz.sub(positionWorld.xz)), 0.24).mul(0.4).oneMinus();
  material.colorNode = lit(colour).mul(feet);
  return material;
}

/** A screenshot on a wall: its own colours, without any light. */
export function photo(map: Texture) {
  const material = new MeshBasicNodeMaterial();
  material.colorNode = texture(map);
  return material;
}
