// Regenerates android/native-licenses.txt: the licenses of the native libraries packed into the Android
// app (AndroidX, Kotlin, Cordova, Capacitor's runtime…), which the web bundle's notices can't see.
// vite.config.js appends the file to third-party-licenses.txt. Run after changing Android dependencies:
//   node scripts/android-licenses.mjs
// It reads the resolved release classpath from Gradle and each library's license from its POM (or its
// parent's) in the Gradle cache, so the dependencies must have been downloaded by a build first. Gradle
// may resolve a library through its .module metadata and never cache the POM: that one is fetched from
// the public repository (Google Maven for AndroidX, Maven Central otherwise).
import { execSync } from 'node:child_process';
import { existsSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { homedir } from 'node:os';
import { join } from 'node:path';

const root = new URL('..', import.meta.url).pathname;
const cache = join(process.env.GRADLE_USER_HOME || join(homedir(), '.gradle'), 'caches/modules-2/files-2.1');

// POMs that name no license. Checked by hand against the library's repository.
const OVERRIDES = {
  'io.ionic.libs:ionfilesystem-android': {
    license: 'MIT',
    text: `MIT License

Copyright (c) 2025 Ionic

Permission is hereby granted, free of charge, to any person obtaining a copy
of this software and associated documentation files (the "Software"), to deal
in the Software without restriction, including without limitation the rights
to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
copies of the Software, and to permit persons to whom the Software is
furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in all
copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE
SOFTWARE.`,
  },
};

const gradle = execSync('./gradlew -q :app:dependencies --configuration releaseRuntimeClasspath', { cwd: join(root, 'android') }).toString();
const coords = new Set();
for (const m of gradle.matchAll(/([\w.-]+):([\w.-]+):(\d[^\s()]*)(?: -> (\d[^\s()]*))?/g)) {
  coords.add(`${m[1]}:${m[2]}:${m[4] || m[3]}`);
}

async function pomOf(group, artifact, version) {
  const dir = join(cache, group, artifact, version);
  if (existsSync(dir)) {
    for (const hash of readdirSync(dir)) {
      const pom = readdirSync(join(dir, hash)).find((f) => f.endsWith('.pom'));
      if (pom) return readFileSync(join(dir, hash, pom), 'utf8');
    }
  }
  const repo = group.startsWith('androidx.') || group.startsWith('com.android') ? 'https://dl.google.com/dl/android/maven2' : 'https://repo.maven.apache.org/maven2';
  const res = await fetch(`${repo}/${group.replaceAll('.', '/')}/${artifact}/${version}/${artifact}-${version}.pom`);
  return res.ok ? res.text() : null;
}

async function licenseOf(group, artifact, version) {
  const pom = await pomOf(group, artifact, version);
  if (!pom) return null;
  const names = [...(pom.match(/<licenses>[\s\S]*?<\/licenses>/)?.[0] || '').matchAll(/<name>([^<]*)<\/name>/g)].map((m) => m[1].trim());
  if (names.length) return names.join(' / ');
  const parent = pom.match(/<parent>[\s\S]*?<groupId>([^<]+)<\/groupId>[\s\S]*?<artifactId>([^<]+)<\/artifactId>[\s\S]*?<version>([^<]+)<\/version>/);
  return parent ? await licenseOf(parent[1], parent[2], parent[3]) : null;
}

// The Apache-2.0 terms, from the copy SheetJS ships; its appendix carries SheetJS's own copyright, so it stops before.
function apacheTerms() {
  const text = readFileSync(join(root, 'node_modules/xlsx/LICENSE'), 'utf8');
  const end = text.indexOf('END OF TERMS AND CONDITIONS');
  if (!text.includes('Apache License') || end < 0) throw new Error('node_modules/xlsx/LICENSE is no longer the Apache-2.0 text.');
  return text.slice(0, end + 'END OF TERMS AND CONDITIONS'.length).trim();
}

const isApache = (name) => /apache/i.test(name || '');
const libraries = [];
for (const coord of [...coords].sort()) {
  const [group, artifact, version] = coord.split(':');
  const override = OVERRIDES[`${group}:${artifact}`];
  const license = override?.license || await licenseOf(group, artifact, version);
  if (!license) throw new Error(`No license found for ${coord}: add it to OVERRIDES after checking its repository.`);
  if (!override && !isApache(license)) throw new Error(`${coord} is licensed "${license}": add its text to OVERRIDES.`);
  libraries.push({ coord, license: isApache(license) ? 'Apache-2.0' : license, text: override?.text });
}

const capacitorAndroid = JSON.parse(readFileSync(join(root, 'node_modules/@capacitor/android/package.json'), 'utf8'));
const rule = '\n\n' + '-'.repeat(72) + '\n\n';
const out = [
  'Solo nell\'app Android: librerie native incluse nell\'APK e relative licenze.\n\n' +
    [`@capacitor/android ${capacitorAndroid.version} — MIT`, ...libraries.map((l) => `${l.coord} — ${l.license}`)].join('\n'),
  `@capacitor/android ${capacitorAndroid.version} — MIT\n\n` + readFileSync(join(root, 'node_modules/@capacitor/android/LICENSE'), 'utf8').trim(),
  ...libraries.filter((l) => l.text).map((l) => `${l.coord} — ${l.license}\n\n${l.text}`),
  'Testo della licenza Apache-2.0, che si applica alle librerie indicate come Apache-2.0:\n\n' +
    apacheTerms(),
];
writeFileSync(join(root, 'android/native-licenses.txt'), out.join(rule) + '\n');
console.log(`android/native-licenses.txt: ${libraries.length + 1} libraries`);
