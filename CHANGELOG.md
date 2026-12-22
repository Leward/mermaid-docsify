# Changelog

## [Unreleased]

## [2.1.0] - 2026-12-22

### Added

- Diagrams follow light/dark mode and re-render on switch, without a reload
  (#48). Configure via `mermaidConfig.themes` (`false` opts out) and
  `mermaidConfig.detectDark` for switchers such as docsify-darklight-theme.
- Mermaid v9 works again alongside v10+ (#40).

## [2.0.1] - 2023-07-03

### Fixed

- Diagrams render on every page of a multipage site, not just the first (#32).

## [2.0.0] - 2023-03-09

### Added

- Support for mermaid v10+ (#30).
- `mermaidConfig` in `$docsify` is passed to `mermaid.run()` (e.g. `querySelector`).

### Changed

- Breaking: load mermaid as an ES module (`window.mermaid = mermaid`);
  rendering uses `mermaid.run()` instead of `mermaid.init()`, so the classic
  mermaid v9 script setup no longer works in this release.

## [1.0.0] - 2020-05-03

### Added

- Initial release: renders mermaid code blocks with the classic
  mermaid script build.

[Unreleased]: https://github.com/Leward/mermaid-docsify/compare/v2.1.0...HEAD
[2.1.0]: https://github.com/Leward/mermaid-docsify/compare/v2.0.1...v2.1.0
[2.0.1]: https://github.com/Leward/mermaid-docsify/compare/v2.0.0...v2.0.1
[2.0.0]: https://github.com/Leward/mermaid-docsify/compare/v1.0.0...v2.0.0
[1.0.0]: https://github.com/Leward/mermaid-docsify/releases/tag/v1.0.0
