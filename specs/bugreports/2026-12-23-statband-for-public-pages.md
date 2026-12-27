# StatBand: a row of headline figures for public pages

**Date**: 2026-12-23
**Component**: A new component, StatBand, in the Public Surfaces group.
**Severity**: A request, item 11 of the [public site sections set](2026-12-23-public-site-sections-overview.md). The website uses it once it has figures it can stand behind.
**Filed by**: Website team (www.knobby.io)

---

## What we ask

Please build a StatBand: a row of two to four large figures, each with a short label, such as "40% less time in status meetings".

## Why not MetricCard

MetricCard is a dashboard KPI card: compact, with trends, sparklines and loading states, filled by a script. A public page needs the opposite: few figures, very large, static, in the display scale, with a source note.

## Where the website uses it

On the home page and on capability pages, once there are customer results or platform figures that can be sourced. Every figure on the site must be true and attributable.

## What StatBand must do

1. Lay out two to four figures in a row from the medium breakpoint up, and two or one in a row below it.
2. Set each figure in the largest display size, with its label beneath in the item-title size.
3. Keep the figure and its label together for a screen reader, so "40%" is never read without "less time in status meetings". A description list or a list of `p` pairs inside one element both work. Please document the choice.
4. Offer an optional source line under the band, linked from each figure with a footnote mark.
5. Offer a plain look and a band look on the muted or emphasis surface from SiteSection.
6. Never animate a count up to the figure.

## Markup we propose

```html
<section class="statband" aria-label="Results">
  <dl class="statband-list">
    <div class="statband-item">
      <dt class="statband-label">less time in status meetings</dt>
      <dd class="statband-value">40%</dd>
    </div>
  </dl>
  <p class="statband-source">...</p>
</section>
```

The stylesheet shows the value above the label. The class names are suggestions.

## The contract every public request shares

1. **The CSS is the contract.** A static page links the stylesheet, writes the documented markup and loads no script.
2. **Variants are modifier classes.** The site's Content-Security-Policy and validator reject `style` attributes and inline custom properties.
3. **Theme tokens only.** Light and dark modes, WCAG 2.2 AA contrast, a visible boundary under `forced-colors: active`.
4. **Reflow.** Usable at 320 CSS pixels with no horizontal page scroll. 44 pixel touch targets under a coarse pointer.
5. **Structure.** A named `section`. The page chooses any heading level.
6. **Alignment.** Edges line up with every other public component at every width.
7. **No motion and no product content.**
