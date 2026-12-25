import { expect, test } from 'bun:test';
import { createWalker, directionTo, pushOut, walk } from '../core/sphere';
import { OBSTACLES, PLACES, routeTo, START } from './layout';
import { nearestSpot } from './rooms';

test('every place can be reached on foot from the start and from every other place', () => {
  const origins = [START, ...PLACES.map((place) => place.front)];
  for (const origin of origins) for (const place of PLACES) {
    const walker = createWalker(origin);
    const route = routeTo(walker.up, place);
    let steps = 0;
    while (route.length && steps++ < 900) {
      const direction = directionTo(walker.up, route[0]!);
      if (!direction || walker.up.angleTo(route[0]!) < 0.02) { route.shift(); continue; }
      walk(walker, direction, 0.01);
      pushOut(walker, OBSTACLES);
    }
    expect(route).toHaveLength(0);
    expect(nearestSpot(PLACES, walker.up)?.id).toBe(place.id);
  }
});

test('nowhere is close to two places at once, and the start is close to none', () => {
  expect(nearestSpot(PLACES, START)).toBeNull();
  for (const a of PLACES) for (const b of PLACES) if (a !== b) expect(a.up.angleTo(b.up)).toBeGreaterThan(a.reach + b.reach);
});
