<!--
SPDX-FileCopyrightText: 2026 Priya Vijai Kalyan <priyavijai.kalyan2007@proton.me>
SPDX-FileCopyrightText: 2026 Outcrop Inc
SPDX-License-Identifier: MIT
-->

<!-- AGENT: Documentation for the Testimonials component — customer quotes on a public page, CSS-first. -->

<!-- ⚓ COMPONENT: Testimonials -->
<!-- 📜 PURPOSE: Markup contract for a featured quote and a grid of quotes, each tied to its source. -->
<!-- 🔗 RELATES: [[LogoCloud]], [[SiteSection]], specs/testimonials.prd.md -->

# Testimonials

Customer quotes on a public page: one featured quote, or a grid of two or
three in equal tiles. Each quote is a `figure`, with the quote in a
`blockquote` and its source in the `figcaption`: the person's name, role and
organization, with an optional photo, logo and link. The stylesheet adds the
quotation marks. Quotes never rotate.

**The CSS is the contract; the JS is a convenience.** Testimonials needs no
script. A static page links the stylesheet and writes the markup below. The
factory renders the same markup from data. A unit test compares each markup
block below with the factory's own.

## Assets

| Asset | Path |
|-------|------|
| CSS | `components/testimonials/testimonials.css` |
| JS (optional) | `components/testimonials/testimonials.js` |
| Types | `components/testimonials/testimonials.d.ts` |

## Requirements

- **Bootstrap CSS**, for the `--theme-*` tokens and the page tokens.
- Does **not** require Bootstrap JS or Bootstrap Icons.
- No inline script, no inline style and no inline event handler, so it works under a strict Content-Security-Policy.

## Canonical markup

Put quotes in a SiteSection, so their edges line up with the header, the hero and the footer.

### A featured quote

```html
<section class="testimonials testimonials-featured" aria-label="What customers say">
  <figure class="testimonials-item">
    <blockquote class="testimonials-quote"><p>Every change is in view, so nothing is lost between people and agents.</p></blockquote>
    <figcaption class="testimonials-source">
      <img class="testimonials-photo" src="/people/sample.webp" alt="" loading="lazy" decoding="async">
      <span class="testimonials-name">Sample Person</span>
      <span class="testimonials-role">Product lead, Example Corp</span>
    </figcaption>
    <div class="testimonials-logo">
      <img class="testimonials-light" src="/logos/example-light.svg" alt="" loading="lazy" decoding="async">
      <img class="testimonials-dark" src="/logos/example-dark.svg" alt="" loading="lazy" decoding="async">
    </div>
    <p class="testimonials-more"><a class="testimonials-link" href="/stories/example/">Read the story</a></p>
  </figure>
</section>
```

- **The region is a `section`,** named by `aria-label`, or by a heading with `aria-labelledby`.
- **Each quote is a `figure`,** so its source is tied to it. Write the quote with no quotation marks: the stylesheet adds them, so the text stays clean to copy and translate.
- **The caption** names the person, their role and their organization.
- **The photo and the logo are decoration,** with empty alt text, since the caption names the person and the organization. The logo's light and dark copies swap as LogoCloud's do.
- **The link** is optional, such as "Read the story".
- **`testimonials-featured`** holds one quote, centered, at a larger size.

### A grid of quotes

```html
<section class="testimonials testimonials-grid" aria-label="What teams say">
  <figure class="testimonials-item">
    <blockquote class="testimonials-quote"><p>We plan with our agents now.</p></blockquote>
    <figcaption class="testimonials-source">
      <span class="testimonials-name">Sample Person</span>
      <span class="testimonials-role">Engineering manager</span>
    </figcaption>
  </figure>
  <figure class="testimonials-item">
    <blockquote class="testimonials-quote"><p>Every step has a record.</p></blockquote>
    <figcaption class="testimonials-source">
      <span class="testimonials-name">Another Person</span>
      <span class="testimonials-role">Operations, Sample Org</span>
    </figcaption>
  </figure>
</section>
```

- **`testimonials-grid`** sets two or three quotes in equal tiles on the raised surface. Below 768 px they stack in one column.
- **No carousel.** Quotes never rotate by themselves.

## Bands

Quotes work on the page surface and on both SiteSection bands. On the emphasis band, the tiles drop their fill, and their borders and the link take the band's ink.

## From data

```js
createTestimonials("quotes-host", {
    label: "What customers say",
    layout: "featured",
    items: [{
        quote: "Every change is in view, so nothing is lost between people and agents.",
        name: "Sample Person", role: "Product lead", organization: "Example Corp",
        photo: "/people/sample.webp",
        logo: { src: "/logos/example-light.svg", dark: "/logos/example-dark.svg" },
        link: { text: "Read the story", href: "/stories/example/" },
    }],
});
```

## Options

| Option | Type | Default | Description |
|--------|------|---------|-------------|
| `label` | `string` | required | The region's name. |
| `layout` | `"grid"` or `"featured"` | `"grid"` | One featured quote, or a grid of up to three. |
| `items` | `TestimonialsItem[]` | required | One for a featured layout, up to three for a grid. An empty grid draws nothing yet. |
| `cssClass` | `string` | none | Extra classes on the root. |

An item is `{ quote, name, role?, organization?, photo?, logo?, link? }`. `logo` is `{ src, dark? }` and `link` is `{ text, href }`. The factory writes the quote as one paragraph of plain text, and the role line as the role and the organization, joined by a comma.

### What the factory refuses

The factory throws, naming the problem, when:

- `label` is missing or empty;
- `items` is not a list, or an item has no `quote` or no `name`;
- `layout` is not `"grid"` or `"featured"`;
- a featured layout holds other than one quote, or a grid more than three.

## Handle

| Method | Description |
|--------|-------------|
| `getElement()` | The root `<section>`. |
| `destroy()` | Removes the quotes from the page. Idempotent. |

## Accessibility

- Each quote is a `figure` with a `blockquote` and a `figcaption`, so the source is tied to the quote.
- The photo and the logo have empty alt text, since the caption names the person and the organization.
- All text keeps WCAG 2.2 AA contrast in light and dark modes.
- Under a coarse pointer, the link is 44 px tall.
- Quotes never move by themselves. Usable at 320 px with no horizontal page scroll.
