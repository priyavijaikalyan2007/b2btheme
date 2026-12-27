# Public site sections: the full set www.knobby.io needs

**Date**: 2026-12-23
**Component**: Several new components in the Public Surfaces group, a foundations change shared by all of them, and an addition to the SiteSection request.
**Severity**: A request, and the website's top priority with the theme team. The site works today, but the owner judged its first release to lack the taste and the layout of an enterprise product site. The theme is the only place to fix that, because the website has no local CSS.
**Filed by**: Website team (www.knobby.io)

---

## Why this set

On 22 December 2026, www.knobby.io went up with SiteHeader, MarketingHero, MediaFrame, SiteFooter and Bootstrap cards. The owner's review: it looks like a student project, with no sections or layout that an enterprise product site would have.

The cause is not the content. It is these gaps:

- **Scale.** Public components inherit the app's compact scale. The hero title is the app's 28 pixel `h1` on a 15 pixel base.
- **Width.** Nothing caps the content width. At 1920 pixels, text and grids run from edge to edge.
- **Sections.** A product page moves through distinct bands, such as a hero, a grid of features, a product shot beside text, an architecture picture and a closing call to action. The theme has none of these, so every page is one flat column.

This file lists every request and the page that needs each one, so the theme team can plan the whole set at once. Each request has its own file.

## The requests, in build order

| # | Request | File | First page that needs it |
|---|---|---|---|
| 1 | Public foundations: display type scale, shared content width, section rhythm, larger hero | [2026-12-23-public-surface-foundations.md](2026-12-23-public-surface-foundations.md) | Every page |
| 2 | SiteSection, with a section header and band backgrounds | [2026-12-22-sitesection-content-region-for-public-pages.md](2026-12-22-sitesection-content-region-for-public-pages.md) | Every page |
| 3 | FeatureGrid | [2026-12-23-featuregrid-for-public-pages.md](2026-12-23-featuregrid-for-public-pages.md) | Home |
| 4 | FeatureRow | [2026-12-23-featurerow-for-public-pages.md](2026-12-23-featurerow-for-public-pages.md) | Home |
| 5 | CTABand | [2026-12-23-ctaband-for-public-pages.md](2026-12-23-ctaband-for-public-pages.md) | Home |
| 6 | StackDiagram | [2026-12-23-stackdiagram-for-public-pages.md](2026-12-23-stackdiagram-for-public-pages.md) | Home, Platform |
| 7 | FAQ list | [2026-12-23-faq-list-for-public-pages.md](2026-12-23-faq-list-for-public-pages.md) | Support, Compare |
| 8 | ComparisonTable | [2026-12-23-comparisontable-for-public-pages.md](2026-12-23-comparisontable-for-public-pages.md) | Compare |
| 9 | LogoCloud | [2026-12-23-logocloud-for-public-pages.md](2026-12-23-logocloud-for-public-pages.md) | Home, once customers or partners may be named |
| 10 | Testimonials | [2026-12-23-testimonials-for-public-pages.md](2026-12-23-testimonials-for-public-pages.md) | Home, once customers give quotes |
| 11 | StatBand | [2026-12-23-statband-for-public-pages.md](2026-12-23-statband-for-public-pages.md) | Home, once figures can be sourced |
| 12 | PricingTable | [2026-12-23-pricingtable-for-public-pages.md](2026-12-23-pricingtable-for-public-pages.md) | Pricing, once pricing is public |
| 13 | Adopt mode for Breadcrumb, StatusBadge, Pill and DataGrid | [2026-12-23-adopt-mode-for-breadcrumb-badges-and-tables.md](2026-12-23-adopt-mode-for-breadcrumb-badges-and-tables.md) | Capability pages, Platform, Roadmap, Docs, Legal |

Items 1 to 6 rebuild the home page. Items 7, 8 and 13 serve pages the website builds next. Items 9 to 12 wait for content that is true to publish: the owner asked for them now so they are ready when it arrives.

Already filed and still open: [ConsentBanner keeps focus visible without site CSS](2026-12-23-consentbanner-keeps-focus-visible-without-site-css.md), [DocViewer static markup mode](2026-12-21-docviewer-static-markup-mode.md), [MediaFrame poster for each mode](2026-12-22-mediaframe-poster-for-each-mode.md).

## Pages and the components they use

| Page | Sections, top to bottom |
|---|---|
| Home | MarketingHero (display size, product MediaFrame) · LogoCloud, later · FeatureGrid of three audiences · FeatureRow for each app · StackDiagram of the platform · FeatureGrid of platform capabilities · SiteSection emphasis band on AI agents · FeatureGrid of trust points · StatBand and Testimonials, later · CTABand |
| Platform | MarketingHero · StackDiagram · FeatureGrid of capabilities as linked tiles with StatusBadge · CTABand |
| A capability, such as `/platform/thinker/` | Breadcrumb · MarketingHero split with a MediaFrame · FeatureRow sections · FeatureGrid of related capabilities · CTABand |
| Roadmap | MarketingHero · FeatureGrid for each status, with StatusBadge · CTABand |
| Vision | MarketingHero · SiteSection prose with pull quotes · numbered FeatureGrid of beliefs · CTABand |
| Docs | DocViewer static markup mode, with Breadcrumb and DataGrid tables |
| Legal | DocViewer article layout without the contents tree, as the Outcrop request asks, with DataGrid tables |
| Support and Contact | MarketingHero · FeatureGrid of channels as linked tiles · the library's form components in a SiteSection · FAQ list |
| Compare, one page for each product | MarketingHero · ComparisonTable · FeatureRow on the differences · FAQ list · CTABand |
| Pricing, later | MarketingHero · PricingTable · ComparisonTable · FAQ list · CTABand |
| 404 | SiteSection |

## The contract every request shares

Each request repeats this section so that it stands alone.

1. **The CSS is the contract.** A static page links the stylesheet, writes the documented markup and loads no script, as with MarketingHero. A factory is optional and must render the same markup.
2. **Variants are modifier classes.** The site's Content-Security-Policy has no `'unsafe-inline'` for styles, and its validator rejects `style` attributes. So a column count, a background or a size cannot arrive as an inline style or an inline custom property.
3. **Theme tokens only.** Colours, borders and spacing come from `--theme-*` tokens and the foundations scale. Light and dark modes. WCAG 2.2 AA contrast. A visible boundary under `forced-colors: active`.
4. **Reflow.** Usable at 320 CSS pixels with no horizontal scroll of the page. Touch targets of 44 pixels under a coarse pointer.
5. **Structure.** A region is a `section` named by its heading. The page chooses heading levels, so a component accepts `h2` or `h3` where it holds a heading.
6. **Alignment.** Edges line up with SiteHeader, MarketingHero, SiteSection and SiteFooter at every width.
7. **No motion and no product content.** No animation, as with MarketingHero. No fixed wording, images or analytics.

## Library components the website uses as they are

The owner prefers the library's own components to Bootstrap's built-in ones.

| Need | Component | How |
|---|---|---|
| Breadcrumb | Breadcrumb | Adopt mode, item 13 |
| Status labels | StatusBadge, Pill | Adopt mode, item 13 |
| Tables in docs and legal pages | DataGrid | Adopt mode, item 13 |
| Support and Contact forms | The library's form components | Factories as they are, since a form needs a script to submit |
| Consent | ConsentBanner, ConsentPrompt | As shipped |

## Not requested, and why

| Pattern | Reason |
|---|---|
| Tabs for a product tour | FeatureRow covers the need without a script. |
