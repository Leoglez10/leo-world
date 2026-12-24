import { useFrame } from '@react-three/fiber';
import { useMemo, useRef } from 'react';
import { BoxGeometry, Matrix4, Vector3, type InstancedMesh } from 'three';
import { RUN, WALK } from './gait';
import { groundAt } from './ground';
import { matte } from './shading';
import type { Walker } from './sphere';

const COUNT = 18;
const LIFE = 0.5;
const matrix = new Matrix4();
const across = new Vector3();

/** Little squares of dust, a few for every running step. */
export default function Dust({ motion, walker, calm }: { motion: { speed: number; phase: number }; walker: Walker; calm: boolean }) {
  const mesh = useRef<InstancedMesh>(null!);
  const shape = useMemo(() => new BoxGeometry(0.07, 0.07, 0.07), []);
  const material = useMemo(() => matte('#e3d9b8'), []);
  const puffs = useMemo(() => Array.from({ length: COUNT }, () => ({ age: LIFE, at: new Vector3(), drift: new Vector3() })), []);
  const last = useRef({ step: 0, next: 0 }).current;

  useFrame((_, frame) => {
    const delta = Math.min(frame, 0.05);
    const step = Math.floor(motion.phase / Math.PI + 0.5); // A foot lands every half turn, as the legs are widest.
    if (step !== last.step && motion.speed > (WALK + RUN) / 2 && !calm) {
      across.crossVectors(walker.heading, walker.up).multiplyScalar(step % 2 ? 0.08 : -0.08);
      for (let i = 0; i < 3; i++) {
        const puff = puffs[last.next++ % COUNT]!;
        puff.age = i * -0.04;
        puff.at.copy(walker.up).multiplyScalar(groundAt(walker.up) + 0.04).add(across);
        puff.drift.copy(walker.heading).multiplyScalar(-0.5 - Math.random() * 0.5).addScaledVector(walker.up, 0.35 + Math.random() * 0.5)
          .addScaledVector(across, (Math.random() - 0.3) * 6);
      }
    }
    last.step = step;
    puffs.forEach((puff, i) => {
      puff.age = Math.min(LIFE, puff.age + delta);
      if (puff.age > 0) puff.at.addScaledVector(puff.drift, delta);
      const size = puff.age <= 0 || puff.age >= LIFE ? 0 : 1 - puff.age / LIFE;
      mesh.current.setMatrixAt(i, matrix.makeScale(size, size, size).setPosition(puff.at));
    });
    mesh.current.instanceMatrix.needsUpdate = true;
  });
  return <instancedMesh ref={mesh} args={[shape, material, COUNT]} frustumCulled={false} />;
}
