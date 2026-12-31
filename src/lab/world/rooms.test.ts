import { expect, test } from 'bun:test';
import { Vector3 } from 'three';
import { CONTENT } from '../../content/places';
import { createGame } from '../core/game';
import { directionTo, walk } from '../core/sphere';
import { PLACES } from './layout';
import { EXIT, keepInside, metresOnFloor, nearestSpot, ROOM_RADIUS, roomOf } from './rooms';

const rooms = CONTENT.filter((place) => place.stops.length).map((place) => roomOf(place.id)!);

test('every building has a room and outdoor spots do not', () => {
  expect(rooms.map((room) => room.id)).toEqual(['casa', 'nexplea', 'palacio', 'escuela', 'banco', 'nubi', 'arcade']);
  expect(roomOf('senal')).toBeNull();
  expect(roomOf('buzon')).toBeNull();
  expect(roomOf('casa')!.stops.map((stop) => stop.id)).not.toContain('prestamos');
  expect(roomOf('casa')!.stops.map((stop) => stop.id)).not.toContain('kingdoms');
  expect(roomOf('nexplea')!.stops.map((stop) => stop.id)).toEqual(['reportes', 'nexplea-web', 'crm']);
  expect(roomOf('palacio')!.stops.map((stop) => stop.id)).toEqual(['gonzalo', 'guanajuato']);
  expect(roomOf('escuela')!.stops.map((stop) => stop.id)).toEqual(['prestamos', 'tae-foto']);
  expect(roomOf('arcade')!.stops.map((stop) => stop.id)).toEqual(['kingdoms', 'kingdoms-hecho']);
});

test('the tour can be walked from the door, stop by stop, and back out', () => {
  for (const room of rooms) {
    const game = createGame();
    game.enter(room);
    expect(nearestSpot(game.spots, game.walker.up)).toBeNull();
    for (const spot of room.spots) {
      let steps = 0;
      while (game.walker.up.angleTo(spot.front) * ROOM_RADIUS > 0.1 && steps++ < 400) {
        walk(game.walker, directionTo(game.walker.up, spot.front)!, 0.05 / ROOM_RADIUS);
        keepInside(game.walker.up, room);
      }
      expect(steps).toBeLessThan(400);
      expect(nearestSpot(game.spots, game.walker.up)?.id).toBe(spot.id);
    }
    expect(room.spots.at(-1)!.id).toBe(EXIT);
  }
});

test('nobody walks through a wall', () => {
  const room = rooms[0]!;
  for (const [x, z] of [[-50, 0], [50, 0], [0, -50], [0, 50]] as const) {
    const up = new Vector3(x, ROOM_RADIUS, z).normalize();
    keepInside(up, room);
    const at = metresOnFloor(up);
    expect(Math.abs(at.x)).toBeLessThan(room.half);
    expect(at.z).toBeGreaterThan(room.back);
    expect(at.z).toBeLessThanOrEqual(room.front + 1e-6);
  }
});

test('leaving puts the traveller back at the door, looking away from it', () => {
  const game = createGame();
  game.walker.up.copy(PLACES[1]!.front);
  walk(game.walker, directionTo(game.walker.up, PLACES[1]!.up)!, 0);
  const { up, heading } = { up: game.walker.up.clone(), heading: game.walker.heading.clone() };
  game.enter(rooms[1]!);
  expect(game.walker.up.angleTo(up)).toBeGreaterThan(0.01);
  game.exit();
  expect(game.room).toBeNull();
  expect(game.spots).toBe(PLACES);
  expect(game.walker.up.distanceTo(up)).toBeLessThan(1e-9);
  expect(game.walker.heading.dot(heading)).toBeCloseTo(-1);
});
