import { IcosahedronGeometry, Matrix4, Vector3 } from 'three';
import { mergeVertices } from 'three/examples/jsm/utils/BufferGeometryUtils.js';

export const RADIUS = 7;

/** Soft hills, a function of the direction alone so the traveller and the mesh always agree. */
export function groundAt({ x, y, z }: Vector3) {
  const hills = Math.sin(x * 3.1 + 1.3) * Math.cos(y * 2.7 - 0.4) + 0.6 * Math.sin(z * 4.3 + x * 2.1) + 0.35 * Math.cos(y * 6.1 + z * 3.7);
  return RADIUS + hills * 0.11;
}

export function groundGeometry(detail: number) {
  const sphere = new IcosahedronGeometry(1, detail);
  sphere.deleteAttribute('uv');
  sphere.deleteAttribute('normal');
  const geometry = mergeVertices(sphere, 1e-5);
  const position = geometry.getAttribute('position');
  const direction = new Vector3();
  for (let i = 0; i < position.count; i++) {
    direction.fromBufferAttribute(position, i).normalize();
    direction.multiplyScalar(groundAt(direction));
    position.setXYZ(i, direction.x, direction.y, direction.z);
  }
  geometry.computeVertexNormals();
  return geometry;
}

const right = new Vector3();
const back = new Vector3();
const position = new Vector3();

/** A matrix that stands something on the ground at `up`, facing `forward` (a tangent), `lift` above the soil. */
export function standing(target: Matrix4, up: Vector3, forward: Vector3, lift = 0, height = groundAt(up)) {
  right.crossVectors(forward, up).normalize();
  back.crossVectors(right, up);
  return target.makeBasis(right, up, back).setPosition(position.copy(up).multiplyScalar(height + lift));
}

/** Any tangent at `up`, turned by `spin` radians. */
export function tangentAt(up: Vector3, spin = 0) {
  const seed = Math.abs(up.y) < 0.9 ? new Vector3(0, 1, 0) : new Vector3(1, 0, 0);
  return seed.addScaledVector(up, -seed.dot(up)).normalize().applyAxisAngle(up, spin);
}

/** Small seeded generator (mulberry32): the planet is the same on every visit. */
export function seeded(seed: number) {
  return () => {
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function randomDirection(random: () => number) {
  const y = random() * 2 - 1;
  const angle = random() * Math.PI * 2;
  const flat = Math.sqrt(1 - y * y);
  return new Vector3(Math.cos(angle) * flat, y, Math.sin(angle) * flat);
}
