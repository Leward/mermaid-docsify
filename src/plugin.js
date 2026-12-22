// Render ```mermaid blocks with mermaid.js, following the site's
// light/dark mode. See the plugin() JSDoc below and the README
// for the `themes` / `detectDark` configuration options.

const SOURCE_ATTR = 'data-mermaid-source';
const DEFAULT_THEMES = { light: 'default', dark: 'dark' };

/**
 * Normalizes the user config: defaults the selector and themes,
 * and strips plugin-only keys (themes, detectDark) out of the
 * config object handed to mermaid.run().
 * @param {object} [conf] User plugin config.
 * @returns {object} Normalized config with selector, themes
 *   (null when disabled), detectDark, and runConf.
 */
const normalizeConfig = (conf) => {
  const user = conf || {};
  const selector = user.querySelector || '.mermaid';
  const themes = user.themes === false ? null : {
    light: (user.themes && user.themes.light) || DEFAULT_THEMES.light,
    dark: (user.themes && user.themes.dark) || DEFAULT_THEMES.dark,
  };
  const runConf = Object.assign({}, user);
  delete runConf.themes;
  delete runConf.detectDark;
  runConf.querySelector = selector;
  return { selector: selector, themes: themes, detectDark: user.detectDark, runConf: runConf };
};

/**
 * Reports whether the site is currently in dark mode: the user's
 * detectDark check wins, otherwise the OS preference decides.
 * A throwing detectDark falls through to the OS preference.
 * @param {*} detectDark User-supplied dark check, if any.
 * @returns {boolean} True when dark mode is active.
 */
const detectIsDark = (detectDark) => {
  if (typeof detectDark === 'function') {
    try { return !!detectDark(); } catch (e) { /* fall through to the OS */ }
  }
  return !!(window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches);
};

/**
 * Returns the mermaid API object holding the config accessors:
 * the ESM build exposes them on mermaidAPI, not on the global.
 * @returns {object|null} The API object, or null if mermaid is absent.
 */
const mermaidApi = () => {
  if (typeof mermaid === 'undefined') return null;
  return mermaid.mermaidAPI || mermaid;
};

/**
 * Reads mermaid's current site config, preferring getSiteConfig()
 * and falling back to getConfig().
 * @param {object} api Mermaid API object (see mermaidApi()).
 * @returns {object} The site config, or {} if unavailable.
 */
const siteConfig = (api) => {
  try {
    if (typeof api.getSiteConfig === 'function') return api.getSiteConfig();
    if (typeof api.getConfig === 'function') return api.getConfig();
  } catch (e) { /* use empty config */ }
  return {};
};

/**
 * Returns the entries of `merged` whose values differ from
 * `derived` — i.e. the user's customizations over the defaults.
 * @param {object} merged Merged theme variables.
 * @param {object} derived Theme-derived default variables.
 * @returns {object} Only the differing entries.
 */
const diffThemeVariables = (merged, derived) => {
  const diff = {};
  Object.keys(merged).forEach((k) => { if (merged[k] !== derived[k]) diff[k] = merged[k]; });
  return diff;
};

/**
 * Captures the user's custom themeVariables by resetting mermaid
 * to the current theme's pure derived values and diffing against
 * the merged ones. The caller re-initializes from its saved
 * config, which restores everything this probe reset.
 * @param {object} api Mermaid API object.
 * @param {object} base Site config before any theme switch.
 * @param {string} fallbackTheme Theme used when base has none.
 * @returns {object|false} The user's variables, or false if none.
 */
const captureUserThemeVars = (api, base, fallbackTheme) => {
  if (!base || !base.themeVariables || typeof api.getSiteConfig !== 'function') return false;
  try { api.initialize({ theme: base.theme || fallbackTheme }); } catch (e) { return false; }
  const derived = siteConfig(api).themeVariables || {};
  const diff = diffThemeVariables(base.themeVariables, derived);
  return Object.keys(diff).length ? diff : false;
};

/**
 * Creates a theme applier for the given light/dark themes. The
 * user's themeVariables are captured once, before the first
 * switch, and reapplied after every switch so mermaid re-derives
 * the rest per theme.
 * @param {object} themes Light/dark theme names.
 * @returns {function} applyTheme(dark), switching mermaid's theme.
 */
const createThemeApplier = (themes) => {
  let userThemeVars = null; // null = not captured yet

  /**
   * Switches mermaid to the light or dark theme, reapplying the
   * user's captured themeVariables. No-op if already on it.
   * @param {boolean} dark True for the dark theme.
   */
  const applyTheme = (dark) => {
    if (typeof mermaid === 'undefined') return;
    const api = mermaidApi();
    if (!api || typeof api.initialize !== 'function') return;
    const theme = dark ? themes.dark : themes.light;
    const base = siteConfig(api);
    if (base.theme === theme) return;
    if (userThemeVars === null) userThemeVars = captureUserThemeVars(api, base, themes.light);
    const cfg = Object.assign({}, base, { theme: theme, startOnLoad: false });
    delete cfg.themeVariables; // derived from the old theme; let mermaid re-derive it
    if (userThemeVars) cfg.themeVariables = userThemeVars;
    api.initialize(cfg);
  };

  return applyTheme;
};

/**
 * Restores diagram elements to their stashed source text (undoing
 * the previous render) and stashes the source of elements that
 * have not been through afterEach yet.
 * @param {string} selector Selector for diagram elements.
 */
const restoreDiagramSources = (selector) => {
  document.querySelectorAll(selector).forEach((el) => {
    const source = el.getAttribute(SOURCE_ATTR);
    if (source !== null) {
      el.textContent = source;
      el.removeAttribute('data-processed');
    } else if (!el.hasAttribute('data-processed')) {
      el.setAttribute(SOURCE_ATTR, el.textContent);
    }
  });
};

/**
 * Renders all diagrams with mermaid.run() (v10+) or mermaid.init()
 * (v9), logging any failure instead of throwing.
 * @param {object} runConf Config passed to mermaid.run().
 * @param {string} selector Selector for diagram elements.
 */
const runDiagrams = (runConf, selector) => {
  if (typeof mermaid === 'undefined') return;
  let result = null;
  if (typeof mermaid.run === 'function') {
    result = mermaid.run(runConf); // mermaid v10+
  } else {
    mermaid.init(undefined, selector); // mermaid v9
  }
  if (result && typeof result.catch === 'function') {
    result.catch((e) => console.error('docsify-mermaid: failed to render diagrams', e));
  }
};

/**
 * Replaces ```mermaid code blocks in rendered HTML with mermaid
 * divs, stashing their source when theme switching is enabled.
 * @param {string} html Rendered page HTML.
 * @param {boolean} stashSource Whether to stash sources for re-renders.
 * @returns {string} HTML with mermaid blocks converted.
 */
const convertMermaidBlocks = (html, stashSource) => {
  const div = document.createElement('div');
  div.innerHTML = html;
  div.querySelectorAll('pre[data-lang=mermaid]').forEach((element) => {
    const replacement = document.createElement('div');
    replacement.textContent = element.textContent;
    replacement.classList.add('mermaid');
    if (stashSource) replacement.setAttribute(SOURCE_ATTR, element.textContent);
    element.parentNode.replaceChild(replacement, element);
  });
  return div.innerHTML;
};

/**
 * Creates a watcher that invokes onToggle when the dark-mode
 * signal may have changed: OS preference changes, <html>/<body>
 * attribute mutations, storage events, and the manual
 * 'mermaid-theme-changed' event.
 * @param {function} onToggle Called when a re-check is warranted.
 * @returns {function} startWatching(), a no-op after its first call.
 */
const createThemeWatcher = (onToggle) => {
  let watching = false;

  /**
   * Installs the change listeners. Safe to call repeatedly;
   * only the first call has an effect.
   */
  const startWatching = () => {
    if (watching) return;
    watching = true;
    const mq = window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)');
    if (mq) {
      if (typeof mq.addEventListener === 'function') mq.addEventListener('change', onToggle);
      else if (typeof mq.addListener === 'function') mq.addListener(onToggle);
    }
    if (typeof MutationObserver !== 'undefined') {
      const observer = new MutationObserver(onToggle);
      const opts = { attributes: true, attributeFilter: ['class', 'style', 'data-theme', 'data-color-scheme'] };
      if (document.documentElement) observer.observe(document.documentElement, opts);
      if (document.body) observer.observe(document.body, opts);
    }
    window.addEventListener('storage', onToggle);
    document.addEventListener('mermaid-theme-changed', onToggle);
  };

  return startWatching;
};

/**
 * Docsify plugin: renders mermaid diagrams in the site's current
 * light/dark theme. Config: `themes: { light, dark }` (default;
 * false opts out) and `detectDark: () => boolean` (how your site
 * knows it's dark; without it the OS preference decides). For
 * non-OS signal changes, dispatch
 * `document.dispatchEvent(new CustomEvent('mermaid-theme-changed'))`
 * after your switcher changes state.
 * @param {object} [conf] Plugin config (see above).
 * @returns {function} The docsify hook installer.
 */
const plugin = (conf) => {
  const config = normalizeConfig(conf);
  const applyTheme = config.themes ? createThemeApplier(config.themes) : null;
  let wasDark = null; // mode used for the last render

  /**
   * Applies the current theme, restores diagram sources, and
   * re-renders all diagrams.
   */
  const render = () => {
    if (typeof mermaid === 'undefined') return;
    if (config.themes) {
      wasDark = detectIsDark(config.detectDark);
      applyTheme(wasDark);
      restoreDiagramSources(config.selector);
    }
    runDiagrams(config.runConf, config.selector);
  };

  /**
   * Re-renders only when the detected mode actually changed.
   */
  const onToggle = () => {
    if (detectIsDark(config.detectDark) !== wasDark) render();
  };

  const startWatching = createThemeWatcher(onToggle);

  /**
   * Converts mermaid code blocks in each rendered page to divs.
   * @param {string} html Rendered page HTML.
   * @param {function} next Continuation with the converted HTML.
   */
  const handleAfterEach = (html, next) => {
    next(convertMermaidBlocks(html, !!config.themes));
  };

  /**
   * Starts theme watching (once) and renders the page's diagrams.
   */
  const handleDoneEach = () => {
    if (config.themes) startWatching();
    render();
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
