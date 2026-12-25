# Luz propia

Prototype of Leonardo González's next portfolio: a small pixel-art planet you walk around, where every building is a project. Going inside starts a tour of it, with its real screens on the walls: the house (about me), the bank ([Finanzas](https://github.com/Leoglez10/finanzas)), the gym ([Sistema de Disciplina](https://github.com/Leoglez10/habit-tracker-gym)), the cloud ([Nubi](https://github.com/Leoglez10/nubi)), the laboratory ([Pulse](https://github.com/Leoglez10/pulse)) and a mailbox for contact. It is dusk until you visit the cloud.

```sh
bun install
bun run dev                      # http://localhost:4321
bun run build && bunx astro preview --host   # also reachable from a phone on the same Wi-Fi
bun test src                     # walking, routes and rooms
bunx playwright test             # walks the planet in the installed Chrome; ENGINES=all adds WebKit and Firefox
```

Address switches: `?backend=webgl2` skips WebGPU, `?quality=low` or `?quality=high` picks the detail. WebGPU needs a secure address, so a phone opening the site over plain `http://` gets WebGL2.

| Path | What |
|---|---|
| `src/lab/core/` | walking on a sphere, controls, camera, materials |
| `src/content/places.ts` | everything the site says about each project, for the panels and the text page |
| `src/lab/world/` | the planet and the rooms: where things stand, routes and scenes |
| `src/lab/places/` | the panels: the tour of a building and the mailbox |
| `public/projects/` | screenshots from the public repositories, with sample data |
| `src/pages/index.astro` | the page, complete as plain text without the 3D |
| `assets-src/` | how the models are made with Baku |
| `odd/tasks/` | what was asked, decided and checked |
