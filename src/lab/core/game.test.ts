import { expect, test } from 'bun:test';
import { PLACES } from '../world/layout';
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
