# A SiteHeader for public sites

**Date**: 2026-12-21
**Component**: A new component, SiteHeader, in the Public Surfaces group beside MarketingHero and SiteFooter
**Severity**: A request. Nothing is broken. It is needed for the first release of www.knobby.io.
**Filed by**: Website team (www.knobby.io)

---

## What we ask

Please build a SiteHeader: the top bar of a public page. It holds the brand, the main navigation, one or two actions and a menu for narrow screens.

Please follow the MarketingHero and SiteFooter contract. The stylesheet is the deliverable, the factory is a convenience, and a static page that writes the documented markup gets the same result.

## Why now

www.knobby.io is a static site that uses the theme. Its header shows the knobby.io mark, then Platform, Vision, Docs, Roadmap and Compare, then a Contact link and a Sign in button. The theme has public footers and heroes, but no public header. The app headers, such as WorkspaceShell, are built for a signed-in workspace.

## What SiteHeader must do

### Content

1. Show a brand slot that takes an image or an inline SVG, a text name and a link to the home page.
2. Show a main navigation of links. Let a link carry `aria-current="page"` for the current section.
3. Allow a link to open a short group of links. Keep the group optional. Our first release needs none.
4. Show up to two actions at the end: a secondary link and a primary button.
5. Offer a slot for ThemeToggle.

### Narrow screens

6. Collapse the navigation and the actions into a menu button below a breakpoint that the theme chooses.
7. Make the menu a disclosure, not a modal dialog. The button carries `aria-expanded` and `aria-controls`.
8. Close the menu when the visitor presses Escape, activates a link or widens the window. Return focus to the menu button after Escape.
9. Give every target at least 44 pixels under a coarse pointer, as the theme does elsewhere.

### Page structure and accessibility

10. Render a `header` landmark that contains a `nav` landmark with a label such as "Main".
11. Provide a "Skip to content" link as the first focusable element, with a target that the page names.
12. Allow a sticky position as an option. When the header is sticky, set a CSS custom property for its height, so that anchored headings are not hidden under it.
13. Meet WCAG 2.2 AA in light and dark modes, and take all colors from the theme tokens.
14. Work without JavaScript at wide widths. The menu button is the only part that needs the script.
15. Work without Bootstrap JavaScript. Use no inline script and no inline event handler, because the site serves a strict Content-Security-Policy.

## What we will do with it

www.knobby.io will use SiteHeader on every page, with the same markup in every template. Please tell us the release that carries it.
