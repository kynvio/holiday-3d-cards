import test from 'node:test';
import assert from 'node:assert/strict';
import { readdir, readFile } from 'node:fs/promises';
import path from 'node:path';

async function files(dir) {
  const entries = await readdir(dir, {withFileTypes: true});
  return (await Promise.all(entries.map(entry => {
    const name = path.join(dir, entry.name);
    return entry.isDirectory() ? files(name) : name;
  }))).flat();
}

test('release sources, public assets and HTML respect the art and DOM contracts', async () => {
  const roots = ['src', 'public', 'scripts', 'dist'];
  const paths = (await Promise.all(roots.map(files))).flat();
  const forbidden = /(?:#|0x)(?:a855f7|9333ea|7c3aed|d946ef|e879f9|ec4899|ff00ff|6366f1|8b5cf6|00ffff)(?:[a-f\d]{2})?\b|#(?:f0f|0ff)\b/i;
  const restricted = /woobles|doll_bear|doll_blue|artemis/i;
  for (const file of paths) {
    assert(!restricted.test(file), file + ' is a restricted asset');
    if (!/\.(?:[cm]?[jt]s|css|html|svg|glsl|json|xml|txt)$/i.test(file)) continue;
    // Independently licensed vendor bundles are outside the first-party source audit.
    if (/^dist\/assets\/vendor-[^/]+\.js$/.test(file)) continue;
    const code = await readFile(file, 'utf8');
    assert(!restricted.test(code), file + ' references a restricted asset');
    assert(!forbidden.test(code), file + ' contains a forbidden color');
    assert(!/radial-gradient\s*\(/i.test(code), file + ' contains a radial background');
    assert(!/\.(?:innerHTML|outerHTML)\s*[+]?=|\.insertAdjacentHTML\s*\(|document\.write(?:ln)?\s*\(/.test(code), file + ' writes raw HTML');
  }
});
