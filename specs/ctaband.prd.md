<!--
SPDX-FileCopyrightText: 2026 Priya Vijai Kalyan <priyavijai.kalyan2007@proton.me>
SPDX-FileCopyrightText: 2026 Outcrop Inc
SPDX-License-Identifier: MIT
-->

<!-- AGENT: Product requirements for CTABand, the strong band near the end of a public page. -->

<!-- ⚓ COMPONENT: CTABand -->
<!-- 📜 PURPOSE: The decisions behind CTABand's layouts, bands and the buttons it restyles. -->
<!-- 🔗 RELATES: [[SiteSection]], [[SiteFooter]], [[MarketingHero]], specs/public-surfaces.prd.md -->

# CTABand

**Date**: 2026-12-24
**Status**: Built
**MASTER_COMPONENT_LIST**: 28.12, in Public Surfaces

## 1. Goal

A strong band near the end of a public page, just before SiteFooter: a heading, one sentence and up to two actions, such as "Sign in" and "Contact us".

The request is `specs/bugreports/2026-12-23-ctaband-for-public-pages.md`, from the www.knobby.io team. On a strong surface, Bootstrap's `btn-primary` disappears and `btn-outline-secondary` can fail contrast, and the website cannot add its own button styles.

## 2. The contract

**The CSS is the contract; the JS is a convenience**, as for the other section components. A static page links `ctaband.css`, writes the markup in the README with the ordinary Bootstrap button classes, and the band restyles them. `createCTABand(container, options)` renders the same markup from data, and a unit test compares each README block with it. The band behaves the same on every page.

## 3. Decisions

| # | Decision | Choice |
|---|---|---|
| C1 | Layouts | Centered, the default. `ctaband-split` puts the text on the left and the actions on the right from `md` (768 px) up, and stays centered below it. |
| C2 | Bands | The primary band by default: `--theme-primary` with `--theme-text-on-primary`, as section 3 of the foundations spec names it. `ctaband-muted` is the quieter variant, the sunken surface. The primary band applies only to a band that is not muted, so the muted band takes none of its ink. |
| C3 | Buttons | `band()` gains `primary`. On it, `btn-primary` takes the band's ink as its fill and the primary as its text, and `btn-outline-secondary` takes the ink as its line and text. On hover each swaps to the other's look. The focus ring and the links take the ink too. On the muted band the page's own buttons hold, as on every page surface. |
| C4 | Width | A region of its own, not a part of a SiteSection: the page width rule on the band, so its background runs the full window and its content lines up with the header, the hero and the footer. |
| C5 | Rhythm | `--theme-section-space` above and below. A band keeps its padding after a section. |
| C6 | Forced colors | The band's fill is replaced, so `band()` draws a top and bottom border in `CanvasText`. |
| C7 | Element | A `section` named by its heading. The page chooses the level, `h2` by default in the factory. |
| C8 | Text | The title at `--theme-section-title`, and the lede at `--theme-lede`, kept to 70ch. |
| C9 | Actions over A2UI | The link rule leaves out `href`, so an agent's actions are buttons. A click on any action sends `action` with `{ text }`, and the host answers with `openUrl`. So the band is at `surface` conformance. |

## 4. Options

| Option | Type | Notes |
|---|---|---|
| `title` | `string` | Required. |
| `titleId` | `string` | Default: a generated id. |
| `level` | `2 \| 3 \| 4` | C7. Default: 2. |
| `lede` | `string` | C8. |
| `actions` | `{ text, href?, primary? }[]` | At most two, at most one primary. |
| `split` | `boolean` | C1. |
| `muted` | `boolean` | C2. |
| `cssClass` | `string` | Added to the root. |

## 5. Testing

- **Unit:** each README markup block equals the factory's markup; the generated id; the level; an action with no `href` is a button; `action` on each action and not on the title; the unsubscribe; what the factory refuses; teardown.
- **Browser, `tests/ctaband.spec.ts`:** on the primary band in light and dark modes, the title, the lede and the outline button take the primary ink, and `btn-primary` takes the ink as its fill; the muted band keeps the page's own buttons; a split band puts the actions to the right of the text at 1440 px and below it at 320 px; nothing scrolls sideways at 320 px.
- **Browser, `tests/public-site.spec.ts`:** the sample page ends with a band, and its content edge lines up with the header, the hero and the footer.
- **Browser, `tests/a2ui-components/b8-shell.spec.ts`:** an agent's action sends `action`, and an agent's `href` is rejected.

## 6. Ribbon

No. A band of a public page is page content, not a Ribbon control.
