<!--
SPDX-FileCopyrightText: 2026 Priya Vijai Kalyan <priyavijai.kalyan2007@proton.me>
SPDX-FileCopyrightText: 2026 Outcrop Inc
SPDX-License-Identifier: MIT
-->

<!-- AGENT: Documentation for the SiteHeader component — the top bar of a public page, CSS-first. -->

<!-- ⚓ COMPONENT: SiteHeader -->
<!-- 📜 PURPOSE: Markup contract, the menu, the sticky option and adopting a static page's markup. -->
<!-- 🔗 RELATES: [[SiteFooter]], [[MarketingHero]], [[ThemeToggle]], specs/siteheader.prd.md -->

# SiteHeader

The top bar of a public page: the brand, the main links, utility links, up to
two actions and a slot for ThemeToggle. On a narrow screen a menu button
collapses them.

**The CSS is the contract; the JS is a convenience.** A static page links the
stylesheet and writes the markup below. With no script, every link shows at
every width, and the menu wraps. The script adds the menu button that
collapses the links below 992 px. A unit test adopts the markup below and
compares it with the factory's own, so the two cannot drift.

## Assets

| Asset | Path |
|-------|------|
| CSS | `components/siteheader/siteheader.css` |
| JS (for the menu button) | `components/siteheader/siteheader.js` |
| Types | `components/siteheader/siteheader.d.ts` |

## Requirements

- **Bootstrap CSS**, for the `--theme-*` tokens, the `.skip-link` and the `.btn` of the primary action.
- Does **not** require Bootstrap JS or Bootstrap Icons.
- No inline script and no inline event handler, so it works under a strict Content-Security-Policy.

## Canonical markup

```html
<header class="siteheader siteheader-sticky">
  <a class="skip-link" href="#main">Skip to content</a>
  <div class="siteheader-bar">
    <a class="siteheader-brand" href="/"><span class="siteheader-name">Outcrop</span></a>
    <button class="siteheader-menubutton" type="button" aria-expanded="false" aria-controls="site-menu" hidden><span class="siteheader-menuicon" aria-hidden="true"></span>Menu</button>
    <div class="siteheader-menu" id="site-menu">
      <nav class="siteheader-nav" aria-label="Main">
        <ul class="siteheader-links">
          <li><a href="/apps/">Apps</a></li>
          <li><a href="/blog/" aria-current="page">Blog</a></li>
        </ul>
      </nav>
      <nav class="siteheader-utility" aria-label="Secondary">
        <ul class="siteheader-utilitylinks">
          <li><a href="/support/">Support</a></li>
          <li><a href="/privacy/">Privacy</a></li>
        </ul>
      </nav>
      <div class="siteheader-actions">
        <a class="siteheader-action" href="/contact/">Contact</a>
        <a class="siteheader-action btn btn-primary" href="/signin/">Sign in</a>
      </div>
      <div class="siteheader-slot"></div>
    </div>
  </div>
</header>
```

- **Leave out what you do not need.** Each of the brand, the two navigations, the actions and the slot is optional.
- **The menu button stays in the markup, with `hidden`.** The script removes `hidden`. Without the script, the button stays hidden and every link shows.
- **`aria-controls` names the menu's `id`.** Choose any id that is unique on the page.
- **The skip link's `href`** names the id of the page's main content, such as `<main id="main">`.
- **Drop `siteheader-sticky`** for a header that scrolls away with the page.
- **The brand** may hold an `<img>` or an inline `<svg>` before the name. Give an image `alt=""` when the name is there too.

## Turning the menu on in a static page

Load the script, then call the factory from your own external script, with `adopt: true`. It adopts the header in the container and replaces no node.

```html
<link rel="stylesheet" href="https://static.knobby.io/components/siteheader/siteheader.css">
<script src="https://static.knobby.io/components/siteheader/siteheader.js" defer></script>
<script src="/js/site.js" defer></script>
```

```js
// site.js
createSiteHeader(document.body, { adopt: true });
```

To add ThemeToggle, mount it in the slot from the same script:

```js
createThemeToggle({ container: document.querySelector(".siteheader-slot"), onChange: saveMode });
```

## From data

```js
const header = createSiteHeader("header-host", {
    brand: { name: "knobby.io", href: "/" },
    links: [
        { text: "Platform", href: "/platform/", current: true },
        { text: "Vision", href: "/vision/" },
        { text: "Docs", href: "/docs/" },
    ],
    actions: [
        { text: "Contact", href: "/contact/" },
        { text: "Sign in", href: "https://app.knobby.io/", primary: true },
    ],
    sticky: true,
});
```

## Options

| Option | Type | Default | Description |
|--------|------|---------|-------------|
| `brand` | `{ name, href?, logo? }` | none | A link to the home page (`href`, default `/`) with the name, and an optional logo node, never parsed. |
| `links` | `SiteHeaderLink[]` | `[]` | The main links, in a `nav` named by `labels.nav`. |
| `utility` | `SiteHeaderLink[]` | `[]` | Utility links, such as Support, Privacy and Terms, in a `nav` named by `labels.utility`. |
| `actions` | `SiteHeaderAction[]` | `[]` | At most two, such as Contact and Sign in. `primary: true` styles one as the primary button. A third throws. |
| `slot` | `HTMLElement` | none | A node shown at the end of the menu, such as a ThemeToggle's element. |
| `skipTarget` | `string` | `"main"` | The id the skip link moves to. |
| `sticky` | `boolean` | `false` | Sticks the header to the top. See [Sticky](#sticky). |
| `labels` | `{ skip?, nav?, utility?, menu? }` | `"Skip to content"`, `"Main"`, `"Secondary"`, `"Menu"` | Every string the header shows or speaks. |
| `adopt` | `boolean` | `false` | Adopts the header markup in the container. The content options are then ignored. |
| `cssClass` | `string` | none | Extra classes on the root. |

A `SiteHeaderLink` is `{ text, href?, current? }`. `current: true` sets `aria-current="page"`, on the link to the current page. `current: "location"` sets `aria-current="location"`, on the link to the section that holds the current page, such as Platform on `/platform/explorer/`. A link with no `href` renders as a button, whose click only reaches `linkClick` subscribers. A `SiteHeaderAction` adds `primary?`.

## Handle

| Method | Description |
|--------|-------------|
| `open()` / `close()` | Opens or closes the menu. |
| `isOpen()` | True while the menu is open. |
| `on("linkClick", handler)` | Hears a click on a link or an action, with `{ text, area }`, `area` being `"nav"`, `"utility"`, `"action"` or `"brand"`. Returns the unsubscribe. An anchor still follows its `href`. |
| `getElement()` | The root `<header>`. |
| `destroy()` | Removes the listeners and the height property. A rendered header leaves the page. An adopted header stays, as the server sent it, with its menu button hidden again. Idempotent. |

## The menu

Below 992 px, the script shows the menu button and collapses the links behind it.

- **A disclosure, not a dialog.** The button carries `aria-expanded` and `aria-controls`. The menu opens below the bar, in the page's flow. Focus is not trapped.
- **It closes** on `Escape`, which returns the focus to the button, on a click on a link or an action, and when the window widens to 992 px.
- At and above 992 px the links are one row, which wraps before it overflows.

## Sticky

With `siteheader-sticky`, or `sticky: true`, the header sticks to the top of the window. The script keeps `--siteheader-height` on `<html>` at the header's height. A page with a sticky header gets `scroll-padding-top` of that height on `<html>`, so a heading reached by a link stops below the header. Without the script, the padding is 4.5 rem.

## Public pages

On a page that sets `<body class="site-public">`, the bar holds its content in the theme's 1200 px public width, in line with MarketingHero and SiteFooter. The border and background still run the full window. Without `site-public`, the header looks as it always has. See `specs/public-surfaces.prd.md`.

## Pointer and touch

Under a coarse pointer, every link, action and the menu button are at least 44 px tall (`TOUCH_EXPERIENCE.md` section 7). Hover colors show only on a device with hover.

## Keyboard

| Key | Action |
|-----|--------|
| `Tab` | The skip link first, then the brand, the menu button, and each link and action in order. |
| `Enter` / `Space` on the menu button | Opens or closes the menu. |
| `Escape` | Closes the open menu, and returns the focus to the menu button. |

## Accessibility

- The root is a `header` landmark. The main links are a `nav` named "Main", and the utility links a `nav` named "Secondary".
- The skip link is the first focusable element, and shows on focus.
- The current section carries `aria-current="page"`, and shows with a bar under it as well as its color.
- On a deeper page, the section that holds it carries `aria-current="location"`, and shows a lighter bar: the same bar in the secondary text color, with the link at its normal weight. A hand-written header gets it from the attribute alone.
- All colors come from the theme tokens, in light and dark modes.

## Not built yet

A main link that opens a group of links is #379.
