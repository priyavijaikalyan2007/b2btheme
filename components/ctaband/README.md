<!--
SPDX-FileCopyrightText: 2026 Priya Vijai Kalyan <priyavijai.kalyan2007@proton.me>
SPDX-FileCopyrightText: 2026 Outcrop Inc
SPDX-License-Identifier: MIT
-->

<!-- AGENT: Documentation for the CTABand component — the strong band near the end of a public page, CSS-first. -->

<!-- ⚓ COMPONENT: CTABand -->
<!-- 📜 PURPOSE: Markup contract for a centered or split band on the primary or the muted surface. -->
<!-- 🔗 RELATES: [[SiteSection]], [[SiteFooter]], [[MarketingHero]], specs/ctaband.prd.md -->

# CTABand

The strong band near the end of a public page, just before SiteFooter: a
heading, one sentence and up to two actions. It sits on the primary band by
default, or on the muted band, and restyles the page's own buttons so they
keep their contrast on it.

**The CSS is the contract; the JS is a convenience.** CTABand needs no
script. A static page links the stylesheet and writes the markup below. The
factory renders the same markup from data. A unit test compares each markup
block below with the factory's own.

## Assets

| Asset | Path |
|-------|------|
| CSS | `components/ctaband/ctaband.css` |
| JS (optional) | `components/ctaband/ctaband.js` |
| Types | `components/ctaband/ctaband.d.ts` |

## Requirements

- **Bootstrap CSS**, for the `--theme-*` tokens, the page tokens and the buttons.
- Does **not** require Bootstrap JS or Bootstrap Icons.
- No inline script, no inline style and no inline event handler, so it works under a strict Content-Security-Policy.

## Canonical markup

### A centered band

```html
<section class="ctaband" aria-labelledby="cta-title">
  <div class="ctaband-text">
    <h2 class="ctaband-title" id="cta-title">Bring your enterprise to Knobby</h2>
    <p class="ctaband-lede">One platform under every app, with every change in view.</p>
  </div>
  <div class="ctaband-actions">
    <a class="btn btn-primary" href="/signin/">Sign in</a>
    <a class="btn btn-outline-secondary" href="/contact/">Contact us</a>
  </div>
</section>
```

- **The band is a `section`,** named by its heading. The page chooses the level.
- **It is a region of its own,** not a part of a SiteSection. Its background runs the full window, and its content sits in the page width, in line with the header, the hero and the footer.
- **The primary band is the default.** Its text, links and focus ring take the primary ink.
- **Write the ordinary button classes.** The band restyles them for its surface: `btn-primary` takes the band's ink as its fill, and `btn-outline-secondary` takes it as its line and text. Both keep WCAG 2.2 AA contrast, in light and dark modes. The actions and the lede are optional.

### A split band on the muted surface

```html
<section class="ctaband ctaband-split ctaband-muted" aria-labelledby="cta-contact">
  <div class="ctaband-text">
    <h2 class="ctaband-title" id="cta-contact">Talk to us about your team</h2>
  </div>
  <div class="ctaband-actions">
    <a class="btn btn-primary" href="/contact/">Contact us</a>
  </div>
</section>
```

- **`ctaband-split`** puts the text on the left and the actions on the right from 768 px up. Below it, the band is centered.
- **`ctaband-muted`** sets the band on the muted surface, the quieter variant. The page's own button and link colors hold on it.

## Spacing and forced colors

- The band has `--theme-section-space` above and below. It keeps its padding after a section, because its background shows where it starts.
- Under forced colors the band's fill is replaced, so a border marks its top and bottom.

## From data

```js
createCTABand("cta-host", {
    title: "Bring your enterprise to Knobby",
    lede: "One platform under every app, with every change in view.",
    actions: [{ text: "Sign in", href: "/signin/", primary: true }, { text: "Contact us", href: "/contact/" }],
});
```

## Options

| Option | Type | Default | Description |
|--------|------|---------|-------------|
| `title` | `string` | required | The heading. It names the band. |
| `titleId` | `string` | a generated id | The heading's id. |
| `level` | `2`, `3` or `4` | `2` | The heading's level. |
| `lede` | `string` | none | One sentence under the heading. |
| `actions` | `{ text, href?, primary? }[]` | none | Up to two actions. |
| `split` | `boolean` | `false` | Adds `ctaband-split`. |
| `muted` | `boolean` | `false` | Adds `ctaband-muted`. |
| `cssClass` | `string` | none | Extra classes on the root. |

An action with no `href` is a button, as when an agent writes it. A click on any action sends `action` with `{ text }`.

### What the factory refuses

The factory throws, naming the problem, when:

- `title` is missing or empty;
- `level` is not 2, 3 or 4;
- `actions` holds more than two, or more than one is `primary`.

## Handle

| Method | Description |
|--------|-------------|
| `getElement()` | The root `<section>`. |
| `on("action", handler)` | A click on an action sends `{ text }`. Returns the unsubscribe. |
| `destroy()` | Removes the band from the page. Idempotent. |

`setData` throws, since the content is options. `getState` returns `{}`.

## Accessibility

- The band is a `section` named by its heading.
- Its text, links, buttons and focus ring keep WCAG 2.2 AA contrast on the primary and the muted band, in light and dark modes.
- Under a coarse pointer, each action is 44 px tall.
- The band ships no motion. Usable at 320 px with no horizontal page scroll.
