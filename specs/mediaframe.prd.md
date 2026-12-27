<!--
SPDX-FileCopyrightText: 2026 Priya Vijai Kalyan <priyavijai.kalyan2007@proton.me>
SPDX-FileCopyrightText: 2026 Outcrop Inc
SPDX-License-Identifier: MIT
-->

<!-- AGENT: Product requirements for MediaFrame, a framed product screenshot or video. -->

<!-- ⚓ COMPONENT: MediaFrame -->
<!-- 📜 PURPOSE: The decisions behind MediaFrame's markup contract, its light and dark images, and its placeholder. -->
<!-- 🔗 RELATES: [[MarketingHero]], [[SiteHeader]], [[DocViewer]], specs/marketinghero-sitefooter.prd.md -->

# MediaFrame

**Date**: 2026-12-22
**Status**: Built
**MASTER_COMPONENT_LIST**: 28.6, in Public Surfaces

## 1. Goal

One product screenshot or one product video in a frame the theme styles, with an optional caption. A video that does not exist yet shows its poster as a placeholder.

Two requests ask for it:

- `specs/bugreports/2026-12-21-mediaframe-screenshots-and-videos.md`, from the www.knobby.io team, for every screenshot and video slot of its pages.
- `specs/bugreports/2026-12-21-outcrop-static-website-theme-support.md`, from the Outcrop website team, for the screenshots of its guides.

MarketingHero has a media slot, but it styles nothing in it. DocViewer wraps iframes only.

## 2. The contract

**The CSS is the contract; the JS is a convenience**, as for MarketingHero and SiteFooter. MediaFrame needs no script at all: a static page links `mediaframe.css` and writes the markup in the README. The light or dark image follows the theme through CSS, and the placeholder's label hides itself through CSS once the video has a source. `createMediaFrame(container, options)` renders the same markup from data, and checks what the markup cannot: alt text, sizes, a poster, and captions for speech. A unit test reads each markup block of the README and compares it with the factory's own.

## 3. Decisions

| # | Decision | Choice |
|---|---|---|
| M1 | Light and dark | Two `<img>` elements, `mediaframe-light` and `mediaframe-dark`. The stylesheet shows the one that matches `data-bs-theme` on any ancestor, which the theme sets, not `prefers-color-scheme`, so ThemeToggle switches it at once. A `<picture>` with a `media` query follows only the system setting, so it cannot. The hidden image is `display: none`, so a screen reader reads one alt text, and a lazy image is not fetched until it shows. |
| M2 | Sizes | `alt`, `width` and `height` are required on an image and on a video. The factory throws without them. The browser reserves the space from them, so nothing shifts as the media loads. `alt=""` is allowed, for a decorative image. |
| M3 | Loading | Images are `loading="lazy"` and `decoding="async"`. `eager: true` makes them `loading="eager"` with `fetchpriority="high"`, for the first image on a page. An eager image with a dark copy fetches both. |
| M4 | Video | The browser's own `<video>` with `controls`, `preload="none"` and a poster, and no third-party player. It never plays by itself, so it never plays with sound, and with `prefers-reduced-motion` it shows the poster with no motion. |
| M5 | Captions | A video with a source needs a captions track. The factory throws without one, unless `speech: false` says the video has no speech. A transcript link is optional. |
| M6 | Placeholder | A video with a poster and no `<source>` is a placeholder. It has no `controls`, so it shows no play control, and a label, "Video coming soon" by default, shows over the poster. The label comes from `labels.soon` or from the markup. |
| M7 | Becoming playable | A page adds the `<source>` and the `<track>`, and the `controls` attribute. The label hides itself: the stylesheet hides it once the media holds a `<source>`, through `:has()`, as ChoiceCards and PermissionMatrix use it. |
| M8 | Aspect ratio | The frame keeps a ratio from a class: `mediaframe-ratio-16x9`, the default, `4x3`, `3x2` or `1x1`. The media fits inside, with `object-fit: contain`, so a screenshot of another shape is never cut. |
| M9 | Colors | The frame's border, radius, background and the label take the theme tokens, in light and dark modes. |
| M10 | No script needed | No inline script, no inline style and no inline event handler, so it works under a strict Content-Security-Policy. |
| M11 | Over A2UI | `display`: no events and no value. An agent can show a screenshot or a video by URL. |
| M12 | A poster for each mode | Added 2026-12-23 for www.knobby.io. A placeholder with `video.posterDark` holds two `<video>` elements, `mediaframe-light` and `mediaframe-dark`, which the stylesheet swaps as it swaps screenshots. A playable video keeps one player, so the factory swaps its `poster` attribute when `data-bs-theme` changes, on the nearest element that carries it. CSS cannot change an attribute, so a hand-written playable video has one poster. Ribbon: no change, as section 6. |
| M13 | Plain | Added 2026-12-27 for www.knobby.io's illustrations. `mediaframe-plain`, or `plain: true`, drops the media's border, rounded corners, surface and shadow, for an illustration drawn on the page's own background. The ratio, the light and dark images, no cropping and the reserved space stay. Ribbon: no change, as section 6. |

## 4. Options

| Option | Type | Notes |
|---|---|---|
| `image` | `{ src, dark?, alt, width, height, eager? }` | One of `image` or `video` is required, never both. |
| `video` | `{ poster, width, height, src?, type?, captions?, speech?, transcript? }` | Without `src`, a placeholder (M6). `captions` is `{ src, srclang, label }`. `transcript` is `{ href, text? }`. |
| `caption` | `string` | The `figcaption`. |
| `ratio` | `"16:9" \| "4:3" \| "3:2" \| "1:1"` | M8. Default: `"16:9"`. |
| `labels` | `{ soon?, transcript? }` | "Video coming soon" and "Read the transcript". |
| `cssClass` | `string` | Added to the root. |

## 5. Testing

- **Unit:** each README markup block equals the factory's markup; the required alt, sizes, poster and captions; one of image or video; the ratio classes; eager loading.
- **Browser:** the dark image shows under `data-bs-theme="dark"` and the light one under light, and a switch swaps them; the placeholder shows its label and no controls, and adding a source hides the label; a video has controls, a captions track and no autoplay; nothing scrolls sideways at 320 px.

## 6. Ribbon

No. A framed screenshot or video is page content, not a Ribbon control.

## 7. Accepted limits

- A browser without `:has()` keeps the placeholder's label over a video that became playable. The site's build can leave the label out once the video exists.
