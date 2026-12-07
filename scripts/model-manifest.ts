import { existsSync, readFileSync, readdirSync, renameSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { assetPath, scenes } from '../src/config/scenes.config.ts';

// Only registered, local gift filenames enter the client manifest. Reading the directory
// never imports or transfers a model. Prefer a GLB when both upgrade formats exist.
export function refreshModelManifest(directory: string) {
  const entries: Record<string, Record<string, string>> = {};
  for (const scene of Object.values(scenes)) {
    const folder = join(directory, scene.id);
    const files = new Set(existsSync(folder)
      ? readdirSync(folder, { withFileTypes: true }).filter(file => file.isFile()).map(file => file.name)
      : []);
    const slots: Record<string, string> = {};
    for (const gift of scene.gifts) {
      const file = [gift.id + '.glb', gift.id + '.spz'].find(name => files.has(name));
      if (file) slots[gift.id] = assetPath('/models/' + scene.id + '/' + file);
    }
    entries[scene.id] = slots;
  }
  const path = join(directory, 'manifest.json');
  const content = JSON.stringify({ version: 1, scenes: entries }, null, 2) + '\n';
  if (existsSync(path) && readFileSync(path, 'utf8') === content) return;
  const temporary = path + '.' + process.pid + '.tmp';
  writeFileSync(temporary, content);
  renameSync(temporary, path);
}
