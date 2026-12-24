<!--
SPDX-FileCopyrightText: 2026 Priya Vijai Kalyan <priyavijai.kalyan2007@proton.me>
SPDX-FileCopyrightText: 2026 Outcrop Inc
SPDX-License-Identifier: MIT
-->

<!-- AGENT: Documentation for the FeatureGrid component — a grid of short items on a public page, CSS-first. -->

<!-- ⚓ COMPONENT: FeatureGrid -->
<!-- 📜 PURPOSE: Markup contract for plain items, linked tiles and numbered items, and the factory's checks. -->
<!-- 🔗 RELATES: [[SiteSection]], [[MarketingHero]], specs/featuregrid.prd.md -->

# FeatureGrid

A grid of short items on a public page, in two, three or four columns. Each
item has an optional icon, a title, a sentence or two, and an optional link
or badge. Items are plain or tiles. A linked tile is one link with one focus
stop, and a numbered grid shows each item's number in place of an icon.

**The CSS is the contract; the JS is a convenience.** FeatureGrid needs no
script. A static page links the stylesheet and writes the markup below. The
factory renders the same markup from data. A unit test compares each markup
block below with the factory's own.

## Assets

| Asset | Path |
|-------|------|
| CSS | `components/featuregrid/featuregrid.css` |
| JS (optional) | `components/featuregrid/featuregrid.js` |
| Types | `components/featuregrid/featuregrid.d.ts` |

## Requirements

- **Bootstrap CSS**, for the `--theme-*` tokens and the page tokens.
- **An icon font,** only for items with an icon. Any pack works: Bootstrap Icons, Font Awesome or a theme icon pack.
- Does **not** require Bootstrap JS.
- No inline script, no inline style and no inline event handler, so it works under a strict Content-Security-Policy.

## Canonical markup

Put a grid in a SiteSection, so its edges line up with the header, the hero and the footer.

### Plain items

```html
<ul class="featuregrid featuregrid-cols-3">
  <li class="featuregrid-item">
    <span class="featuregrid-icon" aria-hidden="true"><i class="bi bi-people"></i></span>
    <h3 class="featuregrid-title">For teams</h3>
    <p class="featuregrid-text">Plan and track the work your team shares.</p>
    <p class="featuregrid-more"><a class="featuregrid-link" href="/teams/">How teams use it</a></p>
  </li>
  <li class="featuregrid-item">
    <span class="featuregrid-icon" aria-hidden="true"><i class="bi bi-shield-check"></i></span>
    <h3 class="featuregrid-title">For administrators</h3>
    <p class="featuregrid-text">Control who can see and change each record.</p>
  </li>
</ul>
```

- **The columns.** `featuregrid-cols-2`, `featuregrid-cols-3` or `featuregrid-cols-4`. Below 768 px the grid has one column, and below 992 px at most two.
- **The icon** is a tile that holds any glyph: an `<i>` or a `<span>` of an icon font, or an inline `<svg>`. It is hidden from assistive technology.
- **The page chooses the heading level:** `h3` under a section's `h2`, or `h2` on its own.
- **The link** sits at the bottom of its item, with an arrow the stylesheet adds. Items in a row have one height, so the links line up.
- **Every part but the title is optional.**

### Linked tiles

```html
<ul class="featuregrid featuregrid-cols-3 featuregrid-tiles featuregrid-linked">
  <li class="featuregrid-item">
    <span class="featuregrid-icon" aria-hidden="true"><i class="bi bi-diagram-3"></i></span>
    <h3 class="featuregrid-title"><a href="/platform/diagrams/">Diagrams</a></h3>
    <p class="featuregrid-text">Draw and connect architecture and flow diagrams.</p>
  </li>
  <li class="featuregrid-item">
    <span class="featuregrid-icon" aria-hidden="true"><i class="bi bi-plug"></i></span>
    <h3 class="featuregrid-title"><a href="/platform/mcp/">MCP</a></h3>
    <p class="featuregrid-badge">Coming soon</p>
    <p class="featuregrid-text">Connect AI agents to the platform.</p>
  </li>
</ul>
```

- **`featuregrid-tiles`** sets each item on a raised surface with a border.
- **`featuregrid-linked`** makes the whole item its title's link. A click anywhere on it follows the link. The keyboard stops once, on the title, and the focus ring goes round the whole item. A linked item holds no other link.
- **The badge** follows the title. It carries its meaning in its text, so write the words it means, such as "Coming soon".

### Numbered items

```html
<ol class="featuregrid featuregrid-cols-3 featuregrid-numbered">
  <li class="featuregrid-item">
    <h3 class="featuregrid-title">People and agents share the work</h3>
    <p class="featuregrid-text">Each sees what the other did, and why.</p>
  </li>
  <li class="featuregrid-item">
    <h3 class="featuregrid-title">Every change is kept</h3>
    <p class="featuregrid-text">A record of each change, and of who made it.</p>
  </li>
</ol>
```

- **On an `ol`, `featuregrid-numbered`** shows each item's number as a large figure, in place of an icon. The list gives the number, so a screen reader hears it once.

## Bands

A grid works on the page surface and on both SiteSection bands. On the emphasis band, the tiles drop their fill and the icon, the badge, the link and the focus ring take the band's ink.

## From data

```js
createFeatureGrid("capabilities", {
    columns: 3, tiles: true, linked: true,
    items: [
        { icon: "bi bi-diagram-3", title: "Diagrams", href: "/platform/diagrams/",
          text: "Draw and connect architecture and flow diagrams." },
        { icon: "bi bi-plug", title: "MCP", href: "/platform/mcp/", badge: "Coming soon",
          text: "Connect AI agents to the platform." },
    ],
});
```

## Options

| Option | Type | Default | Description |
|--------|------|---------|-------------|
| `items` | `FeatureGridItem[]` | required | At least one. |
| `columns` | `2`, `3` or `4` | `3` | The columns on a wide window. |
| `tiles` | `boolean` | `false` | Adds `featuregrid-tiles`. |
| `linked` | `boolean` | `false` | Adds `featuregrid-linked`. Each title links to its item's `href`. |
| `numbered` | `boolean` | `false` | An `ol` with `featuregrid-numbered`. |
| `level` | `2`, `3` or `4` | `3` | The heading level of each title. |
| `cssClass` | `string` | none | Extra classes on the root. |

An item is `{ title, text?, icon?, href?, linkText?, badge? }`. `icon` is the classes of an icon font glyph, such as `"bi bi-plug"`. On a grid that is not linked, `href` and `linkText` make the link under the text.

An item with no `href` gets a button in place of the link, as when an agent writes it. A click on it sends `itemClick`.

### What the factory refuses

The factory throws, naming the problem, when:

- `items` is missing or empty, or an item has no `title`;
- `columns` is not 2, 3 or 4, or `level` is not 2, 3 or 4;
- an item of a numbered grid has an `icon`;
- an item of a linked grid has `linkText`, since the title is the link;
- an item of a grid that is not linked has an `href` and no `linkText`.

## Handle

| Method | Description |
|--------|-------------|
| `getElement()` | The root `<ul>` or `<ol>`. |
| `on("itemClick", handler)` | A click on an item's link or title button sends `{ title }`. Returns the unsubscribe. |
| `destroy()` | Removes the grid from the page. Idempotent. |

`setData` throws, since the items are options. `getState` returns `{}`.

## Accessibility

- The grid is a list, and each title is a heading.
- A linked tile has one focus stop, and its ring goes round the whole tile. A browser without `:has()` shows the ring on the title.
- The icon and the arrow are hidden from assistive technology, and a numbered item's figure has empty alternative text.
- All text keeps WCAG 2.2 AA contrast in light and dark modes. Under forced colors, a tile keeps its border.
- Under a coarse pointer, the link under the text is 44 px tall. A linked tile is larger than that.
- The grid ships no motion. Usable at 320 px with no horizontal page scroll.
