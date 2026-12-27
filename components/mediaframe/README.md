<!--
SPDX-FileCopyrightText: 2026 Priya Vijai Kalyan <priyavijai.kalyan2007@proton.me>
SPDX-FileCopyrightText: 2026 Outcrop Inc
SPDX-License-Identifier: MIT
-->

<!-- AGENT: Documentation for the MediaFrame component — a framed screenshot or video, CSS-first. -->

<!-- ⚓ COMPONENT: MediaFrame -->
<!-- 📜 PURPOSE: Markup contract for a screenshot, a video and a placeholder, and the factory's checks. -->
<!-- 🔗 RELATES: [[MarketingHero]], [[SiteHeader]], specs/mediaframe.prd.md -->

# MediaFrame

One product screenshot or one product video in a frame the theme styles, with
an optional caption. A screenshot follows the light or dark theme. A video
that does not exist yet shows its poster as a placeholder.

**The CSS is the contract; the JS is a convenience.** MediaFrame needs no
script. A static page links the stylesheet and writes the markup below. The
factory renders the same markup from data, and checks what markup cannot:
alt text, sizes, a poster, and captions for speech. A unit test compares each
markup block below with the factory's own.

## Assets

| Asset | Path |
|-------|------|
| CSS | `components/mediaframe/mediaframe.css` |
| JS (optional) | `components/mediaframe/mediaframe.js` |
| Types | `components/mediaframe/mediaframe.d.ts` |

## Requirements

- **Bootstrap CSS**, for the `--theme-*` tokens.
- Does **not** require Bootstrap JS, Bootstrap Icons, or a video player.
- No inline script, no inline style and no inline event handler, so it works under a strict Content-Security-Policy.

## Canonical markup

### A screenshot

```html
<figure class="mediaframe mediaframe-ratio-16x9">
  <div class="mediaframe-media">
    <img class="mediaframe-light" src="/shots/board-light.png" alt="The board, with three agents at work" width="1600" height="900" loading="lazy" decoding="async">
    <img class="mediaframe-dark" src="/shots/board-dark.png" alt="The board, with three agents at work" width="1600" height="900" loading="lazy" decoding="async">
  </div>
  <figcaption class="mediaframe-caption">The board shows each agent's work.</figcaption>
</figure>
```

- **The two images** are the light and the dark screenshot. The stylesheet shows the one that matches `data-bs-theme`, which the theme sets on `<html>`. ThemeToggle switches it at once. Give both the same alt text. A screen reader reads only the one that shows.
- **One image** needs no class: leave out `mediaframe-dark` and the `mediaframe-light` class.
- **`width` and `height`** are the image's own size. The browser reserves the space from them, so the page does not shift.
- **The first image on a page** may load at once: write `loading="eager" fetchpriority="high"` in place of `loading="lazy" decoding="async"`. Both copies then load.

### An illustration

```html
<figure class="mediaframe mediaframe-ratio-4x3 mediaframe-plain">
  <div class="mediaframe-media">
    <img class="mediaframe-light" src="/art/panel-light.webp" alt="A control panel of knobs and dials" width="1200" height="900" loading="lazy" decoding="async">
    <img class="mediaframe-dark" src="/art/panel-dark.webp" alt="A control panel of knobs and dials" width="1200" height="900" loading="lazy" decoding="async">
  </div>
</figure>
```

- **`mediaframe-plain`** drops the border, the rounded corners, the surface and the shadow, for an illustration drawn on the page's own background. A screenshot keeps the frame, which gives it an edge.
- **Everything else stays:** the light and dark images, the ratio, no cropping, and the reserved space.

### A video

```html
<figure class="mediaframe mediaframe-ratio-16x9">
  <div class="mediaframe-media">
    <video class="mediaframe-video" controls preload="none" poster="/video/tour.jpg" width="1280" height="720"><source src="/video/tour.mp4" type="video/mp4"><track kind="captions" src="/video/tour.en.vtt" srclang="en" label="English" default></video>
  </div>
  <figcaption class="mediaframe-caption">A tour of the board. <a class="mediaframe-transcript" href="/video/tour.html">Read the transcript</a></figcaption>
</figure>
```

- **The browser's own player**, with its controls. It never plays by itself, so it never plays with sound.
- **A captions track is required** for a video with speech. The transcript link is optional.

### A placeholder

```html
<figure class="mediaframe mediaframe-ratio-16x9">
  <div class="mediaframe-media">
    <video class="mediaframe-video" preload="none" poster="/video/tour.jpg" width="1280" height="720"></video>
    <p class="mediaframe-soon">Video coming soon</p>
  </div>
</figure>
```

- **No `controls`**, so the placeholder shows no play control. The label shows over the poster. Write any label text.
- **To make it playable,** add the `<source>` and the `<track>` inside the `<video>`, and the `controls` attribute. The stylesheet hides the label once the video holds a `<source>`. A browser without `:has()` keeps the label, so a build can also leave the label out once the video exists.

### A placeholder for each mode

```html
<figure class="mediaframe mediaframe-ratio-16x9">
  <div class="mediaframe-media">
    <video class="mediaframe-video mediaframe-light" preload="none" poster="/video/tour-light.jpg" width="1280" height="720"></video>
    <video class="mediaframe-video mediaframe-dark" preload="none" poster="/video/tour-dark.jpg" width="1280" height="720"></video>
    <p class="mediaframe-soon">Video coming soon</p>
  </div>
</figure>
```

- **The two videos** hold the light and the dark poster. The stylesheet shows the one that matches `data-bs-theme`, as it does for two screenshots. A placeholder has no source, so the browser downloads only the posters.
- **A playable video keeps one `<video>`,** so the page has one player. Its `poster` is an attribute, which CSS cannot change. So a playable video with a poster for each mode needs the factory: give `video.posterDark`, and the factory swaps `poster` when `data-bs-theme` changes. A static page that writes a playable video by hand gives it one poster.

### Ratios

`mediaframe-ratio-16x9` is the default. `mediaframe-ratio-4x3`, `mediaframe-ratio-3x2` and `mediaframe-ratio-1x1` are the others. The media fits inside the frame, and a screenshot of another shape is never cut.

## From data

```js
createMediaFrame("shot-host", {
    image: { src: "/shots/board-light.png", dark: "/shots/board-dark.png",
             alt: "The board, with three agents at work", width: 1600, height: 900 },
    caption: "The board shows each agent's work.",
});

createMediaFrame("tour-host", {
    video: { poster: "/video/tour.jpg", width: 1280, height: 720 },   // a placeholder, until src is given
});
```

## Options

| Option | Type | Default | Description |
|--------|------|---------|-------------|
| `image` | `MediaFrameImage` | none | `{ src, dark?, alt, width, height, eager? }`. Give `image` or `video`, never both. |
| `video` | `MediaFrameVideo` | none | `{ poster, posterDark?, width, height, src?, type?, captions?, speech?, transcript? }`. Without `src`, a placeholder. `posterDark` is the poster for the dark theme. |
| `caption` | `string` | none | The text under the media. |
| `ratio` | `"16:9"`, `"4:3"`, `"3:2"` or `"1:1"` | `"16:9"` | The frame's aspect ratio. |
| `plain` | `boolean` | `false` | Adds `mediaframe-plain`: no border, corners, surface or shadow, for an illustration. |
| `labels` | `{ soon?, transcript? }` | `"Video coming soon"`, `"Read the transcript"` | The strings the frame shows. |
| `cssClass` | `string` | none | Extra classes on the root. |

A video's `captions` is `{ src, srclang, label }`, and its `transcript` is `{ href, text? }`.

### What the factory refuses

The factory throws, naming the problem, when:

- neither `image` nor `video` is given, or both are;
- `width` or `height` is missing or not a positive number;
- an image has no `alt` (use `""` for a decorative image);
- a video has no `poster`;
- a video with a `src` has no `captions`, unless `speech: false`.

## Handle

| Method | Description |
|--------|-------------|
| `getElement()` | The root `<figure>`. |
| `destroy()` | Removes the frame from the page. Idempotent. |

## Accessibility

- The root is a `<figure>`, and the caption its `<figcaption>`.
- Only the image that shows is read, so a screen reader hears one alt text.
- A video never plays by itself. With `prefers-reduced-motion`, it shows its poster with no motion.
- The frame and the label take the theme tokens, in light and dark modes. Under a coarse pointer, the transcript link is 44 px tall.
