import { useMemo } from 'react';
import { Matrix4, Vector3 } from 'three';
import { randomDirection, seeded } from './ground';
import { Instances } from './Instances';
import { distant } from './shading';

/** Stars, and the other planets as dim marbles: places to go later. */
export default function Sky() {
  const { stars, planets } = useMemo(() => {
    const random = seeded(7);
    const at = (distance: number, size: number) =>
      new Matrix4().makeScale(size, size, size).setPosition(randomDirection(random).multiplyScalar(distance));
    return {
      stars: Array.from({ length: 420 }, () => at(120, 0.14 + random() ** 4 * 0.3)),
      planets: [[0.3, -0.35, -1, 48, 2.4], [-1, 0.1, -0.55, 46, 3.4], [0.9, -0.2, 0.5, 40, 2], [-0.4, -0.9, 0.5, 38, 2.8], [0.1, 0.2, 1, 52, 3.6]].map(
        ([x, y, z, distance, size]) => new Matrix4().makeScale(size!, size!, size!).setPosition(new Vector3(x, y, z).normalize().multiplyScalar(distance!)),
      ),
    };
  }, []);
  const materials = useMemo(() => ({ star: distant('#cfdcff', 1), planet: distant('#3a5280', 0.75) }), []);
  return (
    <>
      <Instances matrices={stars} material={materials.star}><octahedronGeometry args={[1, 0]} /></Instances>
      <Instances matrices={planets} material={materials.planet}><icosahedronGeometry args={[1, 6]} /></Instances>
    </>
  );
}
