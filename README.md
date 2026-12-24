# Luz propia

Prototype of Leonardo González's next portfolio: small pixel-art planets you walk around; each starts at dusk and gets its daylight when you solve it. This first one is [Nubi](https://github.com/Leoglez10/nubi).

```sh
bun install
bun run dev                      # http://localhost:4321
bun run build && bunx astro preview --host   # also reachable from a phone on the same Wi-Fi
bun test src                     # sphere walking and the simulated AWS commands
bunx playwright test             # walks the planet in the installed Chrome
```

Address switches: `?backend=webgl2` skips WebGPU, `?quality=low` or `?quality=high` picks the detail. WebGPU needs a secure address, so a phone opening the site over plain `http://` gets WebGL2.

| Path | What |
|---|---|
| `src/lab/core/` | walking on a sphere, controls, camera, materials |
| `src/lab/nubi/` | the Nubi planet, its layout and its terminal |
| `src/pages/index.astro` | the page, complete as plain text without the 3D |
| `assets-src/` | how the models are made with Baku |
| `odd/tasks/` | what was asked, decided and checked |
