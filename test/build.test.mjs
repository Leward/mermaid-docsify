// Build-contract test: pins what `npm run build` must produce,
// regardless of which bundler produces it. example/index.html loads
// dist/docsify-mermaid.js via the example/dist symlink, and that
// bundle must register exactly one docsify plugin on
// window.$docsify.plugins.
//
// Run `npm run build` before `npm test` (CI does, in that order).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import vm from 'node:vm';

const bundlePath = new URL('../dist/docsify-mermaid.js', import.meta.url);

test('build output exists at dist/docsify-mermaid.js', () => {
  assert.ok(
    existsSync(bundlePath),
    'dist/docsify-mermaid.js missing -- run `npm run build` first',
  );
});

test('bundle registers one plugin that installs afterEach/doneEach hooks', () => {
  const code = readFileSync(bundlePath, 'utf8');
  const sandbox = { window: {}, console };
  vm.runInNewContext(code, sandbox);

  const plugins = sandbox.window.$docsify?.plugins;
  assert.ok(Array.isArray(plugins), 'window.$docsify.plugins should be an array');
  assert.equal(plugins.length, 1, 'expected exactly one registered plugin');
  assert.equal(typeof plugins[0], 'function', 'registered plugin should be a function');

  const registered = [];
  plugins[0]({
    afterEach: (cb) => registered.push(['afterEach', typeof cb]),
    doneEach: (cb) => registered.push(['doneEach', typeof cb]),
  });
  assert.deepEqual(registered, [
    ['afterEach', 'function'],
    ['doneEach', 'function'],
  ]);
});
