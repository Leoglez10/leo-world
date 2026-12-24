import {
  abs, acos, cameraPosition, clamp, color, dot, float, Fn, length, mix, mx_noise_float, normalize, normalView, normalWorld,
  positionViewDirection, positionWorld, pow, reflect, screenUV, sin, smoothstep, time, uniform, vec2, vec3, viewportSharedTexture,
} from 'three/tsl';
import { AdditiveBlending, BackSide, Color, MeshBasicNodeMaterial, Vector3, type Node } from 'three/webgpu';

/** Written once a frame by the traveller; every material reads them. */
export const world = {
  lantern: uniform(new Vector3(0, 8, 0)),
  moon: uniform(new Vector3(0, 1, 0)),
  /** Centre of the wave of light, and how far (radians) it has spread. */
  origin: uniform(new Vector3(0, 1, 0)),
  wave: uniform(-1),
  /** 0 with reduced motion. */
  sway: uniform(1),
  /** Where the traveller stands, for their shadow. */
  feet: uniform(new Vector3(0, 7, 0)),
};

export const EMBER = '#ff8a3a';
/** Colours as plain vectors, so they mix with everything else. */
const tone = (hex: string) => vec3(color(hex) as unknown as Node<'vec3'>);
const ember = tone(EMBER);
const cobalt = tone('#4d78e6');

/** 0 before the wave has reached this point of the planet, 1 after. */
export const awake = Fn(() => {
  const angle = acos(clamp(dot(normalize(positionWorld), world.origin), -1, 1));
  return smoothstep(world.wave, world.wave.sub(0.35), angle);
});

/** A bright ring at the front of the wave. */
const waveFront = Fn(() => {
  const angle = acos(clamp(dot(normalize(positionWorld), world.origin), -1, 1));
  return smoothstep(0.16, 0, abs(angle.sub(world.wave))).mul(smoothstep(3.3, 2.2, world.wave)).mul(smoothstep(0, 0.1, world.wave));
});

/** Moonlight, a cold sky and the lantern: three lights worked out here, so no material needs a light loop or shadow map. */
const lit = (albedo: Node<'vec3'>) => {
  const moon = dot(normalWorld, world.moon).mul(0.5).add(0.5);
  const toLantern = world.lantern.sub(positionWorld);
  const distance = length(toLantern);
  const facing = dot(normalWorld, toLantern.div(distance)).mul(0.6).add(0.4).max(0);
  const reach = smoothstep(4.4, 0.1, distance).pow(2.2).mul(facing);
  // Firelight reads the brightness of a surface, not its blue: multiplied by blue it would turn purple.
  const brightness = dot(albedo, vec3(0.3, 0.5, 0.2));
  // It levels off, so a white shirt next to the flame keeps its folds.
  const caught = brightness.mul(5.5).add(0.05);
  return albedo.mul(moon.mul(moon).mul(vec3(0.7, 0.82, 1.08)).add(0.05)).mul(float(1).sub(reach.mul(0.6)))
    .add(mix(ember, albedo.div(brightness.add(0.02)).mul(ember), 0.45).mul(reach).mul(caught.div(caught.mul(0.9).add(1))));
};

const facingViewer = () => clamp(dot(normalView, positionViewDirection), 0, 1);

export function matte(hex: string) {
  const material = new MeshBasicNodeMaterial();
  material.colorNode = lit(tone(hex)).add(cobalt.mul(pow(float(1).sub(facingViewer()), 4)).mul(0.25));
  return material;
}

/** Something that gives light. `shape` darkens it towards its edges, for things big enough to look flat. */
export function glow(hex: string, strength = 1, shape = 0) {
  const material = new MeshBasicNodeMaterial();
  material.colorNode = tone(hex).mul(strength).mul(float(1).sub(float(1).sub(facingViewer()).mul(shape)));
  return material;
}

/** The soil: dark stone with glassy patches. Lamps warm the ground around them once the wave has passed. */
export function groundMaterial(lamps: readonly Vector3[]) {
  const material = new MeshBasicNodeMaterial();
  const up = normalize(positionWorld);
  const broad = mx_noise_float(up.mul(3.2)).mul(0.5).add(0.5);
  const fine = mx_noise_float(up.mul(26)).mul(0.5).add(0.5);
  const soil = mix(tone('#1a2233'), tone('#36435f'), smoothstep(0.3, 0.75, broad)).mul(fine.mul(0.45).add(0.75));

  let pools: Node<'float'> = float(0);
  for (const lamp of lamps) pools = pools.add(smoothstep(0.24, 0, length(up.sub(vec3(lamp.x, lamp.y, lamp.z)))).pow(2));

  const rim = pow(float(1).sub(facingViewer()), 3);
  material.colorNode = lit(soil)
    .add(ember.mul(pools).mul(awake()).mul(dot(soil, vec3(0.3, 0.5, 0.2)).mul(5).add(0.05)))
    .add(cobalt.mul(waveFront()).mul(0.55))
    .add(soil.mul(awake()).mul(0.45))
    .add(cobalt.mul(rim).mul(0.22))
    .mul(smoothstep(0.1, 0.42, length(world.feet.sub(positionWorld))).mul(0.6).add(0.4));
  return material;
}

/** Reeds answer to the lantern: they light up as it passes, and stay on once the planet wakes. */
export function reedMaterial() {
  const material = new MeshBasicNodeMaterial();
  const height = length(positionWorld).sub(7).div(0.7).clamp(0, 1);
  const near = smoothstep(2.3, 0.3, length(world.lantern.sub(positionWorld)));
  const breath = sin(time.mul(1.4).mul(world.sway).add(positionWorld.x.mul(3)).add(positionWorld.z.mul(2))).mul(0.15).add(0.85);
  const tip = height.pow(2);
  material.colorNode = lit(tone('#3f4f74'))
    .add(ember.mul(near).mul(tip).mul(0.9))
    .add(cobalt.mul(awake()).mul(tip).mul(breath).mul(0.9));
  return material;
}

/** Lamp bulbs: cold glass until the wave arrives. */
export function bulbMaterial() {
  const material = new MeshBasicNodeMaterial();
  material.colorNode = mix(lit(tone('#6d7fa8')), tone('#ffb46a').mul(1.25), awake());
  return material;
}

/**
 * Blown glass without a transmission pass: it bends what is already on screen, tints it by thickness and draws the
 * rim and the highlights. `refract` off skips the screen copy for weaker devices.
 */
export function glassMaterial({ refract, core = 0 }: { refract: boolean; core?: number }) {
  const material = new MeshBasicNodeMaterial({ transparent: true });
  const facing = facingViewer();
  const rim = pow(float(1).sub(facing), 2.4);

  const toEye = normalize(cameraPosition.sub(positionWorld));
  const bounce = reflect(toEye.negate(), normalWorld);
  const moonGlint = pow(clamp(dot(bounce, world.moon), 0, 1), 60);
  const lanternOffset = world.lantern.sub(positionWorld);
  const lanternGlint = pow(clamp(dot(bounce, normalize(lanternOffset)), 0, 1), 18).mul(smoothstep(6, 0.5, length(lanternOffset)));

  const on = awake();
  const surface = cobalt.mul(rim).mul(0.95)
    .add(vec3(0.75, 0.86, 1).mul(moonGlint).mul(0.9))
    .add(ember.mul(lanternGlint).mul(1.3))
    .add(tone('#7f9ff0').mul(on).mul(rim.mul(0.5).add(0.05)))
    .add(tone('#ffb070').mul(on).mul(pow(facing, 3)).mul(core));

  if (refract) {
    const behind = viewportSharedTexture(screenUV.add(normalView.xy.mul(vec2(-0.045, 0.045)).mul(float(1).sub(facing)))).rgb;
    const tint = mix(vec3(0.75, 0.86, 1), vec3(0.42, 0.58, 1), facing);
    material.colorNode = behind.mul(tint).mul(1.1).add(tone('#1c2f66').mul(facing.mul(0.4).add(0.1)).mul(on.mul(0.7).oneMinus())).add(surface);
  } else {
    material.colorNode = tone('#1c2f66').add(surface);
    material.opacityNode = mix(float(0.42), float(0.95), rim);
  }
  return material;
}

export const NIGHT = new Color('#060b1a');

/** Thin air around the planet, drawn on the inside of a slightly larger sphere: brightest at the ground, gone at the edge. */
export function airMaterial() {
  const material = new MeshBasicNodeMaterial({ transparent: true, depthWrite: false, side: BackSide, blending: AdditiveBlending });
  const depth = clamp(dot(normalView, positionViewDirection).negate(), 0, 1);
  material.colorNode = mix(tone('#3d568f'), tone('#7d8fc0'), awake().mul(0.6));
  material.opacityNode = pow(depth, 2.6).mul(1.5).clamp(0, 0.75);
  return material;
}
