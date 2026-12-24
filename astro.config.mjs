import react from '@astrojs/react';
import { defineConfig } from 'astro/config';

export default defineConfig({
  integrations: [react()],
  // React Three Fiber imports all of 'three', which adds the old WebGL renderer. The WebGPU build has everything used here.
  vite: { resolve: { alias: [{ find: /^three$/, replacement: 'three/webgpu' }] } },
});
