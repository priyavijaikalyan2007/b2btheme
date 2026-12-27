# CTABand: a closing call to action for public pages

**Date**: 2026-12-23
**Component**: A new component, CTABand, in the Public Surfaces group.
**Severity**: A request, item 5 of the [public site sections set](2026-12-23-public-site-sections-overview.md).
**Filed by**: Website team (www.knobby.io)

---

## What we ask

Please build a CTABand: a strong band near the end of a page with a heading, one sentence and up to two actions.

## Where the website uses it

At the end of the home page and of the Platform, capability, Roadmap, Vision and Compare pages, just before SiteFooter. For example: "Bring your enterprise to Knobby", with "Sign in" and "Contact us".

## Why it needs to be a component

The band stands out because it sits on a strong surface, such as the primary colour or an inverse surface. Bootstrap's buttons are designed for the page's normal surface. On a primary background, `btn-primary` disappears and `btn-outline-secondary` can fail contrast. The band needs button styles that the theme has checked against its own surface, in light and dark modes. The website cannot add them.

## What CTABand must do

1. Offer two layouts: centred, and split with the text on the left and the actions on the right from the medium breakpoint up.
2. Offer at least one strong surface from the theme tokens. A quieter variant, such as the muted surface, is welcome too.
3. Restyle the primary and secondary actions inside the band so that both keep AA contrast and a visible focus ring on the band's surface.
4. Run the background the full width of the window, and keep the content within the shared content width from the [foundations request](2026-12-23-public-surface-foundations.md).
5. Keep a boundary under `forced-colors: active`, where the band's colour is replaced.

## Markup we propose

```html
<section class="ctaband ctaband-split" aria-labelledby="cta-title">
  <div class="ctaband-text">
    <h2 class="ctaband-title" id="cta-title">Bring your enterprise to Knobby</h2>
    <p class="ctaband-lede">...</p>
  </div>
  <div class="ctaband-actions">
    <a class="btn btn-primary" href="https://prod.knobby.io/">Sign in</a>
    <a class="btn btn-outline-secondary" href="/contact/">Contact us</a>
  </div>
</section>
```

The page writes the ordinary button classes, and the band restyles them. The class names are suggestions.

## The contract every public request shares

1. **The CSS is the contract.** A static page links the stylesheet, writes the documented markup and loads no script.
2. **Variants are modifier classes.** The site's Content-Security-Policy and validator reject `style` attributes and inline custom properties.
3. **Theme tokens only.** Light and dark modes, WCAG 2.2 AA contrast, a visible boundary under `forced-colors: active`.
4. **Reflow.** Usable at 320 CSS pixels with no horizontal page scroll. 44 pixel touch targets under a coarse pointer.
5. **Structure.** A `section` named by its heading. The page chooses the heading level.
6. **Alignment.** Edges line up with every other public component at every width.
7. **No motion and no product content.**
