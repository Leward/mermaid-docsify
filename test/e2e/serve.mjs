// Static server for the e2e smoke test. Serves example/, but:
// - /dist/docsify-mermaid.js is generated from src/ on the fly (the
//   npm build is not needed to test the plugin in a real browser)
// - CDN assets (docsify, mermaid, themes) are downloaded once into
//   ./vendor (gitignored) and served locally from then on
import { createServer } from 'node:http';
import { readFileSync, writeFileSync, existsSync, mkdirSync } from 'node:fs';
import { join, dirname, resolve, sep } from 'node:path';
import { fileURLToPath } from 'node:url';

const here = dirname(fileURLToPath(import.meta.url));
const exampleDir = resolve(here, '../../example');
const srcDir = resolve(here, '../../src');
const vendorDir = join(here, 'vendor');
const port = process.env.PORT || 3000;

// Vendor filenames carry the major version on purpose: ensureAssets()
// reuses any file that already exists, so an unversioned name would
// keep serving the previously downloaded major after a pin bump.
const ASSETS = {
  'docsify5.min.js': 'https://unpkg.com/docsify@5/dist/docsify.min.js',
  'vue5.css': 'https://unpkg.com/docsify@5/dist/themes/addons/vue.min.css',
  'mermaid12.esm.min.mjs': 'https://cdn.jsdelivr.net/npm/mermaid@12/dist/mermaid.esm.min.mjs',
  'darklight.css': 'https://unpkg.com/docsify-darklight-theme@latest/dist/style.min.css',
  'darklight.js': 'https://unpkg.com/docsify-darklight-theme@latest/dist/index.min.js',
};

async function ensureAssets() {
  mkdirSync(vendorDir, { recursive: true });
  for (const [name, url] of Object.entries(ASSETS)) {
    const file = join(vendorDir, name);
    if (existsSync(file)) continue;
    const res = await fetch(url);
    if (!res.ok) throw new Error(`download ${url}: ${res.status}`);
    writeFileSync(file, Buffer.from(await res.arrayBuffer()));
  }
}

function bundle() {
  const pluginSrc = readFileSync(join(srcDir, 'plugin.js'), 'utf8')
    .replace('export default plugin;', '');
  const register = `
;(function () {
  if (!window.$docsify) window.$docsify = {};
  var props = window.$docsify.mermaidConfig || { querySelector: ".mermaid" };
  window.$docsify.plugins = (window.$docsify.plugins || []).concat(plugin(props));
})();
`;
  return pluginSrc + register;
}

const MIME = { '.html': 'text/html', '.md': 'text/markdown', '.js': 'text/javascript', '.mjs': 'text/javascript', '.css': 'text/css' };
const typeOf = (p) => MIME[p.slice(p.lastIndexOf('.'))] || 'application/octet-stream';

await ensureAssets();

createServer(async (req, res) => {
  const path = req.url.split('?')[0];
  const send = (code, body, type) => { res.writeHead(code, { 'Content-Type': type }); res.end(body); };

  if (path === '/dist/docsify-mermaid.js') return send(200, bundle(), 'text/javascript');
  if (path.startsWith('/vendor/')) {
    const name = path.slice('/vendor/'.length);
    // Mermaid's ESM entry imports chunks from ./chunks/... subpaths
    // (mermaid 12; v10 used sibling files), so nested names are allowed;
    // traversal is still rejected.
    if (!name || name.includes('\\') || name.split('/').includes('..')) return send(404, 'not found', 'text/plain');
    const file = join(vendorDir, name);
    if (!file.startsWith(vendorDir + sep)) return send(404, 'not found', 'text/plain');
    if (!existsSync(file)) {
      // Fetch-and-cache any missing chunk on demand from the CDN.
      const cdnPath = name.split('/').map(encodeURIComponent).join('/');
      const res2 = await fetch(`https://cdn.jsdelivr.net/npm/mermaid@12/dist/${cdnPath}`);
      if (!res2.ok) return send(404, 'not found', 'text/plain');
      mkdirSync(dirname(file), { recursive: true });
      writeFileSync(file, Buffer.from(await res2.arrayBuffer()));
    }
    return send(200, readFileSync(file), typeOf(file));
  }
  if (path === '/' || path === '/index.html') {
    let html = readFileSync(join(exampleDir, 'index.html'), 'utf8');
    html = html
      .replaceAll('//unpkg.com/docsify@5/dist/themes/addons/vue.min.css', '/vendor/vue5.css')
      .replaceAll('//unpkg.com/docsify-darklight-theme@latest/dist/style.min.css', '/vendor/darklight.css')
      .replaceAll('//unpkg.com/docsify-darklight-theme@latest/dist/index.min.js', '/vendor/darklight.js')
      .replaceAll('//unpkg.com/docsify@5/dist/docsify.min.js', '/vendor/docsify5.min.js')
      .replaceAll(ASSETS['mermaid12.esm.min.mjs'], '/vendor/mermaid12.esm.min.mjs');
    return send(200, html, 'text/html');
  }
  const file = join(exampleDir, path);
  return (file === exampleDir || file.startsWith(exampleDir + sep)) && existsSync(file)
    ? send(200, readFileSync(file), typeOf(file))
    : send(404, 'not found', 'text/plain');
}).listen(port, '127.0.0.1', () => console.log(`e2e server on :${port}`));
