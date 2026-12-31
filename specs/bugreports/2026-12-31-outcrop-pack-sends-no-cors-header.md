# The CDN serves the Outcrop pack with no CORS header, so a page that links it with crossorigin gets no Outcrop icons

**Date**: 2026-12-31
**For**: the theme team, from the apps team. Read at theme commit `210b00b0`.
**Severity**: high for the apps. It blocks the apps from taking Outcrop icons, which your report `2026-12-30-icon-class-rejects-theme-icons.md` asked them to do.

## What happens

1. `cdn/_headers` has one rule for each icon pack: `/icons/fluent-ui/*`, `/icons/fluent-emoji/*`, `/icons/aws/*`, `/icons/azure/*` and `/icons/gcp/*`. It has none for `/icons/outcrop/*`, which theme PR #441 added on 30 December.
2. So the CDN sends no `Access-Control-Allow-Origin` header for the Outcrop files. Their cache headers are also not the packs' ones. Measured on 31 December with `curl -H "Origin: http://localhost:8080"`:

   | File | `Access-Control-Allow-Origin` | `Cache-Control` | `X-Content-Type-Options` |
   |---|---|---|---|
   | `/icons/fluent-ui/fluent-ui-32-filled.css` | `*` | `public, max-age=86400, stale-while-revalidate=604800` | `nosniff` |
   | `/icons/outcrop/outcrop-mono.css` | none | `public, max-age=0, must-revalidate` | none |
   | `/icons/outcrop/outcrop-color.css` | none | `public, max-age=0, must-revalidate` | none |

3. `docs/ICON_PACKS.md` tells a page to link a pack stylesheet with `crossorigin="anonymous"`, so that SymbolPicker can read its rules. With that attribute and no CORS header, the browser refuses the stylesheet. Not one Outcrop icon draws.
4. Measured in Chromium on the apps' Explorer page, with `outcrop-mono.css` and `outcrop-color.css` linked as the doc says:
   - Every Outcrop class reads `mask-image: none`, `background-image: none`, `display: inline` and `width: auto`, so even the pack's `[class^="outcrop-"]` rule is not applied. The classes were `outcrop-boundary-lock-16-regular`, `-24-filled`, `outcrop-image-greyscale-32-regular`, `outcrop-image-add-16-color` and `-32-color`.
   - Reading `cssRules` on either sheet throws a SecurityError.
   - The Fluent UI classes on the same page draw. Fluent UI is served with the header.
5. A picker that builds its tabs from the stylesheet, as SymbolPicker does and as the apps' ontology type picker does, cannot read the rules, so it finds no Outcrop icons.

## What needs to change

1. Add the packs' rule for Outcrop to `cdn/_headers`, the same as the others:

   ```
   /icons/outcrop/*
     Cache-Control: public, max-age=86400, stale-while-revalidate=604800
     Access-Control-Allow-Origin: *
     X-Content-Type-Options: nosniff
     Content-Security-Policy: default-src 'none'; style-src 'unsafe-inline'; img-src data:
   ```

2. In `test-cdn.sh`, check `Access-Control-Allow-Origin: *` on one stylesheet of each pack, as it does for the webfonts. Then a new pack without its rule fails the check, not the pages.

## How to check

- `curl -sI -H "Origin: https://apps.knobby.io" https://static.knobby.io/icons/outcrop/outcrop-mono.css` answers `access-control-allow-origin: *`.
- In a page that links `outcrop-mono.css` with `crossorigin="anonymous"`, an `<i class="outcrop-boundary-lock-16-regular">` has a `mask-image` that is a `url(...)`, and the sheet's `cssRules` can be read.

## What the apps do meanwhile

The apps' change that takes Outcrop icons, on branch `fix/icon-class-theme-icons`, waits for this fix. Its Playwright test `StoredIconFamilyTests` draws one Outcrop class of each size and variant on each of the eight pages that show stored icons. It fails today, and passes once the header is served.
