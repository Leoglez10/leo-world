import { expect, test } from 'bun:test';
import { FIRST_WORKER, rebuild } from './swap';

test('a good build takes over; a broken one leaves the last working backend answering', () => {
  const second = rebuild(FIRST_WORKER, true);
  expect(second).toMatchObject({ version: 2, failed: false });
  const broken = rebuild(second, false);
  expect(broken).toMatchObject({ version: 2, failed: true });
  expect(rebuild(broken, true)).toMatchObject({ version: 3, failed: false });
});
