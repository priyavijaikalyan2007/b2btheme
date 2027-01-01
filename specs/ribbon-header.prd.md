# The Ribbon as the page header

**Asked by:** the owner, 28 December 2026. The Ribbon should be able to show search, the user menu, the app's menus, the app's logo and name, and a customer's name, as one bar for both the site header and the app's actions.
**Design chosen by the owner:** option A, 28 December 2026, from the mocks.
**Component:** `components/ribbon`, with small changes to `components/usermenu`.
**Delivery:** built in the Ribbon sweep (section 31, item 6). This document is the design. There is no code until the sweep.
**Related issues:** #414 (SearchBox suggestions are hidden in a parent that clips), #415 (the Ribbon's tablist holds non-tabs).

## 1. Summary

An app page today has two bars above its work area. The apps' own top bar is 60 px tall and holds the logo, the site links, the app switcher, the theme toggle and the avatar. The Ribbon's tab row is 32 px tall, and the Ribbon's panel is 96 px tall. Together they take 188 px.

This change lets the Ribbon's tab row serve as the page header. The row holds the app switcher, the app's name as a menu, the document's name, the customer's name, the tabs, a search button and the status area. The apps can then drop their top bar, and the two bars take 132 px, which is 56 px less, with the 36 px row of section 4.2.

A Ribbon without the new `header` option draws as it does today, except for the fix to #415 (section 7), which changes only the row's inner markup.

## 2. Decisions

| Decision | Choice | Made |
| :--- | :--- | :--- |
| Layout | One row, shared with the tabs (option A) | Owner, 28 Dec 2026 |
| App menus | Both: the app's menus (File, Edit, View) and the site links, in one menu that opens from the app's name | Owner, 28 Dec 2026 |
| The waffle | It opens the app switcher, which is AppLauncher. It is not a new menu. | Owner, 28 Dec 2026 |
| Who supplies the lists | The host supplies every list: the app's menus, the site links, the apps and the user menu's items | Owner, 28 Dec 2026 |
| Timing | This design now, the build in the Ribbon sweep | Owner, 28 Dec 2026 |
| Large icons | 32 px in the 96 px panel, and 16 px small icons. They are part of the same sweep (`ribbon-icon-prompts`), not of this design. | Owner, 28 Dec 2026 |
| Option B, text menus in the row | Dropped. The menus look like tabs, and View appears twice. | Owner, 28 Dec 2026 |
| How parts reach the row | Section 3: data for what the Ribbon draws, and an element for what another component draws | Proposed |
| Search | A button that looks like a field and opens the host's search. It is not a text input in the row. (Section 4.5) | Proposed |
| The customer's name | Plain text. A host that wants a tenant switcher puts TenantSwitcher in the status area. | Proposed |
| Tabs that do not fit | They fold into a **More** menu in every Ribbon, with a header or without one (section 5) | Proposed |
| UserMenu in a 32 px row | UserMenu gains a size `"xs"` (section 6) | Proposed |

## 3. The option

`RibbonOptions` gains one optional field, `header`. Without it, nothing in this section applies.

```ts
export interface RibbonHeader
{
    /** The app switcher, drawn first in the row. The host creates it, usually with createAppLauncher. */
    appSwitcher?: HTMLElement | (() => HTMLElement);
    /** The app's name and logo, and the menu that opens from them. */
    app: RibbonHeaderApp;
    /** The open document's name, after the app's name. */
    document?: RibbonHeaderDocument;
    /** The customer's name, after the document's name. */
    tenantName?: string;
    /** A search button between the tabs and the status area. */
    search?: RibbonHeaderSearch;
}

export interface RibbonHeaderApp
{
    /** The app's name, such as "Diagrams". */
    name: string;
    /** URL of the app's logo, drawn 20 px square before the name. */
    logo?: string;
    /** The app's icon, drawn 20 px square before the name: a whole class of any family. Not with a logo. */
    icon?: string;
    /** The menu that opens from the name: the app's menus first, then the site links. */
    menu?: RibbonMenuItem[];
    /** The key tip that opens the menu. */
    keyTip?: string;
}

export interface RibbonHeaderDocument
{
    /** Reported as the controlId when the name is changed. */
    id: string;
    name: string;
    /** Lets a person rename the document in the row. Default: false. */
    editable?: boolean;
}

export interface RibbonHeaderSearch
{
    /** Reported as the controlId when the button is pressed. */
    id: string;
    /** Text in the button. Default: "Search". */
    label?: string;
    /** The shortcut shown in the button, such as "Ctrl K" or "⌘K". The host's search owns the key itself. */
    shortcutLabel?: string;
}
```

`RibbonMenuItem` gains one optional field, `href`. An item with `href` draws as a link with the role `menuitem`, so a person can open a site link in a new tab. This applies to the menu bar's items too.

`header` without `app`, or `app` without `name`, throws, as other missing options do (ERR-2).

### 3.1 Why some parts are data and some are elements

The Ribbon draws the app's name, its menu, the document's name, the customer's name and the search button itself, so these are data. The app switcher and the status area are drawn by other components (AppLauncher, PresenceIndicator, UserMenu), so the host passes an element, as `statusBar` works today. The Ribbon's script then needs no other component's script.

The A2UI schema follows from this. Fields that take an element or a function stay out of the schema, as `statusBar` does today. The plan was for the data fields (`app`, `document`, `tenantName`, `search`) to enter it. In the build, their schema took the lean catalog about 1.2 KB past its bound of 60% of the full catalog (`scripts/agentui/agent-catalog.test.ts`), as SiteHeader's link groups did on 27 December 2026. So `header` is host-only for now, and an agent's Ribbon has no header until that bound is looked at again. Only the menu items' `href` enters the schema, which widens v1 in place.

### 3.2 The handle

The handle gains one method:

```ts
/** Changes the header's data fields. A field left out keeps its value. Throws when the Ribbon has no header. */
setHeader(changes: Partial<RibbonHeader>): void;
```

The host calls it when a document opens or is renamed elsewhere, or when the app's menu changes, for example to disable **Save**. `setStatusBar` and `getStatusBarElement` do not change.

### 3.3 What the header reports

Each part reports on the `controlClick` channel, as menu-bar items do today:

| Part | Payload |
| :--- | :--- |
| An item in the app's menu | `{ controlId: item.id, value: null }`. The item's own `onClick` also runs. |
| The search button | `{ controlId: search.id, value: null }` |
| A rename | `{ controlId: document.id, value: newName }` |

The Ribbon does not open a search itself. The host listens for the search button's id and opens its own search, usually CommandPalette, which already owns Ctrl K, and ⌘K on a Mac.

## 4. The row

### 4.1 Order

From left to right:

1. The app switcher, when given.
2. The app's logo or icon, and its name. With `app.menu`, they form one button with a down arrow, which opens the menu. Without it, they are plain text. `app.icon` takes a whole class of any family, as the Ribbon's other icons do, and is hidden from assistive technology. A header with both a logo and an icon throws, because only one picture goes before the name (added 1 January 2027, at the apps' request).
3. The document's name, after a slash.
4. The customer's name, in smaller, quieter text.
5. The tabs, which take the remaining width.
6. **More**, when tabs have folded (section 5).
7. The search button, when given.
8. The status area, when `statusBar` is given. It keeps its class `.ribbon-tabbar-status`.
9. The collapse button, when `collapsible`.

Parts 1 to 4 sit in a new `.ribbon-header-start`. Parts 7 and later sit at the right end, as the status area does today.

### 4.2 Height

With a header, the row is 36 px tall, with 8 px at each end, as its parts are spaced. Every part must be 30 px tall or less, so that a focus ring fits and each part has 2.5 px above and below it. The row was 32 px with 4 px ends at first, and its 30 px parts touched its edges. The owner asked for a few more pixels and approved the apps' preview of 36 px on 31 December 2026 (#460). A Ribbon with no header keeps its 32 px row and 4 px ends. The work area is 4 px shorter than with a 32 px row. Measured in the mocks: AppLauncher at size `"sm"` is 30 px, and PresenceIndicator at size `"sm"` is 28 px. UserMenu at size `"sm"` is 36 px, which is why section 6 adds `"xs"`. ThemeToggle is 26 px, and goes in the status area before the user menu.

On a touch screen every part is a 44 px target, so the row is 46 px tall, as the quick access toolbar and the menu bar are. The row first stayed 32 px and cut the parts off (#429). ThemeToggle draws its border inside itself there, so it is 44 px tall.

### 4.3 The app's menu

The menu uses the Ribbon's existing menu code (`buildMenuBarItem` and `.ribbon-menu-dropdown`). That code already places the menu with a fixed position from its trigger, so the menu opens over the panel and is not clipped. Items with `children` open submenus, which is how File, Edit and View sit at the top of the menu. A `header` item names the site links' section, and a `separator` divides the two parts.

### 4.4 The document's name

With `editable`, the name is a button. Clicking it, or pressing Enter on it, turns it into a text field with the name selected.

- Enter, or moving focus away, commits. The row shows the new name at once and reports it (section 3.3).
- Escape puts the old name back and reports nothing.
- An empty name, or one that is only spaces, is refused, and the old name comes back.
- When the host cannot save the name, it calls `setHeader({ document: { ...document, name: oldName } })`.

A long name is cut with an ellipsis. Its full text is in the button's `title`.

### 4.5 Search

The search button looks like a field: a magnifier, the label and the shortcut, at a width of 200 px. It is a `button`, not an input, so it holds no text and shows no suggestions. Pressing it reports its id.

A host that wants a real field in the row can put a SearchBox in the status area instead. That works once #414 is fixed.

## 5. When the row is narrow

The Ribbon already watches its own width with a ResizeObserver, for `adaptive`. The row uses the same observer, not the window's width, because a Ribbon can sit in a narrow panel of a wide window.

The observer also watches the header's start and the status area (#455). The host's parts in them, such as a PresenceIndicator or an app switcher, change width after the row is fitted while the row keeps its width, and the tabs then have less or more room. When `setStatusBar()` or a change to the tabs puts in a new status area, the observer watches the new one.

While the row's content is wider than the row, the Ribbon takes the next step. When the row widens, it undoes the steps in reverse order.

1. Hide the customer's name. UserMenu shows the organization too.
2. Turn the search button into a 28 px icon button. Its `aria-label` is the label.
3. Fold the last tab into **More**, one tab per step. The active tab and visible contextual tabs never fold. When a person picks a folded tab from **More**, that tab comes back into the row and the last tab still in the row folds in its place.
4. Shorten the document's name, down to 96 px.
5. Hide the app's name text, and keep the logo or icon and the arrow. The button's `aria-label` is the app's name.

Step 3 applies to every Ribbon, with a header or without one, so one Ribbon behaves the same on every page. **More** opens a menu of the folded tabs. Picking one shows that tab.

The inner tablist (section 7) keeps `overflow-x: auto`, with its scroll contained, for the case where even one tab and **More** do not fit (TOUCH_EXPERIENCE.md section 9, item 16).

## 6. UserMenu at size "xs"

UserMenu gains the size `"xs"`: a 24 px avatar, 2 px padding and the 1 px border, which makes a 30 px trigger. The other sizes do not change. Hosts put UserMenu in the header's status area at `"xs"`.

UserMenu's dropdown has worked inside the status area since #413.

## 7. Markup and the tablist (#415)

Today `.ribbon-tabbar` has the role `tablist` and holds the tabs, the status area and the collapse button. A tablist may hold only tabs.

After this change, in every Ribbon:

- `.ribbon-tabbar` is the row, with no role.
- A new `.ribbon-tabbar-tabs` inside it holds only the tabs, has the role `tablist`, and scrolls. It carries `data-dui-region="ribbon:tabbar"`, because that anchor names the element that scrolls (ADR-162). The name does not change.
- The status area, the collapse button and the header's parts sit in the row beside it.

The apps do not select `.ribbon-tabbar` or its children (checked on 28 December 2026), so this breaks no app. The CHANGELOG names the change for other users.

## 8. Keyboard and accessibility

Tab moves through the row in the order of section 4.1: the switcher, the app's menu button, the document's name, the tabs, **More**, search, the status area's controls and the collapse button. Then it moves into the panel.

- The tabs keep their keys. Left and Right move between tabs, and Enter or Space shows one. `handleTabBarKeyDown` already does nothing when focus is not on a tab, so the header's parts keep their own keys.
- The app's menu and **More** open with Enter, Space or Down. Up and Down move in the menu, Right opens a submenu, Left closes it, and Escape closes the menu and returns focus to its button. These are the menu bar's keys since #419. (This spec first said the menu bar had them already. It did not.)
- Alt shows key tips. The app's menu shows `app.keyTip` when it is given. A folded tab keeps its key tip: pressing its letter shows the tab, although no badge shows for it while it is folded. (This spec first said the badges show inside **More**. The build kept the letters and left the badges out.)
- The new keydown handlers start with `if (typeof e.key !== "string") { return; }` and call `logTrace`.
- The Ribbon adds no landmark, because a Ribbon can also sit inside a panel. A host that uses it as the page header puts it in a `<header>` element.

## 9. Logging

- `logInfo` when the header is built and when `setHeader` changes it, with the fields that changed and no document names.
- `logTrace` for each fold or unfold step, with the step and the row's width.
- `logInfo` for a rename, with the document's id only.

## 10. Tests

Unit tests, in `ribbon.test.ts` and `usermenu.test.ts`:

- `Header_Absent_DrawsTheRowAsBefore`, apart from the tablist markup.
- `Header_WithoutAppName_Throws`
- `Header_DrawsThePartsInOrder`
- `AppIcon_DrawsTheWholeClassBeforeTheName`, `AppIcon_WithoutAMenu_DrawsBeforeThePlainName`, `AppIcon_WithALogo_Throws`, `AppIcon_SetHeaderWithALogo_Throws`
- `AppMenu_ItemClick_ReportsTheItemId`
- `AppMenu_ItemWithHref_DrawsALink`
- `Search_Press_ReportsTheSearchId`
- `DocumentName_Enter_ReportsTheNewName`, `DocumentName_Escape_KeepsTheOldName`, `DocumentName_Empty_IsRefused`
- `SetHeader_ChangesOnlyTheGivenFields`, `SetHeader_WithoutHeader_Throws`
- `Tablist_HoldsOnlyTabs`
- `UserMenu_SizeXs_DrawsA30PixelTrigger`

Browser tests, in a new `tests/ribbon-header.spec.ts`. Each must fail on main first.

- the parts sit in one 36 px row with 8 px at each end, each part is 30 px tall or less, and a Ribbon with no header keeps its 32 px row
- the app's menu, the document's name and the search button sit at the middle of the row, within 0.5 px
- the app's icon is 20 px square at the middle of the menu button, and the button's name stays the app's name
- the app menu opens over the panel and a submenu opens beside it
- the app switcher and the user menu open over the panel from the row
- as the row narrows, the steps of section 5 happen in order, and they undo in reverse as it widens
- the active tab never folds into More
- More shows a folded tab
- Tab moves through the row in the order of section 8

The A2UI baseline is written again in the same change, for `href` (section 3.1).

## 11. What the host does

```js
var switcher = document.createElement("div");
switcher.id = "app-switcher";
var status = document.createElement("div");
status.id = "header-status";

var ribbon = createRibbon({
    tabs: tabs,
    header: {
        appSwitcher: switcher,
        app: { name: "Diagrams", logo: "diagrams-logo.svg", keyTip: "F", menu: [
            { id: "file", label: "File", children: fileItems },
            { id: "edit", label: "Edit", children: editItems },
            { id: "view", label: "View", children: viewItems },
            { id: "sep", label: "", type: "separator" },
            { id: "site", label: "Knobby", type: "header" },
            { id: "docs", label: "Documentation", href: "/docs/" },
            { id: "support", label: "Support", href: "/support/" }
        ] },
        document: { id: "doc-name", name: "Network plan", editable: true },
        tenantName: "Acme Corp",
        search: { id: "search", shortcutLabel: "Ctrl K" }
    },
    statusBar: status
}, "ribbon-host");

createAppLauncher({ apps: apps, activeAppId: "diagrams", showTriggerLabel: false, size: "sm" }, "app-switcher");
status.appendChild(createPresenceIndicator(null, { people: people, size: "sm" }).getElement());
var theme = document.createElement("div");
status.appendChild(theme);
createThemeToggle({ container: theme, storageKey: "app-theme" });
var user = document.createElement("div");
user.id = "user-menu";
status.appendChild(user);
createUserMenu("user-menu", { userName: "Jane Doe", size: "xs", menuItems: userItems });

ribbon.on("controlClick", function (click) {
    if (click.controlId === "search") { palette.open(); }
    if (click.controlId === "doc-name") { saveName(click.value); }
});
```

The apps' 60 px top bar then goes. That is the apps' work. After the sweep ships, we write the apps a note in `~/Work/knobby/apps/specs/bugreports/`.
