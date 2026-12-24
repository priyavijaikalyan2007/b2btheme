<!--
SPDX-FileCopyrightText: 2026 Priya Vijai Kalyan <priyavijai.kalyan2007@proton.me>
SPDX-FileCopyrightText: 2026 Outcrop Inc
SPDX-License-Identifier: MIT
-->

<!-- AGENT: Product requirements for Testimonials, customer quotes on a public page. -->

<!-- ⚓ COMPONENT: Testimonials -->
<!-- 📜 PURPOSE: The decisions behind Testimonials' layouts, quote markup, source, quotation marks and link. -->
<!-- 🔗 RELATES: [[LogoCloud]], [[SiteSection]], specs/public-surfaces.prd.md -->

# Testimonials

**Date**: 2026-12-24
**Status**: Built
**MASTER_COMPONENT_LIST**: 28.17, in Public Surfaces

## 1. Goal

Customer quotes on a public page: one featured quote, or a grid of two or three, each with the person's name, role and organization, and an optional photo and logo. The request is `specs/bugreports/2026-12-23-testimonials-for-public-pages.md`, from the www.knobby.io team, for the home page and capability pages. The website adds quotes only with a customer's written permission.

## 2. The contract

**The CSS is the contract; the JS is a convenience**, as for the other section components. A static page links `testimonials.css` and writes the markup in the README. `createTestimonials(container, options)` renders the same markup from data, and a unit test compares each README block with it.

## 3. Decisions

| # | Decision | Choice |
|---|---|---|
| Q1 | Featured | `testimonials-featured` holds one quote, centered and at most 48rem wide, at 0.8 of the section title size, 22 to 29 px. The request also offered a quote beside a large photo. That is not built: the photo belongs in the caption with the source it names, and the centered quote serves the home page. |
| Q2 | Grid | `testimonials-grid` sets two or three quotes in equal tiles on the raised surface, through `grid-auto-flow: column` with equal tracks from `md` up, so two or three quotes fill the row alike. One column below `md`. The factory refuses more than three. |
| Q3 | Markup | Each quote is a `figure.testimonials-item` with a `blockquote.testimonials-quote` and a `figcaption.testimonials-source`, so the source is tied to the quote. |
| Q4 | Source | The caption holds the name and a role line, "Role, Organization". The photo is a 48 px circle with empty alt text, since the caption names the person. The organization's logo, in `testimonials-logo`, has empty alt text for the same reason, and its `testimonials-light` and `testimonials-dark` copies swap as LogoCloud's do, the other way on the emphasis band. |
| Q5 | Quotation marks | The stylesheet adds them with `open-quote` and `close-quote` on the first and last paragraph, with `quotes` set to curly marks. The text stays clean to copy and translate. |
| Q6 | Link | An optional `testimonials-more` paragraph with a `testimonials-link` and an arrow, as FeatureGrid's. Over A2UI, `items[].link` is host-only, since a link needs an address and the link rule leaves it out. |
| Q7 | No motion | No carousel, and nothing rotates. |
| Q8 | Emphasis band | Inside `sitesection-emphasis`, the tiles drop their fill, and their borders and the link take `--theme-text-on-inverse`. |
| Q9 | Empty | `items` is required, and an empty grid draws nothing yet, so a page can mount the region before any customer has given permission. A featured layout needs exactly one quote. |
| Q10 | Over A2UI | `display`: no events and no value. |

## 4. Options

| Option | Type | Notes |
|---|---|---|
| `label` | `string` | Required. The region's `aria-label`. |
| `layout` | `"grid" \| "featured"` | Default: `"grid"`. |
| `items` | `{ quote, name, role?, organization?, photo?, logo?, link? }[]` | Required. Q2, Q9. |
| `cssClass` | `string` | Added to the root. |

## 5. Testing

- **Unit:** each README markup block equals the factory's markup; the role line with the organization alone and with neither; a logo with one copy; what the factory refuses; teardown.
- **Browser, `tests/testimonials.spec.ts`:** the quotation marks come from the stylesheet and not the text; a grid of three has equal tiles in one row at 1440 px and one column at 600 px; the featured quote is larger than a grid quote; a screen reader hears no name for the photo; nothing scrolls sideways at 320 px.

## 6. Ribbon

No. Quotes on a public page are page content, not a Ribbon control.
