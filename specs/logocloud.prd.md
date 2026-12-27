<!--
SPDX-FileCopyrightText: 2026 Priya Vijai Kalyan <priyavijai.kalyan2007@proton.me>
SPDX-FileCopyrightText: 2026 Outcrop Inc
SPDX-License-Identifier: MIT
-->

<!-- AGENT: Product requirements for LogoCloud, a heading over a row of organization logos. -->

<!-- ⚓ COMPONENT: LogoCloud -->
<!-- 📜 PURPOSE: The decisions behind LogoCloud's row, tone, light and dark logos, names and links. -->
<!-- 🔗 RELATES: [[MediaFrame]], [[SiteSection]], specs/public-surfaces.prd.md -->

# LogoCloud

**Date**: 2026-12-24
**Status**: Built
**MASTER_COMPONENT_LIST**: 28.16, in Public Surfaces

## 1. Goal

A short heading, such as "Trusted by" or "Works with", over a row of organization logos. The request is `specs/bugreports/2026-12-23-logocloud-for-public-pages.md`, from the www.knobby.io team, for under the home page hero and the Platform page's integrations. The website shows only true claims, so it adds logos as customers and partners give permission, and the component is ready before then.

## 2. The contract

**The CSS is the contract; the JS is a convenience**, as for the other section components. A static page links `logocloud.css` and writes the markup in the README. `createLogoCloud(container, options)` renders the same markup from data, and a unit test compares each README block with it.

## 3. Decisions

| # | Decision | Choice |
|---|---|---|
| L1 | Row | A list that wraps, centered by default and left-aligned with `logocloud-start`, with even gaps. Every logo is 40 px tall and at most `min(10rem, 38vw)` wide, with `object-fit: contain`. |
| L2 | Tone | One muted tone by default, through `grayscale(1)` and 0.8 opacity, so no brand's colors take over the page. `logocloud-color` shows each logo as it is. |
| L3 | Light and dark | `logocloud-light` and `logocloud-dark`, swapped by `data-bs-theme` as MediaFrame's images are. The hidden copy is `display: none`, so a screen reader hears the name once and a lazy copy is not fetched. On SiteSection's emphasis band, the inverse surface, the pair swaps the other way: the dark copy in light mode and the light copy in dark mode. |
| L4 | Names | Every image's `alt` is the organization's name. A linked logo's link takes its name from that alt. The factory refuses a logo with no name. |
| L5 | Heading | The region is a `section` named by its heading, `logocloud-title`, in the shared eyebrow style. `logocloud-more` is an optional line under the row, such as "and 40 more". |
| L6 | Narrow screens | The row wraps, so two or three logos sit on a line at 320 px, and none shrinks below its height. |
| L7 | Empty | An empty list draws the heading only. The factory requires the list, not its length, so a page can mount the region before any logo may be named. |
| L8 | Loading | The factory's images are `loading="lazy"` and `decoding="async"`. `width` and `height` are optional, since the stylesheet fixes the height. |
| L9 | Over A2UI | `display`: no events and no value. The link rule leaves out `href`, so an agent's logo is not a link. The manifest names the nested path, `logos[].href`, in `protocol.hostOnly`, since the generator leaves out a nested link only then. Added 2026-12-26 for #390: the first release published the field. |

## 4. Options

| Option | Type | Notes |
|---|---|---|
| `title` | `string` | Required. L5. |
| `titleId` | `string` | Default: a generated id. |
| `level` | `2 \| 3 \| 4` | Default: 2. |
| `logos` | `{ name, src, dark?, width?, height?, href? }[]` | Required, may be empty. L7. |
| `more` | `string` | L5. |
| `start` | `boolean` | L1. |
| `color` | `boolean` | L2. |
| `cssClass` | `string` | Added to the root. |

## 5. Testing

- **Unit:** each README markup block equals the factory's markup; an empty list draws the heading only; the generated title id; what the factory refuses; teardown.
- **Browser, `tests/logocloud.spec.ts`:** the light copy shows in light mode and the dark copy in dark mode, and the pair swaps the other way on the emphasis band; a screen reader hears each organization once; the logos are muted by default and in color with `logocloud-color`; every logo is 40 px tall; at 320 px the row wraps and nothing scrolls sideways.

## 6. Ribbon

No. A row of logos on a public page is page content, not a Ribbon control.
