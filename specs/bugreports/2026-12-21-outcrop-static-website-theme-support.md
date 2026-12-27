# Shared theme support for the Outcrop website

Requested by the Outcrop website team on 21 December 2026. This is a feature request for static sites.

Please extend the public site components and document how to use them together on a static page.
Outcrop needs a header that keeps three utility links, an article layout without a left navigation tree,
a shared way to remember the theme, and a way to load the theme fonts from the theme host.

## Why we need this

All 13 pages in the [Outcrop sitemap](https://outcrop.us/sitemap.xml) load the shared theme and local styles.
The site also maintains its own script to select the initial color mode.
We want to remove the duplicate work and use the [published theme](https://static.outcrop.us/docs/) directly.

## Extend the existing public site requests

### Header

Please add an Outcrop example to the [SiteHeader request](2026-12-21-siteheader-for-public-sites.md).
The [home page](https://outcrop.us/) has a brand link, five main links, three utility links and ThemeToggle.
The current proposal allows two actions. Support, Privacy and Terms must all remain reachable.

- Allow a group of ordinary links alongside the main navigation. Keep the current section marked.
- Keep all eight links reachable by keyboard at 320 pixels and at desktop widths.
- Provide a usable fallback when JavaScript is off. A wrapping list is enough.
- Keep the skip link and linked headings visible when the header sticks to the top.

### Article and outline

Please cover a two-column layout in the [static DocViewer request](2026-12-21-docviewer-static-markup-mode.md).
The [Outcrop article](https://outcrop.us/blog/mcp-via-keycloak-with-claude-codex-coffee/) has an article and an outline.
It has no left navigation tree.

- Let a page omit the tree and reclaim its space. Keep the title, date, tags and heading IDs from the page.
- Keep the outline links usable on narrow screens and without JavaScript.
- Let long code samples scroll within their blocks. Keep the page within the viewport.
- Show the HTML and stylesheet links for this layout. The page already contains the rendered article.

The existing [MediaFrame request](2026-12-21-mediaframe-screenshots-and-videos.md) covers the screenshots in the
[Monoleaf guide](https://outcrop.us/apps/monoleaf/). Please count Outcrop as another consumer.

## Let ThemeInit and ThemeToggle share a site preference

[ThemeInit](https://static.outcrop.us/docs/COMPONENT_REFERENCE#themeinit) reads `knobby-theme`.
The [ThemeToggle example](https://static.outcrop.us/docs/COMPONENT_REFERENCE#themetoggle) uses `theme-mode`.
Outcrop stores `outcrop-theme` in local storage. Replacing the reader alone would lose the visitor's choice on first paint.

Please document a declarative way to select a local storage key on the shared script.
Let the toggle use the same mode and key. Keep the current defaults for existing consumers.

1. Start with a saved light preference and a dark operating system. Verify that the first paint and toggle both show light.
2. Select dark mode. Change the system preference and reload. Verify that the explicit choice remains active.
3. Select automatic mode. Verify that the page follows system changes without a reload.
4. Block storage. Verify that the page renders and the toggle still works within the page.

Please show this setup using external scripts on static.outcrop.us, without inline JavaScript or a cross-domain cookie.

## Offer the theme fonts from the theme host

The [font guide](https://static.outcrop.us/docs/FONT_GUIDE) covers Google Fonts and local hosting.
Outcrop permits styles and fonts from its own origin and static.outcrop.us.
A computer that lacks Inter or JetBrains Mono can display different fonts.

Please provide an optional stylesheet and licensed font files on static.outcrop.us.
Include the supported weights, fallbacks, license notices and the recommended load order.
Verify on a device without either font installed. Check that text and code use the expected fonts
without a request to another provider. The rest of the page must remain usable if a font fails.

## What the website team can fix directly

We can use the existing MarketingHero structure, including the heading order, action group and illustration slot.
We can use the theme grid, links, skip link, SearchBox and SiteFooter without new components.
The website owns article filtering, analytics and product content.

Please point us to existing examples if these cases already work. Otherwise, please identify the release that will support each case.
