import type { PlaceId } from '../../content/places';
import { CatmullRomCurve3, Matrix4, Vector3 } from 'three';
import { RADIUS, randomDirection, seeded, standing, tangentAt } from '../core/ground';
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
export const POND: Obstacle = { up: from(0.3, -0.4), radius: 0.18 };
const HOUSE: Obstacle = { up: from(0.33, 0.52), radius: 0.115 };
const BANK: Obstacle = { up: from(1.5, 0.44), radius: 0.15 };
const PALACE: Obstacle = { up: from(-0.66, -0.32), radius: 0.145 };
const OFFICE: Obstacle = { up: from(2.35, -0.46), radius: 0.12 };
const MAILBOX: Obstacle = { up: from(-0.2, 0.44), radius: 0.04 };
const STALL: Obstacle = { up: from(3.1, 0.3), radius: 0.09 };
/** School building for the Preparatoria 15 apps, and retro arcade machine for Code Kingdoms. */
const SCHOOL: Obstacle = { up: from(4.0, -0.25), radius: 0.14 };
const ARCADE: Obstacle = { up: from(4.85, 0.22), radius: 0.08 };
/** Street sign near the start, pointing along the path towards the house. */
const SIGN: Obstacle = { up: from(0.24, 0.02), radius: 0.04 };

/** The cobbled path: past the house and the cloud, by the bank, round the planet past the office, stall, school, arcade and palace, and back. */
const bends = ([[0, 0.16], [0.22, 0.24], [0.44, 0.24], [0.58, 0.02], [0.78, -0.2], [1.05, -0.2], [1.3, 0.05], [1.7, 0.2], [2.2, -0.05], [2.7, -0.22], [3.2, 0], [3.7, 0.25], [4.2, 0.1], [4.7, -0.2], [5.2, -0.1], [5.75, 0.12]] as const)
  .map(([ahead, right]) => from(ahead, right));
export const PATH = new CatmullRomCurve3(bends, true).getPoints(40).slice(0, -1).map((point) => point.normalize());

const random = seeded(20261224);
const landmarks = [STATION, POND, HOUSE, BANK, PALACE, OFFICE, MAILBOX, STALL, SCHOOL, ARCADE, SIGN];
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
const nearestIndex = (up: Vector3) => PATH.reduce((best, point, i) => (up.angleTo(point) < up.angleTo(PATH[best]!) ? i : best), 0);
const nearest = (up: Vector3) => PATH[nearestIndex(up)]!;
const facingPath = ({ up }: Obstacle) => standing(new Matrix4(), up, facing(up, nearest(up)));
export const HOUSE_MATRIX = standing(new Matrix4(), HOUSE.up, facing(HOUSE.up, from(0.12, 0.16)));
/** The bank looks back at whoever comes from the start, so its columns are the first thing they see. */
const bankLooksAt = from(1.02, 0.2);
export const BANK_MATRIX = standing(new Matrix4(), BANK.up, facing(BANK.up, bankLooksAt));
export const PALACE_MATRIX = facingPath(PALACE);
export const OFFICE_MATRIX = facingPath(OFFICE);
export const MAILBOX_MATRIX = facingPath(MAILBOX);
export const STALL_MATRIX = facingPath(STALL);
export const SCHOOL_MATRIX = facingPath(SCHOOL);
export const ARCADE_MATRIX = facingPath(ARCADE);
/** The street sign faces the house so its arrow points visitors there. */
export const SIGN_MATRIX = standing(new Matrix4(), SIGN.up, facing(SIGN.up, HOUSE.up));
/** The cloud shows its wide side to whoever arrives along the path. */
export const STATION_MATRIX = standing(new Matrix4(), STATION.up, facing(STATION.up, START).negate(), 0.42);

const shadow = (up: Vector3, radius: number) => standing(new Matrix4(), up, tangentAt(up), 0.02).scale(new Vector3(radius, 1, radius));
export const SHADOWS = [
  ...trees.map((up) => shadow(up, 0.5)), ...bushes.map((up) => shadow(up, 0.4)),
  shadow(HOUSE.up, 0.92), shadow(BANK.up, 1.2), shadow(PALACE.up, 1.15), shadow(OFFICE.up, 1.02), shadow(MAILBOX.up, 0.34), shadow(STALL.up, 0.62), shadow(SCHOOL.up, 1.05), shadow(ARCADE.up, 0.52), shadow(SIGN.up, 0.3), shadow(STATION.up, 1.05),
];

export const OBSTACLES: Obstacle[] = [
  ...landmarks,
  ...trees.map((up) => ({ up, radius: 0.04 })),
  ...bushes.map((up) => ({ up, radius: 0.055 })),
];

/** Something to visit: a building of the planet, or a stop inside one. */
export type Spot = {
  id: string;
  up: Vector3;
  /** Where someone who comes to visit stops. */
  front: Vector3;
  /** How far (radians) from `up` it can be visited. */
  reach: number;
  /** Its middle in world space, and the radius of the ball that catches clicks on it. */
  centre: Vector3;
  size: number;
};
export type Place = Spot & Obstacle & { id: PlaceId };

function place(id: PlaceId, { up, radius }: Obstacle, height: number, size: number, door = nearest(up)): Place {
  const front = up.clone().applyAxisAngle(new Vector3().crossVectors(up, facing(up, door)).normalize(), radius + 0.06);
  return { id, up, radius, reach: radius + 0.14, front, centre: up.clone().multiplyScalar(RADIUS + height), size };
}
export const PLACES: Place[] = [
  place('casa', HOUSE, 0.6, 0.8),
  place('nexplea', OFFICE, 0.85, 0.95),
  place('palacio', PALACE, 0.8, 0.95),
  place('escuela', SCHOOL, 0.85, 0.95),
  place('banco', BANK, 0.7, 1, bankLooksAt),
  place('nubi', STATION, 1.2, 1.1),
  place('arcade', ARCADE, 0.8, 0.65),
  place('senal', SIGN, 0.95, 0.72),
  place('buzon', MAILBOX, 0.55, 0.5),
];

/** Points to walk through: along the path, the short way round, since nothing stands on it. */
export function routeTo(from: Vector3, { front }: Spot): Vector3[] {
  const start = nearestIndex(from), end = nearestIndex(front), count = PATH.length;
  const ahead = (end - start + count) % count;
  const step = ahead <= count / 2 ? 1 : -1;
  const steps = step > 0 ? ahead : count - ahead;
  // Someone already close to the path skips its nearest point, which may be behind them.
  const first = from.angleTo(PATH[start]!) < 0.12 && steps > 0 ? 1 : 0;
  const route = Array.from({ length: steps + 1 - first }, (_, i) => PATH[(start + step * (i + first) + count * 2) % count]!.clone());
  return [...route, front.clone()];
}
