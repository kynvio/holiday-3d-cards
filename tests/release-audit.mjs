// Run from the web package after the gallery and all six scene verification runs.
import { buildFingerprint as fingerprintOf } from '../scripts/build-fingerprint.mjs';
import { readFile, readdir, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import sharp from 'sharp';
import { sceneIds } from '../src/config/scenes.config.ts';

const web = path.resolve(fileURLToPath(new URL('../', import.meta.url)));
const qa = path.join(web, 'artifacts/qa');
const output = path.join(qa, 'release-audit.json');
const utf8 = new TextDecoder('utf-8', { fatal: true });
const json = async file => JSON.parse(await readFile(file, 'utf8'));
const rules = {
  woobles: /woobles/gi,
  dollBear: /doll_bear/gi,
  otherRestrictedDoll: /doll_(?!bear)[\w-]+\.glb\b/gi,
  innerHtmlToken: /\binnerHTML\b/gi,
  rawHtmlWrites: /(?:\.(?:innerHTML|outerHTML)|\[['"](?:innerHTML|outerHTML)['"]\])\s*\+?=|\.insertAdjacentHTML\s*\(|document\.write(?:ln)?\s*\(/g,
  forbiddenColorLiterals: /(?:#|0x)(?:a855f7|9333ea|7c3aed|d946ef|e879f9|ec4899|ff00ff|6366f1|8b5cf6|00ffff)(?:[a-f\d]{2})?\b|#(?:f0f|0ff)\b/gi,
  radialGradients: /radial-gradient\s*\(/gi,
  invitationTerms: /invit(?:e|ation)[ _-]*codes?|referral[ _-]*codes?|邀请[码碼]|邀請[碼码]/gi,
  invitationFields: /<(?:input|select|textarea)\b[^>]*?\b(?:name|id|placeholder|aria-label)\s*=\s*["'](?:code|ref|invitation|invite|referral)(?:[ _-]?code)?["']|\bfield\(\s*["'](?:code|ref|invite|referral)(?:[ _-]?code)?["']/gi,
};
const publishedOrProject = new Set(['site', 'tooling', 'dist', 'distVendor']);
const scopedCounts = {}, findings = [], contextFiles = [], residue = [], links = [], modelOrAudioFiles = [];

function scopeOf(file) {
  const local = path.relative(web, file);
  if (local.startsWith('node_modules/')) return 'installedDependencies';
  if (local.startsWith('dist/assets/vendor-')) return 'distVendor';
  if (local.startsWith('dist/')) return 'dist';
  if (local.startsWith('tests/')) return 'tests';
  if (local.startsWith('artifacts/')) return 'priorEvidence';
  if (local.startsWith('docs') || local.endsWith('.md')) return 'releaseDocumentation';
  if (local.startsWith('scripts/') || /(?:package(?:-lock)?\.json|\.config\.ts)$/.test(local)) return 'tooling';
  return 'site';
}
async function scan(directory) {
  const entries = await readdir(directory, { withFileTypes: true });
  for (const entry of entries.sort((a, b) => a.name.localeCompare(b.name))) {
    const file = path.join(directory, entry.name), relative = path.relative(web, file);
    if (entry.name === '.git' || file === output) continue;
    if (entry.isDirectory()) {
      if (file.startsWith(qa + path.sep) && ['.work', '.p6-work'].includes(entry.name)) residue.push(relative);
      await scan(file);
      continue;
    }
    if (entry.isSymbolicLink()) {
      links.push(relative);
      if (publishedOrProject.has(scopeOf(file))) findings.push({ file: relative, reason: 'uninspected release symlink' });
      continue;
    }
    if (!entry.isFile()) continue;
    const scope = scopeOf(file), release = publishedOrProject.has(scope);
    const tally = scopedCounts[scope] ??= { files: 0, utf8Files: 0, occurrences: Object.fromEntries(Object.keys(rules).map(k => [k, 0])) };
    tally.files++;
    if (/\.(?:glb|gltf|spz|ply|wav|mp3|ogg|aac|m4a|flac)$/i.test(file) && scope !== 'installedDependencies') modelOrAudioFiles.push(relative);
    if (/woobles|doll_bear|doll_[\w-]+\.glb/i.test(entry.name)) findings.push({ file: relative, reason: 'restrictedAssetFilename' });
    const data = await readFile(file);
    if (data.includes(0)) continue;
    let source;
    try { source = utf8.decode(data); }
    catch (error) { if (error.code === 'ERR_ENCODING_INVALID_ENCODED_DATA') continue; throw error; }
    tally.utf8Files++;
    const hits = {};
    for (const [name, re] of Object.entries(rules)) {
      let count = 0;
      for (const _ of source.matchAll(re)) count++;
      if (count) { hits[name] = count; tally.occurrences[name] += count; }
    }
    if (Object.keys(hits).length) {
      if (release) findings.push({ file: relative, hits });
      else if (scope !== 'installedDependencies') contextFiles.push({ file: relative, hits });
    }
  }
}

// Same byte-level build identity as verify-scene, including the deployed vendor chunks.
await scan(web);
const dist = path.join(web, 'dist');
const buildFingerprint = await fingerprintOf(dist);
const evidenceBuilds = {};
for (const file of ['artifacts/qa/dist-sizes.json', 'docs/qa-summary.json', 'artifacts/qa/playability/report.json']) {
  evidenceBuilds[file] = (await json(path.join(web, file))).buildFingerprint ?? null;
  if (evidenceBuilds[file] !== buildFingerprint) findings.push({ file, reason: 'build fingerprint mismatch' });
}
const notices = 'THIRD_PARTY_NOTICES.txt';
if (!(await readFile(path.join(web, 'public', notices))).equals(await readFile(path.join(dist, notices)))) {
  findings.push({ file: notices, reason: 'third-party notices differ between public and dist' });
}

const images = [], scenes = {};
const manifest = await json(path.join(dist, 'models/manifest.json'));
for (const id of sceneIds) {
  const report = await json(path.join(qa, id, 'report.json'));
  const opened = report.shots.find(s => s.name === '05_gifts_opened');
  const sources = Object.values(opened?.diagnostics?.assetSources ?? {});
  const screenshotFiles = report.shots.map(s => path.join(qa, id, s.name + '.png'));
  images.push(...screenshotFiles);
  scenes[id] = {
    sameBuild: report.buildFingerprint === buildFingerprint, passed: report.passed,
    sanitizedOnPhone: report.checks?.sanitization, screenshots: screenshotFiles.length,
    resolvedGiftCount: sources.length, proceduralGifts: sources.filter(source => source === 'procedural').length,
    modelManifestEntries: Object.keys(manifest.scenes[id]).length,
    photometryFiles: (await readdir(path.join(qa, id))).filter(f => /^photometry.*\.json$/i.test(f)).sort(),
  };
  for (const suffix of ['.webp', '-portrait.webp', '-og.webp', '-og.jpg']) {
    const rel = path.join('covers', id + suffix), source = await readFile(path.join(web, 'public', rel));
    if (!source.equals(await readFile(path.join(dist, rel)))) findings.push({ file: rel, reason: 'cover differs between public and dist' });
    images.push(path.join(dist, rel));
  }
}
images.push(path.join(dist, 'covers/collection-og.jpg'), path.join(web, 'docs/preview-hexaptych.webp'),
  ...['gallery_en.png','gallery_zh.png','atelier_landing_mobile.png'].map(f => path.join(qa, f)));
if (!(await readFile(path.join(web, 'public/covers/collection-og.jpg'))).equals(await readFile(path.join(dist, 'covers/collection-og.jpg')))) {
  findings.push({ file: 'covers/collection-og.jpg', reason: 'collection OG differs between public and dist' });
}
const palette = { method: 'Full decoded sRGB pixels with HSV hue 270–335°, saturation ≥0.55 and value ≥90/255 (inclusive).', images: images.length, pixels: 0, matchingPixels: 0, filesWithMatches: [] };
for (const file of images) {
  const { data, info } = await sharp(file).removeAlpha().toColourspace('srgb').raw().toBuffer({ resolveWithObject: true });
  let hits = 0;
  for (let i = 0; i < data.length; i += info.channels) {
    const r = data[i], g = data[i + 1], b = data[i + 2], hi = Math.max(r, b), d = hi - g;
    // Over this hue interval green is the minimum channel.
    if (g > Math.min(r, b) || hi < 90 || d < 0.55 * hi) continue;
    const hue = b >= r ? 240 + 60 * (r - g) / d : 360 - 60 * (b - g) / d;
    if (hue >= 270 && hue <= 335) hits++;
  }
  palette.pixels += info.width * info.height;
  palette.matchingPixels += hits;
  if (hits) palette.filesWithMatches.push({ file: path.relative(web, file), pixels: hits });
}

const playabilityFile = path.join(qa, 'playability/report.json');
const playability = await json(playabilityFile);
const postcardFields = playability.checks.postcardFields;
const validFields = postcardFields?.join(',') === 'to,from,msg' && !playability.errors.length;
const dependencies = {};
for (const name of Object.keys((await json(path.join(web, 'package.json'))).dependencies)) {
  const { version, license } = await json(path.join(web, 'node_modules', name, 'package.json'));
  dependencies[name] = { version, license };
}
const passed = !findings.length && !residue.length && !palette.matchingPixels && validFields &&
  sceneIds.every(id => {
    const row = scenes[id];
    return row.sameBuild && row.passed && row.sanitizedOnPhone && row.resolvedGiftCount === 6 && row.screenshots === (id === 'lighthouse' ? 12 : 11);
  });
const releaseTotals = Object.fromEntries(Object.keys(rules).map(rule => [rule,
  [...publishedOrProject].reduce((sum, scope) => sum + (scopedCounts[scope]?.occurrences[rule] ?? 0), 0)]));
const report = {
  passed, scannedAt: new Date().toISOString(), command: 'node tests/release-audit.mjs', buildFingerprint,
  scope: 'All filenames and decodable UTF-8 text within the web package, including installed dependencies, sources, tests, generated HTML, dist and its vendor chunks. Excludes .git, this output and symlink targets. Numeric color and DOM rules are literal checks. Asset provenance checks cover runtime gift sources, packaged model/audio files and the model manifest.',
  scannedRoot: path.basename(web), scopeCounts: scopedCounts,
  countsDescribe: 'Lexical occurrences per scope. Spec, test and audit evidence occurrences are informational. The release gate covers site, tooling, dist and distVendor. Filename restrictions apply across scopes.',
  nonRuntimeReferences: contextFiles, symlinksNotFollowed: links.sort(), temporaryCopyDirectories: residue,
  releaseTotals, releaseFindings: findings, evidenceBuilds, notices, scenes, packagedOrWorkspaceModelAndAudioFiles: modelOrAudioFiles, runtimeDependencyLicenses: dependencies,
  sharedPostcardEditor: { report: path.relative(web, playabilityFile), textFields: postcardFields, matchesExpectedFields: validFields }, palette,
};
await writeFile(output, JSON.stringify(report, null, 2) + '\n');
console.log(JSON.stringify({ passed, buildFingerprint, releaseFindings: findings, postcardFields, palette }));
if (!passed) process.exitCode = 1;
