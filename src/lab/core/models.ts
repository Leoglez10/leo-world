import { useLoader } from '@react-three/fiber';
import type { BufferGeometry, Mesh } from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';

/** Node names in public/models/planet.glb: see assets-src/planet.js. */
export type ModelName =
  | 'Head' | 'Hair' | 'Shirt' | 'Sleeve' | 'Forearm' | 'Watch' | 'Trouser' | 'Trainer' | 'LanternFrame' | 'LanternBase' | 'LanternGlow'
  | 'CloudMain' | 'CloudSmallA' | 'CloudSmallB' | 'Bucket' | 'Trunk' | 'Crown' | 'Bush' | 'Rock' | 'Tuft'
  | 'HouseWall' | 'HouseRoof' | 'HouseWood' | 'HouseDoor' | 'HouseDark' | 'HouseStone' | 'StallWood' | 'StallCloth'
  | 'BankStone' | 'BankColumns' | 'BankRoof' | 'BankDoor' | 'BankWindows' | 'Coin'
  | 'GymWall' | 'GymTrim' | 'GymDoor' | 'GymWindows' | 'BarbellBar' | 'BarbellPlates';

const URL = `${import.meta.env.BASE_URL.replace(/\/$/, '')}/models/planet.glb`;

/** Only the shapes: every material is written in shading.ts. */
export function useModels() {
  const { nodes } = useLoader(GLTFLoader, URL) as unknown as { nodes: Record<string, Mesh> };
  return (name: ModelName): BufferGeometry => {
    const mesh = nodes[name];
    if (!mesh?.geometry) throw new Error(`planet.glb has no model called ${name}`);
    return mesh.geometry;
  };
}
useLoader.preload(GLTFLoader, URL);
