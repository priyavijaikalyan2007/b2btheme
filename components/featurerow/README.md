<!--
SPDX-FileCopyrightText: 2026 Priya Vijai Kalyan <priyavijai.kalyan2007@proton.me>
SPDX-FileCopyrightText: 2026 Outcrop Inc
SPDX-License-Identifier: MIT
-->

<!-- AGENT: Documentation for the FeatureRow component — a product image beside text on a public page, CSS-first. -->

<!-- ⚓ COMPONENT: FeatureRow -->
<!-- 📜 PURPOSE: Markup contract for a row of text beside media, reversed rows and equal columns. -->
<!-- 🔗 RELATES: [[MediaFrame]], [[SiteSection]], [[FeatureGrid]], specs/featurerow.prd.md -->

# FeatureRow

A product image beside text on a public page. The text has an eyebrow, a
heading, a short paragraph, optional points and a link or up to two buttons.
The media, a MediaFrame, takes the wider column. Rows alternate sides down a
page.

**The CSS is the contract; the JS is a convenience.** FeatureRow needs no
script. A static page links the stylesheet and writes the markup below. The
factory renders the same markup from data. A unit test compares each markup
block below with the factory's own.

## Assets

| Asset | Path |
|-------|------|
| CSS | `components/featurerow/featurerow.css` |
| JS (optional) | `components/featurerow/featurerow.js` |
| Types | `components/featurerow/featurerow.d.ts` |

## Requirements

- **Bootstrap CSS**, for the `--theme-*` tokens, the page tokens and the buttons.
- **MediaFrame's stylesheet**, for the media.
- Does **not** require Bootstrap JS or Bootstrap Icons.
- No inline script, no inline style and no inline event handler, so it works under a strict Content-Security-Policy.

## Canonical markup

Put rows in a SiteSection, so their edges line up with the header, the hero and the footer. A section's header can sit above them.

### A row

```html
<section class="featurerow" aria-labelledby="row-thinker">
  <div class="featurerow-text">
    <h3 class="featurerow-title" id="row-thinker">Thinker</h3>
    <p class="featurerow-eyebrow">Apps</p>
    <p>Capture ideas and work them into plans with your team.</p>
    <ul class="featurerow-points">
      <li>Ideas, notes and plans in one place</li>
      <li>Agents draft, people decide</li>
    </ul>
    <p class="featurerow-more"><a class="featurerow-link" href="/platform/thinker/">Explore Thinker</a></p>
  </div>
  <div class="featurerow-media">
    <figure class="mediaframe mediaframe-ratio-16x9">
      <div class="mediaframe-media">
        <img src="/shots/thinker.png" alt="Thinker, with a plan and its notes" width="1600" height="900" loading="lazy" decoding="async">
      </div>
    </figure>
  </div>
</section>
```

- **The row is a `section`,** named by its heading. The page chooses the level: `h3` under a section's `h2`, or `h2` on its own.
- **The eyebrow follows the title** in the markup, and the stylesheet lifts it above the title, as in MarketingHero.
- **The paragraph** keeps to a readable measure. The points, the link and the eyebrow are optional.
- **The points** take a check mark from the stylesheet. The mark is decoration: the list carries the meaning.
- **The media** is any MediaFrame, with its light and dark images or its "Video coming soon" placeholder, unchanged.
- **From 992 px up,** the text and the media sit side by side, centered on each other, with the media in 7 of 12 columns. Below it, the text comes first and the media after it.

### A reversed row with buttons

```html
<section class="featurerow featurerow-reverse featurerow-equal" aria-labelledby="row-checklists">
  <div class="featurerow-text">
    <h3 class="featurerow-title" id="row-checklists">Checklists</h3>
    <p>Run repeatable work, step by step.</p>
    <div class="featurerow-actions">
      <a class="btn btn-primary" href="/signup/">Get started</a>
      <a class="btn btn-outline-secondary" href="/platform/checklists/">Read more</a>
    </div>
  </div>
  <div class="featurerow-media"></div>
</section>
```

- **`featurerow-reverse`** puts the media on the left from 992 px up, so rows can alternate. The markup keeps the text first, so the reading order never changes.
- **`featurerow-equal`** gives the two columns equal width.
- **`featurerow-actions`** holds up to two buttons, in place of the link. One is `btn-primary`.

### A row on its own, with a lede

```html
<section class="featurerow" aria-labelledby="the-problem">
  <div class="featurerow-text">
    <h2 class="featurerow-title" id="the-problem">As organizations grow, decisions take longer</h2>
    <p class="featurerow-lede">A change agreed in one meeting can take days to reach the people who need it.</p>
    <p>AI agents now produce more work every day.</p>
  </div>
  <div class="featurerow-media">
    <figure class="mediaframe mediaframe-ratio-4x3 mediaframe-plain">
      <div class="mediaframe-media">
        <img src="/art/panel-tangle.webp" alt="The control panel in a tangle" width="1200" height="900" loading="lazy" decoding="async">
      </div>
    </figure>
  </div>
</section>
```

- **An `h2` title** is sized as a section title, `sitesection-title`, for a row that stands on its own. An `h3`, under a section's header, stays one step smaller.
- **`featurerow-lede`** is a larger first paragraph, at the size and color of `sitesection-lede`, so a row and a section read alike. On the emphasis band it takes the band's ink. Write at most one, before the plain paragraphs.
- **A plain MediaFrame** suits an illustration drawn on the page's own background: `mediaframe-plain` drops the frame's border, corners, surface and shadow.

## Spacing and bands

- Rows that follow one another have `--theme-section-space` between them.
- A row works on the page surface and on both SiteSection bands. On the emphasis band, the check marks and the link take the band's ink.

## From data

```js
createFeatureRow("row-host", {
    eyebrow: "Apps",
    title: "Thinker",
    text: "Capture ideas and work them into plans with your team.",
    points: ["Ideas, notes and plans in one place", "Agents draft, people decide"],
    link: { text: "Explore Thinker", href: "/platform/thinker/" },
    media: frame.getElement(),   // a MediaFrame, or any element
});
```

## Options

| Option | Type | Default | Description |
|--------|------|---------|-------------|
| `title` | `string` | required | The heading. It names the row. |
| `titleId` | `string` | a generated id | The heading's id. |
| `level` | `2`, `3` or `4` | `3` | The heading's level. |
| `eyebrow` | `string` | none | A small label above the heading. |
| `lede` | `string` | none | A larger first paragraph, `featurerow-lede`, before `text`. |
| `text` | `string` | none | The short paragraph. |
| `points` | `string[]` | none | Points, each with a check mark. |
| `link` | `{ text, href? }` | none | A text link with an arrow. |
| `actions` | `{ text, href?, primary? }[]` | none | Up to two buttons. |
| `media` | `HTMLElement` | none | Appended in the media column, as a node. Never parsed. |
| `reverse` | `boolean` | `false` | Adds `featurerow-reverse`. |
| `equal` | `boolean` | `false` | Adds `featurerow-equal`. |
| `cssClass` | `string` | none | Extra classes on the root. |

A link or an action with no `href` is a button, as when an agent writes it. A click on the link or on any button sends `action` with `{ text }`.

### What the factory refuses

The factory throws, naming the problem, when:

- `title` is missing or empty;
- `level` is not 2, 3 or 4;
- both `link` and `actions` are given;
- `actions` holds more than two, or more than one is `primary`.

## Handle

| Method | Description |
|--------|-------------|
| `getElement()` | The root `<section>`. |
| `on("action", handler)` | A click on the link or a button sends `{ text }`. Returns the unsubscribe. |
| `destroy()` | Removes the row from the page. Idempotent. |

`setData` throws, since the content is options. `getState` returns `{}`.

## Accessibility

- The row is a `section` named by its heading, and the heading comes before the eyebrow in the markup.
- The text comes before the media in the markup in both orientations, so the reading order never changes.
- The check marks and the arrow are hidden from assistive technology.
- All text keeps WCAG 2.2 AA contrast in light and dark modes.
- Under a coarse pointer, the link and the buttons are 44 px tall.
- The row ships no motion. Usable at 320 px with no horizontal page scroll.
