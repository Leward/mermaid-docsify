import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { JSDOM } from 'jsdom';

// Import the plugin source as an ES module via a data: URL (no vm, no
// source rewriting). It reads bare globals, pointed at each test's jsdom
// window below. Top-level tests run sequentially, so this is safe.
const { default: plugin } = await import('data:text/javascript;base64,' +
  Buffer.from(readFileSync(new URL('../src/plugin.js', import.meta.url))).toString('base64'));

function makeEnv({ v9 = false } = {}) {
  const dom = new JSDOM('<!DOCTYPE html><html><body></body></html>', { url: 'http://localhost' });
  const { window } = dom;
  const { document } = window;
  const mermaid = {
    runs: 0, inits: 0, lastRunConf: null, lastInitSelector: null,
    run(conf) { this.runs++; this.lastRunConf = conf; this.render(); return Promise.resolve(); },
    init(unused, selector) { this.inits++; this.lastInitSelector = selector; this.render(); },
    render() { // simulate mermaid replacing the source with an SVG
      document.querySelectorAll('.mermaid').forEach((el) => {
        if (!el.dataset.processed) el.textContent = `SVG${el.textContent}`, el.dataset.processed = '1';
      });
    },
  };
  if (v9) delete mermaid.run;
  Object.assign(globalThis, { window, document, mermaid });
  const hooks = {};
  const start = (conf) => {
    plugin(conf)({ afterEach: (cb) => { hooks.afterEach = cb; }, doneEach: (cb) => { hooks.doneEach = cb; } });
    return hooks;
  };
  return { document, mermaid, start };
}

test('converts mermaid blocks and renders via run() (v10)', async () => {
  const env = makeEnv();
  const hooks = env.start({ querySelector: '.mermaid' });
  let out;
  hooks.afterEach('<pre data-lang="mermaid">graph LR\n A --- B</pre>', (h) => { out = h; });
  assert.ok(out.includes('<div class="mermaid">graph LR\n A --- B</div>'), 'block converted to a div');

  env.document.body.innerHTML = out; // simulate docsify inserting the page
  hooks.doneEach();
  assert.equal(env.mermaid.runs, 1);
  assert.match(env.document.querySelector('.mermaid').textContent, /^SVGgraph LR/);
});

test('mermaid v9 fallback uses init() with the configured selector', async () => {
  const env = makeEnv({ v9: true });
  const hooks = env.start({ querySelector: '#diagrams' });
  let out;
  hooks.afterEach('<pre data-lang="mermaid">graph LR\n A --- B</pre>', (h) => { out = h; });
  env.document.body.innerHTML = out;
  hooks.doneEach();
  assert.equal(env.mermaid.inits, 1);
  assert.equal(env.mermaid.lastInitSelector, '#diagrams');
});
