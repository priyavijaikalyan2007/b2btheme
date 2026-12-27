# SiteBackdrop: a faint picture behind a whole public page

**Date**: 2026-12-27
**Component**: A new component, SiteBackdrop, in the Public Surfaces group.
**Severity**: A request. Nothing breaks without it. The website waits for it and adds no stand-in.
**Filed by**: Website team (www.knobby.io)

---

## What we ask

Please build a SiteBackdrop: a light and a dark image, fixed behind the whole page, faint enough that every component above it stays readable. The page writes it as markup, so it needs no inline style and works under a Content-Security-Policy with no `unsafe-inline`.

## Why the website needs it

The name knobby comes from the knobs, dials, gauges and switches people fiddle with to ship software. The owner wants that shown as a faint full-page pattern of knobs and dials, with a few short words, behind the home page and perhaps every public page. Comparable sites put a picture in the first screen, and this one would carry the name.

The website adds no CSS of its own. A `background-image` written by the page would need an inline style, which its Content-Security-Policy refuses. So only the theme can draw a backdrop.

## What SiteBackdrop must do

### Markup

1. Accept the images as markup that the page writes, for example:

   ```html
   <div class="sitebackdrop" aria-hidden="true">
     <img class="sitebackdrop-light" src="/assets/illustrations/backdrop-tile-light.webp" alt="" width="2048" height="2048" decoding="async">
     <img class="sitebackdrop-dark" src="/assets/illustrations/backdrop-tile-dark.webp" alt="" width="2048" height="2048" decoding="async">
   </div>
   ```

   The names are a suggestion. Choose your own if they fit the theme better.
2. Show the image that matches `data-bs-theme`, as MediaFrame does, and switch at once when ThemeToggle changes it.
3. Decoration only: hidden from assistive technology, never focusable, never a click target.

### Placement

4. Fixed behind all page content, from SiteHeader to SiteFooter, under every component.
5. Fill the window at every width with no sideways scroll. Our image is a 2048 pixel seamless tile, so repeating it would suit us best. If an `img` cannot repeat, covering the window with one large image is fine, and we will make the image to fit.
6. It never moves: no parallax and no animation, so it honours `prefers-reduced-motion` by having nothing to reduce.

### Readability

7. Every component keeps AA contrast above the backdrop, in light and dark modes. Plain SiteSections, which have no band, are where this matters: today their text sits on the page background.
8. If the theme needs to keep the backdrop faint, a theme-owned scrim or opacity is welcome. We will make the image low in contrast as well: light lines `#c9d6e6` on `#e3ebf5`, and dark lines `#1b2638` on `#0f172a`.
9. Bands (SiteSection muted and emphasis, CTABand, MarketingHero's band) keep their own backgrounds above the backdrop.

### Edge cases

10. Under `forced-colors: active`, hide the backdrop.
11. Printing hides it.
12. A page with no SiteBackdrop looks exactly as it does today.

## Where the website uses it

- **Home,** at first.
- **Every public page,** if it reads well on the long legal pages too. We would decide that after seeing it.

## What we do not ask

- A backdrop inside the app. This is for public pages.
- Video or motion.

🤖 Generated with [Claude Code](https://claude.com/claude-code)
