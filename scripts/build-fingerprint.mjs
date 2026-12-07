import { createHash } from 'node:crypto';
import { readdir, readFile } from 'node:fs/promises';
import path from 'node:path';

// Include paths as well as content, so renames and added static assets change the release identity.
export async function buildFingerprint(directory, visitFile) {
  const entries = await readdir(directory, { recursive: true, withFileTypes: true });
  const paths = entries.filter(entry => entry.isFile())
    .map(entry => path.relative(directory, path.join(entry.parentPath, entry.name)).split(path.sep).join('/'))
    .sort();
  const hash = createHash('sha256');
  for (const file of paths) {
    const bytes = await readFile(path.join(directory, file));
    hash.update(file).update('\0').update(createHash('sha256').update(bytes).digest());
    visitFile?.(file, bytes);
  }
  return hash.digest('hex');
}
