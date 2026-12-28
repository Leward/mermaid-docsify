[![npm version](https://badge.fury.io/js/docsify-mermaid.svg)](https://www.npmjs.com/package/docsify-mermaid)

# docsify-mermaid

Render mermaid diagrams in docsify.

## Compatibility

| Component | Supported versions |
| --- | --- |
| Docsify | 4.x and 5.x |
| Mermaid | 9.x (classic script build), 10.x, 11.x, and 12.x (ESM build) |

- Docsify 5 uses `@5/dist/` CDN URLs (v4: `/lib/`); pin the major you run.
- Mermaid v13 is not yet supported.

## Install

Mermaid 10 to 12 (ESM):

```html
<script type="module">
  import mermaid from "https://cdn.jsdelivr.net/npm/mermaid@12/dist/mermaid.esm.min.mjs";
  mermaid.initialize({ startOnLoad: false });
  window.mermaid = mermaid;
</script>
<script src="//unpkg.com/docsify-mermaid@2.1.0/dist/docsify-mermaid.js"></script>
```

Mermaid v9 (non-ESM): replace the module block with:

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

```js
window.$docsify = {
  mermaidConfig: {
    querySelector: ".mermaid", // default

    // false disables automatic light/dark switching
    themes: { light: "default", dark: "dark" },

    // Optional: how your site detects dark mode, e.g. a theme
    // switcher that stores its choice in localStorage:
    // detectDark: () => {
    //   const stored = localStorage.getItem("DARK_LIGHT_THEME");
    //   return stored
    //     ? stored === "dark"
    //     : window.matchMedia("(prefers-color-scheme: dark)").matches;
    // },
  },
};
```

## Light/dark

- Default: follows the OS `prefers-color-scheme`; diagrams re-render on switch, no reload.
- With a theme switcher (e.g. docsify-darklight-theme), set `detectDark` — see the commented example in Configuration.
- Re-checks on OS changes, `<html>`/`<body>` attribute changes, and storage events. Otherwise dispatch `new CustomEvent("mermaid-theme-changed")` on `document` after toggling. `initialize()` options are preserved when switching; a per-diagram theme still wins.
