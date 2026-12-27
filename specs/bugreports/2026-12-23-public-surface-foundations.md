# Public surface foundations: a display scale, a shared content width and section rhythm

**Date**: 2026-12-23
**Component**: The Public Surfaces group as a whole: SiteHeader, MarketingHero, MediaFrame, SiteFooter, SiteSection and the new section components. A change to MarketingHero.
**Severity**: A request, and priority 1 of the [public site sections set](2026-12-23-public-site-sections-overview.md). Every new section component depends on it.
**Filed by**: Website team (www.knobby.io)

---

## What we ask

1. A display type scale for public pages.
2. One content width that every public component shares.
3. Tokens for the vertical rhythm of a hero and a section.
4. A larger MarketingHero for a home page, with room for a product image.

## Why now

The public components inherit the app's compact scale. That scale is right for a dense enterprise app and wrong for a product page.

| What | Today | Where it comes from |
|---|---|---|
| Body text | 15 pixels | `$font-size-base: 0.9375rem` in `src/scss/_variables.scss` |
| Hero title | 28 pixels | `.marketinghero-title` sets no size, so it takes `$h1-font-size: 1.75rem` |
| Hero padding | 40 pixels top and bottom, 24 on the sides | `padding: $spacer * 2.5 $spacer * 1.5` in `marketinghero.scss` |
| Content width | None | Each component pads its edges by 19.5 pixels and runs to the window's edge |

At 1440 pixels the www.knobby.io home page title is the size of an app page title, and a row of three cards is 450 pixels a card. At 1920 pixels it is wider still. Enterprise product pages set a large display title, centre their content in a fixed width, and leave generous space between sections.

## What the foundations must do

### Type

1. Offer a display scale for public surfaces, as tokens that every public component reads. A suggested range:
   - Hero title: about 40 pixels on a phone, rising to 56 or 64 pixels on a desktop, through `clamp()`.
   - Section title: about 28 pixels, rising to 36 or 40 pixels.
   - Item title, as in a FeatureGrid tile: about 18 to 20 pixels.
   - Lede: about 18 to 20 pixels.
2. Consider a 16 pixel base for running text on public pages, scoped so the app keeps its compact base. A class on `body`, such as `site-public`, would let a public page opt in.
3. Give the eyebrow one style that MarketingHero, SiteSection headers and FeatureRow all share.

### Width

4. Define one maximum content width as a token, for example 1200 to 1280 pixels, centred, with the current 19.5 pixel edge padding below it.
5. Make SiteHeader's bar, MarketingHero, SiteSection, every section component and SiteFooter respect it, so that their edges line up at every width.
6. Let a band's background run the full width of the window while its content stays within the content width.

### Rhythm

7. Offer tokens for the vertical padding of a hero and of a section, for example 64 to 96 pixels on a desktop and 40 to 48 pixels on a phone.
8. Let sections that follow one another need no spacing classes from the page.

### MarketingHero

9. Use the display scale for the title and the lede.
10. Add a modifier for a home page hero, such as `marketinghero-display`, with the largest title and more vertical space.
11. In a split layout, let the aside be wider than the text column, for example 7 to 5, so that a product MediaFrame reads well. Today the columns are equal.
12. Offer an optional band background from the theme tokens, in light and dark modes. A quiet surface, not a gradient.

### Documentation

13. Publish one sample public page that uses every Public Surfaces component together, in light and dark modes, at 320, 768, 1440 and 1920 pixels. It becomes the reference for what good looks like.

## The contract every public request shares

1. **The CSS is the contract.** A static page links the stylesheet, writes the documented markup and loads no script.
2. **Variants are modifier classes.** The site's Content-Security-Policy and validator reject `style` attributes and inline custom properties.
3. **Theme tokens only.** Light and dark modes, WCAG 2.2 AA contrast, a visible boundary under `forced-colors: active`.
4. **Reflow.** Usable at 320 CSS pixels with no horizontal page scroll. 44 pixel touch targets under a coarse pointer.
5. **Structure.** A region is a `section` named by its heading. The page chooses heading levels.
6. **Alignment.** Edges line up with every other public component at every width.
7. **No motion and no product content.**

## How we will use it

The website adds `site-public` to `body` if you offer it, and uses `marketinghero-display` on the home page. It removes its own `px-4 py-4` wrapper once SiteSection ships.
