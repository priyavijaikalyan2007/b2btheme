<!--
SPDX-FileCopyrightText: 2026 Priya Vijai Kalyan <priyavijai.kalyan2007@proton.me>
SPDX-FileCopyrightText: 2026 Outcrop Inc
SPDX-License-Identifier: MIT
-->

<!-- AGENT: Documentation for the StatBand component — large figures with labels on a public page, CSS-first. -->

<!-- ⚓ COMPONENT: StatBand -->
<!-- 📜 PURPOSE: Markup contract for the figures, their labels and their sources. -->
<!-- 🔗 RELATES: [[SiteSection]], [[MetricCard]], specs/statband.prd.md -->

# StatBand

A row of two to four large figures on a public page, each with a short
label, such as "40% less time in status meetings", and an optional list of
the sources the figures come from. The figures are static: nothing counts
up.

**The CSS is the contract; the JS is a convenience.** StatBand needs no
script. A static page links the stylesheet and writes the markup below. The
factory renders the same markup from data. A unit test compares each markup
block below with the factory's own.

For a dashboard figure with a trend or a sparkline, use MetricCard.

## Assets

| Asset | Path |
|-------|------|
| CSS | `components/statband/statband.css` |
| JS (optional) | `components/statband/statband.js` |
| Types | `components/statband/statband.d.ts` |

## Requirements

- **Bootstrap CSS**, for the `--theme-*` tokens and the page tokens.
- Does **not** require Bootstrap JS or Bootstrap Icons.
- No inline script, no inline style and no inline event handler, so it works under a strict Content-Security-Policy.

## Canonical markup

Put a band in a SiteSection, so its edges line up with the header, the hero and the footer. For the band look, put it in a `sitesection-muted` or `sitesection-emphasis` section.

### Figures with sources

```html
<section class="statband" aria-label="Results">
  <dl class="statband-list">
    <div class="statband-item">
      <dt class="statband-label">less time in status meetings</dt>
      <dd class="statband-value">40%<a class="statband-ref" href="#results-source-1">1</a></dd>
    </div>
    <div class="statband-item">
      <dt class="statband-label">apps on one platform</dt>
      <dd class="statband-value">12</dd>
    </div>
  </dl>
  <ol class="statband-sources">
    <li id="results-source-1">A survey of 120 teams, November 2026.</li>
  </ol>
</section>
```

- **The region is a `section`,** named by `aria-label`, or by a heading with `aria-labelledby`.
- **Each figure and its label are a pair** in one `div`: the label is the `dt` and the figure the `dd`. A screen reader reads the label with its figure, so "40%" is never read alone. We chose a description list, since the label describes the figure.
- **The label comes first in the markup,** and the stylesheet shows the figure above it, at the page's figure size, 40 to 56 px, with the label at the item size.
- **A source mark** is a `statband-ref` link from a figure to its source in `statband-sources`. Under a coarse pointer it is 44 px.
- **The row** has one figure to a line on a phone, two from 576 px, and all of them from 768 px.
- **Nothing counts up.** The figures are static text.

## From data

```js
createStatBand("stats-host", {
    label: "Results",
    idPrefix: "results",
    items: [
        { value: "40%", label: "less time in status meetings", source: 1 },
        { value: "12", label: "apps on one platform" },
    ],
    sources: ["A survey of 120 teams, November 2026."],
});
```

## Options

| Option | Type | Default | Description |
|--------|------|---------|-------------|
| `label` | `string` | required | The region's name. |
| `items` | `StatBandItem[]` | required | Up to four. `{ value, label, source? }`. An empty list draws nothing yet. |
| `sources` | `string[]` | none | The sources, numbered from 1. |
| `idPrefix` | `string` | a generated prefix | The start of the sources' ids. |
| `cssClass` | `string` | none | Extra classes on the root. |

### What the factory refuses

The factory throws, naming the problem, when:

- `label` is missing or empty;
- `items` is not a list, or holds more than four;
- a figure has no `value` or no `label`;
- a figure's `source` is not one of the sources.

## Handle

| Method | Description |
|--------|-------------|
| `getElement()` | The root `<section>`. |
| `destroy()` | Removes the band from the page. Idempotent. |

## Accessibility

- A description list of pairs, so each figure is read with its label.
- All text keeps WCAG 2.2 AA contrast on the page surface and on both SiteSection bands, in light and dark modes.
- The band ships no motion. Usable at 320 px with no horizontal page scroll.
