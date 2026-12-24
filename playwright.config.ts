import { defineConfig, devices } from '@playwright/test';

/**
 * Runs the production build. By default in the installed Chrome: WebGPU on a desktop, WebGL2 on a phone-sized touch screen.
 * ENGINES=all adds WebKit (Safari's engine) and Firefox; get them with `bunx playwright install webkit firefox`.
 */
export default defineConfig({
  testDir: 'e2e',
  timeout: 60_000,
  workers: 1,
  use: { baseURL: 'http://127.0.0.1:4329', viewport: { width: 1280, height: 800 } },
  projects: [
    { name: 'desktop', use: { channel: 'chrome', launchOptions: { args: ['--enable-unsafe-webgpu'] } } },
    { name: 'phone', use: { ...devices['Pixel 7'], channel: 'chrome' } },
    ...(process.env.ENGINES === 'all' ? [
      { name: 'webkit', use: { browserName: 'webkit' as const } },
      { name: 'iphone', use: { ...devices['iPhone 15'] } },
      { name: 'firefox', use: { browserName: 'firefox' as const } },
    ] : []),
  ],
  webServer: { command: 'bunx astro build && bunx astro preview --port 4329 --host 127.0.0.1 --ignore-lock', url: 'http://127.0.0.1:4329', reuseExistingServer: true },
});
