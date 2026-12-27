<!--
SPDX-FileCopyrightText: 2026 Priya Vijai Kalyan <priyavijai.kalyan2007@proton.me>
SPDX-FileCopyrightText: 2026 Outcrop Inc
SPDX-License-Identifier: MIT
-->

<!-- AGENT: Product requirements for SiteHeader, the top bar of a public page. -->

<!-- ⚓ COMPONENT: SiteHeader -->
<!-- 📜 PURPOSE: The decisions behind SiteHeader's markup contract, its menu, and what it leaves out. -->
<!-- 🔗 RELATES: [[SiteFooter]], [[MarketingHero]], [[ThemeToggle]], specs/marketinghero-sitefooter.prd.md -->

# SiteHeader

**Date**: 2026-12-22
**Status**: Built
**MASTER_COMPONENT_LIST**: 28.5, in Public Surfaces beside MarketingHero (28.1) and SiteFooter (28.2)

## 1. Goal

The top bar of a public page: the brand, the main navigation, utility links, up to two actions and a slot for ThemeToggle, with a menu for narrow screens.

Two requests ask for it:

- `specs/bugreports/2026-12-21-siteheader-for-public-sites.md`, from the www.knobby.io team. A brand, five main links, a Contact link and a Sign in button.
- `specs/bugreports/2026-12-21-outcrop-static-website-theme-support.md`, from the Outcrop website team. A brand, five main links, three utility links (Support, Privacy and Terms) and ThemeToggle.

The app headers, such as WorkspaceShell, are built for a signed-in workspace. A public site had a hero and a footer, and no header.

## 2. The contract

**The CSS is the contract; the JS is a convenience**, as for MarketingHero and SiteFooter. A static page links `siteheader.css` and writes the markup in the README. At every width, with no script, every link shows, and the menu wraps. The script adds one thing: the menu button that collapses the links below the breakpoint.

A static page turns the menu on with `createSiteHeader(container, { adopt: true })`, from its own external script. The factory then adopts the markup the server sent, and replaces no node. A page that would rather pass data calls `createSiteHeader(container, options)`, which renders the same markup. A unit test reads the README's markup, adopts it, and compares it with the factory's own, so the two cannot drift.

## 3. Decisions

| # | Decision | Choice |
|---|---|---|
| H1 | Links and actions | Three lists: the main links, in a `nav` named "Main"; the utility links, in a `nav` named "Secondary"; and at most two actions, styled controls at the end. knobby.io's Contact and Sign in are actions. Outcrop's Support, Privacy and Terms are utility links. So the limit of two holds for actions alone, and all eight of Outcrop's links stay reachable. A third action throws. |
| H2 | The current section | A link with `current: true` carries `aria-current="page"`, in the main or the utility links. |
| H3 | Without a script | The menu button is in the markup with `hidden`. The stylesheet collapses the menu only on a root the script has marked `siteheader-enhanced`. So a page without a script, or with one that failed, shows every link as a wrapping list at 320 px. Requirement 14 of the knobby.io request and Outcrop's fallback both hold. |
| H4 | The breakpoint | The `lg` grid breakpoint, 992 px. Below it, an enhanced header shows the menu button. Five main links, three utility links or two actions, and a ThemeToggle need about that width in one row. At and above it the menu is a row, and it wraps before it overflows. |
| H5 | The menu | A disclosure, not a dialog. The button carries `aria-expanded` and `aria-controls`, and the menu opens below the bar, in the page's flow. Escape closes it and returns the focus to the button. Activating a link closes it. Widening the window to the breakpoint closes it, through a `matchMedia` listener. Focus is not trapped. |
| H6 | Skip link | "Skip to content" is the first focusable element. It uses the theme's `.skip-link`, which shows on focus. `skipTarget` names the target's id. Default: `main`. |
| H7 | Sticky | `sticky: true` adds `siteheader-sticky`, which sticks the header to the top. The script sets `--siteheader-height` on `<html>` from the header's height, through a ResizeObserver, as BannerBar sets `--bannerbar-height`. The stylesheet gives `<html>` a `scroll-padding-top` of that height when a sticky header is on the page, so a heading reached by a link stops below the header. Without the script, the padding is 4.5 rem. `destroy()` removes the property. |
| H8 | Targets | Under a coarse pointer every link, action and the menu button are at least 44 px tall (TOUCH_EXPERIENCE.md section 7). |
| H9 | Colors | All from the theme tokens, in light and dark modes. The primary action is the theme's primary button color. |
| H10 | No inline script, no Bootstrap JS | The menu is the component's own click handler. Nothing is set through an inline handler or an inline `style` attribute, so the header works under a strict Content-Security-Policy. |
| H11 | Brand | A link to the home page (`brand.href`, default `/`) holding an optional logo node and the name. The logo is a node the host passes, an image or an inline SVG, never parsed HTML. |
| H12 | Slot | `slot` takes a node, such as a ThemeToggle's element, shown at the end of the menu. On a static page, the element with class `siteheader-slot` is where the page mounts it. |
| H13 | Over A2UI | `surface`, as SiteFooter: a click on a link or an action sends `linkClick` with `{ text, area }`, where `area` is `"nav"`, `"utility"`, `"action"` or `"brand"`. Under the link rule an agent's `href` is left out, so its links render as buttons, and it answers `linkClick` with `openUrl`. The menu's open state is passing view state, so there are no `stateKeys`. |
| H14 | Link groups | Built 2026-12-27 (#379), as H17. The knobby.io request (requirement 3) makes it optional, so the first release left it out. |
| H15 | The current location | Added 2026-12-23 for www.knobby.io. On a deeper page, such as `/platform/explorer/`, the link to the section that holds it carries `aria-current="location"`, from `current: "location"`. It shows the same bar as the current page in the secondary text color, with the link at its normal weight, so it reads as lighter. `current: true` still sets `"page"`. Over A2UI, `current` stays a boolean: an agent marks only the current page. Ribbon: no change, as section 6. |
| H16 | The page width | Added 2026-12-23 for www.knobby.io. The bar holds its content in the 1200 px page width of `specs/public-surfaces.prd.md`, on every page, in line with MarketingHero and SiteFooter. Below 1239 px the content sits 19.5 px from each edge, as before. The border and background still run the full window. Ribbon: no change, as section 6. |
| H17 | A link that opens a group | Built 2026-12-27 (#379) for www.knobby.io. A main link may be a group, `{ text, links }`: a native `<details class="siteheader-group">` whose `<summary>` carries the label, then a `ul.siteheader-grouplinks` of links. It opens and closes with no script, so the static-page contract holds, and the browser announces it as expanded or collapsed with no ARIA from the script. **The summary goes nowhere,** so a group takes no `href` and no `current`. A section with a page of its own makes it the group's first link. The link to the current page is marked inside the group, and the summary then shows the H15 bar of the section that holds it, through `:has([aria-current])`. **Where it opens:** at and above the breakpoint, as a panel below its summary, with a border and the surface background. Below it, in place, as a nested list, in the open menu and on a page with no script. **With the script,** Escape in an open group closes it and returns the focus to its summary, before it would close the menu. The group closes when the focus moves to an element outside it, when a click lands outside it, when a link in it is clicked, and when the menu closes. A window losing the focus leaves it open. **Limits:** only the main links take a group, and a group holds only links. A group in `utility` or `actions`, inside a group, with no links, or with an `href` or `current`, throws. `linkClick` reports a link in a group with `area: "nav"`, and a click on a summary reports nothing. **Over A2UI,** an agent's main links stay plain links: the agent schema does not take a group, and the catalog is unchanged. A group added to the schema grows the full and the lean catalogs alike, and pushes the lean one past its bound of 60% of the full one (`scripts/agentui/agent-catalog.test.ts`). A public page's header is the host's, so a group is a host option for now. Ribbon: no change, as section 6. |

## 4. Options

| Option | Type | Default | Notes |
|---|---|---|---|
| `brand` | `{ name, href?, logo? }` | none | H11. |
| `links` | `Array<SiteHeaderLink \| SiteHeaderGroup>` | `[]` | The main links. A `SiteHeaderGroup` opens a group of links (H17). |
| `utility` | `SiteHeaderLink[]` | `[]` | H1. |
| `actions` | `SiteHeaderAction[]` | `[]` | At most two. `primary: true` styles one as the primary button. |
| `slot` | `HTMLElement` | none | H12. |
| `skipTarget` | `string` | `"main"` | H6. |
| `sticky` | `boolean` | `false` | H7. |
| `labels` | `{ skip?, nav?, utility?, menu? }` | English | Every visible or spoken string. |
| `adopt` | `boolean` | `false` | Section 2. The other content options are then ignored. |
| `cssClass` | `string` | none | Added to the root. |

A `SiteHeaderLink` is `{ text, href?, current? }`, where `current` is `true` or `"location"` (H15). A `SiteHeaderAction` adds `primary?`. A `SiteHeaderGroup` is `{ text, links }`, with at least one `SiteHeaderLink` (H17).

## 5. Testing

- **Unit:** the README's markup adopted equals the factory's markup; the three lists and their names; `aria-current`; the limit of two actions; the menu's `aria-expanded`, Escape with the focus back on the button, a link that closes it, and the breakpoint that closes it; `--siteheader-height` set and removed; `linkClick` from each area; adopt refuses markup with no header or no menu button; an idempotent `destroy()`. Groups (H17): the README's group markup equals the factory's; a group renders closed with its links; each misplaced group throws; Escape in an open group closes only the group and focuses its summary; a click outside and the focus leaving close it, and a window blur does not; a link in a group reports `"nav"` and closes it; `destroy()` stops the listening.
- **Browser:** with JavaScript off at 320 px, all eight links of Outcrop's header show and no menu button does; with it on at 320 px, the menu opens and closes, and widening closes it; a sticky header sets its height and a linked heading stops below it; every target is 44 px under a coarse pointer; no horizontal overflow at 320 px. Groups, on a static page: with no script, a group opens as a panel below its summary at 1280 px and in place at 320 px, with the theme's summary and no bullets; with the script, a click outside closes it and Escape returns the focus to its summary; its summary is 44 px under a coarse pointer.

## 6. Ribbon

No. A page header is not a Ribbon control, and the Ribbon has no control that does its job.

## 7. Accepted limits

- A page with two sticky headers sets one `--siteheader-height`, from the last one that measured.
