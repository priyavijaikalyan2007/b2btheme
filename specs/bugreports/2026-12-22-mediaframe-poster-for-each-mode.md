# MediaFrame: a video poster for each mode

**Date**: 2026-12-22
**Component**: MediaFrame
**Severity**: A request. Nothing is broken. www.knobby.io already uses the markup below, and the stylesheet supports it today.
**Filed by**: Website team (www.knobby.io)

---

## What we ask

Please document a video placeholder with a light and a dark poster as part of the MediaFrame contract, and add it to the conformance test.

## Why

A screenshot in MediaFrame shows its light or dark image to match `data-bs-theme`. A video has one `poster`, so a placeholder shows a light poster in dark mode, or the reverse. www.knobby.io captures each poster frame from the live app in both modes, as it does for screenshots.

The stylesheet already hides `.mediaframe-media .mediaframe-dark` and shows it under `[data-bs-theme="dark"]`, on any element. So this markup works today:

```html
<figure class="mediaframe mediaframe-ratio-16x9 mb-4">
  <div class="mediaframe-media">
    <video class="mediaframe-video mediaframe-light" preload="none" poster="/assets/screenshots/explorer-poster-light.webp" width="1440" height="810"></video>
    <video class="mediaframe-video mediaframe-dark" preload="none" poster="/assets/screenshots/explorer-poster-dark.webp" width="1440" height="810"></video>
    <p class="mediaframe-soon">Video coming soon</p>
  </div>
</figure>
```

The website relies on this, but the README documents the light and dark classes for images only. A future change to the stylesheet could drop it without notice.

## What MediaFrame must do

1. Document the markup above in the README, under "A placeholder".
2. Keep the rule that shows only the poster that matches the mode, for `video` as well as `img`.
3. Add the case to the conformance test, so that the markup and the factory cannot drift.
4. Optionally, accept `video: { poster, posterDark, width, height }` in the factory.
5. Say how a playable video should carry two posters. One `<video>` with a source, and a poster that changes with the mode, would avoid two players. If that needs a script, say so, and the website will wait for it before it serves a real video.
