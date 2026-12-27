# A MediaFrame for product screenshots and videos, with a placeholder state

**Date**: 2026-12-21
**Component**: A new component, MediaFrame, in the Public Surfaces group
**Severity**: A request. Nothing is broken. It is needed for the first release of www.knobby.io.
**Filed by**: Website team (www.knobby.io)

---

## What we ask

Please build a MediaFrame. It shows one product screenshot or one product video in a consistent frame. When the video does not exist yet, it shows a placeholder state.

Please follow the MarketingHero and SiteFooter contract. The stylesheet is the deliverable, and a static page that writes the documented markup gets the same result.

## Why now

The www.knobby.io pages show the product. Each capability page has a screenshot and a slot for a product video. The home page and the vision pages also have video slots. Most of the videos do not exist yet. We will add them over time, and each page must look finished in the meantime.

The screenshots come from the live app. A script captures each screen in light and dark mode, so the site needs to show the one that matches the visitor's theme. MarketingHero has a media slot, but it takes any node and styles none. DocViewer wraps iframes only.

## What MediaFrame must do

### Screenshots

1. Show an image in a frame that the theme styles, with an optional caption below it.
2. Accept a light image and a dark image. Show the image that matches the active theme, which the theme sets on the `data-bs-theme` attribute and not only through `prefers-color-scheme`.
3. Require `alt` text, `width` and `height`, so that the page reserves the space and does not shift.
4. Load images lazily by default, with an option to load the first image on a page at once.

### Videos

5. Play a video from a file address, with a poster image, through the browser's own controls.
6. Require a captions track for a video with speech. Accept an optional transcript link.
7. Never play automatically with sound. Respect `prefers-reduced-motion` and show the poster without motion.
8. Load no third-party player. We will host the video files ourselves.

### The placeholder state

9. Show a placeholder when a frame has a poster but no video yet. Show the poster with a label such as "Video coming soon".
10. Take the label text from an option or from the markup.
11. Do not show a play control in the placeholder state, so that a visitor does not expect a video to play.
12. Let the same markup move to the playable state when the page adds a video source, with no other change.

### Shared needs

13. Keep a fixed aspect ratio by option, with 16 by 9 as the default.
14. Meet WCAG 2.2 AA in light and dark modes, and take all colors from the theme tokens.
15. Use no inline script and no inline event handler, because the site serves a strict Content-Security-Policy.

## What we will do with it

www.knobby.io will use MediaFrame for every screenshot and video slot. The build will write the placeholder state until a video file exists. Please tell us the release that carries it.
