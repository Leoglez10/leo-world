import { Vector3 } from 'three';
import { contentOf, type PlaceId, type Stop } from '../../content/places';
import type { Spot } from './layout';

/**
 * A room is a patch on top of a planet so large that its floor is flat to the eye (half a centimetre over three metres),
 * so walking, turning and the camera work inside exactly as they do outside.
 */
export const ROOM_RADIUS = 1000;
/** The mat by the way out. */
export const EXIT = 'salida';
/** Metres between two stops, and from a stop to where its visitor stands. */
const APART = 2.1;
const VIEWING = 1.45;

export type Room = {
  id: PlaceId;
  /** Metres from the middle to each side wall, and the depth of the back wall and of the open front. */
  half: number;
  back: number;
  front: number;
  stops: (Stop & { x: number })[];
  spots: Spot[];
};

/** The direction over a point of the floor: `x` to the right, `z` towards the way out. */
const onFloor = (x: number, z: number) => new Vector3(x, ROOM_RADIUS, z).normalize();
export const metresOnFloor = (up: Vector3) => ({ x: (up.x / up.y) * ROOM_RADIUS, z: (up.z / up.y) * ROOM_RADIUS });
export const DOORSTEP = onFloor(0, 0.7);

const rooms = new Map<PlaceId, Room>();

export function roomOf(id: PlaceId): Room | null {
  const { stops } = contentOf(id);
  if (!stops.length) return null;
  const known = rooms.get(id);
  if (known) return known;
  const back = -2.6;
  const front = 2.1;
  const placed = stops.map((stop, i) => ({ ...stop, x: (i - (stops.length - 1) / 2) * APART }));
  const spots = placed.map(({ id, x }): Spot => ({
    id, up: onFloor(x, back), front: onFloor(x, back + VIEWING), reach: 1.8 / ROOM_RADIUS,
    centre: new Vector3(x, ROOM_RADIUS + 1.35, back), size: 0.8,
  }));
  spots.push({ id: EXIT, up: onFloor(0, front), front: onFloor(0, front - 0.2), reach: 0.7 / ROOM_RADIUS, centre: new Vector3(0, ROOM_RADIUS, front), size: 0.5 });
  const room = { id, half: (stops.length * APART) / 2 + 0.9, back, front, stops: placed, spots };
  rooms.set(id, room);
  return room;
}

/** Keeps someone clear of the walls and of what stands against them. Returns whether they push against the open front. */
export function keepInside(up: Vector3, { half, back, front }: Room) {
  const { x, z } = metresOnFloor(up);
  up.copy(onFloor(Math.min(half - 1, Math.max(1 - half, x)), Math.min(front, Math.max(back + 1, z))));
  return z >= front;
}

/** The closest of the spots within reach, if any. */
export function nearestSpot(spots: readonly Spot[], up: Vector3): Spot | null {
  let best: Spot | null = null;
  for (const spot of spots) {
    if (up.angleTo(spot.up) < spot.reach && (!best || up.angleTo(spot.up) < up.angleTo(best.up))) best = spot;
  }
  return best;
}
