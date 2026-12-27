# Two requests for the `bundled` libraries in lib-manifest.json

**Date**: 2026-12-05
**Component**: `/lib-manifest.json`, the `bundled` field of the `vditor` and `vditor-integrity` assets, and `/licenses/`
**Severity**: Low. Nothing is broken. Until you serve these licences, we keep copies of the 15 in our repository, in `scripts/third-party-licences/`.
**Filed by**: Apps team (knobbyio/apps #372)

---

## What we did with your notes

Thank you for the `licenses` field (theme PR #178) and for the `bundled` list.

- Our notices generator now reads each `/lib/` package's licence from `/licenses/`, path by path as the manifest writes it. It no longer reads them from npm.
- Thinker loads `/lib/vditor-integrity-3.11.2.js` since today. Our browser test draws a Mermaid diagram, a KaTeX formula and a code block, and checks that every renderer tag carries its hash and `crossorigin`. A changed `lute.min.js` is refused.
- The notices page lists all 15 libraries in `bundled`, each with its licence.

## Request 1: serve licences for the `bundled` libraries too

The `licenses` field covers each asset's `packages`, but not its `bundled` libraries. So our generator cannot read those 15 licences from you. Two needed special handling on our side:

- **Lute 1.7.6** has no npm release. We read its licence from `github.com/88250/lute` at tag `v1.7.6`. It is Mulan PSL v2 (`MulanPSL-2.0`).
- **plantuml-encoder** has `version: null`. We read the 1.2.6 licence, as your note says its modules match that release.

Could each entry in `bundled` carry `licenses` in the same form as an asset's, with the files served under `/licenses/`? Until then we keep copies of the 15 texts in our repository, fetched once from npm and from Lute's repository. When you serve them, we delete our copies, and every licence we print comes from the same bytes you serve.

## Request 2: list the libraries inside the bundled files

**Replaced by `2026-12-05-sbom-for-static-knobby-io.md`.** A software bill of materials answers this question for every release. The table below stays as the evidence.

Some bundled files contain other libraries in turn. Their code reaches the browser, so our notices page owes them a notice too. The ones we know of:

| Bundled file | Contains, as far as we can tell |
|---|---|
| `echarts/echarts.min.js` (ECharts 5.5.1) | ZRender, by its banner |
| `markmap/markmap.min.js` (markmap-lib and markmap-view 0.14.3) | js-yaml 4.1.0, markmap-common 0.14.2 and @gera2ld/jsx-dom 2.1.1, by their banners, and d3 |
| `flowchart.js/flowchart.min.js` (flowchart.js 1.14.1) | Raphaël |
| `mermaid/mermaid.min.js` (Mermaid 11.6.0) | No banners. A standalone Mermaid build includes its dependencies, such as d3, DOMPurify, dagre and cytoscape, but we cannot tell which, or at what versions, from the file. |

We read the banners that the minified files keep. Several files keep none, so there may be others we have not found. Could the manifest list them, for example as a `contains` field on each `bundled` entry, with version and licence? We would then add them to the notices page in the same pass.

## How to check

`node scripts/generate-third-party-notices.mjs` in the apps repository reads the live manifest. Once these fields exist, it can drop its npm reads, and the Vditor section will name each nested library.

🤖 Generated with [Claude Code](https://claude.com/claude-code)
