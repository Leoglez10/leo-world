# Models

`planet.js` builds every model of the planet in headless Blender through [Baku](https://github.com/anomalyco/baku) 0.7.5:

```sh
ba --session luz script assets-src/planet.js --root .
bun run models:pack            # writes public/models/planet.glb
ba --session luz session.shutdown
```

The scene finds each model by its node name, so keep the names in sync with `src/lab/core/models.ts`.
Shapes face +Y in Blender, which is -Z ("forwards") in the browser. The joints of the legs are also in `src/lab/core/gait.ts`, and the elbow in `src/lab/core/Traveller.tsx`.
Building the site needs neither Blender nor Baku: the packed file is in the repository.
