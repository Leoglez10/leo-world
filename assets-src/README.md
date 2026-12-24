# Models

`nubi.js` builds every model of the Nubi planet in headless Blender through [Baku](https://github.com/anomalyco/baku) 0.7.5:

```sh
ba --session luz script assets-src/nubi.js --root .
ba --session luz export.glb --path "$PWD/public/models/nubi.glb"
bunx @gltf-transform/cli@4.5.1 optimize public/models/nubi.glb public/models/nubi.glb --compress false --simplify false --flatten false --join false --instance false --palette false
ba --session luz session.shutdown
```

The scene finds each model by its node name, so keep the names in sync with `src/lab/core/models.ts`.
Shapes face +Y in Blender, which is -Z ("forwards") in the browser.
