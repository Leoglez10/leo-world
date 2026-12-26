# nubi-planet
Objective: playable prototype of "Leo World" (first called "Luz propia") with one small planet (Nubi), a walking character and a follow camera, to try on a computer and a phone.
Branch: `feat/nubi-planet`. Delivery: `ask-on-risk`, no push. Test runner: `bun test`; types: `bun run typecheck`.

## Specs
- S1. "me gustaria que se caminara sobre un planeta como el principito": the character walks all the way around a small sphere. Controls never flip, and there is no pole where they break.
- S2. "un tipo de juego 3d en donde se pueda mover el personaje en un mundo visto desde arriba": raised, tilted follow camera that shows the curve of the horizon. Keyboard (WASD/arrows), click or tap to walk, drag to steer.
- S3. Look of the user's picture (L6): a 3D world finished as pixel art, with green grass, a pond, a cobbled path, a cottage, a stall and round trees; Leo with natural proportions. Same game underneath.
- S4. One planet (L9) with a place per project: Casa (about Leo), Banco (Finanzas), Gym (Sistema de Disciplina) and the Nubi cloud. Each has an inside to walk through that explains the project stop by stop, with its real screens (L15). No simulated apps. A visit to Nubi brings the daylight.
- S5. Agreed in the proposal: Astro + React island, React Three Fiber 9, `WebGPURenderer` + TSL with WebGL2 fallback and no compute; no physics engine; Baku for models; all information also in HTML; keyboard access; reduced motion; lower quality on weak devices.
- S6. Assumption: UI copy is in Spanish, like the current portfolio. Code and docs in English.
- S7. Limit: evoke the feeling of The Little Prince, never its characters (no blond boy, scarf, rose or fox).
- Out of scope now: other places, map, English, Blood/WASM, sound, offline mode, deployment.

## Tasks
- [x] T1 (S1, S4): sphere walking and AWS command logic, pure and tested first. Route: inline. Commit 95ead00; RED (modules missing), then 9 pass.
- [x] T2 (S3, S7): models built with Baku and exported to GLB. Route: inline. Commit 40f4068, revised with T3.
- [x] T3 (S1-S6): Astro page, scene, controls, terminal. Route: inline.
- [x] T5 (S3): pixel-art look and new models. Route: inline. Browser tests pass; see L7.
- [x] T6 (S4): Casa, Banco and Gym with models, panels, routes, labels and text version. Route: inline. RED (modules missing), then 15 unit tests and 5 browser tests pass (the keyboard walk is skipped on phone).
- [x] T7 (S1, S3): jointed movement, see-through trees. Route: inline. RED, then 22 unit tests pass; the walk and run were checked frame by frame.
- [x] T8 (S4, S5): Pulse, mailbox, lighter models and JavaScript. Route: inline. See L13.
- [x] T9 (S4): rooms and tours instead of simulated apps. Route: inline. RED (module missing), then 17 unit tests and 13 browser tests pass; see L16.
- [ ] T4 (S1-S6): check in desktop and phone-sized browsers, WebGPU and WebGL2. Route: inline. Desktop done; a real phone is pending (user).

## Log
- L1 (2026-12-24, user, verbatim): "sí, empieza el prototipo con el planeta de Nubi". It approves the proposal made just before: "¿Empiezo el prototipo con el planeta de Nubi, el personaje y la cámara, para probarlo en tu computadora y tu teléfono?"
- L2 (2026-12-24): first render was too blue and the firelight turned purple. Light is now worked out in `shading.ts`: firelight reads a surface's brightness, not its blue.
- L3 (2026-12-24): checks. Unit tests 9 pass. Playwright: desktop WebGPU, desktop WebGL2 with reduced motion and phone-sized WebGL2 pass (the keyboard walk is skipped on phone). User's Chrome: WebGPU, 9.1 ms a frame at 2265x1501 on an M1 Pro. Phone emulation runs on the Mac's GPU, so it says nothing about a phone's speed.
- L4 (2026-12-24): open points. JavaScript is about 0.5 MB gzipped, over the 350 KB hoped for: React Three Fiber 9 also brings in the WebGL renderer. The GLB is 538 KB uncompressed.
- Next step: the user tries it on a real phone; then decide on size work and the next planet.
- L5 (2026-12-24, user, verbatim, with a character sheet): "podemos hacer este el main caracter?" Done: Leo in 3D, without the shoe logo.
- L6 (2026-12-24, user, verbatim, with a picture of a green pixel-art planet: pond, cobbled path, cottage, market stall, round trees): "mira que te parece un diseo asi" and "no se puede hacer el  juego un modelado mas como el diseño que te pase? mas leal a la imagen pero con el mismo estilo de juego que esta creando?". Replaces S3. The night look is kept at the tag `night-version`. Assumption: the planet starts at dusk and the bucket brings the picture's daylight.
- L7 (2026-12-24): the pixel look comes from drawing at one half to one quarter of the screen's points and enlarging without smoothing, light in flat steps, and an outline made from a slightly larger copy of each shape. Ground, path and pond are painted in the ground's shader. Lamps and reeds are gone; the first bucket now brings daylight. Models: 488524 bytes gzipped, still to be reduced. Slow devices get bigger pixels.
- L8 (2026-12-24, user): pasted a long brief ("LEO'S LITTLE WORLD") and asked "que tanto de esto se puede adoptar a aqui para mejorarlo?". Agreed: stay in this project; adopt one planet with a building per project, running, focus on interaction, clicking places, bilingual text later, Blood/WASM later as an experiment. Not adopted: sprite character, leaving Astro, Drei, Zustand, GSAP.
- L9 (2026-12-24, user, verbatim): "sí, un solo planeta, empieza con Casa, Banco y Gym". Replaces the one-planet-per-project part of S4.
- L10 (2026-12-24): public sources settle Finanzas as Tauri, Rust and Svelte (the Swift app is legacy); the profile README still says Swift.
- L11 (2026-12-24): content lives in `src/content/places.ts` and feeds both the panels and the text page. Routes follow the cobbled path, where nothing stands. The picture slides aside while a panel is open. Known: a tree can hide Leo for a moment; JavaScript and models are about 0.5 MB gzipped each; not tried on a real phone, Safari or Firefox.
- Next step: the user tries it; then Pulse, a mailbox for contact, size work, English and the Blood/WASM experiment, in whatever order they choose.
- L12 (2026-12-24, user, verbatim): "mejora el movimiento del personaje principal,  continua con pendientes, y demas mejoras". Taken as: a jointed walk, run and idle with smooth starts, turns and stops; trees no longer hide Leo; less weight; Pulse and the mailbox. Contact links are the ones on the public profile README.
- L13 (2026-12-24): `gait.ts` works out every joint from the metres covered, keeps a foot planted while walking and leaves the ground while running. Speed and heading ease in and out. Trees and buildings between the camera and Leo open in a dotted pattern. Models 503 to 273 KB gzipped (no texture coordinates, simplified, short numbers); JavaScript 503 to 452 KB (the unused WebGL renderer is gone by pointing `three` at `three/webgpu`). Checked in Chrome, WebKit (WebGPU), iPhone 15 size and Firefox (WebGL2). Still pending: a real phone.
- Next step: English, sound, sharing image and removing `noindex` before publishing, Blood/WASM experiment.
- L14 (2026-12-24): commit "test: wait for the view to settle" was wrong and made before its result was read: it failed in four engines. The cause was in the game: after touching ground near a place, the panel stayed open. Touching the world now always closes it. 13 browser tests pass across Chrome, WebKit, iPhone 15 size and Firefox. `.atl/` (local tool files) is no longer tracked; it remains in this branch's history.
- L15 (2026-12-24, user, verbatim): "no me gusta como se interactua con mis apps, o sea que se use mi app dentro de ese mundo como que no va, mejor que muestre los proyectos que he hecho al interactuar, si me puede meter al mundo o la casa dentro de lo que esta estaria increible" and "si podemos crear los mundos interiores o el interior de las casas y ahi como que ir explicando proyectos mejor". Replaces the simulated apps of S4.
- L16 (2026-12-24): a room is a patch on a planet of 1000 m, flat to the eye, so walking, turning and the camera are the same code as outdoors. Furniture is made of boxes in `Room.tsx`; no new models. The house also shows App Préstamos P15 and Code Kingdoms. Texts come from each public README. Checked in Chrome, phone size, WebKit, iPhone 15 size and Firefox. The review of the previous commits was approved; its findings were fixed in 308ab24.
- L17 (2026-12-25): the review of 482e106 was approved with 5 minor findings, all fixed. RED first: a screenshot that failed to load removed the whole 3D world; now its frame stays empty. Day comes once, on leaving Nubi, and stays. 17 unit tests pass; 6 browser tests pass in Chrome, desktop and phone size.
- L18 (2026-12-25, user, verbatim): "quiero que mejores que cuando le pongo click a las casas o lugares se meta automatico". Touching a building, or its button, walks there and goes in on arrival (the mailbox opens its panel). Steering or touching elsewhere gives the visit up. `game.going` holds the place; stops inside a room still open with E or their button.
- Loading (2026-12-25, user, verbatim): "sí, haz la mejora de carga". The ground mesh now shares its points from the start instead of merging them, with the same triangles (`ground.test.ts`). Cold start, median of 15, high detail: Chrome 72.6 to 15.8 ms, WebKit 67.7 to 13.1, Firefox 61.6 to 14.3. No file to download. Blood compiled to WebAssembly was measured first and left out: it saves under 1 microsecond a frame.
