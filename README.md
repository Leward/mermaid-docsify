[![npm version](https://badge.fury.io/js/docsify-mermaid.svg)](https://www.npmjs.com/package/docsify-mermaid)

# docsify-mermaid

Render mermaid diagrams in docsify. Mermaid v9 and v10+.

## Install

Mermaid v10+ (ESM):

```html
<script type="module">
  import mermaid from "https://cdn.jsdelivr.net/npm/mermaid@10/dist/mermaid.esm.min.mjs";
  mermaid.initialize({ startOnLoad: false });
  window.mermaid = mermaid;
</script>
<script src="//unpkg.com/docsify-mermaid@2.0.1/dist/docsify-mermaid.js"></script>
```

Mermaid v9: replace the module block with:

```html
<script src="https://cdn.jsdelivr.net/npm/mermaid@9/dist/mermaid.min.js"></script>
<script>
  mermaid.initialize({ startOnLoad: false });
</script>
```

## Usage

    ```mermaid
    graph LR
        A --- B
        B-->C[fa:fa-ban forbidden]
        B-->D(fa:fa-spinner);
    ```

Demo: [Codepen](https://codepen.io/leward/project/editor/AyegJW) · ![Screenshot](screenshot.png)

## Configuration

Docsify options go in `window.$docsify`; mermaid options go in `mermaid.initialize()`.

```js
window.$docsify = {
  mermaidConfig: {
    querySelector: ".mermaid",              // default
    themes: { light: "default", dark: "dark" }, // defaults; false disables switching
    detectDark: () => false                 // optional — see Light/dark
  }
};
```

## Light/dark

- Default: follows the OS `prefers-color-scheme`; diagrams re-render on switch, no reload.
- With a theme switcher, say how your site detects dark mode:

```js
detectDark: () => {
  const stored = localStorage.getItem("DARK_LIGHT_THEME"); // e.g. docsify-darklight-theme
  return stored ? stored === "dark"
    : window.matchMedia("(prefers-color-scheme: dark)").matches;
}
```

- Re-checks on OS changes, `<html>`/`<body>` attribute changes, and storage events. Otherwise dispatch `new CustomEvent("mermaid-theme-changed")` on `document` after toggling.
- `initialize()` options are preserved when switching; a per-diagram theme still wins.
