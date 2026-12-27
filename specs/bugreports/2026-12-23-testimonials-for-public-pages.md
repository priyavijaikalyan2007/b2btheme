# Testimonials: customer quotes for public pages

**Date**: 2026-12-23
**Component**: A new component, Testimonials, in the Public Surfaces group.
**Severity**: A request, item 10 of the [public site sections set](2026-12-23-public-site-sections-overview.md). The website uses it once customers give quotes it may publish.
**Filed by**: Website team (www.knobby.io)

---

## What we ask

Please build Testimonials: one featured quote, or a grid of two or three, each with the person's name, role, organization and an optional photo and logo.

## Where the website uses it

On the home page between the platform and the closing call to action, and on capability pages. Quotes are added only with the customer's written permission.

## What Testimonials must do

1. Offer a **featured** layout: one large quote, centred or beside a photo, in the foundations display scale for quotes.
2. Offer a **grid** layout: two or three quotes in equal tiles, one column below the medium breakpoint.
3. Mark up each quote as `figure` with `blockquote` and `figcaption`, so the source is tied to the quote.
4. Show the person's name, role and organization in the caption. The photo is optional and decorative, since the caption names the person. The organization's logo is optional and uses LogoCloud's light and dark rule.
5. Add quotation marks with the stylesheet, not in the text, so the text stays clean for copying and translation.
6. Offer an optional link per quote, such as "Read the story".
7. Never rotate quotes automatically. No carousel.

## Markup we propose

```html
<section class="testimonials testimonials-featured" aria-label="What customers say">
  <figure class="testimonials-item">
    <blockquote class="testimonials-quote"><p>...</p></blockquote>
    <figcaption class="testimonials-source">
      <img class="testimonials-photo" src="/assets/people/example.webp" alt="">
      <span class="testimonials-name">Name Surname</span>
      <span class="testimonials-role">Role, Organization</span>
    </figcaption>
  </figure>
</section>
```

The class names are suggestions.

## The contract every public request shares

1. **The CSS is the contract.** A static page links the stylesheet, writes the documented markup and loads no script.
2. **Variants are modifier classes.** The site's Content-Security-Policy and validator reject `style` attributes and inline custom properties.
3. **Theme tokens only.** Light and dark modes, WCAG 2.2 AA contrast, a visible boundary under `forced-colors: active`.
4. **Reflow.** Usable at 320 CSS pixels with no horizontal page scroll. 44 pixel touch targets under a coarse pointer.
5. **Structure.** A named `section` of `figure` elements. The page chooses any heading level.
6. **Alignment.** Edges line up with every other public component at every width.
7. **No motion and no product content.**
