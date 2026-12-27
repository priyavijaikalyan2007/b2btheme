<!--
SPDX-FileCopyrightText: 2026 Priya Vijai Kalyan <priyavijai.kalyan2007@proton.me>
SPDX-FileCopyrightText: 2026 Outcrop Inc
SPDX-License-Identifier: MIT
-->

<!-- AGENT: Product requirements for FeatureGrid, a grid of short items on a public page. -->

<!-- ⚓ COMPONENT: FeatureGrid -->
<!-- 📜 PURPOSE: The decisions behind FeatureGrid's columns, item parts, tiles, linked tiles and numbered items. -->
<!-- 🔗 RELATES: [[SiteSection]], [[MarketingHero]], specs/public-surfaces.prd.md -->

# FeatureGrid

**Date**: 2026-12-24
**Status**: Built
**MASTER_COMPONENT_LIST**: 28.10, in Public Surfaces

## 1. Goal

A grid of short items on a public page, in two, three or four columns. Each item has an optional icon, a title, a sentence or two, and an optional link or badge. It is the section www.knobby.io uses most: audiences, capabilities, trust points, roadmap items, beliefs and contact channels.

The request is `specs/bugreports/2026-12-23-featuregrid-for-public-pages.md`, from the www.knobby.io team. The page built it from Bootstrap's `.row`, `.col-*` and `.card`, which gave no icon treatment, no item scale, no linked tile, and about ten utility classes an item.

## 2. The contract

**The CSS is the contract; the JS is a convenience**, as for SiteSection. A static page links `featuregrid.css` and writes the markup in the README. `createFeatureGrid(container, options)` renders the same markup from data, and a unit test compares each README block with it. The grid behaves the same on every page. It sits in a SiteSection, which sets its width.

## 3. Decisions

| # | Decision | Choice |
|---|---|---|
| F1 | Columns | `featuregrid-cols-2`, `-3` and `-4`. One column below `md` (768 px), at most two below `lg` (992 px), then the count named. A CSS grid with `minmax(0, 1fr)` tracks, so a long word cannot widen a column. |
| F2 | Equal height | The grid stretches the items of a row. Each item is a flex column, and the link's paragraph takes `margin-top: auto`, so the links of a row line up at the bottom. |
| F3 | Looks | Plain by default: no box. `featuregrid-tiles` sets each item on `--theme-surface-raised-bg` with a border. |
| F4 | Icon | `featuregrid-icon` is a 44 px tile, `--theme-selected-bg` with the glyph in `--theme-primary-text`, with `aria-hidden="true"`. It holds any child: an `<i>` or a `<span>` of any icon font, or an `<svg>`, so it works with every icon pack and with the theme's icons to come. The request put the glyph's classes on the tile itself. A child keeps the tile's size and color apart from the pack's own rules. The factory's `icon` takes the glyph's classes. |
| F5 | Title | The item's heading, at `--theme-item-title`, semibold. The page chooses the level, `h3` by default in the factory. |
| F6 | Text | One or two sentences in `--theme-text-secondary`, which keeps AA contrast on every surface the grid sits on. |
| F7 | Link | `featuregrid-link` in a `featuregrid-more` paragraph, with an arrow the stylesheet adds as generated content with empty alternative text. |
| F8 | Badge | `featuregrid-badge`, a bordered label after the title. It carries its meaning in its text, with no color of its own. |
| F9 | Linked tile | `featuregrid-linked`: the title's link stretches over the item through `::after`, so a click anywhere follows it, and the keyboard stops once. The item draws the focus ring through `:has(:focus-visible)`, and hides the link's own. A browser without `:has()` keeps the link's ring. A linked item holds no other link. |
| F10 | Numbered | On an `ol`, `featuregrid-numbered` draws each item's number from a CSS counter at `--theme-figure`, with empty alternative text, in place of an icon. The list gives the number, so a screen reader hears it once. |
| F11 | Emphasis band | The band sets the text tokens to its ink, but a tile's fill, the icon's accent, the badge's border and the focus ring are page colors. Inside `sitesection-emphasis`, tiles drop their fill and those parts take `--theme-text-on-inverse`. |
| F12 | Links over A2UI | The link rule leaves out `href`, so an item an agent writes has a button in place of its link: the title of a linked grid, or the link under the text. A click on either sends `itemClick` with `{ title }`, and the host answers with `openUrl`. So the grid is at `surface` conformance. |
| F13 | Touch | Under a coarse pointer, the link is 44 px tall. A linked tile is larger than that. |

## 4. Options

| Option | Type | Notes |
|---|---|---|
| `items` | `FeatureGridItem[]` | Required, at least one. An item is `{ title, text?, icon?, href?, linkText?, badge? }`. |
| `columns` | `2 \| 3 \| 4` | F1. Default: 3. |
| `tiles` | `boolean` | F3. |
| `linked` | `boolean` | F9. An item's `linkText` is refused, since the title is the link. |
| `numbered` | `boolean` | F10. An item's `icon` is refused. |
| `level` | `2 \| 3 \| 4` | F5. Default: 3. |
| `cssClass` | `string` | Added to the root. |

On a grid that is not linked, an `href` needs `linkText`.

## 5. Testing

- **Unit:** each README markup block equals the factory's markup; the default columns; the level; a link with no `href` is a button; `itemClick` on a link and not on the text; the unsubscribe; what the factory refuses; teardown.
- **Browser, `tests/featuregrid.spec.ts`:** one, two and three columns at 320, 768 and 1440 px; the links of a row line up; a click on a linked tile's text follows the link; a linked tile has one tab stop and the ring goes round the item; the numbered figures show 1 and 2, and the icon tile is hidden from the accessibility tree; nothing scrolls sideways at 320 px.
- **Browser, `tests/public-site.spec.ts`:** the sample page holds a grid of linked tiles in a section, and nothing scrolls sideways.

## 6. Ribbon

No. A grid of items on a public page is page content, not a Ribbon control.

## 7. Accepted limits

- A browser without `:has()` shows a linked tile's focus ring on its title, not round the whole tile.
- An inline `<svg>` in the icon tile takes 22 px. A glyph of another size needs the page's own rule.
