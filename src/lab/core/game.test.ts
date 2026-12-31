import { expect, test } from 'bun:test';
import { PLACES } from '../world/layout';
import { EXIT, roomOf } from '../world/rooms';
import { createGame } from './game';

const [house, bank] = PLACES;

test('someone sent to a place goes in on getting there, once', () => {
  const game = createGame();
  game.goTo(house!);
  expect(game.route.at(-1)!.angleTo(house!.front)).toBeCloseTo(0);
  expect(game.arrives(null)).toBe(false);
  expect(game.arrives(bank!.id)).toBe(false); // Only passing by.
  expect(game.arrives(house!.id)).toBe(true);
  expect(game.arrives(house!.id)).toBe(false);
});

test('a walk that is given up does not end inside', () => {
  const game = createGame();
  game.goTo(house!);
  game.route = []; // Steered away, or stuck.
  expect(game.arrives(null)).toBe(false);
  expect(game.arrives(house!.id)).toBe(false);
  game.goTo(house!);
  game.rest();
  expect(game.arrives(house!.id)).toBe(false);
});

test('inside a room, someone sent to a stop walks straight there and opens it', () => {
  const game = createGame();
  const room = roomOf('banco')!;
  game.enter(room);
  const stop = game.spots[0]!;
  game.goTo(stop);
  expect(game.route).toEqual([stop.front]);
  expect(game.arrives(game.spots[1]!.id)).toBe(false);
  expect(game.arrives(stop.id)).toBe(true);
});

test('inside a room, walking near a stop opens it automatically unless passing by on the way to another', () => {
  const game = createGame();
  expect(game.autoOpen(house!.id)).toBe(false); // Buildings outdoors never auto-open.
  expect(game.autoOpen('senal')).toBe(true); // Street sign outdoors opens on proximity.
  game.goTo(bank!);
  expect(game.autoOpen('senal')).toBe(false); // Passing by the sign on the way elsewhere.
  game.rest();

  const room = roomOf('banco')!;
  game.enter(room);
  const [first, second] = game.spots;
  expect(game.autoOpen(null)).toBe(false);
  expect(game.autoOpen(EXIT)).toBe(false);
  expect(game.autoOpen(first!.id)).toBe(true);

  game.guided = second!.id;
  expect(game.autoOpen(first!.id)).toBe(false); // Passing by on a guided tour.
  game.guided = null;

  game.goTo(second!);
  expect(game.autoOpen(first!.id)).toBe(false); // Passing by on the way to a clicked stop.
  expect(game.autoOpen(second!.id)).toBe(true);
});
