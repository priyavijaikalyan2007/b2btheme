# FeatureGrid: a grid of short items for public pages

**Date**: 2026-12-23
**Component**: A new component, FeatureGrid, in the Public Surfaces group.
**Severity**: A request, item 3 of the [public site sections set](2026-12-23-public-site-sections-overview.md).
**Filed by**: Website team (www.knobby.io)

---

## What we ask

Please build a FeatureGrid: a set of short items in two, three or four columns. Each item has an optional icon, a title, a sentence or two, and an optional link or badge.

## Where the website uses it

- **Home:** three audiences, four platform capabilities, and the trust points.
- **Platform:** each capability as a linked tile, with a "Coming soon" badge where it applies.
- **A capability page:** related capabilities.
- **Roadmap:** the items in each status.
- **Vision:** numbered beliefs.
- **Support and Contact:** the channels, as linked tiles.

It is the most used section on the site.

## Why Bootstrap cards are not enough

The MarketingHero PRD left cards and grids to Bootstrap. On 22 December 2026 the website built this pattern from `.row`, `.col-*` and `.card`. The owner judged the result to lack taste. These are the reasons:

- **No icon treatment.** Bootstrap has no icon tile with a size and colour from the theme.
- **No item scale.** The title, text and link of an item have no shared sizes, so each page invents them.
- **No linked tile.** A whole tile that acts as one link, with one focus stop, needs care that Bootstrap leaves to the page.
- **Class noise.** Each item needs about ten utility classes, and a page with three grids repeats them thirty times. A theme change cannot reach them.

## What FeatureGrid must do

### Layout

1. Offer column counts as modifiers: `featuregrid-cols-2`, `featuregrid-cols-3` and `featuregrid-cols-4`. Below the medium breakpoint, show one column. Show at most two columns until the large breakpoint.
2. Give items in a row equal height, and align their links to the bottom.
3. Offer two looks:
   - **Plain,** the default: an icon and text with no box. For audiences and trust points.
   - **Tiles,** `featuregrid-tiles`: each item on a raised surface with a border. For linked capabilities and channels.

### Item parts

4. **Icon:** a Bootstrap Icons glyph in a square tile, coloured from the theme tokens and hidden from assistive technology.
5. **Title:** the item's heading, in the foundations item size.
6. **Text:** one or two sentences in a muted colour that keeps AA contrast.
7. **Link:** an optional text link, with an arrow added by the stylesheet.
8. **Badge:** an optional label such as "Coming soon", which carries its meaning in text and not in colour alone.

### Linked tile

9. With `featuregrid-linked`, the whole tile is clickable through the title's link. Keep one focus stop for each tile, on the title link, and show the focus ring around the whole tile.

### Numbered

10. On an `ol`, with `featuregrid-numbered`, show each item's number in a large display figure in place of the icon. The numbers come from the list, so a screen reader announces them once.

## Markup we propose

```html
<ul class="featuregrid featuregrid-cols-3 featuregrid-tiles featuregrid-linked">
  <li class="featuregrid-item">
    <span class="featuregrid-icon bi bi-diagram-3" aria-hidden="true"></span>
    <h3 class="featuregrid-title"><a href="/platform/diagrams/">Diagrams</a></h3>
    <p class="featuregrid-text">Draw and connect architecture and flow diagrams.</p>
  </li>
  <li class="featuregrid-item">
    <span class="featuregrid-icon bi bi-plug" aria-hidden="true"></span>
    <h3 class="featuregrid-title"><a href="/platform/mcp/">MCP</a></h3>
    <p class="featuregrid-badge">Coming soon</p>
    <p class="featuregrid-text">Connect AI agents to the platform.</p>
  </li>
</ul>
```

The class names are suggestions. Please choose your own and document them.

## The contract every public request shares

1. **The CSS is the contract.** A static page links the stylesheet, writes the documented markup and loads no script.
2. **Variants are modifier classes.** The site's Content-Security-Policy and validator reject `style` attributes and inline custom properties.
3. **Theme tokens only.** Light and dark modes, WCAG 2.2 AA contrast, a visible boundary under `forced-colors: active`.
4. **Reflow.** Usable at 320 CSS pixels with no horizontal page scroll. 44 pixel touch targets under a coarse pointer.
5. **Structure.** A list, with each item's heading at the level the page chooses: `h3` under a section's `h2`, or `h2` on its own.
6. **Alignment.** Edges line up with every other public component at every width.
7. **No motion and no product content.**
