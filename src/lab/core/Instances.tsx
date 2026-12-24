import { useLayoutEffect, useRef, type ReactNode } from 'react';
import type { BufferGeometry, InstancedMesh, Material, Matrix4 } from 'three';

type Props = { matrices: readonly Matrix4[]; material: Material; line?: Material; geometry?: BufferGeometry; children?: ReactNode };

/** One draw call for many copies that never move, plus one for their outline. */
export function Instances({ matrices, material, line, geometry, children }: Props) {
  const mesh = useRef<InstancedMesh>(null!);
  useLayoutEffect(() => {
    matrices.forEach((matrix, i) => mesh.current.setMatrixAt(i, matrix));
    mesh.current.instanceMatrix.needsUpdate = true;
  }, [matrices]);
  return (
    <>
      <instancedMesh ref={mesh} args={[geometry, material, matrices.length]} frustumCulled={false}>
        {children}
      </instancedMesh>
      {line && <Instances matrices={matrices} material={line} geometry={geometry} />}
    </>
  );
}

/** One shape with its outline. */
export function Part({ geometry, material, line }: { geometry: BufferGeometry; material: Material; line: Material }) {
  return (
    <>
      <mesh geometry={geometry} material={material} />
      <mesh geometry={geometry} material={line} />
    </>
  );
}
