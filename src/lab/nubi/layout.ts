import { Matrix4, Vector3 } from 'three';
import { randomDirection, seeded, standing, tangentAt } from '../core/ground';
import { createWalker, directionTo, walk, type Obstacle } from '../core/sphere';

export const START = new Vector3(0, 1, 0);
export const START_VIEW = new Vector3(0, 0, -1);

/** The direction reached by walking from the start: `right` and `ahead` are angles in radians. */
function from(ahead: number, right: number) {
  const walker = createWalker(START, START_VIEW);
  walk(walker, walker.view.clone(), ahead);
  if (right) walk(walker, new Vector3().crossVectors(walker.view, walker.up).multiplyScalar(Math.sign(right)), Math.abs(right));
  return walker.up;
}

/** The main cloud, where the lab happens. */
export const STATION: Obstacle = { up: from(0.82, 0.1), radius: 0.2 };
/** How close, in radians, the traveller must be to use it. */
export const REACH = STATION.radius + 0.12;

/** Lamp posts: a trail from the start to the cloud, then a few that lead around the planet. */
export const LAMPS = [from(0.2, -0.13), from(0.46, 0.2), from(0.72, -0.27), from(1.35, 0.32), from(2, -0.15), from(2.7, 0.2), from(3.5, -0.2), from(4.3, 0.15), from(5.2, -0.15), from(1.2, 1.1), from(0.6, -1.2)];

const random = seeded(20261224);
const isFree = (up: Vector3, gap: number) =>
  up.angleTo(START) > 0.3 && up.angleTo(STATION.up) > STATION.radius + gap && LAMPS.every((lamp) => up.angleTo(lamp) > 0.12);

function scatter(count: number, accept: (up: Vector3) => boolean) {
  const found: Vector3[] = [];
  for (let tries = 0; found.length < count && tries < count * 60; tries++) {
    const up = randomDirection(random);
    if (accept(up)) found.push(up);
  }
  return found;
}

export const SMALL_CLOUDS: { up: Vector3; spin: number; scale: number; model: 'CloudSmallA' | 'CloudSmallB' }[] = [];
for (const up of scatter(60, (up) => isFree(up, 0.35))) {
  if (SMALL_CLOUDS.length < 11 && SMALL_CLOUDS.every((cloud) => cloud.up.angleTo(up) > 0.6)) {
    SMALL_CLOUDS.push({ up, spin: random() * 6.28, scale: 0.9 + random() * 0.7, model: random() < 0.6 ? 'CloudSmallA' : 'CloudSmallB' });
  }
}

const awayFromClouds = (up: Vector3) => isFree(up, 0.05) && SMALL_CLOUDS.every((cloud) => cloud.up.angleTo(up) > 0.12);

const rocks = scatter(46, awayFromClouds).map((up) => ({ up, scale: 0.5 + random() * 1.1 }));

/** Reeds grow in clumps: a few dozen centres with neighbours around each one. */
const reeds = scatter(75, awayFromClouds).flatMap((centre) =>
  Array.from({ length: 5 + Math.floor(random() * 9) }, () =>
    centre.clone().addScaledVector(tangentAt(centre, random() * 6.28), 0.015 + random() * 0.075).normalize()),
);

const place = (up: Vector3, scale: number, lift = 0) =>
  standing(new Matrix4(), up, tangentAt(up, random() * 6.28), lift).scale(new Vector3(scale, scale, scale));

export const ROCK_MATRICES = rocks.map(({ up, scale }) => place(up, scale, -0.03));
export const REED_MATRICES = reeds.map((up) => place(up, 0.55 + random() * 0.75, -0.02));
export const LAMP_MATRICES = LAMPS.map((up) => place(up, 1.05, -0.03));

/** The cloud shows its wide side to whoever arrives along the trail. */
export const STATION_FACING = directionTo(STATION.up, START)!.negate();

export const OBSTACLES: Obstacle[] = [
  STATION,
  ...SMALL_CLOUDS.map(({ up, scale }) => ({ up, radius: 0.075 * scale })),
  ...LAMPS.map((up) => ({ up, radius: 0.035 })),
  ...rocks.filter(({ scale }) => scale > 0.9).map(({ up, scale }) => ({ up, radius: 0.045 * scale })),
];
