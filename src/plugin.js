// Render ```mermaid blocks with mermaid.js. See the README for
// the `mermaidConfig` options.

/**
 * Normalizes the mermaid config: defaults the selector used by
 * the mermaid v9 fallback.
 * @param {object} [conf] User mermaid config.
 * @returns {object} Normalized config with selector and runConf.
 */
const normalizeConfig = (conf) => {
  const user = conf || {};
  return {
    selector: user.querySelector || '.mermaid',
    runConf: user,
  };
};

/**
 * Renders all diagrams with mermaid.run() (v10+) or mermaid.init()
 * (v9).
 * @param {object} runConf Config passed to mermaid.run().
 * @param {string} selector Selector for diagram elements (v9).
 */
const runDiagrams = (runConf, selector) => {
  if (typeof mermaid.run === 'function') {
    // mermaid.run() is the v10+ API (requires ESM import)
    mermaid.run(runConf);
  } else {
    // mermaid.init() is the v9 API (works with regular <script> tags)
    mermaid.init(undefined, selector);
  }
};

/**
 * Replaces ```mermaid code blocks in rendered HTML with mermaid
 * divs.
 * @param {string} html Rendered page HTML.
 * @returns {string} HTML with mermaid blocks converted.
 */
const convertMermaidBlocks = (html) => {
  // We load the HTML inside a DOM node to allow for manipulation
  const div = document.createElement('div');
  div.innerHTML = html;
  div.querySelectorAll('pre[data-lang=mermaid]').forEach((element) => {
    const replacement = document.createElement('div');
    replacement.textContent = element.textContent;
    replacement.classList.add('mermaid');
    element.parentNode.replaceChild(replacement, element);
  });
  return div.innerHTML;
};

/**
 * Docsify plugin: renders mermaid diagrams on each page. Pass
 * mermaid config via `mermaidConfig` in `$docsify`.
 * @param {object} [conf] Mermaid config.
 * @returns {function} The docsify hook installer.
 */
const plugin = (conf) => {
  const config = normalizeConfig(conf);

  /**
   * Converts mermaid code blocks in each rendered page to divs.
   * @param {string} html Rendered page HTML.
   * @param {function} next Continuation with the converted HTML.
   */
  const handleAfterEach = (html, next) => {
    next(convertMermaidBlocks(html));
  };

  /**
   * Renders the page's diagrams.
   */
  const handleDoneEach = () => {
    runDiagrams(config.runConf, config.selector);
  };

  /**
   * Registers the plugin's docsify hooks.
   * @param {object} hook Docsify hook object.
   */
  const install = (hook) => {
    hook.afterEach(handleAfterEach);
    hook.doneEach(handleDoneEach);
  };

  return install;
};

export default plugin;
