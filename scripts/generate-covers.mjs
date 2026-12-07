// Compose the release sheets from the six approved, HUD-free landscape captures.
import { existsSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import sharp from 'sharp';
import { sceneIds } from '../src/config/scenes.config.ts';

const root = fileURLToPath(new URL('../', import.meta.url));
const covers = join(root, 'public/covers');
const paper = '#F8F8F7';

async function collectionSheet(width, height, gutter) {
  const panels = await Promise.all(sceneIds.map(async (id, i) => {
    const column = i % 3;
    const row = Math.floor(i / 3);
    const left = Math.round(column * (width + gutter) / 3);
    const right = Math.round((column + 1) * (width + gutter) / 3) - gutter;
    const top = Math.round(row * (height + gutter) / 2);
    const bottom = Math.round((row + 1) * (height + gutter) / 2) - gutter;
    const input = await sharp(join(covers, id + '.webp'))
      .resize(right - left, bottom - top, { fit: 'cover', position: 'centre' })
      .png().toBuffer();
    return { input, left, top };
  }));
  return sharp({ create: { width, height, channels: 3, background: paper } }).composite(panels);
}

const preview = await collectionSheet(1920, 720, 2);
await preview.webp({ quality: 90 }).toFile(join(root, 'docs/preview-hexaptych.webp'));
const social = await collectionSheet(1200, 630, 2);
await social.jpeg({ quality: 86, mozjpeg: true }).toFile(join(covers, 'collection-og.jpg'));

// The process tab illustrations can be refreshed independently of the collection sheets.
if (process.argv.includes('--process')) {
  const shots = ['02_intro_16x9', '09_wireframe_e', '07_gravity_fx', '04_rear_180'];
  for (const [index, file] of shots.entries()) {
    const capture = join(root, 'artifacts/qa/snowglobe', file + '.png');
    if (existsSync(capture)) {
      await sharp(capture).resize(720, 384, { fit: 'cover' }).webp({ quality: 77 })
        .toFile(join(covers, 'process-' + (index + 1) + '.webp'));
    }
  }
}
