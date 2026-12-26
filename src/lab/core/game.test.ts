import { expect, test } from 'bun:test';
import { PLACES } from '../world/layout';
import { roomOf } from '../world/rooms';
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
