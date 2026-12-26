import { BufferGeometry, Float32BufferAttribute, IcosahedronGeometry, Matrix4, Vector3 } from 'three';

export const RADIUS = 7;

/** Soft hills, a function of the direction alone so the traveller and the mesh always agree. */
export function groundAt({ x, y, z }: Vector3) {
  const hills = Math.sin(x * 3.1 + 1.3) * Math.cos(y * 2.7 - 0.4) + 0.6 * Math.sin(z * 4.3 + x * 2.1) + 0.35 * Math.cos(y * 6.1 + z * 3.7);
  return RADIUS + hills * 0.11;
}

/**
 * The sphere of IcosahedronGeometry(1, detail), raised to the ground. Three.js makes every triangle apart, and
 * merging them afterwards took most of the planet's start-up, so here the faces share their points from the start.
 */
export function groundGeometry(detail: number) {
  const corners = new IcosahedronGeometry(1).getAttribute('position');
  const cols = detail + 1;
  const points: number[] = [];
  const index: number[] = [];
  const known = new Map<number, number>();
  const [a, b, c, left, end, point] = Array.from({ length: 6 }, () => new Vector3()) as [Vector3, Vector3, Vector3, Vector3, Vector3, Vector3];

  /** The number of the point in that direction, new or already made by the face next door. */
  const add = (direction: Vector3) => {
    const { x, y, z } = direction.normalize();
    // Far finer than the distance between points, and still a safe integer.
    const key = (Math.round(x * 1e4) * 2 ** 16 + Math.round(y * 1e4)) * 2 ** 16 + Math.round(z * 1e4);
    let id = known.get(key);
    if (id === undefined) {
      known.set(key, (id = points.length / 3));
      const height = groundAt(direction);
      points.push(x * height, y * height, z * height);
    }
    return id;
  };

  for (let face = 0; face < corners.count; face += 3) {
    // Three.js writes the corners of a face in this order.
    b.fromBufferAttribute(corners, face);
    c.fromBufferAttribute(corners, face + 1);
    a.fromBufferAttribute(corners, face + 2);
    let row: number[] = [];
    for (let i = 0; i <= cols; i++) {
      const below = row;
      const rows = cols - i;
      left.lerpVectors(a, c, i / cols);
      end.lerpVectors(b, c, i / cols);
      row = Array.from({ length: rows + 1 }, (_, j) => add(point.lerpVectors(left, end, rows && j / rows)));
      for (let k = 0; i > 0 && k <= rows; k++) {
        index.push(below[k + 1]!, row[k]!, below[k]!);
        if (k < rows) index.push(below[k + 1]!, row[k + 1]!, row[k]!);
      }
    }
  }
  const geometry = new BufferGeometry();
  geometry.setAttribute('position', new Float32BufferAttribute(points, 3));
  geometry.setIndex(index);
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
