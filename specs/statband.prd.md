<!--
SPDX-FileCopyrightText: 2026 Priya Vijai Kalyan <priyavijai.kalyan2007@proton.me>
SPDX-FileCopyrightText: 2026 Outcrop Inc
SPDX-License-Identifier: MIT
-->

<!-- AGENT: Product requirements for StatBand, large figures with labels on a public page. -->

<!-- ⚓ COMPONENT: StatBand -->
<!-- 📜 PURPOSE: The decisions behind StatBand's row, pairs, sizes, sources and bands. -->
<!-- 🔗 RELATES: [[SiteSection]], [[MetricCard]], specs/public-surfaces.prd.md -->

# StatBand

**Date**: 2026-12-24
**Status**: Built
**MASTER_COMPONENT_LIST**: 28.18, in Public Surfaces

## 1. Goal

A row of two to four large figures on a public page, each with a short label, such as "40% less time in status meetings", and the sources they come from. The request is `specs/bugreports/2026-12-23-statband-for-public-pages.md`, from the www.knobby.io team, for the home and capability pages once figures can be sourced. MetricCard is a dashboard card with trends and loading states, filled by a script. A public page needs few figures, very large, static, with a source.

## 2. The contract

**The CSS is the contract; the JS is a convenience**, as for the other section components. A static page links `statband.css` and writes the markup in the README. `createStatBand(container, options)` renders the same markup from data, and a unit test compares each README block with it.

## 3. Decisions

| # | Decision | Choice |
|---|---|---|
| B1 | Row | One figure to a line below `sm`, two from `sm` (576 px), and all of them in equal tracks from `md` (768 px), through `grid-auto-flow: column`. The factory refuses more than four. |
| B2 | Sizes | The figure at `--theme-figure`, 40 to 56 px, semibold with tabular numerals. The label at `--theme-item-title`, in the secondary text color. |
| B3 | Pairs | A description list. Each pair is a `div.statband-item` holding the label as its `dt` and the figure as its `dd`, so a screen reader reads the label with its figure. The label comes first in the DOM, and the figure is lifted above it with `order: -1`. A description list fits because the label describes the figure. |
| B4 | Sources | An optional `ol.statband-sources` under the row, numbered from 1, each with an id. A figure links to its source with a `statband-ref` mark, 44 px under a coarse pointer. The request asked for one source line. A list keeps one source to each figure that needs its own, and holds one line when there is one. |
| B5 | Bands | StatBand sits in a SiteSection and takes the section's band: `sitesection-muted` or `sitesection-emphasis`. It has no band classes of its own, so a page has one band per section. Decision 6 of the foundations spec records the change from its band table. Every color StatBand uses is a text token, which the emphasis band resets, so it needs no band rule of its own. |
| B6 | No motion | Nothing counts up. The figures are static text. |
| B7 | Empty | `items` is required, and an empty list draws nothing yet, so a page can mount the region before any figure can be sourced. |
| B8 | Over A2UI | `display`: no events and no value. |

## 4. Options

| Option | Type | Notes |
|---|---|---|
| `label` | `string` | Required. The region's `aria-label`. |
| `items` | `{ value, label, source? }[]` | Required. B1, B7. |
| `sources` | `string[]` | B4. |
| `idPrefix` | `string` | The start of the sources' ids. Default: a generated prefix. |
| `cssClass` | `string` | Added to the root. |

## 5. Testing

- **Unit:** the README markup block equals the factory's markup; the label comes before the figure; generated source ids; an empty list; what the factory refuses; teardown.
- **Browser, `tests/statband.spec.ts`:** the figure shows above its label; four figures sit in one row at 1440 px, two at 600 px and one at 320 px; the figure is larger than the label; a source mark reaches its source; nothing scrolls sideways at 320 px.

## 6. Ribbon

No. Figures on a public page are page content, not a Ribbon control.
