// Measure the exact production tree used by verify-scene and the pages Chrome actually requests.
import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import { mkdir, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { gzipSync } from 'node:zlib';
import { chromium } from 'playwright-core';
import { preview } from 'vite';
import { buildFingerprint } from './build-fingerprint.mjs';
import { assetBase, canonicalPath, localPath, sceneIds } from '../src/config/scenes.config.ts';

const root = fileURLToPath(new URL('../', import.meta.url));
const dist = join(root, 'dist');
const files = new Map();
const fingerprint = await buildFingerprint(dist, (file, bytes) => {
  files.set(file, { file, rawBytes: bytes.length, gzipBytes: gzipSync(bytes, { level: 6 }).length });
});
function sizes(paths) {
  const total = { rawBytes: 0, gzipBytes: 0 };
  for (const file of paths) {
    const item = files.get(file);
    assert(item, 'File missing from dist: ' + file);
    total.rawBytes += item.rawBytes;
    total.gzipBytes += item.gzipBytes;
  }
  return total;
}

const viewport = { width: 1440, height: 900 };
const pages = [];
const galleryColdLoads = [];
const server = await preview({ root, logLevel: 'error', preview: { host: '127.0.0.1', port: 0, open: false } });
const origin = 'http://127.0.0.1:' + server.httpServer.address().port;
const systemChrome = '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
const executablePath = process.env.CHROME_PATH || (existsSync(systemChrome) ? systemChrome : chromium.executablePath());
let browser, browserVersion;
try {
  browser = await chromium.launch({ executablePath });
  browserVersion = browser.version();
  for (const locale of ['en', 'zh']) for (const scene of [undefined, ...sceneIds]) {
    const path = canonicalPath(locale, scene);
    const html = localPath(locale, scene).slice(1);
    const context = await browser.newContext({ viewport, deviceScaleFactor: 1 });
    const requests = [];
    const record = (request, response) => {
      const pathname = new URL(request.url, origin).pathname;
      const decoded = decodeURIComponent(pathname);
      const file = pathname === path ? html : decoded.startsWith(assetBase + '/') ? decoded.slice(assetBase.length + 1) : decoded.slice(1);
      response.once('finish', () => requests.push({ file, status: response.statusCode }));
    };
    // HTTP-server observations include browser-owned requests such as the favicon.
    server.httpServer.prependListener('request', record);
    try {
      const page = await context.newPage();
      const external = [];
      page.on('request', r => { if (new URL(r.url()).origin !== origin) external.push(r.url()); });
      await page.goto(origin + path, { waitUntil: 'networkidle' });
      await page.evaluate(() => document.fonts.ready);
      assert.deepEqual(external, []);
      assert(requests.every(r => r.status === 200), path + ' returned a non-200 response');
      const resources = requests.map(r => r.file).sort();
      assert(resources.includes(html), 'Missing HTML request: ' + path);
      assert(!resources.some(f => /vendor-(three|spark)/.test(f)), 'Premature 3D download on ' + path);
      const code = resources.filter(f => /\.(html|css|js)$/.test(f));
      pages.push({ path, ...sizes(code), resources: code });
      if (!scene) {
        for (const id of sceneIds) assert(resources.includes('covers/' + id + '.webp'), 'Missing cover: ' + id);
        galleryColdLoads.push({ path, requestCount: resources.length, ...sizes(resources), resources });
      }
    } finally {
      server.httpServer.removeListener('request', record);
      await context.close();
    }
  }
} finally {
  await browser?.close();
  await server.close();
}

const totals = sizes(files.keys());
const report = {
  measuredAt: new Date().toISOString(),
  buildFingerprint: fingerprint,
  compression: 'gzip level 6 on each complete file. Sizes are body-byte estimates, excluding HTTP headers and transport overhead.',
  method: 'Each route used a fresh desktop Chrome context. The local preview server recorded requests from navigation to network idle, before scrolling or entering 3D. Pages count HTML/CSS/JS. Gallery cold loads also include requested images, icons and any browser-prefetched resources.',
  browserVersion, viewport, fileCount: files.size, totalBytes: totals.rawBytes, totalGzip: totals.gzipBytes,
  files: [...files.values()], pages, galleryColdLoads, initialThreeAndSparkRequests: 0,
};
const output = join(root, 'artifacts/qa');
await mkdir(output, { recursive: true });
await writeFile(join(output, 'dist-sizes.json'), JSON.stringify(report, null, 2) + '\n');
console.log(JSON.stringify({ buildFingerprint: report.buildFingerprint, fileCount: files.size, ...totals, galleryColdLoads }, null, 2));
