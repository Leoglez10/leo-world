import { useLoader } from '@react-three/fiber';
import { Float32BufferAttribute, Vector3, type BufferGeometry, type Mesh } from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';

/** Node names in public/models/planet.glb: see assets-src/planet.js. */
export type ModelName =
  | 'Head' | 'Hair' | 'Shirt' | 'Sleeve' | 'Forearm' | 'Watch' | 'Thigh' | 'Shin' | 'Trainer' | 'LanternFrame' | 'LanternBase' | 'LanternGlow'
  | 'CloudMain' | 'CloudSmallA' | 'CloudSmallB' | 'Bucket' | 'Trunk' | 'Crown' | 'Bush' | 'Rock' | 'Tuft'
  | 'HouseWall' | 'HouseRoof' | 'HouseWood' | 'HouseDoor' | 'HouseDark' | 'HouseStone' | 'StallWood' | 'StallCloth'
  | 'BankStone' | 'BankColumns' | 'BankRoof' | 'BankDoor' | 'BankWindows' | 'Coin'
  | 'GymWall' | 'GymTrim' | 'GymDoor' | 'GymWindows' | 'BarbellBar' | 'BarbellPlates'
  | 'LabWall' | 'LabDome' | 'LabTrim' | 'LabDoor' | 'LabWindows' | 'LabMast' | 'LabLight'
  | 'MailPost' | 'MailBody' | 'MailTop' | 'MailDoor' | 'MailFlag';

const URL = `${import.meta.env.BASE_URL.replace(/\/$/, '')}/models/planet.glb`;

const ready = new WeakSet<BufferGeometry>();
const corner = new Vector3();

/** The file stores positions as short integers, with the real scale on the node: put it back into the shape. */
function unpack({ geometry, matrix }: Mesh) {
  const packed = geometry.getAttribute('position');
  const metres = new Float32Array(packed.count * 3);
  for (let i = 0; i < packed.count; i++) corner.fromBufferAttribute(packed, i).applyMatrix4(matrix).toArray(metres, i * 3);
  geometry.setAttribute('position', new Float32BufferAttribute(metres, 3));
  // The loader measured the short integers: without this, shapes vanish near the edge of the screen.
  geometry.computeBoundingBox();
  geometry.computeBoundingSphere();
  ready.add(geometry);
}

/** Only the shapes: every material is written in shading.ts. */
export function useModels() {
  const { nodes } = useLoader(GLTFLoader, URL) as unknown as { nodes: Record<string, Mesh> };
  return (name: ModelName): BufferGeometry => {
    const mesh = nodes[name];
    if (!mesh?.geometry) throw new Error(`planet.glb has no model called ${name}`);
    if (!ready.has(mesh.geometry)) unpack(mesh);
    return mesh.geometry;
  };
}
useLoader.preload(GLTFLoader, URL);
