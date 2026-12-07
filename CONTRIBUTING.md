# Contributing

The project ships six independent scenes and a shared WebGL2 engine. Put scene-specific lighting, geometry, cues and collectibles in `src/scenes/<scene>/`. The scene contract lives in [types.ts](src/engine/types.ts). Shared changes should work with all six scenes, both languages and both screen orientations.

## Local checks

Use Node.js 24 and run the following from the repository root.

```sh
npm ci
npm run typecheck
npm run build
npm run test
```

The tests read the built HTML. For visual changes, capture the affected scene with a local WebGL2-capable Chrome or Chromium. Set `CHROME_PATH` if the browser is installed in a nonstandard location.

```sh
node scripts/verify-scene.mjs --scene=express --port=4182 --no-build
```

Open the eleven PNGs under `artifacts/qa/express/`. Inspect the rear wall, opened gifts, exterior, portrait crop, mobile controls and printed card. Include the scene name, browser/GPU, camera and relevant before/after images in the pull request. For engine-wide changes, run the verifier on the same build for all six scenes. The lighthouse adds a twelfth frame of the New Year fireworks. Run `node scripts/update-readme-metrics.mjs` after all six pass to update both READMEs, both technical articles and the shared measurement record.

## Code and assets

Keep the first page load static. Load Three.js and SparkJS on entry, allocate long-lived GPU resources at initialization and release them when the scene unmounts. Use the shared dictionary for visible text. Render visitor input using text nodes or canvas text. Embedded controls must validate the parent origin, the message source and the schema version.

Author original assets or provide the source, author, license and redistribution rights for each contribution. Keep source models in the ignored `raw-models/` directory, and use the optimizer for self-hosted assets. Existing audio is synthesized and uses original effects and public-domain melodies. Preserve third-party dependency notices. Describe the license of any new asset in the pull request.
