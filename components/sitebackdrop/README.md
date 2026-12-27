<!-- AGENT: README for SiteBackdrop, a faint image fixed behind a whole public page. -->

# SiteBackdrop

A light and a dark image, fixed behind a whole public page, faint enough that every component above it stays readable. The page writes it as markup, so it needs no inline style and works under a Content-Security-Policy with no `unsafe-inline`. It is decoration only.

For a picture beside text, use MediaFrame. For a band of color, use a SiteSection band.

## Assets

| Asset | Path |
|-------|------|
| CSS | `components/sitebackdrop/sitebackdrop.css` |
| JS | `components/sitebackdrop/sitebackdrop.js` (optional) |
| Types | `components/sitebackdrop/sitebackdrop.d.ts` |

## Requirements

- The theme's `css/custom.css`.
- No script. `sitebackdrop.js` only renders the same markup from data.

## Canonical markup

### A backdrop

```html
<div class="sitebackdrop" aria-hidden="true">
  <img class="sitebackdrop-light" src="/art/backdrop-light.webp" alt="" width="2048" height="2048" decoding="async">
  <img class="sitebackdrop-dark" src="/art/backdrop-dark.webp" alt="" width="2048" height="2048" decoding="async">
</div>
```

- **Write it first in `<body>`,** as a direct child. It is fixed behind everything, from SiteHeader to SiteFooter.
- **Decoration only:** `aria-hidden="true"` and `alt=""`, so assistive technology never meets it. It takes no focus and no clicks.
- **The two images** are the light and the dark copy. The stylesheet shows the one that matches `data-bs-theme`, and ThemeToggle switches it at once. One image needs no class: leave out the `sitebackdrop-dark` image and the `sitebackdrop-light` class.
- **It covers the window** from its center at every width, with no sideways scroll. An `img` cannot repeat, so make the image large enough for a wide window, such as 2048 pixels square.
- **The theme keeps it faint:** the image shows at half opacity over the page's background. Make the image low in contrast as well, so text above it keeps AA contrast in both modes.
- **It never moves:** no parallax and no animation.
- **Forced colors and print** hide it.

## The page above it

- **A plain SiteSection and a plain MarketingHero** let the backdrop show through on a page that has one. On a page without one they keep the page's background, exactly as before.
- **The bands** (SiteSection's muted and emphasis bands, CTABand, MarketingHero's band), SiteHeader and SiteFooter keep their own backgrounds above it.

## From data

```javascript
createSiteBackdrop(document.body, {
    image: { src: "/art/backdrop-light.webp", dark: "/art/backdrop-dark.webp", width: 2048, height: 2048 },
});
```

The factory puts the same markup first in the container, usually `document.body`.

## Options

| Option | Type | Default | Description |
|--------|------|---------|-------------|
| `image` | `{ src, dark?, width, height }` | required | The image, its dark copy, and its own size. |
| `cssClass` | `string` | none | Extra classes on the root. |

### What the factory refuses

- No `image.src`, or no `image.width` and `image.height`.
- A second backdrop on the page. One page has one.

## Handle

| Method | Description |
|--------|-------------|
| `destroy()` | Removes the backdrop. Idempotent. |
| `getElement()` | The root `div`, or `null` after `destroy()`. |

## Accessibility

- Hidden from assistive technology, and never focusable or clickable.
- Text above it keeps its contrast: the theme halves the image, and the image should be low in contrast.
- Forced colors hide it, so the system's colors are never under a picture.
