import { expect, test } from 'bun:test';
import { dayCounts, rankFor } from './discipline';

test('a day counts with clean food plus training, rest or cardio', () => {
  expect(dayCounts({ training: 'yes', cardio: false, food: true })).toBe(true);
  expect(dayCounts({ training: 'rest', cardio: false, food: true })).toBe(true);
  expect(dayCounts({ training: 'no', cardio: true, food: true })).toBe(true);
  expect(dayCounts({ training: 'no', cardio: false, food: true })).toBe(false);
  expect(dayCounts({ training: 'yes', cardio: true, food: false })).toBe(false);
});

test('the streak decides the rank and how far the next one is', () => {
  expect(rankFor(0)).toEqual({ name: 'RECLUTA', next: 'GUERRERO', missing: 4 });
  expect(rankFor(4)).toEqual({ name: 'GUERRERO', next: 'ESPARTANO', missing: 7 });
  expect(rankFor(100)).toEqual({ name: 'DIOS', next: null, missing: 0 });
});
