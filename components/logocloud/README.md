<!--
SPDX-FileCopyrightText: 2026 Priya Vijai Kalyan <priyavijai.kalyan2007@proton.me>
SPDX-FileCopyrightText: 2026 Outcrop Inc
SPDX-License-Identifier: MIT
-->

<!-- AGENT: Documentation for the LogoCloud component — a heading over a row of organization logos, CSS-first. -->

<!-- ⚓ COMPONENT: LogoCloud -->
<!-- 📜 PURPOSE: Markup contract for the row, the muted tone, light and dark logos, links and the count line. -->
<!-- 🔗 RELATES: [[MediaFrame]], [[SiteSection]], specs/logocloud.prd.md -->

# LogoCloud

A short heading, such as "Trusted by" or "Works with", over a row of
organization logos. The logos share one height and one muted tone by
default, so no brand's colors take over the page. Each logo can have a light
and a dark copy, which follow the theme as MediaFrame's images do.

**The CSS is the contract; the JS is a convenience.** LogoCloud needs no
script. A static page links the stylesheet and writes the markup below. The
factory renders the same markup from data. A unit test compares each markup
block below with the factory's own.

## Assets

| Asset | Path |
|-------|------|
| CSS | `components/logocloud/logocloud.css` |
| JS (optional) | `components/logocloud/logocloud.js` |
| Types | `components/logocloud/logocloud.d.ts` |

## Requirements

- **Bootstrap CSS**, for the `--theme-*` tokens.
- Does **not** require Bootstrap JS or Bootstrap Icons.
- No inline script, no inline style and no inline event handler, so it works under a strict Content-Security-Policy.

## Canonical markup

Put a logo cloud in a SiteSection, so its edges line up with the header, the hero and the footer.

### Logos with a light and a dark copy

```html
<section class="logocloud" aria-labelledby="logos-title">
  <h2 class="logocloud-title" id="logos-title">Trusted by</h2>
  <ul class="logocloud-list">
    <li class="logocloud-item">
      <img class="logocloud-light" src="/logos/example-light.svg" alt="Example Corp" width="160" height="40" loading="lazy" decoding="async">
      <img class="logocloud-dark" src="/logos/example-dark.svg" alt="Example Corp" width="160" height="40" loading="lazy" decoding="async">
    </li>
    <li class="logocloud-item">
      <img src="/logos/sample.svg" alt="Sample Org" loading="lazy" decoding="async">
    </li>
  </ul>
  <p class="logocloud-more">and 40 more</p>
</section>
```

- **The region is a `section`,** named by its heading. The heading takes the shared eyebrow style.
- **Every image's `alt` is the organization's name.**
- **The two images** are the light and the dark logo. The stylesheet shows the one that matches `data-bs-theme`, as MediaFrame does, and sets the other to `display: none`. A screen reader skips an element with `display: none`, so it hears the name once. On SiteSection's emphasis band, which is the inverse surface, the pair swaps the other way.
- **One image** needs no class.
- **The row** wraps, with every logo 40 px tall, and up to 160 px wide. On a narrow window two or three sit on a line, and none shrinks below that height.
- **`logocloud-more`** is an optional line under the row, such as "and 40 more".

### Linked logos, aligned left, in full color

```html
<section class="logocloud logocloud-start logocloud-color" aria-labelledby="works-title">
  <h2 class="logocloud-title" id="works-title">Works with</h2>
  <ul class="logocloud-list">
    <li class="logocloud-item">
      <a href="/integrations/sample/"><img src="/logos/sample.svg" alt="Sample Org" loading="lazy" decoding="async"></a>
    </li>
  </ul>
</section>
```

- **A logo in a link** gives the link the organization's name, from the image's `alt`. With a light and a dark copy inside the link, only the one that shows names it.
- **`logocloud-start`** aligns the heading and the row left. They are centered by default.
- **`logocloud-color`** shows each logo in its own colors, in place of the muted tone.

## From data

```js
createLogoCloud("logos-host", {
    title: "Trusted by",
    logos: [
        { name: "Example Corp", src: "/logos/example-light.svg", dark: "/logos/example-dark.svg",
          width: 160, height: 40 },
        { name: "Sample Org", src: "/logos/sample.svg" },
    ],
    more: "and 40 more",
});
```

## Options

| Option | Type | Default | Description |
|--------|------|---------|-------------|
| `title` | `string` | required | The heading. It names the region. |
| `titleId` | `string` | a generated id | The heading's id. |
| `level` | `2`, `3` or `4` | `2` | The heading's level. |
| `logos` | `LogoCloudLogo[]` | required | `{ name, src, dark?, width?, height?, href? }`. An empty list draws the heading only. |
| `more` | `string` | none | The line under the row. |
| `start` | `boolean` | `false` | Adds `logocloud-start`. |
| `color` | `boolean` | `false` | Adds `logocloud-color`. |
| `cssClass` | `string` | none | Extra classes on the root. |

A logo with no `href` is not a link, as when an agent writes it. Images load lazily.

### What the factory refuses

The factory throws, naming the problem, when:

- `title` is missing or empty, or `level` is not 2, 3 or 4;
- `logos` is not a list;
- a logo has no `name` or no `src`.

## Handle

| Method | Description |
|--------|-------------|
| `getElement()` | The root `<section>`. |
| `destroy()` | Removes the logo cloud from the page. Idempotent. |

## Accessibility

- A `section` named by its heading, holding a list of logos.
- Each logo's alt text is the organization's name, read once even with a light and a dark copy.
- A linked logo takes the theme's focus ring, and under a coarse pointer it is 44 px tall.
- Logos are exempt from WCAG's contrast rules, as logotypes. The muted tone and the dark copies keep them legible on both themes.
- The row ships no motion. Usable at 320 px with no horizontal page scroll.
