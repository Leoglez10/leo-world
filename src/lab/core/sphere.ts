import { Quaternion, Vector3 } from 'three';

/** Everything is a direction from the planet's centre, so a planet's size never matters here. */
export type Walker = {
  /** Where the walker stands. */
  up: Vector3;
  /** What "forwards" means for the controls and the camera: a tangent, carried along with every step. */
  view: Vector3;
  /** Where the body faces: a tangent. */
  heading: Vector3;
};

/** A round area nobody can enter; `radius` is an angle in radians. */
export type Obstacle = { up: Vector3; radius: number };

const EPSILON = 1e-5;
const axis = new Vector3();
const turn = new Quaternion();

export function createWalker(up = new Vector3(0, 1, 0), view = new Vector3(0, 0, -1)): Walker {
  const walker = { up: up.clone().normalize(), view: view.clone(), heading: view.clone() };
  settle(walker);
  return walker;
}

/** Removes the drift that thousands of small rotations add up to. */
function settle({ up, view, heading }: Walker) {
  up.normalize();
  view.addScaledVector(up, -view.dot(up)).normalize();
  heading.addScaledVector(up, -heading.dot(up)).normalize();
}

/** Rotates the whole walker, so `view` turns only as much as the ground does: no poles, no flips. */
function carry(walker: Walker, direction: Vector3, angle: number) {
  turn.setFromAxisAngle(axis.crossVectors(walker.up, direction).normalize(), angle);
  walker.up.applyQuaternion(turn);
  walker.view.applyQuaternion(turn);
  walker.heading.applyQuaternion(turn);
  settle(walker);
}

/** The tangent for an input of `x` (right) and `y` (forwards), or null without input. */
export function steer({ up, view }: Walker, x: number, y: number): Vector3 | null {
  if (Math.hypot(x, y) < EPSILON) return null;
  return new Vector3().crossVectors(view, up).multiplyScalar(x).addScaledVector(view, y).normalize();
}

/** The tangent at `from` that leads to `to` by the short way, or null when already there. */
export function directionTo(from: Vector3, to: Vector3): Vector3 | null {
  const direction = to.clone().addScaledVector(from, -to.dot(from));
  return direction.length() < EPSILON ? null : direction.normalize();
}

export function walk(walker: Walker, direction: Vector3, angle: number) {
  walker.heading.copy(direction);
  carry(walker, direction, angle);
}

export function pushOut(walker: Walker, obstacles: readonly Obstacle[]) {
  for (const obstacle of obstacles) {
    const inside = obstacle.radius - walker.up.angleTo(obstacle.up);
    if (inside <= 0) continue;
    const inwards = directionTo(walker.up, obstacle.up) ?? walker.view.clone();
    carry(walker, inwards.negate(), inside);
  }
}

/** Turns the heading a `share` (0 to 1) of the way to `direction`, always the short way. Returns the angle turned. */
export function turnTowards(walker: Walker, direction: Vector3, share: number) {
  const { up, heading } = walker;
  const angle = Math.atan2(axis.crossVectors(heading, direction).dot(up), heading.dot(direction)) * share;
  heading.applyAxisAngle(up, angle);
  settle(walker);
  return angle;
}
