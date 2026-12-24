import { defineConfig, devices } from '@playwright/test';

/** Runs the production build in the installed Chrome: WebGPU on a desktop, WebGL2 on a phone-sized touch screen. */
export default defineConfig({
  testDir: 'e2e',
  timeout: 60_000,
  workers: 1,
  use: { baseURL: 'http://127.0.0.1:4329', channel: 'chrome' },
  projects: [
    { name: 'desktop', use: { viewport: { width: 1280, height: 800 }, launchOptions: { args: ['--enable-unsafe-webgpu'] } } },
    { name: 'phone', use: { ...devices['Pixel 7'], channel: 'chrome' } },
  ],
  webServer: { command: 'bunx astro build && bunx astro preview --port 4329 --host 127.0.0.1 --ignore-lock', url: 'http://127.0.0.1:4329', reuseExistingServer: true },
});
