---
status: draft
lang: en
title: Building six walk-in holiday cards with Three.js and SparkJS
description: Inside six WebGL2 scenes, from a clockmaker’s loft and a steaming tea house to a rooftop cinema, with a shared passport, 36 procedural keepsakes and measured Chrome performance.
canonical: https://kynvioai.com/blog/interactive-3d-holiday-scenes-threejs-sparkjs
alternate: https://kynvioai.com/zh/blog/interactive-3d-holiday-scenes-threejs-sparkjs
---

# Building six walk-in holiday cards with Three.js and SparkJS

[简体中文](blog-zh.md)

The clockmaker’s loft has two views of the same dial. From the workbench, you can see snow through its open face. Press `V` and the camera travels outside. From there, the dial belongs to a carved cuckoo clock hanging over a forest. Giving the case thickness, cutting openings in the gears and raising the Roman numerals lets both cameras read the mechanism. The snow-covered shingles only become legible once you pull back. [Clock mechanism](../src/scenes/atelier/room-mechanism.ts) · [Exterior case](../src/scenes/atelier/exterior.ts)

![Six HUD-free captures from the live holiday scenes](../docs/preview-hexaptych.webp)

The six cards have fourteen entry points, a gallery and six scene pages in each language. Vite 7 builds them as static HTML. Wide and portrait stills give visitors a view of the actual scene before they choose to enter it. At that point the page loads the WebGL2 host, Three.js 0.180.0, SparkJS 2.4.0 and the selected scene. The host owns the renderer and camera. Each scene supplies its geometry, lights, camera positions and interactions. [Page generator](../scripts/generate-pages.mjs) · [Scene contract](../src/engine/types.ts)

## What moves when the camera stands still?

In the **Aurora Snowglobe**, look down beside the hearth. The parquet grain, roughness and bump change how the firelight catches each board. A small reflection pass adds the silhouettes of the furniture. Limiting the shared reflector to 256 × 144 pixels and updating it every third visible draw leaves the main camera free to resolve the floor up close. [Cabin floor](../src/scenes/snowglobe/ground-light.ts) · [Reflection pass](../src/engine/deck-reflection.ts)

In the **Polar Express**, a brass window makes a fixed frame for the telegraph poles. Instances repeat the same poles at intervals along the track, and the landscape advances past the carriage. In the **Holiday Lighthouse**, the instrument stays put and the light moves. The Fresnel assembly turns a beam whose intensity falls off along its length. The exterior camera can follow that sweep around the floating island. [Railway scenery](../src/scenes/express/scrolling-world.ts) · [Fresnel lamp](../src/scenes/lighthouse/fresnel-lamp.ts)

In the **Clockwork Toy Atelier**, one particle buffer handles the flurry outside the dial and the warm filings that spiral when the visitor releases the escapement. A shader blends their paths. In the **Alpine Lantern Tea House**, rising steam spreads and fades above the kettle. Tending the coals advances the steam faster. Step outside and the pool uses a different technique. Its shader perturbs the water normal and draws a narrow reflection in the direction of each lamp. [Clockwork particles](../src/scenes/atelier/escapement-dust.ts) · [Tea kettle steam](../src/scenes/teahouse/atmosphere.ts) · [Hot spring](../src/scenes/teahouse/exterior.ts)

The **Midnight Rooftop Cinema** puts the visitor’s greeting on the film screen. The screen starts with a reusable canvas of woven cloth. The compositor draws the reel, recipient, message and signature over it, wrapping text at grapheme boundaries. Changing language redraws the texture. On the countdown reel it only needs to repaint when the displayed second changes. [Projection surface](../src/scenes/rooftop/projection.ts)

## From one parcel to a collection of 36

Six boxes sit in each scene. Each box has its own bank of 7,000 procedural Gaussian splats. During setup the engine samples the parcel faces, colours the ribbon and packs the samples into Spark’s `PackedSplats`. It warms the `dyno` world modifier before interaction. On opening, a bank gets an origin and an age. The GPU moves the cloud and fades the individual splats. The candy beads that fall beside the parcel keep their own positions so you can click them after they land. [Particle banks](../src/engine/splat-fx.ts) · [Gift system](../src/engine/gift-system.ts)

Crouch beside the tea house’s Sky-Lantern Koi and you can pick out its forked tail, fins and gold barbels. The parcel system tilts each assembled model, measures its bounding box, then sets its base on the ground. That order matters for the breathing animation and for GLB replacements with different pivots. A fresh checkout has a procedural model for all 36 slots. [Tea house miniatures](../src/scenes/teahouse/miniatures.ts) · [Optional model pipeline](../scripts/optimize-models.mjs)

The winter passport remembers the combination of scene and gift ID. Opening six boxes in a scene earns its wax seal. Each scene also registers one hidden gold stamp. Pull the Express whistle twice, for example, and the passport records Polar Whistle. Three seals or eighteen keepsakes unlock meteor showers and free fireworks throughout the collection. Each gift card also carries its own prompt. Visitors can read and copy it or follow a link that opens the matching workbench tool and template. [Passport](../src/engine/passport.ts) · [Gift configuration](../src/config/scenes.config.ts)

## Sending the scene you set up

The Lofi mixer gives five synthesized tracks their own gain controls for music box, hearth, wind, rails and kettle. Set a quiet tune against the clatter of the train, or bring up the kettle for the tea house. In director mode, the same mix feeds a media-stream destination so that the WebM recording includes the sound heard in the room. Open `?director=1` to record a 22-second portrait take or a 24-second landscape take. [Audio synthesis](../src/engine/audio-synth.ts) · [Director recorder](../src/engine/director.ts)

The card editor has four local starting tones, from a quiet, warm note to work thanks. The shared URL carries the edited greeting and the atmosphere and lamp settings. Press `P` for three HUD-free PNGs. For the 3:4 cotton-paper print, the camera renders the photo area at twice its final resolution before the compositor adds the message and QR code. The 9:16 phone and 16:9 desktop wallpapers use the whole frame, with an optional signature. Each export temporarily sets the camera to the output aspect ratio and restores the interactive viewport when it finishes. [Print compositor](../src/engine/postcard.ts) · [Camera capture](../src/engine/host.ts)

## Reading the release measurements

Build once before comparing the six rooms. The verifier records draw calls, triangles and active splats from the warmed 1280 × 720 opening view. After another 96 frames, it counts actual frames over six seconds. The light ratio measures two patches in the resulting PNG. It linearizes each sRGB pixel, computes Rec.709 luminance and divides the bright patch’s median by the dark patch’s median. Each patch is 11 × 11 pixels. The initial gzip column totals local files requested through entry, excluding the shared Three.js/SparkJS chunks and optional models.

<!-- release-metrics:start -->

Build `2dbc0ad728de` · ANGLE (Apple, ANGLE Metal Renderer: Apple M5, Unspecified Version) · AC power

| Scene | FPS | Draw calls | Triangles | Active splats | Light ratio | Initial gzip (B) | Errors |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| Aurora Snowglobe | 59.77 | 133 | 134,827 | 9,000 | 8.01× | 471,078 | 0 |
| Polar Express | 58.65 | 108 | 115,629 | 9,000 | 3.53× | 1,951,188 | 0 |
| Holiday Lighthouse | 59.97 | 152 | 163,305 | 9,000 | 5.51× | 332,858 | 0 |
| Clockwork Toy Atelier | 59.98 | 157 | 111,877 | 9,640 | 12.38× | 1,283,844 | 0 |
| Alpine Lantern Tea House | 59.99 | 129 | 107,682 | 10,116 | 7.43× | 450,718 | 0 |
| Midnight Rooftop Cinema | 58.78 | 110 | 116,529 | 9,000 | 4.40× | 441,637 | 0 |

<!-- release-metrics:end -->

Each scene report names the sampled surfaces and their pixel coordinates. The other views answer questions the table cannot. Turn around to inspect the rear wall, crouch to see whether a keepsake sits on its base, and compare the mobile framing with the printed card. The verifier also decodes the exported QR. The lighthouse has an extra frame for the New Year fireworks. The README includes the commands to reproduce the same comparison in a local browser. [Release data](../docs/qa-summary.json) · [Run the checks](../README.md#measured-in-chrome)
