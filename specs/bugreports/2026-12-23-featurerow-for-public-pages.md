# FeatureRow: a product image beside text, for public pages

**Date**: 2026-12-23
**Component**: A new component, FeatureRow, in the Public Surfaces group. It holds a MediaFrame.
**Severity**: A request, item 4 of the [public site sections set](2026-12-23-public-site-sections-overview.md).
**Filed by**: Website team (www.knobby.io)

---

## What we ask

Please build a FeatureRow: a MediaFrame on one side and text on the other. The text has an eyebrow, a heading, a short paragraph, an optional list of points and an optional link. Rows alternate sides down a page.

## Where the website uses it

- **Home:** one row for each shipped app, Thinker, Checklists and Diagrams, each with its live screenshot.
- **A capability page:** one row for each thing the capability does.
- **Compare:** one row for each main difference.

The product on screen is what makes an enterprise product page credible. Today the site shows screenshots in a single column, with nothing beside them.

## What FeatureRow must do

### Layout

1. Place the text and the media side by side from the large breakpoint up, centred on each other vertically.
2. Offer `featurerow-reverse` to put the media on the left, so rows can alternate.
3. Give the media the wider column, for example 7 to 5, with a modifier for equal columns.
4. Below the large breakpoint, stack the text first and the media after it, whatever the modifier.
5. Keep the DOM order text then media in both orientations, so the reading order never changes.

### Text parts

6. **Eyebrow:** the shared foundations eyebrow, such as "Apps".
7. **Heading:** at the level the page chooses, in the foundations section-title size or one step below.
8. **Paragraph:** within a readable measure.
9. **Points:** an optional list with a check mark added by the stylesheet. The mark is decorative, since the list carries the meaning.
10. **Link:** an optional text link with an arrow, or up to two buttons.

### Media

11. Hold a MediaFrame, with its light and dark images and its "Video coming soon" placeholder, unchanged.
12. Let the media bleed a little past the column edge on wide screens, if that suits the theme. This is optional.

## Markup we propose

```html
<section class="featurerow" aria-labelledby="row-thinker">
  <div class="featurerow-text">
    <h3 class="featurerow-title" id="row-thinker">Thinker</h3>
    <p class="featurerow-eyebrow">Apps</p>
    <p>Capture ideas and work them into plans with your team.</p>
    <ul class="featurerow-points">
      <li>...</li>
    </ul>
    <a class="featurerow-link" href="/platform/thinker/">Explore Thinker</a>
  </div>
  <div class="featurerow-media">
    <figure class="mediaframe mediaframe-ratio-16x9">...</figure>
  </div>
</section>
```

The eyebrow follows the heading in the DOM, as in MarketingHero, and is lifted above it on screen. The class names are suggestions.

## The contract every public request shares

1. **The CSS is the contract.** A static page links the stylesheet, writes the documented markup and loads no script.
2. **Variants are modifier classes.** The site's Content-Security-Policy and validator reject `style` attributes and inline custom properties.
3. **Theme tokens only.** Light and dark modes, WCAG 2.2 AA contrast, a visible boundary under `forced-colors: active`.
4. **Reflow.** Usable at 320 CSS pixels with no horizontal page scroll. 44 pixel touch targets under a coarse pointer.
5. **Structure.** A `section` named by its heading. The page chooses the heading level.
6. **Alignment.** Edges line up with every other public component at every width.
7. **No motion and no product content.**
