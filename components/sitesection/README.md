<!--
SPDX-FileCopyrightText: 2026 Priya Vijai Kalyan <priyavijai.kalyan2007@proton.me>
SPDX-FileCopyrightText: 2026 Outcrop Inc
SPDX-License-Identifier: MIT
-->

<!-- AGENT: Documentation for the SiteSection component — a public page's content region, CSS-first. -->

<!-- ⚓ COMPONENT: SiteSection -->
<!-- 📜 PURPOSE: Markup contract for a section, its header, its bands, long text and a pull quote. -->
<!-- 🔗 RELATES: [[MarketingHero]], [[SiteHeader]], [[SiteFooter]], specs/sitesection.prd.md -->

# SiteSection

The region of a public page that holds its text, tables and media, between
MarketingHero and SiteFooter. It keeps its content in the page width, in line
with the header, the hero and the footer, and keeps running text to a
readable measure. It can open with a header and sit on a band.

**The CSS is the contract; the JS is a convenience.** SiteSection needs no
script. A static page links the stylesheet and writes the markup below. The
factory renders the same markup from data. A unit test compares each markup
block below with the factory's own.

## Assets

| Asset | Path |
|-------|------|
| CSS | `components/sitesection/sitesection.css` |
| JS (optional) | `components/sitesection/sitesection.js` |
| Types | `components/sitesection/sitesection.d.ts` |

## Requirements

- **Bootstrap CSS**, for the `--theme-*` tokens and the page tokens.
- Does **not** require Bootstrap JS or Bootstrap Icons.
- No inline script, no inline style and no inline event handler, so it works under a strict Content-Security-Policy.

## Canonical markup

### A section with a header

```html
<section class="sitesection" aria-labelledby="what-it-does">
  <header class="sitesection-header">
    <h2 class="sitesection-title" id="what-it-does">What it does today</h2>
    <p class="sitesection-eyebrow">Platform</p>
    <p class="sitesection-lede">One record of people, items and permissions, shared by every app.</p>
  </header>
  <p>Each app reads the same record, so a change in one shows in all of them.</p>
</section>
```

- **The section is named by its heading,** through `aria-labelledby`. A section with no heading has no header and no `aria-labelledby`.
- **The page chooses the heading level.** Write `h2`, `h3` or `h4`.
- **The eyebrow follows the title** in the markup, and the stylesheet lifts it above the title. The heading stays first, so a screen reader reaches it first. The eyebrow and the lede are optional.
- **The content follows the header,** with no wrapper: paragraphs, lists, tables, code, a MediaFrame or any section component.

### A centered header on a band

```html
<section class="sitesection sitesection-muted" aria-labelledby="platform-title">
  <header class="sitesection-header sitesection-header-centered">
    <h2 class="sitesection-title" id="platform-title">One platform under every app</h2>
    <p class="sitesection-eyebrow">Enterprise platform</p>
  </header>
</section>
```

- **`sitesection-header-centered`** centers the header, for a grid of features beneath it. The header is left-aligned by default.
- **`sitesection-muted`** sets the section on the muted band, the sunken surface.
- **`sitesection-emphasis`** sets it on the emphasis band, the inverse surface, for the one statement a page wants to stand out. Its text, links, buttons and focus ring take the inverse ink, so they keep WCAG 2.2 AA contrast in light and dark modes.
- **A band's background runs the full window,** and its content stays in the page width. Under forced colors, a border marks its top and bottom.

### Long text

```html
<section class="sitesection sitesection-prose" aria-labelledby="vision-title">
  <header class="sitesection-header">
    <h2 class="sitesection-title" id="vision-title">Our vision</h2>
  </header>
  <p>Work is shared by people and the agents that help them.</p>
</section>
```

- **`sitesection-prose`** keeps every part of the section to the readable measure, for long text such as a Vision or a Legal page. The text stays aligned with the hero's left edge.

### A pull quote

```html
<figure class="sitesection-pullquote">
  <blockquote><p>Every change is in view, so nothing is lost between people and agents.</p></blockquote>
  <figcaption>A product lead</figcaption>
</figure>
```

- **The quote is set larger than the body,** with a bar at its left. The attribution goes in the `figcaption`.
- **With no attribution,** write the class on the `blockquote` itself: `<blockquote class="sitesection-pullquote">`.

## Width and measure

- **The page width.** The content sits in the 1200 px page width (`--theme-page-width`), in line with SiteHeader, MarketingHero and SiteFooter. Below 1239 px it sits 19.5 px from each edge.
- **The measure.** In a section with no `sitesection-prose`, running text keeps to 70 characters a line: each paragraph, list, block quote and heading with no class. A table, a figure, a code block or a component takes the full width. Markdown writes its text with no class, so a page of Markdown gets the measure as it is.

## Spacing

- **The space above and below** a section is `--theme-section-space`, 40 to 80 px.
- **Sections follow one another with no spacing classes.** A section on no band that follows another section on no band, or a hero on no band, drops its top padding, so the space between them is not doubled. A band keeps its padding, because its background shows where it starts.
- **A heading reached by a link** stops below a sticky SiteHeader. SiteHeader sets this already, through `scroll-padding-top`.

## Content

The stylesheet styles what Markdown writes, as direct children of the section: headings `h2` to `h4`, paragraphs, lists, block quotes, tables, inline code, code blocks and links. A table wraps a long cell, and a code block wraps a long line, so a narrow window does not scroll the page.

## From data

```js
createSiteSection("platform-host", {
    title: "One platform under every app",
    eyebrow: "Enterprise platform",
    centered: true,
    band: "muted",
    content: [grid],   // elements, appended after the header
});
```

## Options

| Option | Type | Default | Description |
|--------|------|---------|-------------|
| `title` | `string` | none | The heading. It names the section. |
| `titleId` | `string` | a generated id | The heading's id. |
| `level` | `2`, `3` or `4` | `2` | The heading's level. |
| `eyebrow` | `string` | none | A small label above the heading. Needs a `title`. |
| `lede` | `string` | none | One or two sentences below the heading. Needs a `title`. |
| `centered` | `boolean` | `false` | Adds `sitesection-header-centered`. |
| `band` | `"muted"` or `"emphasis"` | none | Adds `sitesection-muted` or `sitesection-emphasis`. |
| `prose` | `boolean` | `false` | Adds `sitesection-prose`. |
| `content` | `HTMLElement` or `HTMLElement[]` | none | Appended after the header, as nodes. Never parsed. |
| `cssClass` | `string` | none | Extra classes on the root. |

### What the factory refuses

The factory throws, naming the problem, when:

- an `eyebrow` or a `lede` is given with no `title`;
- `band` is not `"muted"` or `"emphasis"`;
- `level` is not 2, 3 or 4.

## Handle

| Method | Description |
|--------|-------------|
| `getElement()` | The root `<section>`. |
| `destroy()` | Removes the section from the page. Idempotent. |

## Accessibility

- The root is a `<section>`, named by its heading. The heading comes before the eyebrow in the markup.
- All text and links keep WCAG 2.2 AA contrast on the page surface and on both bands, in light and dark modes.
- The section ships no motion.
- Usable at 320 px with no horizontal page scroll.
