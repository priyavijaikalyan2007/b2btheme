# A content region for public pages, and a style for a section's current location

**Date**: 2026-12-22
**Component**: A new component, SiteSection, in the Public Surfaces group beside SiteHeader, MarketingHero, MediaFrame and SiteFooter. A small change to SiteHeader.
**Severity**: A request. Nothing is broken. The first release of www.knobby.io works without it, but long text reads poorly on wide screens.
**Filed by**: Website team (www.knobby.io)

---

## What we ask

1. Please build a SiteSection: the region that holds a public page's text, tables and media between MarketingHero and SiteFooter.
2. Please let SiteHeader show a link with `aria-current="location"`, as it shows `aria-current="page"`.

Please follow the contract of the other public components. The stylesheet is the deliverable, and a static page that writes the documented markup gets the same result.

## Why now

SiteHeader, MarketingHero and SiteFooter pad their edges by 19.5 pixels. On 22 December 2026, www.knobby.io matched that edge with the Bootstrap utility `px-4` on a plain `div`. That works, but it has two problems:

- **The edge is copied, not shared.** If the theme changes the padding of the public components, the website's body no longer lines up, and nothing tells us.
- **Text has no measure.** At 1440 pixels, a paragraph runs the full width of the window, about 200 characters a line. MarketingHero keeps its lede to 60ch. The body has nothing like it.

The website has no local CSS, so it cannot fix either problem itself.

## What SiteSection must do

### Layout

1. Pad its edges with the same token as SiteHeader, MarketingHero and SiteFooter, so all four line up at every width.
2. Keep running text to a readable measure, such as 65ch to 75ch, aligned with the left edge of the hero and not centered.
3. Let a wide child use the full width of the section: a table, a MediaFrame, a code block, or a grid of cards.
4. Offer a vertical rhythm between sections that matches MarketingHero, so that a page of several sections needs no spacing classes.
5. Offer an optional muted background for alternate sections, from the theme tokens, in light and dark modes.

### Content

6. Style the elements that Markdown produces inside it: headings `h2` to `h4`, paragraphs, lists, block quotes, tables, inline code and code blocks, and links.
7. Keep heading anchors usable under a sticky SiteHeader. `--siteheader-height` already covers this through `scroll-padding-top`.

### Accessibility

8. Use a `section` element, named by its heading through `aria-labelledby` when it has one.
9. Keep the contrast of all text and links at WCAG 2.2 AA in light and dark modes.

## SiteHeader: the current location

The website marks the section of a deeper page. On `/platform/explorer/`, the Platform link carries `aria-current="location"`, because the page is inside that section. SiteHeader styles only `aria-current="page"`, so a visitor on a deeper page sees no current section.

10. Please give a link with `aria-current="location"` the same bar as `aria-current="page"`, or a lighter version of it.

## How we will use it

```html
<main id="main-content">
  <section class="marketinghero">...</section>
  <section class="sitesection" aria-labelledby="what-it-does">
    <h2 id="what-it-does">What it does today</h2>
    <p>...</p>
    <figure class="mediaframe">...</figure>
  </section>
</main>
```

When SiteSection ships, the website replaces its `px-4 py-4` wrapper with it and drops its own spacing classes.

---

## Added on 23 December 2026

This request is now item 2 of the [public site sections set](2026-12-23-public-site-sections-overview.md). It depends on the [foundations request](2026-12-23-public-surface-foundations.md) for its width, type and rhythm. The owner's review of the first release asked for distinct sections with their own backgrounds and headings, so SiteSection takes on these items too.

### A section header

11. Offer a header for a section: an eyebrow, a heading and a lede of one or two sentences, in the foundations sizes. The eyebrow follows the heading in the DOM and is lifted above it on screen, as in MarketingHero.
12. Offer it aligned left, the default, or centred with `sitesection-header-centered`. A centred header suits a grid of features beneath it.
13. Leave room below the header for any section component: FeatureGrid, FeatureRow, StackDiagram, FAQList, ComparisonTable or a MediaFrame.

### Band backgrounds

14. Item 5 asked for a muted background. Please also offer an emphasis band, such as `sitesection-emphasis`, on a stronger surface from the tokens, for one statement a page wants to stand out. Text and links inside it keep AA contrast.
15. Run each band's background the full width of the window, and keep its content within the shared content width.

### Width

16. Offer `sitesection-prose` for long text, such as the Vision and Legal pages, which keeps the whole section to the readable measure of item 2. A section without it is wide, for grids and media.

### Pull quote

17. Style a pull quote for long text: a `blockquote` with `sitesection-pullquote`, set larger than the body, with an optional attribution in `figcaption` or `cite`.

### Markup we propose

```html
<section class="sitesection sitesection-muted" aria-labelledby="platform-title">
  <header class="sitesection-header sitesection-header-centered">
    <h2 class="sitesection-title" id="platform-title">One platform under every app</h2>
    <p class="sitesection-eyebrow">Enterprise platform</p>
    <p class="sitesection-lede">...</p>
  </header>
  <ul class="featuregrid featuregrid-cols-4">...</ul>
</section>
```
