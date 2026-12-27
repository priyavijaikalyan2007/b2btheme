<!--
SPDX-FileCopyrightText: 2026 Priya Vijai Kalyan <priyavijai.kalyan2007@proton.me>
SPDX-FileCopyrightText: 2026 Outcrop Inc
SPDX-License-Identifier: MIT
-->

<!-- AGENT: Product requirements for FeatureRow, a product image beside text on a public page. -->

<!-- ⚓ COMPONENT: FeatureRow -->
<!-- 📜 PURPOSE: The decisions behind FeatureRow's columns, order, text parts and media. -->
<!-- 🔗 RELATES: [[MediaFrame]], [[SiteSection]], [[FeatureGrid]], specs/public-surfaces.prd.md -->

# FeatureRow

**Date**: 2026-12-24
**Status**: Built
**MASTER_COMPONENT_LIST**: 28.11, in Public Surfaces

## 1. Goal

A product image beside text on a public page, with rows alternating sides down the page. The text has an eyebrow, a heading, a short paragraph, optional points and a link or up to two buttons. The media is a MediaFrame.

The request is `specs/bugreports/2026-12-23-featurerow-for-public-pages.md`, from the www.knobby.io team, for one row per shipped app on the home page, one per thing a capability does, and one per difference on the Compare page.

## 2. The contract

**The CSS is the contract; the JS is a convenience**, as for SiteSection and FeatureGrid. A static page links `featurerow.css` and writes the markup in the README. `createFeatureRow(container, options)` renders the same markup from data, and a unit test compares each README block with it. The row behaves the same on every page.

## 3. Decisions

| # | Decision | Choice |
|---|---|---|
| R1 | Where it sits | Inside a SiteSection, which sets the page width, as FeatureGrid does. A row has no width rule of its own, so the page width has one source, and a section's header can sit above its rows. Rows that follow one another have `--theme-section-space` between them. |
| R2 | Side by side | From `lg` (992 px) up, a flex row with the two columns centered on each other. Below it, a column: the text, then the media. |
| R3 | Columns | The media takes 7 of 12 and the text 5. `featurerow-equal` makes them equal. |
| R4 | Reverse | `featurerow-reverse` uses `row-reverse` from `lg` up, so the media is on the left. The DOM order stays text then media in both orientations, so the reading order never changes. |
| R5 | Element | A `section` named by its heading, as the request proposes. Inside a SiteSection it is a nested region with its own name. |
| R6 | Eyebrow | The shared eyebrow mixin. It follows the title in the DOM and is lifted above it. |
| R7 | Title | One step below a section title: 0.8 of `--theme-section-title`, 22 to 29 px, so a row under a section's heading reads as part of it. The page chooses the level, `h3` by default in the factory. |
| R8 | Paragraph | A classless `p` in the text column, at 70ch. |
| R9 | Points | `featurerow-points`, a list with a check mark as generated content with empty alternative text. The list carries the meaning. |
| R10 | Link or buttons | A `featurerow-link` with an arrow, or `featurerow-actions` with up to two Bootstrap buttons, one of them `btn-primary`. The factory refuses both at once, a third button, and two primary buttons. |
| R11 | Emphasis band | Inside `sitesection-emphasis`, the check marks and the link take `--theme-text-on-inverse`, since they use an accent color. |
| R12 | Media | `featurerow-media` holds the MediaFrame unchanged. The factory's `media` takes an element and appends it. |
| R13 | Links over A2UI | The link rule leaves out `href`, so an agent's link and buttons are buttons. A click on the link or any button sends `action` with `{ text }`, and the host answers with `openUrl`. So the row is at `surface` conformance. |
| R14 | Bleed | Not built. The request made the media's bleed past the column optional. A bleed breaks the shared content edge that every page component keeps. |
| R15 | Lede | Added 2026-12-27 for www.knobby.io. `featurerow-lede`, or `lede`, is a larger first paragraph at the size and color of `sitesection-lede`, so a row and a section read alike. At most one, before the plain paragraphs. On the emphasis band it takes the band's ink through the text tokens. |
| R16 | An h2 title | Added 2026-12-27. An `h2.featurerow-title`, for a row on its own, takes the size of `sitesection-title`. An `h3`, under a section's header, keeps the size one step smaller. No page used an `h2` title before. Ribbon: no change, as before. |

## 4. Options

| Option | Type | Notes |
|---|---|---|
| `title` | `string` | Required. |
| `titleId` | `string` | Default: a generated id. |
| `level` | `2 \| 3 \| 4` | R7. Default: 3. |
| `eyebrow` | `string` | R6. |
| `text` | `string` | R8. |
| `points` | `string[]` | R9. |
| `link` | `{ text, href? }` | R10. |
| `actions` | `{ text, href?, primary? }[]` | R10. At most two. |
| `media` | `HTMLElement` | R12. Host-only over A2UI. |
| `reverse` | `boolean` | R4. |
| `equal` | `boolean` | R3. |
| `cssClass` | `string` | Added to the root. |

## 5. Testing

- **Unit:** each README markup block equals the factory's markup; the generated id; the level; a link with no `href` is a button; `action` on the link and a button and not on the text; the unsubscribe; what the factory refuses; teardown.
- **Browser, `tests/featurerow.spec.ts`:** at 1440 px the media is wider than the text and to its right, and `featurerow-reverse` puts it to the left; `featurerow-equal` gives equal columns; at 800 px the text is above the media in both orientations; the check marks are drawn; nothing scrolls sideways at 320 px.
- **Browser, `tests/a2ui-components/b8-shell.spec.ts`:** an agent's link sends `action`, and an agent's `href` is rejected.

## 6. Ribbon

No. A row of a public page is page content, not a Ribbon control.

## 7. Accepted limits

- From 992 px up, a reversed row shows the media first and reads the text first. The two parts stand alone, so the order does not change their meaning.
