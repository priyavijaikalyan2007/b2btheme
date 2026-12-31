# Bug report: a Ribbon menu entry's icon joins the entry's accessible name

**Reported:** 31 December 2026, by the knobby.io apps team (`~/Work/knobby/apps`, branch `fix/icon-class-theme-icons`)
**Component:** Ribbon, `components/ribbon/ribbon.ts`, `appendMenuEntryContent`
**Seen in:** the header's app menu (`header.app.menu`). The same code draws the menu bar's menus, so they have it too.

## What happens

A `RibbonMenuItem` with an `icon` is drawn as a button holding an `<i>` with the icon's classes, then the label. The `<i>` has no `aria-hidden`. An icon font such as Bootstrap Icons draws its glyph as `::before` content, and browsers count that text in the button's accessible name.

So an item `{ id: "home", label: "Home", icon: "bi bi-house" }` is named " Home" (a private-use glyph, then the label), not "Home". A screen reader reads the glyph. A test that finds the item by its role and exact name finds nothing.

Accessibility tree from Chromium, in the apps' header:

```
menuitem " Home"
  generic: 
  generic: Home
```

## Where

`ribbon.ts` around line 1716:

```ts
if (item.icon)
{
    const icon = createElement("i", [`${CLS}-menu-entry-icon`]);
    addIconClasses(icon, item.icon);
    entry.appendChild(icon);
}
```

The header's own icons already have `aria-hidden="true"`, such as the app menu's chevron (`ribbon-header-app-chevron`) and the search button's icon. The menu entries do not.

## The fix we ask for

Set `aria-hidden="true"` on the menu entry's icon, as the header's icons have. Look for other places with the same gap, such as split-button menu entries and backstage items.

A test could open a menu with an icon item and check that the item's accessible name is its label alone.

## What the apps do until then

The header's Home item has no icon. We added no local workaround.
