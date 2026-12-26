import { expect, test } from 'bun:test';
import { IcosahedronGeometry, Vector3 } from 'three';
import { groundAt, groundGeometry } from './ground';

// The two levels of detail in Planet.tsx.
test.each([30, 48])('the ground is the sphere of Three.js, raised and without repeated points (detail %i)', (detail) => {
  const loose = new IcosahedronGeometry(1, detail).getAttribute('position');
  const ground = groundGeometry(detail);
  const position = ground.getAttribute('position');
  const normal = ground.getAttribute('normal');
  const index = ground.getIndex()!;

  // One point more or less would be a crack or a hole.
  expect(position.count).toBe(10 * (detail + 1) ** 2 + 2);
  expect(index.count).toBe(loose.count);

  const expected = new Vector3();
  const actual = new Vector3();
  let gap = 0;
  let slope = 1;
  for (let i = 0; i < index.count; i++) {
    expected.fromBufferAttribute(loose, i).normalize();
    expected.multiplyScalar(groundAt(expected));
    actual.fromBufferAttribute(position, index.getX(i));
    gap = Math.max(gap, actual.distanceTo(expected));
    slope = Math.min(slope, actual.normalize().dot(expected.fromBufferAttribute(normal, index.getX(i))));
  }
  expect(gap).toBeLessThan(1e-5);
  expect(slope).toBeGreaterThan(0.9); // Every normal looks outwards.
});
