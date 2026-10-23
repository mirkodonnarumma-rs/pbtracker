import { readdirSync } from 'node:fs'
import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

// Emits dist/sw.js with every built file precached, so the installed PWA works offline.
// The cache name embeds a hash of the file list: each deploy with new assets gets a fresh cache.
function serviceWorker() {
  return {
    name: 'gymbro-sw',
    apply: 'build',
    generateBundle(_, bundle) {
      const files = [...Object.keys(bundle), ...readdirSync('public')].filter((f) => !f.endsWith('.map') && f !== 'index.html')
      const urls = ['./', ...files.map((f) => './' + f)]
      let hash = 0
      for (const ch of urls.join()) hash = (hash * 31 + ch.charCodeAt(0)) | 0
      const cache = `gymbro-${(hash >>> 0).toString(36)}`
      this.emitFile({
        type: 'asset',
        fileName: 'sw.js',
        source: `const CACHE = ${JSON.stringify(cache)};
const PRECACHE = ${JSON.stringify(urls)};

self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(CACHE).then((c) => c.addAll(PRECACHE)).then(() => self.skipWaiting()));
});

self.addEventListener('activate', (e) => {
  e.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k))))
      .then(() => self.clients.claim()),
  );
});

// Pages: network first, so a new deploy shows up on the next online launch.
// Everything else (hashed assets, Google Fonts): cache first, filled on first use.
self.addEventListener('fetch', (e) => {
  const req = e.request;
  if (req.method !== 'GET') return;
  if (req.mode === 'navigate') {
    e.respondWith(
      fetch(req)
        .then((res) => { const copy = res.clone(); caches.open(CACHE).then((c) => c.put('./', copy)); return res; })
        .catch(() => caches.match('./')),
    );
    return;
  }
  e.respondWith(
    caches.match(req).then((hit) => hit || fetch(req).then((res) => {
      if (res.ok || res.type === 'opaque') { const copy = res.clone(); caches.open(CACHE).then((c) => c.put(req, copy)); }
      return res;
    })),
  );
});
`,
      })
    },
  }
}

// https://vite.dev/config/
export default defineConfig({
  // Relative paths: the same build runs from the GitLab Pages subpath, Capacitor and the iOS shell.
  base: './',
  plugins: [react(), serviceWorker()],
})
