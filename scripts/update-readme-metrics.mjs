// Refresh the release record and all published measurement tables together.
import assert from 'node:assert/strict';
import { readFile, writeFile } from 'node:fs/promises';
import { sceneIds, scenes } from '../src/config/scenes.config.ts';
import { t } from '../src/config/i18n.ts';
import { sanitizePowerSource } from './power-source.mjs';

const root = new URL('../', import.meta.url);
const filename = '02_intro_16x9';
const measurements = [];
for (const scene of sceneIds) {
  const source = 'artifacts/qa/' + scene + '/report.json';
  const report = JSON.parse(await readFile(new URL(source, root), 'utf8'));
  assert(report.passed && report.scene === scene && report.buildFingerprint, 'Release QA required for ' + scene);
  const shot = report.shots.find(s => s.name === filename);
  assert(shot?.width === 1280 && shot.height === 720, 'Missing desktop introduction for ' + scene);
  const { frame, renderer, assetSources, fps, drawCalls, triangles, splats } = shot.diagnostics;
  assert(frame >= 48 && fps > 0 && drawCalls > 0 && triangles > 0, 'Expected a warmed-up frame for ' + scene);
  const photo = shot.photometry;
  assert(photo?.ratio > 0 && photo.bright?.xy.length === 2 && photo.dark?.xy.length === 2,
    'Run current visual QA to measure two intro light patches in ' + scene);
  const errors = report.consoleErrors.length + report.pageErrors.length + report.webglErrors.length;
  assert.equal(errors, 0, 'Release QA recorded errors for ' + scene);
  const { initialSceneGzip, defaultOverviewPerformance } = report.checks;
  assert(Number.isSafeInteger(initialSceneGzip?.totalBytes) && initialSceneGzip.totalBytes > 0,
    'Missing initial transfer measurement for ' + scene);
  assert(defaultOverviewPerformance?.fps > 0 && defaultOverviewPerformance.elapsedMs > 0,
    'Missing wall-clock FPS measurement for ' + scene);
  measurements.push({
    scene, report: source, screenshot: filename + '.png', width: shot.width, height: shot.height,
    finished: report.finished, buildFingerprint: report.buildFingerprint, backend: report.backend,
    renderer, frame, drawCalls, triangles, splats, fps,
    defaultOverviewPerformance: { ...defaultOverviewPerformance, power: sanitizePowerSource(defaultOverviewPerformance.power) },
    initialSceneGzipBytes: initialSceneGzip.totalBytes, errors, assetSources, photometry: photo
  });
}

const releaseBuilds = new Set(measurements.map(sample => sample.buildFingerprint));
assert.equal(releaseBuilds.size, 1, 'All six scene reports must describe the same release build');

const tables = {
  en: '| Scene | FPS | Draw calls | Triangles | Active splats | Light ratio | Initial gzip (B) | Errors |',
  zh: '| 场景 | FPS | 绘制调用 | 三角面 | 活跃 splat | 光比 | 首屏 gzip（字节） | 错误 |'
};
const powerLabels = {
  'AC Power': { en: 'AC power', zh: '交流电' },
  'Battery Power': { en: 'battery power', zh: '电池供电' },
  'UPS Power': { en: 'UPS power', zh: 'UPS 供电' },
  unknown: { en: 'power source unreported', zh: '电源状态未记录' }
};
const powerSources = new Set(measurements.map(m => {
  const source = m.defaultOverviewPerformance.power?.match(/drawing from '([^']+)'/)?.[1];
  return Object.hasOwn(powerLabels, source) ? source : 'unknown';
}));
const renderers = [...new Set(measurements.map(m => m.renderer))].join(' / ');
const fingerprint = measurements[0].buildFingerprint.slice(0, 12);
const start = '<!-- release-metrics:start -->';
const end = '<!-- release-metrics:end -->';
const updates = [];
const documents = [
  ['en', 'README.md'], ['zh', 'README.zh-CN.md'],
  ['en', 'docs-blog/blog-en.md'], ['zh', 'docs-blog/blog-zh.md']
];
for (const [locale, path] of documents) {
  const target = new URL(path, root);
  const original = await readFile(target, 'utf8');
  const rangeStart = original.indexOf(start);
  const rangeEnd = original.indexOf(end);
  assert(rangeStart >= 0 && rangeEnd > rangeStart, 'Missing release table markers in ' + path);
  const power = [...powerSources].map(source => powerLabels[source][locale]).join(' / ');
  const setup = locale === 'en'
    ? 'Build `' + fingerprint + '` · ' + renderers + ' · ' + power
    : '构建 `' + fingerprint + '` · ' + renderers + ' · ' + power;
  const table = [setup, '', tables[locale], '| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: |'];
  for (const m of measurements) {
    const name = t(locale, scenes[m.scene].titleKey);
    const row = [
      name, m.defaultOverviewPerformance.fps.toFixed(2), m.drawCalls, m.triangles.toLocaleString('en-US'),
      m.splats.toLocaleString('en-US'), m.photometry.ratio.toFixed(2) + '×',
      m.initialSceneGzipBytes.toLocaleString('en-US'), m.errors
    ];
    table.push('| ' + row.join(' | ') + ' |');
  }
  updates.push([target, original.slice(0, rangeStart + start.length) + '\n\n' + table.join('\n') + '\n\n' + original.slice(rangeEnd)]);
}
const summary = {
  buildFingerprint: measurements[0].buildFingerprint, view: filename, sampling: 'One 1280x720 desktop opening frame per scene after at least 48 frames. The FPS column uses rendered frames divided by wall-clock seconds after an additional 96 warm-up frames. The frame snapshot also retains its last 24-frame median. Compare these samples on the listed GPU.',
  photometryMethod: 'Two 11x11 patches in the rendered PNG. Sample coordinates use the top-left origin. Linearize the sRGB channels, compute Rec.709 luminance, and divide the bright median by the dark median.',
  scenes: measurements
};
updates.push([new URL('docs/qa-summary.json', root), JSON.stringify(summary, null, 2) + '\n']);
for (const [target, content] of updates) await writeFile(target, content);
console.log('Updated release metrics for ' + sceneIds.join(', '));
