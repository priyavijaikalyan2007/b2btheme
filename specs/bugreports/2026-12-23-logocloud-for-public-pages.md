# LogoCloud: a row of customer or partner logos for public pages

**Date**: 2026-12-23
**Component**: A new component, LogoCloud, in the Public Surfaces group.
**Severity**: A request, item 9 of the [public site sections set](2026-12-23-public-site-sections-overview.md). The website uses it once it has customers or partners it may name.
**Filed by**: Website team (www.knobby.io)

---

## What we ask

Please build a LogoCloud: a short heading and a row of organization logos, such as "Trusted by" or "Works with".

## Where the website uses it

Under the home page hero, and on the Platform page for integrations. The website shows only true claims, so it adds logos as customers and partners give permission. The component should be ready before then.

## What LogoCloud must do

1. Lay out 4 to 12 logos in a row that wraps, centred or aligned left, evenly spaced, at a common visual height.
2. Show each logo in one muted tone by default, so that no brand's colours dominate the page. Offer a modifier for full colour.
3. Work in light and dark modes. Accept a light and a dark file for a logo, with the same `-light` and `-dark` rule that MediaFrame uses, because many logos are not legible on both surfaces.
4. Give every logo an `alt` with the organization's name. If a logo is a link, the link's name is the organization's name.
5. Offer a heading above the row in the foundations eyebrow style, and an optional count line such as "and 40 more".
6. Keep logos legible at 320 pixels, by wrapping to two or three in a row and never shrinking below a legible size.

## Markup we propose

```html
<section class="logocloud" aria-labelledby="logos-title">
  <h2 class="logocloud-title" id="logos-title">Trusted by</h2>
  <ul class="logocloud-list">
    <li class="logocloud-item">
      <img class="logocloud-light" src="/assets/logos/example-light.svg" alt="Example Corp">
      <img class="logocloud-dark" src="/assets/logos/example-dark.svg" alt="Example Corp">
    </li>
  </ul>
</section>
```

The class names are suggestions. Please document how the pair of light and dark images keeps a screen reader from announcing the name twice.

## The contract every public request shares

1. **The CSS is the contract.** A static page links the stylesheet, writes the documented markup and loads no script.
2. **Variants are modifier classes.** The site's Content-Security-Policy and validator reject `style` attributes and inline custom properties.
3. **Theme tokens only.** Light and dark modes, WCAG 2.2 AA contrast, a visible boundary under `forced-colors: active`.
4. **Reflow.** Usable at 320 CSS pixels with no horizontal page scroll. 44 pixel touch targets under a coarse pointer.
5. **Structure.** A `section` named by its heading, holding a list. The page chooses the heading level.
6. **Alignment.** Edges line up with every other public component at every width.
7. **No motion and no product content.** No auto-scrolling marquee.
