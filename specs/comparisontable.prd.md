<!--
SPDX-FileCopyrightText: 2026 Priya Vijai Kalyan <priyavijai.kalyan2007@proton.me>
SPDX-FileCopyrightText: 2026 Outcrop Inc
SPDX-License-Identifier: MIT
-->

<!-- AGENT: Product requirements for ComparisonTable, a static table that compares products. -->

<!-- ⚓ COMPONENT: ComparisonTable -->
<!-- 📜 PURPOSE: The decisions behind ComparisonTable's structure, marks, highlight, scroll container and footnotes. -->
<!-- 🔗 RELATES: [[SiteSection]], [[DataGrid]], specs/public-surfaces.prd.md -->

# ComparisonTable

**Date**: 2026-12-24
**Status**: Built
**MASTER_COMPONENT_LIST**: 28.15, in Public Surfaces. 19.3 stays open for the interactive table.

## 1. Goal

A static table that compares products row by row: capabilities in rows, grouped by area, products in columns, with marks, a highlighted column and footnotes. It needs no script.

The request is `specs/bugreports/2026-12-23-comparisontable-for-public-pages.md`, from the www.knobby.io team, for the Compare pages that set Knobby beside other products. Section 19.3 of the master list plans an interactive table with columns that can be added and removed. The website needs none of that, so this is its own entry, as decision 4 of `specs/public-surfaces.prd.md` records.

## 2. The contract

**The CSS is the contract; the JS is a convenience**, as for the other section components. A static page links `comparisontable.css` and writes the markup in the README. `createComparisonTable(container, options)` renders the same markup from data, and a unit test compares each README block with it.

## 3. Decisions

| # | Decision | Choice |
|---|---|---|
| T1 | Structure | A plain `table` with a `caption`, column headers in `thead` with `scope="col"`, and a row header `th scope="row"` in each row. |
| T2 | Groups | One `tbody` for each area, opened by a `comparisontable-group` row whose one `th scope="colgroup"` spans every column, on the sunken surface. |
| T3 | Highlight | `comparisontable-highlight` on each cell of the column a page is about: a 2 px primary border on each side, and the selected tint. The border carries the highlight, so it does not rest on color alone. |
| T4 | Marks | `comparisontable-mark` with `-yes`, `-partly`, `-no` or `-planned`: the word, with a glyph before it as generated content with empty alternative text. Yes and Partly take the success and warning fills with their own ink. No and Planned are outlined, solid and dashed. `comparisontable-mark-hidden` shows the glyph only, with the word in an inner `span` hidden from sight but read aloud. |
| T5 | Text cells | A cell holds a mark or short text, and not both, with an optional footnote reference. |
| T6 | Scrolling | The table scrolls inside its container, sideways on a narrow screen, and down inside it once it is taller than `min(80vh, 48rem)`. The header row is sticky at the top of the container and the first column at its left. A container that scrolls only sideways cannot hold a header sticky to the page, so the height limit is what lets the header stay in view. |
| T7 | Named region | The container is `role="region"`, named by the caption through `aria-labelledby`, with `tabindex="0"`, so the keyboard can scroll it and axe's `scrollable-region-focusable` rule passes. `data-dui-region="comparisontable:comparisontable"` names it for the Dynamic UI canvas, and the manifest declares the region. The name follows the container's class, as the region check derives names. |
| T8 | The page | The page never scrolls sideways. The table has a 36rem minimum width, so its columns stay readable and the container scrolls instead. |
| T9 | Footnotes | `comparisontable-ref` links a cell to its note in `comparisontable-notes`, an `ol` below the container. The first reference to a note carries the id that the note links back to, with a link named "Back to the table". A table with notes renders a `comparisontable-block` that holds the container and the notes, so the notes do not scroll with the table. Under a coarse pointer both links are 44 px. |
| T10 | Emphasis band | Inside `sitesection-emphasis`, the table and its cells take the band's surface, opaque for the sticky cells, and the borders take the band's ink. The marks keep their own fills. |
| T11 | Over A2UI | `display`: no events and no value. |

## 4. Options

| Option | Type | Notes |
|---|---|---|
| `caption` | `string` | Required. T7. |
| `captionId` | `string` | Default: a generated id. Footnote ids start with it. |
| `rowHeader` | `string` | Required. The first column's header. |
| `columns` | `string[]` | Required, at least one. |
| `highlight` | `number` | T3. A column index. |
| `groups` | `{ label, rows }[]` | Required, at least one. A row is `{ label, cells }`, with one cell for each column. |
| `notes` | `string[]` | T9. Numbered from 1. |
| `compact` | `boolean` | T4, glyphs only. |
| `labels` | `{ yes?, partly?, no?, planned?, back? }` | English by default. |
| `cssClass` | `string` | Added to the container. |

## 5. Testing

- **Unit:** each README markup block equals the factory's markup; only the first reference to a note has the id; a note with no reference has no back link; labels; the generated caption id; what the factory refuses; teardown.
- **Browser, `tests/comparisontable.spec.ts`:** at 320 px the page does not scroll sideways and the container does; the header row and the first column stay in place as the container scrolls; the container is in the tab order and named by the caption; the highlighted column has its border; a footnote link reaches its note and back.

## 6. Ribbon

No. A table on a public page is page content, not a Ribbon control.
