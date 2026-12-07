import { cp, mkdir, rm } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';

// Rebuild only the generated dist directory; source files are never changed.
const root = dirname(dirname(fileURLToPath(import.meta.url)));
const out = join(root, 'dist');
await rm(out, { recursive: true, force: true });
await mkdir(out, { recursive: true });
for (const entry of ['index.html', 'style.css', 'app.js', 'common.js', 'games']) {
  await cp(join(root, entry), join(out, entry), { recursive: true });
}
console.log('Static production build created in dist/');
