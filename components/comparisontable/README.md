<!--
SPDX-FileCopyrightText: 2026 Priya Vijai Kalyan <priyavijai.kalyan2007@proton.me>
SPDX-FileCopyrightText: 2026 Outcrop Inc
SPDX-License-Identifier: MIT
-->

<!-- AGENT: Documentation for the ComparisonTable component — a static table that compares products, CSS-first. -->

<!-- ⚓ COMPONENT: ComparisonTable -->
<!-- 📜 PURPOSE: Markup contract for groups, a highlighted column, marks, the scroll container and footnotes. -->
<!-- 🔗 RELATES: [[SiteSection]], [[DataGrid]], specs/comparisontable.prd.md -->

# ComparisonTable

A static table that compares products row by row: capabilities in rows,
grouped by area, and products in columns. Marks show "Yes", "Partly", "No"
or "Planned" as a glyph with its word. One column can be highlighted, and
cells can link to footnotes. The table scrolls inside a named container, with
its header row and first column sticky, so the page itself never scrolls
sideways.

**The CSS is the contract; the JS is a convenience.** ComparisonTable needs
no script. A static page links the stylesheet and writes the markup below.
The factory renders the same markup from data. A unit test compares each
markup block below with the factory's own.

This is the static table of `MASTER_COMPONENT_LIST.md` 28.15. The
interactive comparison of 19.3, with columns that can be added and removed,
is a separate entry.

## Assets

| Asset | Path |
|-------|------|
| CSS | `components/comparisontable/comparisontable.css` |
| JS (optional) | `components/comparisontable/comparisontable.js` |
| Types | `components/comparisontable/comparisontable.d.ts` |

## Requirements

- **Bootstrap CSS**, for the `--theme-*` tokens.
- Does **not** require Bootstrap JS or Bootstrap Icons.
- No inline script, no inline style and no inline event handler, so it works under a strict Content-Security-Policy.

## Canonical markup

Put a table in a SiteSection, so its edges line up with the header, the hero and the footer.

### A table

```html
<div class="comparisontable" role="region" aria-labelledby="cmp-caption" tabindex="0" data-dui-region="comparisontable:comparisontable">
  <table>
    <caption id="cmp-caption">Knobby and Jira</caption>
    <thead>
      <tr><th scope="col">Capability</th><th class="comparisontable-highlight" scope="col">Knobby</th><th scope="col">Jira</th></tr>
    </thead>
    <tbody>
      <tr class="comparisontable-group"><th scope="colgroup" colspan="3">Planning</th></tr>
      <tr>
        <th scope="row">Boards</th>
        <td class="comparisontable-highlight"><span class="comparisontable-mark comparisontable-yes">Yes</span></td>
        <td><span class="comparisontable-mark comparisontable-yes">Yes</span></td>
      </tr>
      <tr>
        <th scope="row">Agents that plan with you</th>
        <td class="comparisontable-highlight"><span class="comparisontable-mark comparisontable-partly">Partly</span></td>
        <td><span class="comparisontable-mark comparisontable-no">No</span></td>
      </tr>
    </tbody>
  </table>
</div>
```

- **The container** is a named region the keyboard can reach: `role="region"`, `aria-labelledby` on the caption and `tabindex="0"`. So the keyboard can scroll it, and axe's `scrollable-region-focusable` rule passes. `data-dui-region` gives it a stable name for the Dynamic UI canvas.
- **The table** has a `caption`, column headers in `thead`, and a row header `th scope="row"` in each row.
- **Each area** is its own `tbody`, opened by a `comparisontable-group` row whose one header spans every column.
- **`comparisontable-highlight`** on each cell of a column marks the product a page is about, with a border and a tint, so the highlight does not rest on color alone.
- **A mark** is its word with a glyph before it: `comparisontable-yes`, `-partly`, `-no` or `-planned`. The glyph has empty alternative text, so a screen reader hears the word once. A cell can hold short text in place of a mark.
- **Scrolling.** The table scrolls sideways inside its container on a narrow screen, and down inside it when it is taller than 80% of the window. The header row stays at the top and the first column at the left.

### Marks as glyphs only, with a footnote

```html
<div class="comparisontable-block">
  <div class="comparisontable" role="region" aria-labelledby="cmp-plans" tabindex="0" data-dui-region="comparisontable:comparisontable">
    <table>
      <caption id="cmp-plans">Plans</caption>
      <thead>
        <tr><th scope="col">Feature</th><th scope="col">Team</th></tr>
      </thead>
      <tbody>
        <tr class="comparisontable-group"><th scope="colgroup" colspan="2">Support</th></tr>
        <tr>
          <th scope="row">Response time</th>
          <td>One working day<a class="comparisontable-ref" href="#cmp-plans-note-1" id="cmp-plans-ref-1">1</a></td>
        </tr>
        <tr>
          <th scope="row">A named contact</th>
          <td><span class="comparisontable-mark comparisontable-planned comparisontable-mark-hidden"><span>Planned</span></span></td>
        </tr>
      </tbody>
    </table>
  </div>
  <ol class="comparisontable-notes">
    <li id="cmp-plans-note-1">Monday to Friday, in your region. <a href="#cmp-plans-ref-1" aria-label="Back to the table">↩</a></li>
  </ol>
</div>
```

- **`comparisontable-mark-hidden`** shows the glyph only. Its word stays in an inner `span`, hidden from sight but read aloud.
- **A footnote reference** is a `comparisontable-ref` link to the note. The note, in `comparisontable-notes` below the table, links back to the first reference to it. Under a coarse pointer, both links are 44 px.
- **The block** holds the table and its notes, so the notes do not scroll with the table.

## Bands

A table works on the page surface and on both SiteSection bands. On the emphasis band, the table takes the band's surface and its borders take the band's ink. The marks keep their own colors.

## From data

```js
createComparisonTable("compare-host", {
    caption: "Knobby and Jira",
    rowHeader: "Capability",
    columns: ["Knobby", "Jira"],
    highlight: 0,
    groups: [{ label: "Planning", rows: [
        { label: "Boards", cells: [{ mark: "yes" }, { mark: "yes" }] },
        { label: "Agents that plan with you", cells: [{ mark: "partly" }, { mark: "no" }] },
    ] }],
});
```

## Options

| Option | Type | Default | Description |
|--------|------|---------|-------------|
| `caption` | `string` | required | The caption. It names the table and its container. |
| `captionId` | `string` | a generated id | The caption's id. Footnote ids start with it. |
| `rowHeader` | `string` | required | The header of the first column. |
| `columns` | `string[]` | required | The products, one column each. |
| `highlight` | `number` | none | The index of the highlighted product column. |
| `groups` | `ComparisonTableGroup[]` | required | `{ label, rows }`. A row is `{ label, cells }`. |
| `notes` | `string[]` | none | The footnotes, numbered from 1. |
| `compact` | `boolean` | `false` | Shows each mark as its glyph only. |
| `labels` | `ComparisonTableLabels` | English | `{ yes?, partly?, no?, planned?, back? }`. |
| `cssClass` | `string` | none | Extra classes on the container. |

A cell is `{ mark?, text?, note? }`, with a mark or text, and not both. `note` is the number of a footnote.

### What the factory refuses

The factory throws, naming the problem, when:

- `caption`, `rowHeader`, `columns` or `groups` is missing or empty;
- `highlight` is not the index of a column;
- a row's cells do not match the columns in number;
- a cell has both a mark and text, or neither, or an unknown mark;
- a cell's `note` is not one of the notes.

## Handle

| Method | Description |
|--------|-------------|
| `getElement()` | The root: the container, or the block that holds it and the notes. |
| `destroy()` | Removes the table from the page. Idempotent. |

## Accessibility

- A table with a caption, column headers and row headers. Each area's header row spans every column.
- The scroll container is a named region in the tab order, with the theme's focus ring.
- A mark is never a color or a glyph alone: its word is shown, or read aloud when compact.
- All text keeps WCAG 2.2 AA contrast in light and dark modes. The cells' borders hold under forced colors.
- The page never scrolls sideways at 320 px. The table scrolls inside its container, as WCAG allows for a data table.
