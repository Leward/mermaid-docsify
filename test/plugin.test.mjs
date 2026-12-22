import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { JSDOM } from 'jsdom';

// Import the plugin source as an ES module via a data: URL (no vm, no
// source rewriting). It reads bare globals, pointed at each test's jsdom
// window below. Top-level tests run sequentially, so this is safe.
const { default: plugin } = await import('data:text/javascript;base64,' +
  Buffer.from(readFileSync(new URL('../src/plugin.js', import.meta.url))).toString('base64'));

function makeEnv({ mediaDark = false, v9 = false } = {}) {
  const dom = new JSDOM('<!DOCTYPE html><html><body></body></html>', { url: 'http://localhost' });
  const { window } = dom;
  const { document } = window;
  const mq = { matches: mediaDark, listeners: [], // jsdom has no matchMedia
    addEventListener(t, cb) { this.listeners.push(cb); },
    set(v) { this.matches = v; this.listeners.forEach((cb) => cb({ matches: v })); } };
  window.matchMedia = () => mq;
  const mermaid = {
    themes: [], runs: 0, inits: 0,
    config: { theme: 'default', securityLevel: 'loose', themeVariables: { background: 'white', primaryColor: '#ECECFF' } },
    initialize(cfg) { // derive themeVariables like real mermaid: theme defaults under user vars
      if (cfg.startOnLoad === false) this.themes.push(cfg.theme); // the plugin's probe reset omits this
      const derived = (cfg.theme || this.config.theme) === 'dark'
        ? { background: '#333', primaryColor: '#333' } : { background: 'white', primaryColor: '#ECECFF' };
      this.config = { ...this.config, ...cfg, themeVariables: { ...derived, ...(cfg.themeVariables || {}) } };
    },
    getConfig() { return { ...this.config, themeVariables: { ...this.config.themeVariables } }; },
    getSiteConfig() { return { ...this.config, themeVariables: { ...this.config.themeVariables } }; },
    run() { this.runs++; this.render(); return Promise.resolve(); },
    init() { this.inits++; this.render(); },
    render() { // simulate mermaid replacing the source with an SVG
      document.querySelectorAll('.mermaid').forEach((el) => {
        if (!el.dataset.processed) el.textContent = `SVG[${this.config.theme}]${el.textContent}`, el.dataset.processed = '1';
      });
    },
  };
  // Real mermaid (v10 ESM and v9) exposes config accessors only on mermaidAPI.
  const { initialize, getConfig, getSiteConfig } = mermaid;
  mermaid.mermaidAPI = {
    initialize: (cfg) => initialize.call(mermaid, cfg),
    getConfig: () => getConfig.call(mermaid),
    getSiteConfig: () => getSiteConfig.call(mermaid),
  };
  delete mermaid.getConfig; delete mermaid.getSiteConfig;
  if (v9) delete mermaid.run;
  Object.assign(globalThis, { window, document, mermaid, MutationObserver: window.MutationObserver });
  const hooks = {};
  const start = (conf) => {
    plugin(conf)({ afterEach: (cb) => { hooks.afterEach = cb; }, doneEach: (cb) => { hooks.doneEach = cb; } });
    return hooks;
  };
  const diagram = () => (document.body.innerHTML = '<div class="mermaid">graph LR\n A --- B</div>', document.querySelector('.mermaid'));
  return { window, document, mermaid, mq, start, diagram };
}

const tick = async () => { for (let i = 0; i < 3; i++) await new Promise((r) => setTimeout(r, 5)); };
const storedMode = (env, mode) => { // what docsify-darklight-theme does on toggle
  env.window.localStorage.setItem('DARK_LIGHT_THEME', mode);
  env.document.documentElement.setAttribute('style', `color-scheme: ${mode}`);
};

test('user detectDark + custom themes, re-renders on toggle', async () => {
  const env = makeEnv();
  const hooks = env.start({
    themes: { light: 'base', dark: 'dark' },
    detectDark: () => env.window.localStorage.getItem('DARK_LIGHT_THEME') === 'dark',
  });
  storedMode(env, 'dark');
  const el = env.diagram();
  let out;
  hooks.afterEach('<pre data-lang="mermaid">graph LR\n A --- B</pre>', (h) => { out = h; });
  assert.ok(out.includes('data-mermaid-source'), 'afterEach stashes the source');

  hooks.doneEach();
  await tick();
  assert.deepEqual(env.mermaid.themes, ['dark']);
  assert.equal(env.mermaid.config.securityLevel, 'loose', 'initialize options preserved');
  assert.match(el.textContent, /^SVG\[dark\]/);

  storedMode(env, 'light');
  await tick();
  assert.match(el.textContent, /^SVG\[base\]/);
});

test('follows the OS colour scheme', async () => {
  const env = makeEnv({ mediaDark: true });
  const el = env.diagram();
  env.start({}).doneEach();
  await tick();
  assert.match(el.textContent, /^SVG\[dark\]/);

  env.mq.set(false);
  await tick();
  assert.match(el.textContent, /^SVG\[default\]/);
});

test('themes:false opts out', async () => {
  const env = makeEnv();
  const el = env.diagram();
  env.start({ themes: false }).doneEach();
  await tick();
  assert.deepEqual(env.mermaid.themes, [], 'never re-initializes');
  assert.match(el.textContent, /^SVG\[default\]/);

  storedMode(env, 'light');
  await tick();
  assert.equal(env.mermaid.runs, 1, 'no watchers, no re-render');
});

test('mermaid-theme-changed event prompts a re-check', async () => {
  let dark = false;
  const env = makeEnv();
  const el = env.diagram();
  env.start({ detectDark: () => dark }).doneEach();
  await tick();
  assert.match(el.textContent, /^SVG\[default\]/);

  dark = true;
  env.document.dispatchEvent(new env.window.CustomEvent('mermaid-theme-changed'));
  await tick();
  assert.match(el.textContent, /^SVG\[dark\]/);
});

test('throwing detectDark falls back to the OS scheme', async () => {
  const env = makeEnv({ mediaDark: true });
  const el = env.diagram();
  env.start({ detectDark: () => { throw new Error('storage blocked'); } }).doneEach();
  await tick();
  assert.match(el.textContent, /^SVG\[dark\]/);
});

test('user themeVariables survive a theme switch', async () => {
  const env = makeEnv();
  const el = env.diagram();
  // Simulate a prior user initialize({ themeVariables: { primaryColor: 'red' } }).
  env.mermaid.config.themeVariables = { background: 'white', primaryColor: 'red' };
  env.start({}).doneEach();
  await tick();
  assert.match(el.textContent, /^SVG\[default\]/);

  env.mq.set(true);
  await tick();
  assert.match(el.textContent, /^SVG\[dark\]/);
  assert.equal(env.mermaid.config.themeVariables.primaryColor, 'red', 'user variable preserved');
  assert.equal(env.mermaid.config.themeVariables.background, '#333', 'dark values re-derived, not stale light');
  assert.equal(env.mermaid.config.securityLevel, 'loose', 'initialize options preserved');
});

test('mermaid v9 fallback uses init()', async () => {
  const env = makeEnv({ v9: true });
  const el = env.diagram();
  env.start({}).doneEach();
  await tick();
  assert.equal(env.mermaid.inits, 1);
  assert.match(el.textContent, /^SVG\[default\]/);
});
