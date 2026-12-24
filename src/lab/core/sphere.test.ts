import { expect, test } from 'bun:test';
import { Vector3 } from 'three';
import { createWalker, directionTo, pushOut, steer, turnTowards, walk } from './sphere';

const STEP = 0.01;

test('holding one direction goes all the way around and comes back facing the same way', () => {
  const walker = createWalker();
  const start = { up: walker.up.clone(), view: walker.view.clone() };
  const steps = Math.round((Math.PI * 2) / STEP);
  for (let i = 0; i < steps; i++) walk(walker, steer(walker, 0, 1)!, (Math.PI * 2) / steps);
  expect(walker.up.distanceTo(start.up)).toBeLessThan(1e-4);
  expect(walker.view.distanceTo(start.view)).toBeLessThan(1e-4);
});

test('controls never flip: the view turns no faster than the walker moves, anywhere', () => {
  const walker = createWalker();
  for (let i = 0; i < 20000; i++) {
    const before = walker.view.clone();
    walk(walker, steer(walker, Math.sin(i * 0.013), Math.cos(i * 0.007))!, STEP);
    expect(walker.view.angleTo(before)).toBeLessThan(STEP + 1e-6);
  }
  expect(walker.up.length()).toBeCloseTo(1, 6);
  expect(walker.view.length()).toBeCloseTo(1, 6);
  expect(walker.view.dot(walker.up)).toBeCloseTo(0, 6);
});

test('right is to the right of the view, and no input means no direction', () => {
  const walker = createWalker();
  const right = steer(walker, 1, 0)!;
  expect(right.distanceTo(walker.view.clone().cross(walker.up))).toBeLessThan(1e-6);
  expect(steer(walker, 0, 0)).toBeNull();
});

test('walking towards a point arrives by the short way', () => {
  const walker = createWalker();
  const target = new Vector3(1, -0.4, 0.3).normalize();
  const distance = walker.up.angleTo(target);
  let walked = 0;
  while (walker.up.angleTo(target) > STEP && walked < 10) {
    walk(walker, directionTo(walker.up, target)!, STEP);
    walked += STEP;
  }
  expect(walked).toBeLessThan(distance + STEP * 2);
  expect(directionTo(target, target)).toBeNull();
});

test('obstacles cannot be entered', () => {
  const walker = createWalker();
  const obstacle = { up: walker.up.clone().addScaledVector(walker.view, 0.5).normalize(), radius: 0.2 };
  for (let i = 0; i < 400; i++) {
    walk(walker, steer(walker, 0, 1)!, STEP);
    pushOut(walker, [obstacle]);
    expect(walker.up.angleTo(obstacle.up)).toBeGreaterThan(obstacle.radius - 1e-6);
    expect(walker.view.dot(walker.up)).toBeCloseTo(0, 6);
  }
});

test('turning takes the short way, stays on the ground and can reverse', () => {
  const walker = createWalker();
  const back = walker.heading.clone().negate();
  let turned = 0;
  for (let i = 0; i < 60; i++) turned += Math.abs(turnTowards(walker, back, 0.2));
  expect(walker.heading.angleTo(back)).toBeLessThan(0.01);
  expect(turned).toBeCloseTo(Math.PI, 1);
  expect(Math.abs(walker.heading.dot(walker.up))).toBeLessThan(1e-6);
});
