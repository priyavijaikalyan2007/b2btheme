<!--
SPDX-FileCopyrightText: 2026 Priya Vijai Kalyan <priyavijai.kalyan2007@proton.me>
SPDX-FileCopyrightText: 2026 Outcrop Inc
SPDX-License-Identifier: MIT
Created: 2026-12-23
-->

<!-- AGENT: Design spec for the public surface foundations and the section components that www.knobby.io asked for on 2026-12-23. -->

<!-- ⚓ SPEC: PublicSurfaces -->
<!-- 📜 PURPOSE: The shared width, type scale, rhythm and bands of public pages, and the plan for the section components built on them. -->
<!-- 🔗 RELATES: [[MarketingHero]], [[SiteHeader]], [[SiteFooter]], [[MediaFrame]], specs/marketinghero-sitefooter.prd.md -->

# Public surface foundations and sections

**Status:** Approved by the owner on 2026-12-23. Section 9 records the decisions.
**Date:** 2026-12-23
**Origin:** the website team's reports in `specs/bugreports/`, dated 2026-12-22 and 2026-12-23, and their overview, `2026-12-23-public-site-sections-overview.md`.
**Spec author:** Agent + User

---

## 1. Goal

The owner judged the first release of www.knobby.io to look like a student project. The website team traced it to three gaps in the theme:

- **Scale.** Public components take the app's compact scale, with a 28 px hero title.
- **Width.** Nothing caps the content width. At 1920 px, text and grids run from edge to edge.
- **Sections.** The theme has no bands a product page moves through, so each page is one flat column.

This spec closes the first two with shared foundations, and plans the section components that close the third. Each section component gets its own short PRD when it is built, as SiteHeader and MediaFrame did.

## 2. The rule that governs everything: one behaviour on every page

A component looks and behaves the same on every page. There is no public mode and no opt-in class, because one behaviour on some pages and another on others is where bugs start.

- The theme sets the page tokens of section 3 on `:root`, in `custom.css`, which every page loads.
- Each page component reads them directly. MarketingHero, SiteHeader and SiteFooter change on every page that uses them. No app page uses them today: at apps commit `905d3c64`, only the website does.
- Running text keeps the theme's 15 px base, as on every other page.
- Modifiers, such as `marketinghero-display`, are classes a page names. They are choices, not modes.

## 3. The tokens

All are CSS custom properties set on `:root`. Values in px assume the browser's 16 px root.

### Width

| Token | Value | Meaning |
|---|---|---|
| `--theme-page-width` | `75rem` (1200 px) | The widest any content runs. Equal to the `xl` breakpoint. |
| `--theme-page-gutter` | `1.21875rem` (19.5 px) | The edge padding below that width. The value every page component used before. |

A component holds its content in the width with no extra wrapper, so its background still runs the full window:

```css
padding-inline: max(var(--theme-page-gutter), calc((100% - var(--theme-page-width)) / 2));
```

Below 1239 px, the second term is less than the gutter, and the padding is the gutter. Above it, the content is 1200 px wide and centred. Either way, every page component's content edge lands on the same line.

### Type

| Token | Value | Use |
|---|---|---|
| `--theme-hero-title` | `clamp(2.5rem, 1.75rem + 3vw, 3.5rem)` (40 to 56 px) | MarketingHero's title. |
| `--theme-display-title` | `clamp(2.75rem, 1.5rem + 4.5vw, 4rem)` (44 to 64 px) | `marketinghero-display`, a home page. |
| `--theme-section-title` | `clamp(1.75rem, 1.4rem + 1.2vw, 2.25rem)` (28 to 36 px) | A section's heading. |
| `--theme-item-title` | `1.125rem` (18 px) | An item's heading, as in a FeatureGrid tile. |
| `--theme-lede` | `clamp(1.125rem, 1rem + 0.4vw, 1.25rem)` (18 to 20 px) | A hero or section lede. |
| `--theme-figure` | `clamp(2.5rem, 1.75rem + 3vw, 3.5rem)` (40 to 56 px) | StatBand figures and FeatureGrid numbers. |

Display titles use a line height of 1.1 and a letter spacing of -0.02em. Section titles use 1.2. All titles stay semibold.

**The eyebrow** has one style, shared by MarketingHero, the SiteSection header and FeatureRow: the current MarketingHero eyebrow, small, semibold, uppercase, 0.06em tracking, in `--theme-text-secondary`. It lives in one SCSS mixin, so the three cannot drift.

### Rhythm

| Token | Value | Use |
|---|---|---|
| `--theme-hero-space` | `clamp(3rem, 2rem + 5vw, 6rem)` (48 to 96 px) | A hero's top and bottom padding. |
| `--theme-section-space` | `clamp(2.5rem, 1.5rem + 4vw, 5rem)` (40 to 80 px) | A section's top and bottom padding. |

Sections follow one another with no spacing classes. Two plain sections in a row would double the space between them, so a plain section that follows another plain section, or a hero on no band, drops its top padding. A band never does, because its background shows where it starts. The hero case is decision 5.

### Bands

| Band | Background | Text | Where |
|---|---|---|---|
| Muted | `--theme-surface-sunken-bg` | the page's text tokens | `sitesection-muted`, `marketinghero-band`, `ctaband-muted` |
| Emphasis | `--theme-surface-inverse-bg` | `--theme-text-on-inverse` | `sitesection-emphasis` |
| Primary | `--theme-primary` | `--theme-text-on-primary` | `ctaband`, the default |

Each band restyles links, buttons and the focus ring inside it, so they keep WCAG 2.2 AA contrast on its surface in light and dark modes. Under `forced-colors: active`, a band draws a top and bottom border in `CanvasText`, because its background is replaced. All bands share one SCSS mixin.

## 4. Changes to the existing components

One PR, because each change is to a shipped component.

**MarketingHero**

- The title and lede read `--theme-hero-title` and `--theme-lede`.
- The padding reads `--theme-hero-space` and the width rule of section 3.
- `marketinghero-display`: the display title, and 25% more space above and below. For a home page.
- `marketinghero-aside-wide`: in a split layout, the aside takes 7 of 12 columns and the text 5. Equal columns stay the default.
- `marketinghero-band`: the muted band.
- The factory gains `display`, `asideWide` and `band`, each `false` by default, and renders the same classes.

**SiteHeader and SiteFooter.** The bar and the footer read the width rule, so their content lines up with the hero's. Their backgrounds and borders still run the full window.

**MediaFrame and DocViewer.** No change. They sit inside a section, which sets their width.

## 5. The two small requests

Each is its own PR, built while the owner reviews this spec.

- **SiteHeader `aria-current="location"`.** The link to the section that holds the current page shows a lighter version of the current-page bar: the same bar in the secondary text color, with the link at its normal weight. Screen readers already hear "current location".
- **MediaFrame, a poster for each mode.** The README documents the two-`<video>` placeholder the website already uses, the conformance test covers it, and the factory accepts `video: { poster, posterDark }`. A playable video cannot carry two posters with CSS alone, because `poster` is an attribute. So a playable video with two posters needs the factory, which swaps `poster` when `data-bs-theme` changes. The README says so.

## 6. The section components

Each is a new component in section 28 of `MASTER_COMPONENT_LIST.md`, and goes to main when built. Each follows the public contract: the stylesheet is the contract, a factory renders the same markup, a unit test compares the README markup with the factory's output, variants are modifier classes, theme tokens only, usable at 320 px, 44 px targets under a coarse pointer, no motion, no product content. Each gets a PRD, a README, a demo page and a Ribbon section.

| No. | Component | Request | Notes |
|---|---|---|---|
| 28.9 | SiteSection | `2026-12-22-sitesection-...` | Header (eyebrow, title, lede, centred), muted and emphasis bands, `sitesection-prose`, pull quote, Markdown elements. |
| 28.10 | FeatureGrid | `2026-12-23-featuregrid-...` | 2, 3 or 4 columns, plain or tiles, linked tiles with one focus stop, numbered on an `ol`. The icon tile holds any `<i>`, `<span>` or `<svg>`, so it works with every icon pack and with the generated icons to come. |
| 28.11 | FeatureRow | `2026-12-23-featurerow-...` | Text beside a MediaFrame, 7 to 5, `featurerow-reverse`, text first in the DOM always. |
| 28.12 | CTABand | `2026-12-23-ctaband-...` | Centred or split, primary or muted band, Bootstrap buttons restyled for the band. |
| 28.13 | StackDiagram | `2026-12-23-stackdiagram-...` | Two to five layers as lists, one emphasised, an optional rail, no script. |
| 28.14 | FAQList | `2026-12-23-faq-list-...` | `details` and `summary`, plain text in `summary`, group headings outside the list. |
| 28.15 | ComparisonTable | `2026-12-23-comparisontable-...` | The static table. Section 19.3 stays open for the interactive one, and points here. |
| 28.16 | LogoCloud | `2026-12-23-logocloud-...` | Muted tone by default, light and dark files with MediaFrame's rule. The hidden image is `display: none`, so a screen reader hears one name. |
| 28.17 | Testimonials | `2026-12-23-testimonials-...` | Featured or grid, `figure` with `blockquote` and `figcaption`, quotation marks from CSS. |
| 28.18 | StatBand | `2026-12-23-statband-...` | A `dl`, the value shown above its label, a source line. |
| 28.19 | PricingTable | `2026-12-23-pricingtable-...` | Plans, prices as text, the billing switch decided in its own PRD. |
| 28.20 | SiteBackdrop | `2026-12-27-sitebackdrop-...` | A faint image fixed behind the page, covering the window. Plain sections let it show, and bands keep their backgrounds. |

Adopt mode for Breadcrumb, StatusBadge, Pill and DataGrid comes last, as four PRs to existing components, following DocViewer's adopt mode.

## 7. A sample public page

A demo page, `demo/public-site.html`, uses every page component together. The foundations PR starts it with SiteHeader, MarketingHero, MediaFrame and SiteFooter, and each section component adds itself. A browser test checks it at 320, 768, 1440 and 1920 px: the page never scrolls sideways, and every component's content edge sits on one line.

## 8. Order

1. SiteHeader `aria-current="location"` (PR) and MediaFrame posters (PR), now.
2. Foundations (PR), after the owner approves this spec. It must merge before any section component, since they read its tokens.
3. The section components, to main, in the order of section 6.
4. The four adopt modes (PRs).

## 9. Decisions

The owner answered the four questions on 2026-12-23.

1. **One behaviour on every page.** On 2026-12-23 the owner approved an opt-in class, `site-public`. On 2026-12-24 the owner reversed it: a component behaves the same on every page, because a public mode is where bugs start. The tokens are set on `:root`, and the components read them with no fallback.
2. **The content width is 1200 px,** equal to the `xl` breakpoint.
3. **Running text stays at 15 px on every page.** The theme uses one base size everywhere. Page components get their larger scale from the title, lede, figure and spacing tokens, not from a second base size. Raising the base to 16 px everywhere would enlarge every app page, so it is not part of this work.
4. **ComparisonTable is its own entry, 28.15.** Section 19.3 stays open for the interactive table, and points here.
5. **A plain hero counts as a plain section for the rhythm.** Added 2026-12-24 with SiteSection (S5 of `specs/sitesection.prd.md`). A section on no band after a MarketingHero on no band drops its top padding, as after a plain section, because the two would double the space the same way. The emphasis band joins the `band()` mixin (S6). Ribbon: no change, since neither is a Ribbon control.
6. **StatBand takes its band from SiteSection.** Added 2026-12-24 with StatBand (B5 of `specs/statband.prd.md`). The band table listed `statband-muted` and `statband-emphasis`. StatBand sits in a SiteSection instead, as its request asks, and takes the section's band, so a page has one band per section and one source for the page width. Ribbon: no change, since StatBand is not a Ribbon control.
