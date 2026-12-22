// Stamp sw.js CACHE_VERSION from a content hash of the app shell files.
// Run after changing any app file:  node scripts/stamp-sw.mjs
// A changed hash makes the browser install a fresh cache, so updates
// can never be stuck behind a stale app shell.
import { createHash } from 'node:crypto';
import { readFileSync, writeFileSync } from 'node:fs';

// Keep this list in sync with APP_SHELL in sw.js.
const files = [
  'index.html',
  'privacy.html',
  'styles.css',
  'core.js',
  'app.js',
  'manifest.webmanifest',
  'assets/icons/icon-192.png',
  'assets/icons/icon-512.png',
  'assets/icons/icon-maskable-512.png',
  'assets/icons/apple-touch-icon.png'
];

const hash = createHash('sha256');
for (const file of files) {
  hash.update(file);
  hash.update(readFileSync(new URL('../' + file, import.meta.url)));
}
const version = 'voidspace-' + hash.digest('hex').slice(0, 12);

const swPath = new URL('../sw.js', import.meta.url);
const before = readFileSync(swPath, 'utf8');
const after = before.replace(/var CACHE_VERSION = '[^']*';/, `var CACHE_VERSION = '${version}';`);
if (after === before && !before.includes(`'${version}'`)) {
  console.error('CACHE_VERSION line not found in sw.js');
  process.exit(1);
}
writeFileSync(swPath, after);
console.log('sw.js CACHE_VERSION =', version);
