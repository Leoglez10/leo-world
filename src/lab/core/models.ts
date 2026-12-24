import { useLoader } from '@react-three/fiber';
import type { BufferGeometry, Mesh } from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';

/** Node names in public/models/nubi.glb: see assets-src/nubi.js. */
export type ModelName =
  | 'Head' | 'Hair' | 'Shirt' | 'Sleeve' | 'Forearm' | 'Watch' | 'Trouser' | 'Trainer' | 'LanternFrame' | 'LanternBase' | 'LanternGlow'
  | 'CloudMain' | 'CloudSmallA' | 'CloudSmallB' | 'Bucket' | 'Trunk' | 'Crown' | 'Bush' | 'Rock' | 'Tuft'
  | 'HouseWall' | 'HouseRoof' | 'HouseWood' | 'HouseDoor' | 'HouseDark' | 'HouseStone' | 'StallWood' | 'StallCloth';

const URL = `${import.meta.env.BASE_URL.replace(/\/$/, '')}/models/nubi.glb`;

/** Only the shapes: every material is written in shading.ts. */
export function useModels() {
  const { nodes } = useLoader(GLTFLoader, URL) as unknown as { nodes: Record<string, Mesh> };
  return (name: ModelName): BufferGeometry => {
    const mesh = nodes[name];
    if (!mesh?.geometry) throw new Error(`nubi.glb has no model called ${name}`);
    return mesh.geometry;
  };
}
useLoader.preload(GLTFLoader, URL);
