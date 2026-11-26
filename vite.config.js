import { execSync } from 'node:child_process'
import { existsSync, readdirSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

const pkg = JSON.parse(readFileSync('package.json', 'utf8'))

// Short hash of the commit being built, shown next to the version so a report can be traced back to it.
function gitCommit() {
  try {
    return execSync('git rev-parse --short HEAD', { stdio: ['ignore', 'pipe', 'ignore'] }).toString().trim()
  } catch {
    return 'dev'
  }
}

// Emits privacy.txt from PRIVACY.md, so the app can show the privacy notice it ships with, offline too.
function privacyNotice() {
  return {
    name: 'gymbro-privacy',
    apply: 'build',
    generateBundle() {
      // Plain text for the in-app sheet: headings in capitals, no emphasis marks, links as their text.
      const text = readFileSync('PRIVACY.md', 'utf8')
        .replace(/^#+\s+(.*)$/gm, (_, h) => h.toUpperCase())
        .replace(/\*\*([^*]+)\*\*/g, '$1')
        .replace(/\*([^*]+)\*/g, '$1')
        .replace(/\[([^\]]+)\]\([^)]+\)/g, '$1')
      this.emitFile({ type: 'asset', fileName: 'privacy.txt', source: text })
    },
  }
}

// Emits third-party-licenses.txt with the license of every package that ends up in the bundle: the minifier
// drops their license comments, and MIT/Apache-2.0/OFL ask for the notice to travel with the copies.
function thirdPartyLicenses() {
  const packageDir = (id) => {
    const i = id.lastIndexOf('/node_modules/')
    if (i < 0) return null
    const parts = id.slice(i + '/node_modules/'.length).split('/')
    return id.slice(0, i) + '/node_modules/' + parts.slice(0, parts[0].startsWith('@') ? 2 : 1).join('/')
  }
  return {
    name: 'gymbro-licenses',
    apply: 'build',
    generateBundle(_, bundle) {
      const dirs = new Set()
      for (const chunk of Object.values(bundle)) {
        for (const id of chunk.moduleIds || Object.keys(chunk.modules || {})) {
          const dir = packageDir(id.replace(/\\/g, '/').replace(/^\0/, '').split('?')[0])
          if (dir && existsSync(join(dir, 'package.json'))) dirs.add(dir)
        }
      }
      const sections = [...dirs].map((dir) => {
        const meta = JSON.parse(readFileSync(join(dir, 'package.json'), 'utf8'))
        const file = readdirSync(dir).find((f) => /^(licen[cs]e|copying)(\.|$)/i.test(f))
        const text = file ? readFileSync(join(dir, file), 'utf8').trim() : '(nessun file di licenza nel pacchetto)'
        return { name: meta.name, body: `${meta.name} ${meta.version} — ${meta.license || 'licenza non dichiarata'}\n\n${text}` }
      }).sort((a, b) => a.name.localeCompare(b.name))
      const rule = '\n\n' + '-'.repeat(72) + '\n\n'
      const header = `PB Tracker by Mirko ${pkg.version}\n` +
        `Licenza: ${pkg.license} (testo completo nel file LICENSE del codice sorgente).\n` +
        'Codice sorgente: https://github.com/mirkodonnarumma-rs/pbtracker\n\n' +
        'Componenti di terze parti inclusi in questa build e relative licenze:'
      // The Android app also packs native libraries the bundle can't see (scripts/android-licenses.mjs).
      const native = existsSync('android/native-licenses.txt') ? [readFileSync('android/native-licenses.txt', 'utf8').trim()] : []
      const body = [...sections.map((s) => s.body), ...native].join(rule)
      this.emitFile({ type: 'asset', fileName: 'third-party-licenses.txt', source: header + rule + body + '\n' })
    },
  }
}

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
  define: {
    __APP_VERSION__: JSON.stringify(pkg.version),
    __APP_COMMIT__: JSON.stringify(gitCommit()),
  },
  // The text documents before serviceWorker, so they are precached too.
  plugins: [react(), thirdPartyLicenses(), privacyNotice(), serviceWorker()],
})
