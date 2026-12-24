import { CatmullRomCurve3, Matrix4, Vector3 } from 'three';
import { randomDirection, seeded, standing, tangentAt } from '../core/ground';
import { createWalker, directionTo, walk, type Obstacle } from '../core/sphere';

export const START = new Vector3(0, 1, 0);
export const START_VIEW = new Vector3(0, 0, -1);

/** The direction reached by walking from the start: `ahead` and `right` are angles in radians. */
function from(ahead: number, right: number) {
  const walker = createWalker(START, START_VIEW);
  walk(walker, walker.view.clone(), ahead);
  if (right) walk(walker, new Vector3().crossVectors(walker.view, walker.up).multiplyScalar(Math.sign(right)), Math.abs(right));
  return walker.up;
}

/** The main cloud, where the lab happens. */
export const STATION: Obstacle = { up: from(0.86, 0.12), radius: 0.2 };
/** How close, in radians, the traveller must be to use it. */
export const REACH = STATION.radius + 0.12;

export const POND: Obstacle = { up: from(0.3, -0.4), radius: 0.18 };
const HOUSE: Obstacle = { up: from(0.4, 0.5), radius: 0.115 };
const STALL: Obstacle = { up: from(1.35, 0.3), radius: 0.09 };

/** The cobbled path: past the house and the cloud, by the stall, round the planet and back to the start. */
const bends = ([[0, 0.16], [0.22, 0.24], [0.44, 0.24], [0.58, 0.02], [0.78, -0.2], [1.05, -0.2], [1.3, 0.05], [1.7, 0.2], [2.2, -0.05], [2.7, -0.22], [3.2, 0], [3.7, 0.25], [4.2, 0.1], [4.7, -0.2], [5.2, -0.1], [5.75, 0.12]] as const)
  .map(([ahead, right]) => from(ahead, right));
export const PATH = new CatmullRomCurve3(bends, true).getPoints(40).slice(0, -1).map((point) => point.normalize());

const random = seeded(20261224);
const landmarks = [STATION, POND, HOUSE, STALL];
const isFree = (up: Vector3, gap: number) =>
  up.angleTo(START) > 0.14 + gap && landmarks.every((mark) => up.angleTo(mark.up) > mark.radius + gap) && PATH.every((point) => up.angleTo(point) > 0.09 + gap);

/** Places apart from each other, the path and the landmarks. */
function scatter(count: number, gap: number, apart: number, taken: Vector3[] = []) {
  const found: Vector3[] = [];
  for (let tries = 0; found.length < count && tries < count * 80; tries++) {
    const up = randomDirection(random);
    if (isFree(up, gap) && [...taken, ...found].every((other) => up.angleTo(other) > apart)) found.push(up);
  }
  return found;
}

const turned = (ups: Vector3[], smallest: number, largest: number, lift = 0) => ups.map((up) => {
  const scale = smallest + random() * (largest - smallest);
  return standing(new Matrix4(), up, tangentAt(up, random() * 6.28), lift).scale(new Vector3(scale, scale, scale));
});

// A few by hand frame the first view; the rest are scattered.
const trees = [from(0.62, -0.42), from(0.5, -0.68), from(0.7, 0.62), from(0.08, -0.62)];
trees.push(...scatter(26, 0.06, 0.26, trees));
const bushes = [from(0.66, -0.26), from(0.52, 0.62), from(0.3, 0.62)];
bushes.push(...scatter(26, 0.03, 0.14, [...trees, ...bushes]));
const rocks = scatter(22, 0.01, 0.1, [...trees, ...bushes]);

export const TREES = turned(trees, 0.95, 1.3, -0.04);
export const BUSHES = turned(bushes, 0.8, 1.25, -0.03);
export const ROCKS = turned(rocks, 0.6, 1.2, -0.02);
export const TUFTS = turned(scatter(260, -0.02, 0.05), 0.7, 1.3);
export const CLOUDS = scatter(7, 0.2, 0.7).map((up) => ({ up, spin: random() * 6.28, scale: 0.8 + random() * 0.5 }));

const facing = (from: Vector3, to: Vector3) => directionTo(from, to)!;
const nearest = (up: Vector3) => PATH.reduce((best, point) => (up.angleTo(point) < up.angleTo(best) ? point : best));
export const HOUSE_MATRIX = standing(new Matrix4(), HOUSE.up, facing(HOUSE.up, from(0.12, 0.16)));
export const STALL_MATRIX = standing(new Matrix4(), STALL.up, facing(STALL.up, nearest(STALL.up)));
/** The cloud shows its wide side to whoever arrives along the path. */
export const STATION_MATRIX = standing(new Matrix4(), STATION.up, facing(STATION.up, START).negate(), 0.42);

const shadow = (up: Vector3, radius: number) => standing(new Matrix4(), up, tangentAt(up), 0.02).scale(new Vector3(radius, 1, radius));
export const SHADOWS = [
  ...trees.map((up) => shadow(up, 0.5)), ...bushes.map((up) => shadow(up, 0.4)),
  shadow(HOUSE.up, 0.92), shadow(STALL.up, 0.62), shadow(STATION.up, 1.05),
];

export const OBSTACLES: Obstacle[] = [
  ...landmarks,
  ...trees.map((up) => ({ up, radius: 0.04 })),
  ...bushes.map((up) => ({ up, radius: 0.055 })),
];
