# Adopt mode for Breadcrumb, StatusBadge, Pill and DataGrid on static pages

**Date**: 2026-12-23
**Component**: Breadcrumb, StatusBadge, Pill and DataGrid. A static markup mode for each, like the [DocViewer request](2026-12-21-docviewer-static-markup-mode.md).
**Severity**: A request, item 13 of the [public site sections set](2026-12-23-public-site-sections-overview.md).
**Filed by**: Website team (www.knobby.io)

---

## What we ask

The owner wants www.knobby.io to use the library's own Breadcrumb, StatusBadge, Pill and DataGrid in place of Bootstrap's simpler versions. Today each one builds its markup from a script. Please let each one also **adopt** markup that the page already sent.

## Why

These four carry content on the website, not only behaviour:

- **Breadcrumb:** the path on every capability and docs page.
- **StatusBadge and Pill:** "Shipped" and "Coming soon" on the Platform and Roadmap pages.
- **DataGrid:** tables in the docs and on legal pages, such as the subprocessor list.

When a script builds them, they do not exist until it runs. A visitor with scripts blocked, a slow connection, a reader view and, once the site is indexed, a search engine all see nothing. The website renders every page at build time, so it can send the full markup. It needs the components to accept that markup.

Forms are different. The Support and Contact forms need a script to submit, so the website will use the library's form components through their factories as they are.

## What each adopt mode must do

### Shared

1. Document the markup that the component renders, with every class and attribute, as the contract. The stylesheet alone must lay it out correctly before and without the script.
2. Offer `adopt: true` with a container, or an equivalent, that finds that markup and adds behaviour without replacing any node.
3. Keep the factories and their current output unchanged for apps.

### Breadcrumb

4. A `nav` named "Breadcrumb", with an `ol` of links and `aria-current="page"` on the last item. Overflow truncation and the terminal actions menu are added by the script when present, and are optional.

### StatusBadge and Pill

5. A `span` with the status class and its text. The pulse and the click for detail are optional script behaviour. The static badge must not pulse.
6. Let a page use custom labels such as "Shipped" and "Coming soon", with a documented status for each colour.

### DataGrid

7. A plain `table` with `thead`, `tbody`, a `caption` and scoped headers, styled as a read-only DataGrid by the stylesheet.
8. With the script, add sorting, resizing and the keyboard model that DataGrid has today, on the same table. Without it, the table still reads correctly.
9. Scroll sideways inside its own container on narrow screens. The page never scrolls sideways.

## The contract every public request shares

1. **The CSS is the contract.** A static page links the stylesheet, writes the documented markup and loads no script.
2. **Variants are modifier classes.** The site's Content-Security-Policy and validator reject `style` attributes and inline custom properties.
3. **Theme tokens only.** Light and dark modes, WCAG 2.2 AA contrast, a visible boundary under `forced-colors: active`.
4. **Reflow.** Usable at 320 CSS pixels with no horizontal page scroll. 44 pixel touch targets under a coarse pointer.
5. **Structure.** Native elements: `nav`, `ol`, `span`, `table`.
6. **Alignment.** Edges line up with every other public component at every width.
7. **No motion.**
