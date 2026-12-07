# Kynvio Holiday 3D Cards

English · [简体中文](README.zh-CN.md)

![Six live 3D captures: snowglobe, express, lighthouse, clockwork atelier, tea house and rooftop cinema](docs/preview-hexaptych.webp)

[Live Demo](https://kynvioai.com/christmas) · [Customize Your Card](https://kynvioai.com/christmas/snowglobe?play=1&edit=1) · [Deploy with Vercel](https://vercel.com/new/clone?repository-url=https%3A%2F%2Fgithub.com%2Fkynvio%2Fholiday-3d-cards) · [Built with Kynvio](https://kynvioai.com)

Six original WebGL2 scenes share a winter passport with 36 miniature collectibles. Visit the clockmaker at his bench, open a parcel on the night train, or write a greeting on the rooftop cinema screen. Each English and Simplified Chinese landing page opens on a live 3D capture. Entering the scene loads Three.js and SparkJS. [Technical walkthrough](docs-blog/blog-en.md)

| Scene | Inside | Exterior camera |
| --- | --- | --- |
| [Aurora Snowglobe](https://kynvioai.com/christmas/snowglobe) | A hearth and a writing desk | A snow-covered forest enclosed in an aurora-lit globe |
| [Polar Express](https://kynvioai.com/christmas/express) | Brass-framed windows and a ticket desk | A steam train crossing a snowy viaduct |
| [Holiday Lighthouse](https://kynvioai.com/christmas/lighthouse) | A chart table and spiral stairs beneath the lantern room | A floating island with a rotating beacon. Add `?play=1&newyear=1` for fireworks |
| [Clockwork Toy Atelier](https://kynvioai.com/christmas/atelier) | Look through a clock dial from the clockmaker’s loft | A carved walnut cuckoo clock above the snowy forest |
| [Alpine Lantern Tea House](https://kynvioai.com/christmas/teahouse) | An iron kettle over a sunken hearth | Lantern light reflected in the hot spring below the pavilion |
| [Midnight Rooftop Cinema](https://kynvioai.com/christmas/rooftop) | A 35 mm projector and a screen for your message | A rooftop screening above the midnight skyline |

## Winter passport

Open a parcel to add its keepsake to your passport. Opening all six in one scene earns that scene’s wax seal. Each scene also has a hidden gold stamp tied to an action. The passport remembers discoveries in local browser storage. Three wax seals or eighteen keepsakes unlock the golden meteor shower and free fireworks across the collection.

| Scene | Six keepsakes, in parcel order | Gold stamp |
| --- | --- | --- |
| Snowglobe | Brass Projector Bear, Polaroid Arctic Fox, Cinema Reindeer, Lantern Scholar Owl, Architect Squirrel, Aurora Music-Box Bear | Ember & Pine · stoke the fireplace three times |
| Express | Timetable Rabbit, Postcard Ginger Cat, Signal Corgi, Cartographer Badger, Clockwork Mini Loco, Golden Ticket Owl | Polar Whistle · pull the whistle twice |
| Lighthouse | Star-Scroll Otter, Prism Penguin, Telescope Seal, Mini Armillary Sphere, Lighthouse in a Bottle, Starlight Whale | Keeper’s Orbit · spin the armillary twice |
| Atelier | Flip-Clock Owl, Icing Pastry Bear, Zoetrope Rabbit, Blueprint Hedgehog, Mini Cuckoo Clock, Golden Cuckoo Box | Golden Cuckoo · sound the cuckoo clock twice |
| Tea house | Folding-Fan Tanuki, Ink-Brush Crane, Lantern Kitsune, Tea-Master Shiba, Mini Onsen Pavilion, Sky-Lantern Koi | Lantern Steam · tend the kettle twice |
| Rooftop | Clapperboard Frenchie, Film-Roll Cat, Projectionist Bear, Stargazer Dachshund, Mini Rooftop Screen, Midnight Bell Dove | Midnight Reel · switch the projector twice |

## Make a card, a wallpaper or a soundscape

- **Gift prompts.** Open a gift’s Prompt panel to preview and copy its bilingual template in the current language. **Open in Kynvio** launches the workbench with the prompt, tool and template already selected.
- **Greeting and atmosphere.** Write your own message or start from Quiet & warm, Vintage letter, Playful friend or Work thanks. Local drafts appear immediately. The shared URL remembers the greeting, mood and lamp tone. Try a snowstorm with glacial lighting. [Open the tea house](https://kynvioai.com/christmas/teahouse?play=1&mood=snowfall&lamp=glacial)
- **Winter camera.** Press `P` to frame and export a HUD-free PNG. The 3:4 cotton-paper print (1080 × 1440) carries the message and its QR code. The 9:16 phone wallpaper (1080 × 1920) and 16:9 desktop wallpaper (1920 × 1080) offer an optional corner signature.
- **Lofi mixer.** Set independent levels for music box, hearth fire, snow wind, train rails and tea kettle. All five tracks use the Web Audio API. Start from Focus hearth, Night train or Snow tea, or mute them all.

## Run locally

From this repository's root, use Node.js 24 to install the dependencies and start Vite.

```sh
npm ci
npm run dev
```

Open [the local gallery](http://localhost:5173/christmas) or [the Chinese gallery](http://localhost:5173/zh/christmas). Click a gift, hold the right mouse button to look around, or use the camera presets on a touch screen. `WASD` walks, `C` crouches, `V` travels through the glass, and `E` shows the engineering wireframe.

```sh
npm run typecheck
npm run build
npm run test
npm run preview
```

The build writes fourteen HTML documents and their local assets (scoped under `/christmas/` so they never collide with a parent site's `/assets/` or `/sitemap.xml`) to `dist/`. Deploy standalone on Vercel with the Vite preset and [vercel.json](vercel.json), or mount on an existing domain via the [AWS Nginx / S3 + CloudFront guide](deploy/README.md).

## 1-Minute Customizer

1. In [brand.config.ts](src/config/brand.config.ts), set `brand.name`, `origin`, `github` and `utm`. Set `origin` to the public deployment origin so canonical URLs, shared cards and QR codes lead back to your site.
2. Add the exact origins of sites that embed your scenes to `brand.allowedOrigins`. Include the scheme and port when applicable.
3. Edit each gift’s `workbenchScene`, `template` and `promptKey` in [scenes.config.ts](src/config/scenes.config.ts). The bilingual prompt text lives in [winter-copy.ts](src/config/winter-copy.ts). Keep existing gift IDs so saved passports and registered models continue to match. Run `npm run build` to regenerate the English and Chinese pages.

## Measured in Chrome

Draw calls, triangles and active splats come from the warmed 1280 × 720 opening frame. FPS counts rendered frames over a separate six-second interval after 96 more warm-up frames. The light ratio divides the median linear-sRGB luminance of a bright 11 × 11 patch by that of a dark patch in the same PNG. Initial gzip bytes count the requested local files from landing to scene entry, excluding the shared Three.js and SparkJS chunks and optional models.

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

The [measurement record](docs/qa-summary.json) includes the renderer, build fingerprints, source screenshot names, sample coordinates and unrounded values. To reproduce it, build once, run the following checks with a local Chrome or Chromium, then open the PNGs and `report.json` in each scene's `artifacts/qa/` folder.

```sh
for scene in snowglobe express lighthouse atelier teahouse rooftop; do
  node scripts/verify-scene.mjs --scene="$scene" --no-build || exit 1
done
node scripts/update-readme-metrics.mjs
node scripts/measure-dist.mjs
node scripts/verify-gallery.mjs
node scripts/verify-playability.mjs
node tests/release-audit.mjs
```

## Add your own model

Each gift has a procedural miniature that works on a fresh clone. To replace one, put a self-contained GLB you have the right to distribute under the matching scene and slot name. This example replaces the first snowglobe gift.

```sh
mkdir -p raw-models/snowglobe
cp /path/to/your-model.glb raw-models/snowglobe/gift_01_slides.glb
npm run optimize:models -- --input=raw-models
npm run build
```

The [optimizer](scripts/optimize-models.mjs) uses glTF Transform and Meshoptimizer to weld and simplify large meshes toward 35,000 triangles. It centers the base, resizes textures to fit within 1024 × 1024, encodes WebP at quality 82 and applies Meshopt compression. Inspect its output table for the actual sizes and triangle count. It writes `public/models/<scene>/<slot>.glb` and rebuilds `public/models/manifest.json`. The gift system reads this manifest and loads registered assets on demand or during idle time.

## Record a scene

Open [director mode](http://localhost:5173/christmas/lighthouse?director=1&newyear=1). Select the 22-second portrait take (9:16) or the 24-second wide take (16:9). Use the safe frame to check the crop. Press `H` to hide the HUD.

- **OBS.** Match the canvas to 1080 × 1920 or 1920 × 1080, capture at 60 fps in SDR Rec.709, and include the browser's audio. For a 1080p recording on Apple Silicon, 25–35 Mbps H.264 is a starting point. Play the selected take while OBS records.
- **Browser recorder.** Select the format and click **Record**. The recorder restarts the take, requests a 60 fps canvas stream, adds the synthesized audio track and downloads a WebM when the take ends. `MediaRecorder.start()` runs without a timeslice. Actual frame delivery depends on the browser and GPU.

## Embed and control a card

Add the parent site's origin to `brand.allowedOrigins` on the scene deployment. The parent example below waits for `ready`, checks the iframe window, origin and version, then switches to the ticket camera. Use your scene deployment's exact origin for outbound messages.

```html
<iframe id="holiday-card" title="Polar Express holiday card" width="800" height="500"
        referrerpolicy="strict-origin-when-cross-origin"></iframe>
<script type="module">
  const frame = document.querySelector('#holiday-card');
  const url = new URL('https://kynvioai.com/christmas/express?embed=1');

  window.addEventListener('message', event => {
    const message = event.data;
    if (event.source !== frame.contentWindow || event.origin !== url.origin) return;
    if (message?.source !== 'kynvio-holiday-3d' || message.version !== 1) return;
    if (message.type === 'ready' && message.payload?.sceneId === 'express') {
      frame.contentWindow.postMessage({
        source: 'kynvio-holiday-3d', version: 1,
        type: 'set_camera', payload: { preset: 'card' }
      }, url.origin);
    }
  });
  frame.src = url.href;
</script>
```

Other accepted commands are `set_locale` (`en` or `zh`), `open_gift` (empty payload) and `update_postcard` (`to`, `from`, `msg`). Names accept up to 24 graphemes each and messages up to 120. Shared URLs carry the greeting in their query string, so recipients can read and forward it. The [bridge implementation](src/engine/bridge.ts) defines the message envelope.

The v2 host can merge a `sync_passport` payload such as `{version:2,gifts:["express.gift_01_slides"],stamps:["stamp.express"]}`. Reply to a `request_ai_greeting` event with `ai_greeting_result` and `{requestId,message}`. The editor keeps the local greeting available while it waits. The host validates rewards after sign-in.

## Credits & Inspiration

The architecture and real-time web production workflow draw inspiration from [gcz123123/artemis-christmas-spaceship](https://github.com/gcz123123/artemis-christmas-spaceship) and [gcz123123/douyin-3d-web-production](https://github.com/gcz123123/douyin-3d-web-production). Kynvio created the six 3D themes, the scene geometry, GLSL shaders, procedural textures, synthesized sound effects, 36 collectibles and the UI in this repository. The music box plays arrangements of public-domain holiday melodies. The deployment includes the license texts for its bundled third-party code. [Third-party notices](public/THIRD_PARTY_NOTICES.txt)

Kynvio's work is available under the [MIT License](LICENSE). See [Contributing](CONTRIBUTING.md) for local checks and asset submissions.
