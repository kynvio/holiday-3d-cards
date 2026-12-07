# Subpath Deployment & Zero-Invasion Embed Guide (AWS)

All generated bundles, covers, model slots, favicon and sitemap are scoped under **`/christmas/`** (`vite` `base: '/christmas/'`), so mounting this project onto an existing domain (`https://kynvioai.com/christmas/*` and `https://kynvioai.com/zh/christmas/*`) never collides with your main site's `/assets/`, `/robots.txt`, or `/sitemap.xml`.

所有打包产物、封面图、模型槽位、图标与站点地图均隔离在 **`/christmas/`** 前缀下，直接挂载到主站 `https://kynvioai.com/christmas/*` 与 `https://kynvioai.com/zh/christmas/*` 时，不会覆盖主站的 `/assets/`、`/robots.txt` 或 `/sitemap.xml`。

## Build once / 本地构建

```sh
npm ci
npm run typecheck
npm run build
npm run test
```

The production output lives in `dist/` (14 pre-rendered bilingual SEO HTML pages + static assets, zero videos).

---

## Option A: AWS EC2 (Nginx)

1. Upload `dist/` into `/var/www/kynvio-holiday-3d/christmas/` on your EC2 host:

```sh
ssh ubuntu@<ec2-host> "sudo mkdir -p /var/www/kynvio-holiday-3d/christmas && sudo chown -R ubuntu:ubuntu /var/www/kynvio-holiday-3d"
rsync -az --delete dist/ ubuntu@<ec2-host>:/var/www/kynvio-holiday-3d/christmas/
```

2. Copy [`aws-nginx.conf`](aws-nginx.conf) to `/etc/nginx/snippets/kynvio-holiday-3d.conf` and add one line inside your existing `kynvioai.com` `server { ... }` block:

```nginx
include /etc/nginx/snippets/kynvio-holiday-3d.conf;
```

3. Validate and reload Nginx:

```sh
sudo nginx -t && sudo systemctl reload nginx
```

4. Quick smoke check:

```sh
curl -I https://kynvioai.com/christmas
curl -I https://kynvioai.com/zh/christmas/snowglobe
curl -I https://kynvioai.com/christmas/sitemap.xml
```

---

## Option B: AWS S3 + CloudFront

1. Sync `dist/` once into `s3://<your-bucket>/christmas/` with tiered cache headers:

```sh
BUCKET="s3://<your-bucket>/christmas"

# 1) HTML & XML (short cache + stale-while-revalidate)
aws s3 sync dist/ "$BUCKET/" --delete \
  --exclude "assets/*" --exclude "covers/*" --exclude "models/*" \
  --cache-control "public, max-age=300, stale-while-revalidate=3600"

# 2) Content-hashed JS/CSS/WebP bundles (1-year immutable)
aws s3 sync dist/assets/ "$BUCKET/assets/" --delete \
  --cache-control "public, max-age=31536000, immutable"

# 3) Scene covers & Open Graph JPEGs
aws s3 sync dist/covers/ "$BUCKET/covers/" --delete \
  --cache-control "public, max-age=86400, stale-while-revalidate=604800"

# 4) Optional GLB/SPZ model manifest & slots (always revalidate)
aws s3 sync dist/models/ "$BUCKET/models/" --delete \
  --cache-control "public, max-age=0, must-revalidate"
```

2. Create a **CloudFront Function** (`cloudfront-js-2.0`) using [`cloudfront-url-rewrite.js`](cloudfront-url-rewrite.js) and publish it.
3. Add four ordered cache behaviors in your CloudFront distribution pointing to the S3 origin (OAC enabled) with that function attached to **Viewer Request**:
   - `/christmas`
   - `/christmas/*`
   - `/zh/christmas`
   - `/zh/christmas/*`
4. Attach a **Response Headers Policy** setting:
   - `X-Content-Type-Options: nosniff`
   - `Referrer-Policy: strict-origin-when-cross-origin`
   - `Content-Security-Policy: frame-ancestors 'self' https://kynvioai.com https://www.kynvioai.com`
5. After each redeploy, invalidate only the HTML/sitemap/manifest keys:

```sh
aws cloudfront create-invalidation --distribution-id <DIST_ID> \
  --paths "/christmas" "/christmas/*" "/zh/christmas" "/zh/christmas/*"
```

---

## SEO Checklist / 线上 SEO 必查项

1. **Keep the main site's `/robots.txt` and `/sitemap.xml` intact.** Add a second `Sitemap:` line to your main site's `/robots.txt` (or add an entry to your sitemap index):
   ```text
   Sitemap: https://kynvioai.com/christmas/sitemap.xml
   ```
2. **Submit `https://kynvioai.com/christmas/sitemap.xml`** in Google Search Console and verify all 14 bilingual URLs (`en` + `zh-Hans` + `x-default` `hreflang`).
3. **Prevent duplicate indexing on preview domains.** If you also deploy to a staging host or `*.vercel.app`, send `X-Robots-Tag: noindex, nofollow` on non-production hosts.
4. **Legacy domain redirect.** Confirm any secondary domain (if owned) returns `301` to `https://kynvioai.com$request_uri` so inbound backlinks consolidate on the canonical origin.
5. **Social card check.** Verify `og:image` resolves to `https://kynvioai.com/christmas/covers/<scene|collection>-og.jpg` (`1200×630` JPEG).

---

## Zero-Invasion Main-Site Embedding / 主站零侵入嵌入

Do **not** import `three` or `@sparkjsdev/spark` into your main app bundle. Render a lightweight static WebP card (`/christmas/covers/<id>.webp`) and open a fullscreen `iframe` with `?embed=1&play=1` (or link out to a new tab) only when clicked:

- **Website showcase (B1):** `snowglobe`, `rooftop`, `teahouse`
- **Playable game showcase (B2):** `atelier`, `express`, `lighthouse`

```html
<!-- Static cover card (0 JS / 0 WebGL downloaded until clicked) -->
<button type="button" data-open-holiday="snowglobe">
  <img src="https://kynvioai.com/christmas/covers/snowglobe.webp"
       width="1920" height="1080" loading="lazy" alt="Aurora Snowglobe 3D card">
</button>

<script type="module">
  const ORIGIN = 'https://kynvioai.com';
  // Listen for versioned telemetry & reward events from the embedded iframe.
  window.addEventListener('message', (event) => {
    if (event.origin !== ORIGIN) return;
    const msg = event.data;
    if (msg?.source !== 'kynvio-holiday-3d' || msg.version !== 1) return;
    // msg.type includes: ready, gift_opened, stamp_unlocked, combo_clear,
    // prompt_copied, cta_click, claim_reward, card_shared, wallpaper_saved, error
    console.debug('[holiday3d]', msg.type, msg.payload);
  });
</script>
```

Staging and test deployments mounted on the same origin as their parent page automatically allow same-origin `iframe` `postMessage` communication without listing test domains in the public repository.

Main-site workbench links emitted by the 36 collectible cards follow:

- `https://kynvioai.com/?utm_source=holiday3d&scene=<slides|media|research|website>&prompt=<encoded>&template=<id>&utm_content=<scene>_<gift>` (plus `&mode=<image|video>` when `scene=media`)
- Reward CTA: `https://kynvioai.com/sign-in?campaign=christmas&utm_source=holiday3d&stamps=<0..6>&unlocked=<0|1>`
