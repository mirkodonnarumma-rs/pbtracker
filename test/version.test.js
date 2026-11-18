import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';

const pkg = JSON.parse(readFileSync(new URL('../package.json', import.meta.url), 'utf8'));
const plistValue = (key) => readFileSync(new URL('../ios/Info.plist', import.meta.url), 'utf8')
  .match(new RegExp(`<key>${key}</key>\\s*<string>([^<]*)</string>`))?.[1];

test('package.json carries a release or release-candidate version', () => {
  assert.match(pkg.version, /^\d+\.\d+\.\d+(-rc\.\d+)?$/);
});

test('the iOS version matches package.json (Apple takes no -rc suffix)', () => {
  assert.equal(plistValue('CFBundleShortVersionString'), pkg.version.replace(/-rc\.\d+$/, ''));
  assert.match(plistValue('CFBundleVersion') || '', /^\d+$/);
});

test('the changelog has a section for the current version', () => {
  const changelog = readFileSync(new URL('../CHANGELOG.md', import.meta.url), 'utf8');
  assert.ok(changelog.includes(`## [${pkg.version}]`), `CHANGELOG.md needs a "## [${pkg.version}]" section`);
});
