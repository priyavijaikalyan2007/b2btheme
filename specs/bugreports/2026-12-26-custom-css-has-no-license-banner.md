# custom.css ships Bootstrap with no license banner

**Date**: 2026-12-26
**Component**: the theme stylesheet, `css/custom.css` on static.knobby.io
**Severity**: Low. A license-notice gap in a served file. Nothing renders differently.
**Filed by**: the website team (www.knobby.io)

---

## What happens

Every other theme file the website loads starts with a banner. For example:

- `js/theme-init.js`, `components/sitesection/sitesection.css` and the other component files open with `/* Enterprise Bootstrap Theme | MIT License | (c) 2026 Priya Vijai Kalyan */`.
- `icons/bootstrap-icons.css` opens with Bootstrap Icons' own `/*! Bootstrap Icons v1.13.1 … Licensed under MIT */`.

`css/custom.css` has no banner. It opens with `@charset "UTF-8";:root,[data-bs-theme=light]{--bs-blue:…`. It holds the compiled Bootstrap 5.3.8 styles, as its `--bs-` variables show, and the theme's own styles. Neither Bootstrap's notice nor the theme's appears anywhere in the file. Checked on 26 December 2026:

```bash
curl -s https://static.knobby.io/css/custom.css | head -c 120
curl -s https://static.knobby.io/css/custom.css | grep -c 'Bootstrap v5'   # 0
```

## Why it matters

Bootstrap's MIT license asks that its copyright and permission notice go with "all copies or substantial portions of the Software". static.knobby.io serves `custom.css` to every site and app that loads it, and the file carries no notice. Bootstrap's own `bootstrap.min.css` keeps a `/*! Bootstrap v5.3.8 … Licensed under MIT */` banner for this reason. The Sass build drops it because the theme compiles Bootstrap from source, and a compressed build removes plain comments.

The website now lists Bootstrap and the theme, with both license texts, on its open-source page (`/legal/open-source/`). That covers the website's own pages, but not the file itself, which anyone can load from the CDN.

## Ask

1. Keep a banner at the top of `custom.css` that names both parts, for example:

   ```css
   /*! Enterprise Bootstrap Theme | MIT License | (c) 2026 Priya Vijai Kalyan
    *  Includes Bootstrap v5.3.8 (https://getbootstrap.com/) | MIT License | Copyright 2011-2025 The Bootstrap Authors */
   ```

   A `/*!` comment survives Sass's compressed output.
2. Add a test that fails when a served CSS or JS file has no license banner, so a new build step cannot drop one again.

## How to check

```bash
curl -s https://static.knobby.io/css/custom.css | head -c 300
```

The banner shows first, before `@charset` or right after it.
