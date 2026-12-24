# nubi-planet
Objective: playable prototype of "Luz propia" with one small planet (Nubi), a walking character and a follow camera, to try on a computer and a phone.
Branch: `feat/nubi-planet`. Delivery: `ask-on-risk`, no push. Test runner: `bun test`; types: `bun run typecheck`.

## Specs
- S1. "me gustaria que se caminara sobre un planeta como el principito": the character walks all the way around a small sphere. Controls never flip, and there is no pole where they break.
- S2. "un tipo de juego 3d en donde se pueda mover el personaje en un mundo visto desde arriba": raised, tilted follow camera that shows the curve of the horizon. Keyboard (WASD/arrows), click or tap to walk, drag to steer.
- S3. "no 2d no blanco y negro, tampoco demasiado color": deep blue night, cobalt glass; orange only for the lantern and whatever is switched on.
- S4. "que cada repo sea como un mundo": Nubi planet with glass clouds. A simulated AWS command creates a bucket inside the main cloud, and the planet lights up. The simulation is labelled as such.
- S5. Agreed in the proposal: Astro + React island, React Three Fiber 9, `WebGPURenderer` + TSL with WebGL2 fallback and no compute; no physics engine; Baku for models; all information also in HTML; keyboard access; reduced motion; lower quality on weak devices.
- S6. Assumption: UI copy is in Spanish, like the current portfolio. Code and docs in English.
- S7. Limit: evoke the feeling of The Little Prince, never its characters (no blond boy, scarf, rose or fox).
- Out of scope now: other planets, travel, map, sound, offline mode, deployment.

## Tasks
- [ ] T1 (S1, S4): sphere walking and AWS command logic, pure and tested first. Route: inline.
- [ ] T2 (S3, S7): models built with Baku and exported to GLB. Route: inline.
- [ ] T3 (S1-S6): Astro page, scene, controls, terminal. Route: inline.
- [ ] T4 (S1-S6): check in desktop and phone-sized browsers, WebGPU and WebGL2. Route: inline.

## Log
- L1 (2026-12-24, user, verbatim): "sí, empieza el prototipo con el planeta de Nubi". It approves the proposal made just before: "¿Empiezo el prototipo con el planeta de Nubi, el personaje y la cámara, para probarlo en tu computadora y tu teléfono?"
