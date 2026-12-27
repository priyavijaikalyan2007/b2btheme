<!--
SPDX-FileCopyrightText: 2026 Priya Vijai Kalyan <priyavijai.kalyan2007@proton.me>
SPDX-FileCopyrightText: 2026 Outcrop Inc
SPDX-License-Identifier: MIT
-->

<!-- AGENT: Product requirements for SiteBackdrop, a faint image fixed behind a whole public page. -->

<!-- ⚓ COMPONENT: SiteBackdrop -->
<!-- 📜 PURPOSE: The decisions behind SiteBackdrop's placement, images, faintness and the page above it. -->
<!-- 🔗 RELATES: [[MediaFrame]], [[SiteSection]], [[MarketingHero]], specs/public-surfaces.prd.md -->

# SiteBackdrop

**Date**: 2026-12-27
**Status**: Built
**MASTER_COMPONENT_LIST**: 28.20, in Public Surfaces

## 1. Goal

A light and a dark image, fixed behind a whole public page, faint enough that every component above it stays readable. The request is `specs/bugreports/2026-12-27-sitebackdrop-for-public-pages.md`, from the www.knobby.io team: a faint field of knobs, dials and switches that carries the name knobby, behind the home page and perhaps every public page. The website adds no CSS of its own, and a `background-image` written by the page would need an inline style, which its Content-Security-Policy refuses. So the theme draws it.

## 2. The contract

**The CSS is the contract; the JS is a convenience**, as for the other public components. A static page links `sitebackdrop.css` and writes the markup in the README. `createSiteBackdrop(container, options)` renders the same markup from data, and a unit test compares the README block with it.

## 3. Decisions

| # | Decision | Choice |
|---|---|---|
| B1 | Markup | A `div.sitebackdrop` with `aria-hidden="true"`, first in `<body>`, holding `img.sitebackdrop-light` and `img.sitebackdrop-dark` with `alt=""`, their own `width` and `height`, and `decoding="async"`. The request's names fit the theme, so they stay. One image needs no class. |
| B2 | Light and dark | The copy that matches `data-bs-theme` shows, and the other is `display: none`, as MediaFrame's images swap. ThemeToggle switches it at once. |
| B3 | Placement | `position: fixed`, `inset: 0`, `z-index: -1`, so it sits over the canvas the body's background paints and under every component, from SiteHeader to SiteFooter. An `img` cannot repeat, so it covers the window with `object-fit: cover`, from its center, at every width, with no sideways scroll. The request accepts covering in place of tiling, and the website makes the image to fit. |
| B4 | Decoration | Hidden from assistive technology, never focusable, and `pointer-events: none`, so it is never a click target. No motion of any kind, so `prefers-reduced-motion` has nothing to reduce. |
| B5 | Faintness | The theme shows the image at half opacity over the page's background, whatever the image, and the website makes the image low in contrast as well. Text above it keeps AA contrast in both modes, which the rendered-contrast test checks on the demo page. |
| B6 | The page above it | A plain SiteSection and a plain MarketingHero paint the page's background, which would cover the backdrop. On a page with a backdrop, through `body:has(> .sitebackdrop)`, they are transparent, so it shows. The bands (SiteSection's muted and emphasis bands, CTABand, MarketingHero's band), SiteHeader and SiteFooter keep their own backgrounds. A page without a backdrop is unchanged. |
| B7 | Forced colors and print | Both hide it. |
| B8 | One per page | The factory refuses a second backdrop on the page, and requires the image's source and size. It puts the markup first in its container, usually `document.body`. |
| B9 | Over A2UI | Out of the agent catalog, with no manifest, as ConsentBanner is. A picture fixed behind a whole public page belongs to the site, not to an agent's surface, so it is in `no-manifest.mjs` and the fleet gate's `NOT_MOUNTABLE`. |

## 4. Options

| Option | Type | Notes |
|---|---|---|
| `image` | `{ src, dark?, width, height }` | Required. B1, B8. |
| `cssClass` | `string` | Added to the root. |

## 5. Testing

- **Unit:** the README block equals the factory's markup; one image has no theme class; the backdrop goes first in its container; what the factory refuses; teardown.
- **Browser, `tests/sitebackdrop.spec.ts`:** on a static page under a strict Content-Security-Policy, the backdrop is fixed and a click lands on the page's button above it; the copy follows the theme; a plain section is transparent with a backdrop, a band keeps its background, and a page without a backdrop is unchanged; forced colors and print hide it; at 320 px it fills the window with no sideways scroll.

## 6. Ribbon

No. A picture behind a public page is decoration, not a Ribbon control.

## 7. Accepted limits

- A browser without `:has()` keeps a plain SiteSection's and MarketingHero's background, so the backdrop shows only around them.
- The image covers the window rather than repeating, so a very wide window scales it up.
