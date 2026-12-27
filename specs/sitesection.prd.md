<!--
SPDX-FileCopyrightText: 2026 Priya Vijai Kalyan <priyavijai.kalyan2007@proton.me>
SPDX-FileCopyrightText: 2026 Outcrop Inc
SPDX-License-Identifier: MIT
-->

<!-- AGENT: Product requirements for SiteSection, the content region of a public page. -->

<!-- ⚓ COMPONENT: SiteSection -->
<!-- 📜 PURPOSE: The decisions behind SiteSection's width, measure, rhythm, header, bands and pull quote. -->
<!-- 🔗 RELATES: [[MarketingHero]], [[SiteHeader]], [[SiteFooter]], specs/public-surfaces.prd.md -->

# SiteSection

**Date**: 2026-12-24
**Status**: Built
**MASTER_COMPONENT_LIST**: 28.9, in Public Surfaces

## 1. Goal

The region of a public page that holds its text, tables and media between MarketingHero and SiteFooter. It shares the page width with the header, the hero and the footer, keeps running text to a readable measure, and gives a page distinct sections, each with an optional header and band.

The request is `specs/bugreports/2026-12-22-sitesection-content-region-for-public-pages.md`, from the www.knobby.io team, with the items they added on 2026-12-23. Its SiteHeader item, the current location, shipped in #385. The foundations it builds on are in `specs/public-surfaces.prd.md`.

## 2. The contract

**The CSS is the contract; the JS is a convenience**, as for MarketingHero and MediaFrame. A static page links `sitesection.css` and writes the markup in the README. `createSiteSection(container, options)` renders the same markup from data. A unit test reads each markup block of the README and compares it with the factory's own. The section behaves the same on every page, as section 2 of the foundations spec requires.

## 3. Decisions

| # | Decision | Choice |
|---|---|---|
| S1 | Element | A `<section>`, named by its heading through `aria-labelledby`. A section with no heading has no header and no name. |
| S2 | Width | The page width rule of the foundations spec, on the section itself, so a band's background runs the full window and its content lines up with SiteHeader, MarketingHero and SiteFooter. |
| S3 | Measure | In a wide section, each direct child paragraph, list, block quote and heading with no class keeps to 70ch. Markdown writes these with no class, so its text gets the measure, and a table, a figure, a code block or a component keeps the full width. The measure is aligned left, with the hero's edge, not centered. |
| S4 | Long text | `sitesection-prose` keeps every direct child to the measure, for a Vision or a Legal page. |
| S5 | Rhythm | `--theme-section-space` above and below. A section on no band that follows a section on no band, or a MarketingHero on no band, drops its top padding, so the space between two plain regions is not doubled. A band keeps it, because its background shows where it starts. The foundations spec named only two sections. A plain hero above a plain section doubles the space the same way, so the rule covers it too. |
| S6 | Bands | `sitesection-muted`, the sunken surface, and `sitesection-emphasis`, the inverse surface. Both come from the shared `band()` mixin, which gains `emphasis`: the text tokens, links, the primary and outline buttons and the focus ring take `--theme-text-on-inverse`. Under forced colors, each band has a top and bottom border. |
| S7 | Header | `sitesection-header` holds the title, an optional eyebrow and an optional lede. The eyebrow follows the title in the DOM and is lifted above it, as in MarketingHero, and uses the shared eyebrow mixin. The title takes `--theme-section-title` and the lede `--theme-lede`. `sitesection-header-centered` centers it. |
| S8 | Markdown | The stylesheet styles the direct children Markdown writes: headings `h2` to `h4`, paragraphs, lists, block quotes, tables, code blocks, inline code and links. A table wraps a long cell, and a code block a long line, so a narrow window does not scroll the page. |
| S9 | Pull quote | `sitesection-pullquote` on a `figure` that holds a `blockquote` and a `figcaption`, or on a `blockquote` alone when there is no attribution. It is set at the lede size with a bar at its left. |
| S10 | Anchors | Nothing new. SiteHeader's sticky rule already sets `scroll-padding-top`, so a heading reached by a link stops below the header. |
| S11 | Heading level | The page chooses: `level` is 2, 3 or 4, and 2 by default. |
| S12 | Content | `content` is an element or a list of elements, appended after the header as nodes and never parsed. |
| S13 | Over A2UI | `display`: no events and no value. An agent can show a section's header. `content` is host-only until layouts take A2UI children. |

## 4. Options

| Option | Type | Notes |
|---|---|---|
| `title` | `string` | Names the section. |
| `titleId` | `string` | The heading's id. Default: a generated id. |
| `level` | `2 \| 3 \| 4` | S11. Default: 2. |
| `eyebrow` | `string` | Needs `title`. |
| `lede` | `string` | Needs `title`. |
| `centered` | `boolean` | `sitesection-header-centered`. |
| `band` | `"muted" \| "emphasis"` | S6. |
| `prose` | `boolean` | S4. |
| `content` | `HTMLElement \| HTMLElement[]` | S12. |
| `cssClass` | `string` | Added to the root. |

## 5. Testing

- **Unit:** each README markup block equals the factory's markup; a section with no title has no header and no name; the generated id names the section; the level; the bands; content order; what the factory refuses; teardown.
- **Browser, `tests/sitesection.spec.ts`:** the measure holds on text and not on a table; `sitesection-prose` holds it on every part; a plain section after a plain section or a plain hero has no top padding, and a band keeps it; the eyebrow shows above the title; the emphasis band's text and link take the inverse ink; nothing scrolls sideways at 320 px.
- **Browser, `tests/public-site.spec.ts`:** the sample page holds a plain section and a band, and their content edge lines up with the header, the hero and the footer at 320, 768, 1440 and 1920 px.

## 6. Ribbon

No. A section of a public page is page content, not a Ribbon control.

## 7. Accepted limits

- A wide table wraps its cells rather than scrolling. A table too wide to wrap needs its own scrolling region, which the page writes.
