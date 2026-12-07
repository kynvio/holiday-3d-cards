// Verify the static entry points from the current production build.
import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import { access, mkdir } from 'node:fs/promises';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright-core';
import { preview } from 'vite';
import { assetPath, canonicalPath, sceneIds } from '../src/config/scenes.config.ts';
import { t } from '../src/config/i18n.ts';

async function checkTitleLayout(page, label) {
  const layout = await page.locator('.hero h1').evaluate(heading => {
    const column = heading.closest('.intro').getBoundingClientRect();
    const picture = document.querySelector('.cover picture, #gallery picture').getBoundingClientRect();
    const range = document.createRange();
    range.selectNodeContents(heading);
    const lines = [...range.getClientRects()];
    const inside = lines.every(r => r.left >= Math.max(0, column.left) - 1 &&
      r.right <= Math.min(innerWidth, column.right) + 1);
    const overlaps = lines.some(r => r.right > picture.left && r.left < picture.right &&
      r.bottom > picture.top && r.top < picture.bottom);
    return { visible: lines.length > 0 && inside && !overlaps, width: innerWidth };
  });
  assert(layout.visible, label + ' title outside its text column or overlapped by the cover at ' + layout.width + 'px');
}

const root = fileURLToPath(new URL('../', import.meta.url));
const qa = join(root, 'artifacts/qa');
await access(join(root, 'dist/index.html'));
await mkdir(qa, { recursive: true });
const systemChrome = '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
const executablePath = process.env.CHROME_PATH || (existsSync(systemChrome) ? systemChrome : chromium.executablePath());
const server = await preview({ root, logLevel: 'error', preview: { host: '127.0.0.1', port: 0, open: false } });
const origin = 'http://127.0.0.1:' + server.httpServer.address().port;
let browser;
try {
  browser = await chromium.launch({ executablePath });
  for (const [name, locale, scene] of [
    ['gallery_en', 'en', undefined],
    ['gallery_zh', 'zh', undefined],
    ['atelier_landing_mobile', 'en', 'atelier'],
  ]) {
    const mobile = Boolean(scene);
    const viewport = mobile ? { width: 390, height: 844 } : { width: 1440, height: 900 };
    const page = await browser.newPage({ viewport, isMobile: mobile, hasTouch: mobile, deviceScaleFactor: 1 });
    const errors = [], requests = [];
    page.on('console', message => { if (message.type() === 'error') errors.push(message.text()); });
    page.on('pageerror', error => errors.push(error.message));
    page.on('request', request => requests.push(request.url()));
    page.on('response', response => { if (!response.ok() && response.status() >= 400) errors.push(response.url() + ' ' + response.status()); });
    try {
      const response = await page.goto(origin + canonicalPath(locale, scene), { waitUntil: 'networkidle' });
      assert.equal(response?.status(), 200);
      const picture = await page.locator('.hero picture img, #gallery picture img').first().evaluate(async image => {
        await image.decode();
        await document.fonts.ready;
        return { src: new URL(image.currentSrc).pathname, overflow: document.documentElement.scrollWidth > innerWidth };
      });
      assert.equal(picture.src, assetPath('/covers/' + (scene ?? 'snowglobe') + (mobile ? '-portrait' : '') + '.webp'));
      assert.equal(picture.overflow, false, name + ' horizontal overflow');
      if (scene) {
        const caption = page.locator('.cover figcaption');
        assert.equal(await caption.locator('span:last-child').innerText(), t(locale, 'landing.material'));
        const bounds = await caption.boundingBox();
        assert(bounds && bounds.y + bounds.height <= viewport.height, name + ' caption below the fold');
      } else {
        const works = page.locator('#gallery .place');
        assert.equal(await works.count(), 6);
        const layout = await works.evaluateAll(async links => {
          await Promise.all(links.map(a => a.querySelector('img').decode()));
          return links.map(a => {
            const r = a.getBoundingClientRect();
            return { x: r.x, y: r.y, bottom: r.bottom, src: new URL(a.querySelector('img').currentSrc).pathname };
          });
        });
        assert.deepEqual(layout.map(card => card.src), sceneIds.map(id => assetPath('/covers/' + id + '.webp')));
        for (let i = 0; i < 3; i++) {
          assert.equal(layout[i].y, layout[0].y);
          assert.equal(layout[i+3].y, layout[3].y);
          assert.equal(layout[i].x, layout[i+3].x);
          assert(layout[i+3].bottom < viewport.height);
        }
        assert(layout[3].y > layout[0].y);
      }
      assert.equal(await page.locator('canvas, .director-toolbar').count(), 0);
      await page.screenshot({ path: join(qa, name + '.png') });
      await checkTitleLayout(page, name);
      if (!scene) {
        const tabs = page.getByRole('tab');
        assert.equal(await tabs.count(), 4);
        for (let i=0; i<4; i++) {
          await tabs.nth(i).click();
          assert.equal(await page.getByRole('tabpanel').innerText(), t(locale, 'process.'+(i+1)+'.text'));
        }
        await tabs.nth(3).press('Home');
        assert.equal(await tabs.first().getAttribute('aria-selected'), 'true');
      }
      if (name === 'gallery_en') {
        // Exercise both sides of the hero breakpoints and the centred max-width layout.
        for (const width of [320, 390, 640, 641, 740, 741, 840, 1020, 1021, 1280, 1536, 1920]) {
          await page.setViewportSize({ width, height: 900 });
          await checkTitleLayout(page, name);
        }
      }
      assert(!requests.some(url => /vendor-(?:three|spark)/i.test(url)), name + ' loaded a 3D vendor chunk');
      assert.deepEqual(errors, []);
      console.log(name, viewport.width + '×' + viewport.height, picture.src);
    } finally {
      await page.close();
    }
  }
} finally {
  await browser?.close();
  await server.close();
}
