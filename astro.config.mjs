import react from '@astrojs/react';
import { defineConfig } from 'astro/config';

export default defineConfig({
  integrations: [react()],
  // A few KB of styles: inside the page, the JavaScript does not wait for another round trip.
  build: { inlineStylesheets: 'always' },
  // React Three Fiber imports all of 'three', which adds the old WebGL renderer. The WebGPU build has everything used here.
  vite: { resolve: { alias: [{ find: /^three$/, replacement: 'three/webgpu' }] } },
});
