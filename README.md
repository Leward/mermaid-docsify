[![npm version](https://badge.fury.io/js/docsify-mermaid.svg)](https://www.npmjs.com/package/docsify-mermaid)

mermaid-docsify is a docsify plugin which allows to render mermaid diagrams in docsify. Supports both mermaid v9 and v10+.

## How to use

Add Mermaid and the plugin. There are two separate config objects — keep them apart:

- Docsify options (`name`, `loadSidebar`, `subMaxLevel`, …) go in `window.$docsify`.
- Mermaid options (`theme`, `securityLevel`, …) go in `mermaid.initialize()`.

Complete example with mermaid v10+ (ESM):

```html
<div id="app"></div>

<script>
  window.$docsify = {
    name: "my-docs",
    loadSidebar: true,
    subMaxLevel: 2,
    mermaidConfig: {
      querySelector: ".mermaid"
    }
  };
</script>
<script src="//unpkg.com/docsify/lib/docsify.min.js"></script>

<script type="module">
  import mermaid from "https://cdn.jsdelivr.net/npm/mermaid@10/dist/mermaid.esm.min.mjs";
  // startOnLoad: false — the plugin renders the diagrams itself on each page
  mermaid.initialize({ startOnLoad: false });
  window.mermaid = mermaid;
</script>
<script src="//unpkg.com/docsify-mermaid@2.0.1/dist/docsify-mermaid.js"></script>
```

For mermaid v9, replace the module block with the regular script, keeping the same `$docsify` block and script order:

```html
<script src="https://cdn.jsdelivr.net/npm/mermaid@9/dist/mermaid.min.js"></script>
<script>
  mermaid.initialize({ startOnLoad: false });
</script>
<script src="//unpkg.com/docsify-mermaid@2.0.1/dist/docsify-mermaid.js"></script>
```

You can optionally customize [mermaid.run](https://mermaid.js.org/config/usage.html#using-mermaid-run) (v10+) or [mermaid.init](https://mermaid.js.org/config/usage.html) (v9) configuration with `mermaidConfig` in `$docsify`, as in the example above.

Now you can include mermaid diagrams in your docsify docs:

    ```mermaid
    graph LR
        A --- B
        B-->C[fa:fa-ban forbidden]
        B-->D(fa:fa-spinner);
    ```

A demo is available on [Codepen](https://codepen.io/leward/project/editor/AyegJW).

![Docsify with mermaid Screenshot](screenshot.png)
