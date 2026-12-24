import { useLayoutEffect, useRef, type ReactNode } from 'react';
import type { BufferGeometry, InstancedMesh, Material, Matrix4 } from 'three';

type Props = { matrices: readonly Matrix4[]; material: Material; geometry?: BufferGeometry; children?: ReactNode };

/** One draw call for many copies that never move. */
export function Instances({ matrices, material, geometry, children }: Props) {
  const mesh = useRef<InstancedMesh>(null!);
  useLayoutEffect(() => {
    matrices.forEach((matrix, i) => mesh.current.setMatrixAt(i, matrix));
    mesh.current.instanceMatrix.needsUpdate = true;
  }, [matrices]);
  return (
    <instancedMesh ref={mesh} args={[geometry, material, matrices.length]} frustumCulled={false}>
      {children}
    </instancedMesh>
  );
}
