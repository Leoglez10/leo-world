# Models

`planet.js` builds every model of the planet in headless Blender through [Baku](https://github.com/anomalyco/baku) 0.7.5:

```sh
ba --session luz script assets-src/planet.js --root .
ba --session luz export.glb --path "$PWD/public/models/planet.glb"
bunx @gltf-transform/cli@4.5.1 optimize public/models/planet.glb public/models/planet.glb --compress false --simplify false --flatten false --join false --instance false --palette false
ba --session luz session.shutdown
```

The scene finds each model by its node name, so keep the names in sync with `src/lab/core/models.ts`.
Shapes face +Y in Blender, which is -Z ("forwards") in the browser.
