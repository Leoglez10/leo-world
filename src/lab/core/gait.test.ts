import { expect, test } from 'bun:test';
import { ANKLE, gait, KNEE, phasePerMetre } from './gait';

/** Height of an ankle over the ground and how far ahead of the hips it is. */
const ankle = (pose: ReturnType<typeof gait>, leg: 0 | 1) => {
  const { hip, knee } = pose.legs[leg];
  return {
    height: KNEE + ANKLE + pose.rise - KNEE * Math.cos(hip) - ANKLE * Math.cos(hip + knee),
    ahead: KNEE * Math.sin(hip) + ANKLE * Math.sin(hip + knee),
  };
};
const cycle = Array.from({ length: 64 }, (_, i) => (i / 64) * Math.PI * 2);

test('standing still is a straight, balanced pose at any point of the cycle', () => {
  for (const phase of cycle) {
    const pose = gait(phase, 0, 0);
    for (const leg of [0, 1] as const) expect(Math.abs(ankle(pose, leg).height)).toBeLessThan(0.002);
    expect(Math.abs(pose.lean)).toBeLessThan(0.001);
  }
});

test('walking keeps one foot on the ground and never sinks one into it', () => {
  for (const phase of cycle) {
    const pose = gait(phase, 1, 0);
    const lowest = Math.min(ankle(pose, 0).height, ankle(pose, 1).height);
    expect(Math.abs(lowest)).toBeLessThan(0.004);
  }
});

test('running leaves the ground, and never sinks into it', () => {
  const lows = cycle.map((phase) => Math.min(ankle(gait(phase, 1, 1), 0).height, ankle(gait(phase, 1, 1), 1).height));
  expect(Math.min(...lows)).toBeGreaterThan(-0.004);
  expect(Math.max(...lows)).toBeGreaterThan(0.04);
});

test('the planted foot travels back about as far as the body travels forwards', () => {
  // Mid-stance of leg 0 is at pi: compare a small arc around it.
  const arc = 0.3;
  const back = ankle(gait(Math.PI - arc, 1, 0), 0).ahead - ankle(gait(Math.PI + arc, 1, 0), 0).ahead;
  const forwards = (2 * arc) / phasePerMetre(0);
  expect(back / forwards).toBeGreaterThan(0.8);
  expect(back / forwards).toBeLessThan(1.25);
});

test('knees bend backwards, elbows forwards, and the free arm opposes its leg', () => {
  for (const phase of cycle) for (const run of [0, 1]) {
    const pose = gait(phase, 1, run);
    for (const { knee } of pose.legs) expect(knee).toBeLessThanOrEqual(0);
    expect(pose.elbow).toBeGreaterThanOrEqual(0);
    expect(pose.shoulder * pose.legs[0].hip).toBeLessThanOrEqual(1e-9);
  }
});
