<!-- AGENT: Documentation for the Ribbon component — Microsoft Office-style tabbed toolbar with adaptive groups, menu bar, QAT, backstage, KeyTips, and 13 control types. -->

# Ribbon

A Microsoft Office-style tabbed toolbar for organizing commands and controls into logical groups. Each tab reveals a panel of grouped controls arranged in rows, supporting large, small, and mini button sizes. Includes an optional traditional menu bar, Quick Access Toolbar (QAT), contextual tabs, backstage panel, adaptive group collapsing, multi-level KeyTips, and inline gallery controls.

## Features

- **Tabbed panels** — context-based tool switching (Home, Insert, Design, etc.)
- **13 control types** — button, split-button, gallery, dropdown, input, color, number, checkbox, toggle, separator, label, custom
- **Three button sizes** — large (icon above label), small (icon left of label), mini (icon only)
- **Adaptive collapse** — groups progressively collapse (full → medium → small → mini → overflow) as the ribbon narrows
- **Quick Access Toolbar** — thin strip of pinned actions above or below the tab bar
- **Menu bar** — optional traditional dropdown menus with nested submenus above the tabs
- **Contextual tabs** — dynamic tabs that appear based on selection context with coloured accent
- **Backstage panel** — full-overlay panel (like File tab) with sidebar navigation and content area
- **Multi-level KeyTips** — Alt shows letter badges on tabs → type letter → badges on controls
- **Gallery controls** — inline preview row with "More" dropdown grid or list
- **Collapsible** — minimize ribbon to just the tab bar; click a tab to temporarily expand
- **Component hosting** — embed pickers, switchers, and other components via custom control type
- **Configurable colours** — 13 CSS custom properties, all settable via options or `setColors()`
- **Full keyboard accessibility** — WAI-ARIA roles, roving tabindex, arrow navigation
- **Layout integration** — `position: relative` for embedding in DockLayout, BorderLayout, etc.

## Assets

| Asset | Path |
|-------|------|
| CSS | `components/ribbon/ribbon.css` |
| JS | `components/ribbon/ribbon.js` |
| Types | `components/ribbon/ribbon.d.ts` |

**Requires:** Bootstrap CSS (for SCSS variables), Bootstrap Icons CSS. Does **not** require a JavaScript framework.

**A gallery option with `preview` HTML requires DOMPurify.** The Ribbon inserts that HTML only through `DOMPurify.sanitize()`. Without DOMPurify, a ribbon with a `preview` option throws and names the option. Load it before the Ribbon:

```html
<script src="https://static.knobby.io/lib/dompurify-3.5.1.js"
        integrity="sha384-0wW2WsM7JTc/TTsxe+kNSzU+dvZH64ADzDeTAofsegjyZ0zHFqR13c2PNlRYidAV"
        crossorigin="anonymous"></script>
```

Options with an icon, a color or a label need nothing extra.

**A `number` control requires NumberInput.** It is built on NumberInput, which reads the locale and keeps the value when the text is not a number. Without `window.createNumberInput`, creating a ribbon with a `number` control, or adding a tab with one, throws and names the control. Load it before the Ribbon:

```html
<link rel="stylesheet" href="components/numberinput/numberinput.css">
<script src="components/numberinput/numberinput.js"></script>
```

## Quick Start

```html
<link rel="stylesheet" href="components/ribbon/ribbon.css">
<script src="components/ribbon/ribbon.js"></script>
<script>
    var ribbon = createRibbon({
        tabs: [
            {
                id: "home",
                label: "Home",
                keyTip: "H",
                groups: [
                    {
                        id: "clipboard",
                        label: "Clipboard",
                        collapsePriority: 30,
                        controls: [
                            { type: "button", id: "paste", label: "Paste", icon: "bi bi-clipboard", size: "large", keyTip: "V" },
                            { type: "button", id: "cut", label: "Cut", icon: "bi bi-scissors", size: "small", keyTip: "X" },
                            { type: "button", id: "copy", label: "Copy", icon: "bi bi-files", size: "small", keyTip: "C" }
                        ]
                    },
                    {
                        id: "font",
                        label: "Font",
                        collapsePriority: 50,
                        controls: [
                            { type: "dropdown", id: "font-family", options: [{ value: "Arial", label: "Arial" }, { value: "Times New Roman", label: "Times New Roman" }], value: "Arial", width: "120px" },
                            { type: "dropdown", id: "font-size", options: [{ value: "11", label: "11" }, { value: "12", label: "12" }, { value: "14", label: "14" }], value: "11", width: "55px" },
                            { type: "button", id: "bold", label: "Bold", icon: "bi bi-type-bold", size: "mini", toggle: true, keyTip: "B" },
                            { type: "button", id: "italic", label: "Italic", icon: "bi bi-type-italic", size: "mini", toggle: true, keyTip: "I" }
                        ]
                    }
                ]
            }
        ],
        qat: [
            { id: "save", icon: "bi bi-floppy", tooltip: "Save", keyTip: "1" },
            { id: "undo", icon: "bi bi-arrow-counterclockwise", tooltip: "Undo", keyTip: "2" },
            { id: "redo", icon: "bi bi-arrow-clockwise", tooltip: "Redo", keyTip: "3" }
        ]
    }, "ribbon-container");
</script>
```

## API

### Factory

```typescript
createRibbon(options: RibbonOptions, container?: string | HTMLElement): Ribbon
```

Creates a Ribbon instance. If `container` is provided (as a string ID or `HTMLElement`), the ribbon is shown immediately.

### RibbonOptions

| Property | Type | Default | Description |
|----------|------|---------|-------------|
| `tabs` | `RibbonTab[]` | **required** | Array of tab definitions |
| `activeTabId` | `string` | First tab | Initially active tab ID |
| `menuBar` | `RibbonMenuBarItem[]` | — | Optional menu bar items |
| `qat` | `RibbonQATItem[]` | — | Quick Access Toolbar items |
| `qatPosition` | `"above" \| "below"` | `"above"` | QAT position relative to tab bar |
| `panelHeight` | `number` | `86` | Panel height in pixels |
| `groupOverflow` | `"visible" \| "hidden"` | `"visible"` | Overflow for hosted components |
| `collapsible` | `boolean` | `true` | Allow ribbon collapse |
| `collapsed` | `boolean` | `false` | Start collapsed |
| `adaptive` | `boolean` | `true` | Enable adaptive group collapse |
| `keyTips` | `boolean` | `true` | Enable multi-level KeyTips |
| `onTabChange` | `(tabId) => void` | — | Tab switch callback |
| `onCollapse` | `(collapsed) => void` | — | Collapse/expand callback |
| `onQATCustomize` | `(items) => void` | — | QAT customize callback |
| `onControlClick` | `(controlId) => void` | — | Any control click callback |
| `statusBar` | `HTMLElement \| () => HTMLElement` | — | Right-aligned status area in the tab bar (user info, entity name, version badge, etc.) |
| `header` | `RibbonHeader` | — | Makes the tab row the page header. See [Header](#header). |
| `autoCollapseDelay` | `number` | `0` | Auto-collapse delay in ms after temp-expanding (0 = disabled, min 5000) |
| `cssClass` | `string` | — | Additional CSS class on root |
| `keyBindings` | `Record<string, string>` | — | Custom key bindings |
| **Colour options** | `string` | — | See Colour Configuration below |

### RibbonTab

| Property | Type | Description |
|----------|------|-------------|
| `id` | `string` | Unique tab identifier |
| `label` | `string` | Tab display label |
| `groups` | `RibbonGroup[]` | Groups of controls in this tab |
| `contextual` | `boolean` | Hidden by default, shown via API |
| `accentColor` | `string` | Contextual tab accent colour |
| `backstage` | `boolean` | Opens backstage instead of panel |
| `backstageContent` | `HTMLElement \| () => HTMLElement` | Backstage main content |
| `backstageSidebar` | `RibbonBackstageItem[]` | Backstage sidebar items |
| `keyTip` | `string` | KeyTip letter for this tab |

### RibbonGroup

| Property | Type | Description |
|----------|------|-------------|
| `id` | `string` | Unique group identifier |
| `label` | `string` | Group label (shown below controls) |
| `controls` | `RibbonControl[]` | Array of controls |
| `collapsePriority` | `number` | Lower collapses first (default 50) |
| `collapseStages` | `RibbonCollapseStage[]` | Custom collapse stages |

### Control Types

#### button

| Property | Type | Description |
|----------|------|-------------|
| `type` | `"button"` | Control type |
| `id` | `string` | Unique ID |
| `label` | `string` | Button label |
| `icon` | `string` | Icon CSS classes — Bootstrap Icons (`"bi bi-type-bold"`) or Font Awesome (`"fa-solid fa-home"`). Any space-separated classes work. |
| `size` | `"large" \| "small" \| "mini"` | Button size |
| `toggle` | `boolean` | Enable toggle behaviour |
| `active` | `boolean` | Initial toggle state |
| `tooltip` | `string` | Tooltip text |
| `keyTip` | `string` | KeyTip letter |
| `disabled` | `boolean` | Disable the button |
| `onClick` | `(btn, active) => void` | Click callback |

#### split-button

Same properties as button plus:

| Property | Type | Description |
|----------|------|-------------|
| `type` | `"split-button"` | Control type |
| `menuItems` | `RibbonSplitMenuItem[]` | Dropdown menu items. A pick calls the item's `onClick(item, on)` |
| `rememberLast` | `boolean` | The main part runs and shows the item picked last. Not with `toggle` |
| `primary` | `string` | With `rememberLast`, the menu item on the main part at first. Default: the first |
| `options` | `RibbonSplitOption[]` | Checkboxes after the items, each `{ id, label, checked? }` |
| `onOptionChange` | `(optionId, checked) => void` | Hears an option flip |

**Remembering the last choice.** With `rememberLast: true`, the actions are the menu items. The main part shows the label and icon of the item picked last, and a click on it runs that item, as a pick from the menu does: the item's `onClick`, the control's `onClick`, `onControlClick` and the `controlClick` event with the item's id. The menu lists every item and marks the current one. The control's own `label` and `icon` are not shown, and its `tooltip` stays the title. `getControlValue()` answers the current item's id, so `getState()` keeps it, and `setControlValue(id, itemId)` sets it without an event. At `size: "large"` or `"mini"` the main part shows each item's icon, so every item needs one, and the Ribbon throws without.

**Options.** `options` adds checkboxes after a separator, such as "With comments". A pick flips one and closes the menu. `onOptionChange` hears it, and so does the `controlClick` event, with the option's id as `value` and the checked ids after the flip as `options`. Each action receives the ids of the checked options, as the second argument of an item's `onClick`, the third of the control's `onClick`, and `options` on its `controlClick` event. `getState().splitOptions` keeps the checked ids of each split button, and `setState()` puts them back without an event, including for a tab not yet shown.

#### gallery

| Property | Type | Description |
|----------|------|-------------|
| `type` | `"gallery"` | Control type |
| `options` | `RibbonGalleryOption[]` | Gallery items |
| `selectedId` | `string` | Currently selected option ID |
| `columns` | `number` | Grid columns in popup (default 4) |
| `layout` | `"grid" \| "list"` | Popup layout |
| `inlineCount` | `number` | Items shown inline (default 3) |
| `onSelect` | `(option) => void` | Selection callback |

#### dropdown

| Property | Type | Description |
|----------|------|-------------|
| `type` | `"dropdown"` | Control type |
| `options` | `{ value, label }[]` | Dropdown options |
| `value` | `string` | Current value |
| `width` | `string` | CSS width |
| `onChange` | `(value) => void` | Change callback |

#### input

| Property | Type | Description |
|----------|------|-------------|
| `type` | `"input"` | Control type |
| `placeholder` | `string` | Placeholder text |
| `value` | `string` | Current value |
| `width` | `string` | CSS width |
| `onInput` | `(value) => void` | Input callback |
| `onSubmit` | `(value) => void` | Enter key callback |

#### color

| Property | Type | Description |
|----------|------|-------------|
| `type` | `"color"` | Control type |
| `value` | `string` | Hex colour value |
| `showLabel` | `boolean` | Show hex value text |
| `onChange` | `(value) => void` | Change callback |

#### number

| Property | Type | Description |
|----------|------|-------------|
| `type` | `"number"` | Control type |
| `value` | `number` | Current value |
| `min` | `number` | Minimum value |
| `max` | `number` | Maximum value |
| `step` | `number` | Step increment |
| `suffix` | `string` | Unit shown beside the number, such as `%` |
| `width` | `string` | CSS width of the text. The unit and the step buttons sit beside it |
| `onChange` | `(value) => void` | Hears the person's new number. Values outside `min` and `max` move to the nearest limit |

The field is a NumberInput, with up and down step buttons and NumberInput's keys. Its label is the Ribbon's own, and names the field for a screen reader.

- **An emptied field reports nothing,** to `onChange` or the `controlClick` event, and `getControlValue()` answers `""`. Text that is not a number puts the last value back, and reports nothing. A number control never reports 0 for no value.
- **`setControlValue(id, n)`** changes the field without reporting a change, and `""` empties it. A value that is not a number throws.

#### checkbox / toggle

| Property | Type | Description |
|----------|------|-------------|
| `type` | `"checkbox" \| "toggle"` | Control type |
| `checked` | `boolean` | Current state |
| `onChange` | `(checked) => void` | Change callback |

#### separator / row-break / label / custom

| Property | Type | Description |
|----------|------|-------------|
| `type` | `"separator"` | Visual divider |
| `type` | `"row-break"` | Invisible layout break — starts a new horizontal row within the group (see Row Layout below) |
| `type` | `"label"` | Non-interactive text with optional icon and colour |
| `type` | `"custom"` | Consumer-provided `element: HTMLElement \| () => HTMLElement` |
| `width` | `string` | CSS width for the custom control wrapper (e.g. `"120px"`) |

### Instance Methods

| Method | Description |
|--------|-------------|
| `show(container?)` | Mount and display the ribbon. `container` accepts a string ID or `HTMLElement` (ADR-118) |
| `hide()` | Hide the ribbon |
| `destroy()` | Remove from DOM, clean up listeners |
| `setActiveTab(tabId)` | Switch to a tab |
| `getActiveTab()` | Get active tab ID |
| `addTab(tab, index?)` | Add a tab dynamically |
| `removeTab(tabId)` | Remove a tab |
| `showContextualTab(tabId)` | Show a contextual tab |
| `hideContextualTab(tabId)` | Hide a contextual tab |
| `setControlDisabled(id, disabled)` | Enable/disable a control |
| `setControlHidden(id, hidden)` | Show/hide a control |
| `setControlActive(id, active)` | Set toggle active state |
| `getControlValue(id)` | Get control value |
| `setControlValue(id, value)` | Set control value |
| `getControlState(id)` | Get `{ disabled, active, visible }` or `null` if unknown ID |
| `addQATItem(item)` | Add a QAT button |
| `removeQATItem(id)` | Remove a QAT button |
| `collapse()` | Minimize ribbon to tab bar |
| `expand()` | Expand ribbon |
| `toggleCollapse()` | Toggle collapse state |
| `isCollapsed()` | Check collapsed state |
| `openBackstage()` | Open backstage panel |
| `closeBackstage()` | Close backstage panel |
| `setStatusBar(element)` | Set, replace, or remove (`null`) the status bar at runtime |
| `setHeader(changes)` | Change the header's fields. A field left out keeps its value, and a field set to `undefined` is removed. Throws when the Ribbon has no header. |
| `getStatusBarElement()` | Get the `.ribbon-tabbar-status` wrapper element (or `null`) |
| `setAutoCollapseDelay(ms)` | Set auto-collapse delay in ms (0 to disable) |
| `getAutoCollapseDelay()` | Get current auto-collapse delay |
| `getState()` | Get serialisable snapshot of current ribbon UI state |
| `restoreState(state)` | Restore ribbon state from a (partial) snapshot |
| `setColors(colors)` | Update colours at runtime |
| `resetColors()` | Clear all inline colour overrides, reverting to CSS defaults |
| `getElement()` | Get root DOM element |

## Status Bar

The optional `statusBar` slot places a right-aligned area in the tab bar between the tabs and the collapse button. The Ribbon provides the container; consumers provide the content (user chip, entity name, version badge, PresenceIndicator, etc.).

```javascript
var ribbon = createRibbon({
    tabs: [ /* ... */ ],
    statusBar: function() {
        var bar = document.createElement("div");
        bar.style.display = "inline-flex";
        bar.style.alignItems = "center";
        bar.style.gap = "8px";

        var user = document.createElement("span");
        user.textContent = "Jane Doe";
        bar.appendChild(user);

        var badge = document.createElement("span");
        badge.textContent = "v2.4.1";
        bar.appendChild(badge);
        return bar;
    }
}, "container");

// Update at runtime
ribbon.setStatusBar(newElement);

// Remove
ribbon.setStatusBar(null);

// Get the wrapper element
var wrapper = ribbon.getStatusBarElement();
```

## Header

The `header` option makes the tab row the page header, so a page needs no top bar of its own above the Ribbon. The row holds, from left to right: the app switcher, the app's logo and name, the document's name, the customer's name, the tabs, a search button, the status area and the collapse button. The design is `specs/ribbon-header.prd.md`.

```javascript
var switcher = document.createElement("div");
switcher.id = "app-switcher";
var status = document.createElement("div");

var ribbon = createRibbon({
    tabs: [ /* ... */ ],
    statusBar: status,          // presence, ThemeToggle, then the user menu at size "xs"
    header: {
        appSwitcher: switcher,  // the host creates the switcher in it
        app: { name: "Diagrams", logo: "diagrams-logo.svg", keyTip: "F", menu: [
            { id: "file", label: "File", children: [ /* ... */ ] },
            { id: "edit", label: "Edit", children: [ /* ... */ ] },
            { id: "sep", label: "", type: "separator" },
            { id: "site", label: "Knobby", type: "header" },
            { id: "docs", label: "Documentation", href: "/docs/" }
        ] },
        document: { id: "doc-name", name: "Network plan", editable: true },
        tenantName: "Acme Corp",
        search: { id: "search", shortcutLabel: "Ctrl K" }
    }
}, "container");

createAppLauncher({ apps: apps, showTriggerLabel: false, size: "sm" }, "app-switcher");
ribbon.on("controlClick", function (click) {
    if (click.controlId === "search") { palette.open(); }      // the host opens its own search
    if (click.controlId === "doc-name") { saveName(click.value); }
});
```

| Field | What it does |
|-------|--------------|
| `appSwitcher` | An element, or a function that returns one, drawn first. The Ribbon reads it once, so a launcher in it survives a rebuilt row. |
| `app.name` | Required. The app's name. With `app.menu` it is a menu button with a down arrow, and without it plain text. |
| `app.logo` | URL of an image drawn 20 px square before the name. |
| `app.icon` | An icon drawn 20 px square before the name: a whole class of any family, such as `bi bi-diagram-3` or `fluent-ui-lightbulb-20-color`. It is hidden from assistive technology, because the name says what the app is. Give a logo or an icon, not both, or the Ribbon throws. |
| `app.menu` | `RibbonMenuItem[]`: the app's menus first (items with `children` open submenus), then the site links. It works as the menu bar does, with the same keys. |
| `app.keyTip` | The key tip that opens the menu. |
| `document` | `{ id, name, editable }`. With `editable`, a click or Enter on the name turns it into a field. Enter or leaving the field commits, and the `controlClick` event carries `{ controlId: id, value: newName }`. Escape puts the old name back. A name that is empty or only spaces is refused. When the host cannot save the name, it calls `setHeader` with the old one. |
| `tenantName` | The customer's name, in smaller, quieter text. |
| `search` | `{ id, label, shortcutLabel }`. A button that looks like a field. Pressing it sends `controlClick` with its id and `null`. It holds no text, and the host's search, such as CommandPalette, owns the shortcut key. |

**Menu links.** A `RibbonMenuItem` with `href` is drawn as a link with the role `menuitem`, so a person can open a site link in a new tab. This works in the menu bar too. An `href` must be an http, https or relative address. Anything else, such as `javascript:`, throws.

**Height.** With a header, the row is 36 px, with 8 px at each end, and every part in it must be 30 px tall or less, so each has 2.5 px above and below it (#460). A Ribbon with no header keeps its 32 px row. AppLauncher at `size: "sm"` is 30 px, PresenceIndicator at `"sm"` is 28 px, ThemeToggle is 26 px, and UserMenu at `"xs"` is 30 px. ThemeToggle goes in the status area, before the user menu. On a touch screen the row is 46 px, and these parts are 44 px (see [Pointer and touch](#pointer-and-touch)).

**Narrow windows.** While the tabs do not fit their row, the header gives up parts in this order, and takes them back in reverse as the row widens: the customer's name, then the search button's text and shortcut (it becomes a 28 px icon), then the document's name past 96 px, then the app's name (the logo or icon and the arrow stay). The Ribbon watches its own row, not the window, so it also works in a narrow panel. Each step is a class on the row, such as `ribbon-fold-tenant`.

**Landmark.** The Ribbon adds no landmark, because a Ribbon can also sit inside a panel. A page that uses it as its header puts it in a `<header>` element.

## Pointer and touch

- **Targets.** Under a coarse pointer each tab, button, split button part, gallery option, dropdown, toggle, menu trigger, menu entry and backstage item is 44 px (`TOUCH_EXPERIENCE.md` section 7), and so are the header's app, document and search buttons. Hover colors show only on a device with hover.
- **Rows.** Under a coarse pointer the quick access toolbar, the menu bar and the tab row are each 46 px tall, so their 44 px targets fit inside them (#429). With a mouse they stay 26, 28 and 32 px, or 36 px for a tab row with a header.
- **Menu bar submenus** open on a click or a tap at once. With a mouse or a pen, hover opens them after a short delay and closes them after the pointer leaves (#241). With a mouse or a pen, moving over another menu-bar trigger while a menu is open moves the menu to it.
- **Scrolling.** The tab bar, the gallery popup and the backstage keep their scroll to themselves at the end. The backstage fills the screen with `100dvh`.

## Keyboard

| Key | Context | Action |
|-----|---------|--------|
| Alt | Anywhere | Toggle KeyTips |
| Escape | KeyTips active | Go back one level or dismiss |
| Escape | Menu/popup open | Close |
| Escape | Backstage | Close backstage |
| ArrowLeft/Right | Tab bar | Navigate tabs |
| Enter/Space | Tab bar | Activate tab |
| Tab | Menu bar | The menu bar is one Tab stop, on the trigger used last (#419) |
| ArrowLeft/Right | Menu bar trigger | Move to the previous or next trigger, wrapping. With a menu open, open that trigger's menu |
| Home/End | Menu bar trigger | Move to the first or last trigger |
| ArrowDown, Enter, Space | Menu bar trigger | Open its menu, focused on the first item |
| ArrowUp | Menu bar trigger | Open its menu, focused on the last item |
| ArrowDown/Up, Home/End | Menu bar menu or submenu | Move between the enabled items, wrapping |
| ArrowRight | Menu bar menu | On an item with a submenu, open it at its first item. On another item, open the next menu |
| ArrowLeft | Menu bar menu | Open the previous menu |
| Escape | Menu bar menu | Close, and return the focus to its trigger |
| Tab | Menu bar menu | Close |
| ArrowDown | Split button's arrow part | Open its menu, focused on the first item |
| Alt+ArrowDown | Split button's main part | Open its menu |
| ArrowDown/Up, Home/End | Split menu | Move between the enabled items, wrapping |
| Escape | Split menu | Close, and return the focus to the arrow part |
| Tab | Split menu | Close |
| ArrowLeft, Escape | Menu bar submenu | Close the submenu, and return the focus to its item |
| ArrowDown, Enter, Space | More | Open the menu of the folded tabs, focused on the first |
| ArrowUp | More | Open the menu of the folded tabs, focused on the last |
| ArrowDown/Up, Home/End | More's menu | Move between the folded tabs, wrapping |
| Enter | More's menu | Show that tab, and move the focus to it |
| Escape | More's menu | Close, and return the focus to More |
| Enter, click | Header document name | Rename: the name becomes a field |
| Enter | Document name field | Commit the new name |
| Escape | Document name field | Put the old name back |
| Ctrl+F1 | Anywhere | Toggle ribbon collapse |

## Colour Configuration

All visual properties are configurable via options and `setColors()`:

| Property | CSS Variable | Default |
|----------|-------------|---------|
| `backgroundColor` | `--ribbon-bg` | `$gray-100` |
| `tabBarBackgroundColor` | `--ribbon-tab-bar-bg` | `$gray-200` |
| `tabTextColor` | `--ribbon-tab-color` | `$gray-700` |
| `tabActiveTextColor` | `--ribbon-tab-active-color` | `$gray-900` |
| `tabActiveBackgroundColor` | `--ribbon-tab-active-bg` | `$gray-100` |
| `panelBackgroundColor` | `--ribbon-panel-bg` | `$gray-100` |
| `groupLabelColor` | `--ribbon-group-label-color` | `$gray-500` |
| `groupBorderColor` | `--ribbon-group-border-color` | `$gray-300` |
| `controlColor` | `--ribbon-control-color` | `$gray-800` |
| `controlHoverColor` | `--ribbon-control-hover-bg` | `$gray-200` |
| `controlActiveColor` | `--ribbon-control-active-bg` | `$blue-100` |
| `qatBackgroundColor` | `--ribbon-qat-bg` | `$gray-200` |
| `menuBarBackgroundColor` | `--ribbon-menubar-bg` | `$gray-200` |

```javascript
ribbon.setColors({
    backgroundColor: "#1a1a2e",
    tabBarBackgroundColor: "#16213e",
    tabTextColor: "#a0a0c0",
    tabActiveTextColor: "#ffffff",
    controlColor: "#e0e0f0"
});

// Clear all inline overrides — ribbon reverts to CSS custom property defaults
// and automatically adapts to data-bs-theme changes (dark mode)
ribbon.resetColors();
```

## Row Layout

By default, small/mini controls stack into vertical columns of 3. Use `row-break` controls to arrange items into explicit horizontal rows instead — ideal for Office-style groups like Font or Paragraph.

```javascript
controls: [
    { type: "row-break", id: "r1" },        // start row 1
    { type: "dropdown", id: "font-family", ... },
    { type: "dropdown", id: "font-size", ... },
    { type: "row-break", id: "r2" },        // start row 2
    { type: "button", id: "bold", size: "mini", ... },
    { type: "button", id: "italic", size: "mini", ... },
    { type: "button", id: "underline", size: "mini", ... }
]
```

This produces:
```
Row 1: [Arial ▼] [11 ▼]
Row 2: [B] [I] [U]
```

All rows are wrapped in a vertical `.ribbon-stack` container so they tile top-to-bottom within the horizontal group flow.

### Stack Alignment

Stacks use CSS `subgrid` to align labels and controls across rows. When multiple labeled controls are stacked (e.g. three dropdowns or a mix of dropdowns, inputs, and custom controls), all labels share one column width and all controls share another — producing uniform alignment. The `width` property on custom controls is applied as `min-width` so it sets a floor without conflicting with grid column sizing. In mini collapse, labels are hidden and the stack collapses to a single column.

## Adaptive Collapse

Groups progressively collapse as the ribbon narrows:

1. **Full** — all controls at configured sizes
2. **Medium** — large buttons become small
3. **Small** — all buttons become small
4. **Mini** — all buttons become icon-only
5. **Overflow** — entire group collapses into a single dropdown

Groups with lower `collapsePriority` collapse first. A `ResizeObserver` triggers recalculation (debounced 150ms).

## Tabs That Do Not Fit

When the tabs do not fit their row, the last tabs fold into **More**, one at a time, until the rest fit. **More** sits after the tabs and opens a menu of the folded tabs. Picking one shows that tab: it is active now, so it comes back into the row and the last tab still in the row folds in its place. The active tab and visible contextual tabs never fold. As the row widens, the tabs come back. With a `header`, the customer's name and search's text go first, then tabs fold, then the document's width and the app's name (see [Header](#header)). This applies to every Ribbon. Before, the tabs scrolled out of sight.

A folded tab keeps its key tip: pressing its letter after Alt shows it, although no badge shows for it while it is folded. Folding does not change `getState()`. If even one tab and **More** do not fit, the tablist scrolls.

## Layout Integration

The Ribbon uses `position: relative` (not fixed), making it embeddable in any layout container:

| Layout | Slot | Usage |
|--------|------|-------|
| DockLayout | `toolbar` | `dock.setToolbar(ribbon.getElement())` |
| BorderLayout | `north` | `border.setNorth(ribbon.getElement())` |
| FlexGridLayout | Row 0 | `rows: ["auto", "1fr"]` |
| BoxLayout | Child 0 | `flex: 0` (natural height) |
| Standalone | Any div | `ribbon.show("container-id")` or `ribbon.show(divElement)` |

## Component Hosting

The `custom` control type embeds existing components inside ribbon groups. Give it `mount` or `element`, not both. The Ribbon throws for neither or both.

**`mount(container)`** fills a container the Ribbon gives. It runs once, when the container is first in the page, so a component created by element id finds it. The container's id is the Ribbon's id and the control's id, joined by a hyphen. A control in a tab not yet shown mounts when the tab is shown. Return a function to run when the Ribbon is destroyed. A mount that throws is logged, and the other controls still work.

```javascript
{
    type: "custom",
    id: "font-family",
    width: "140px",
    mount: function(container) {
        var fd = createFontDropdown(container.id, { value: "Arial", size: "sm" });
        return function() { fd.destroy(); };
    }
}
```

**`element`** is an element, or a function that makes one. The function runs while the tab is built, before its content is in the page, so a component that looks up its container by id needs `mount`.

```javascript
{
    type: "custom",
    id: "workspace",
    label: "Workspace",
    size: "large",
    element: function() {
        var div = document.createElement("div");
        var ws = createTenantSwitcher({ workspaces: [...], size: "sm" });
        ws.show(div);
        return div;
    }
}
```

The optional `label` property renders a text label whose position depends on size: **small/mini** place the label on the **left** (row layout, matching built-in controls), while **large** places it **below** (column layout). The optional `width` property sets the wrapper's minimum width (e.g. `width: "120px"`), useful for components like FontDropdown or Slider that need space at mini height. Inside stacks the grid controls the actual width; the `width` value acts as a floor. The ribbon uses `overflow: visible` on group content so hosted component dropdowns are not clipped.

## Icon Support

The `icon` property on controls accepts any space-separated CSS class string. The Ribbon applies each class individually, so any CSS icon library works:

- **Bootstrap Icons:** `"bi bi-house"`, `"bi bi-pencil"`
- **Font Awesome (Solid):** `"fa-solid fa-home"`, `"fa-solid fa-pen"`
- **Font Awesome (Regular):** `"fa-regular fa-heart"`
- **Font Awesome (Brands):** `"fa-brands fa-github"`
- **CDN icon packs, including colour icons:** `"fluent-ui-table-24-color"`, `"fluent-ui-cut-16-regular"`. Load the pack's stylesheet, such as `/icons/fluent-ui/fluent-ui-color.css`; see [Icon packs](../../docs/ICON_PACKS.md#in-components-ribbon-symbolpicker-toolbar). The Ribbon draws large-button icons at 32 px and every other icon at 16 px. Use `16-` classes on small and mini buttons. On large buttons use `32-` classes where the icon has one, as 862 of Fluent UI's regular icons, 872 of its filled icons and 143 of its colour icons do. Where an icon has no `32-` class, use its `24-` class. It is SVG, so it scales up to 32 px and stays sharp. Where Fluent UI has no icon for a command, the `outcrop` pack may have one built from Fluent UI parts, such as `"outcrop-image-recolour-16-regular"`; load `/icons/outcrop/outcrop-mono.css` or `-color.css`.

Ensure the corresponding icon library CSS is loaded in the page. Colour icons keep their palette in both themes; a disabled control shows its icon in grey.

## DOM Structure

```
div.ribbon
├── div.ribbon-qat [role="toolbar"]
├── div.ribbon-menubar [role="menubar"]
│   └── div.ribbon-menu-item [role="none"]
│       ├── button.ribbon-menu-trigger [role="menuitem"]
│       └── div.ribbon-menu-dropdown [role="menu"]
├── div.ribbon-tabbar                     ← the row
│   ├── div.ribbon-header-start           ← with header: switcher, app, document, customer
│   │   ├── [host switcher element]
│   │   ├── div.ribbon-header-app [role="menubar"]   ← a span without app.menu
│   │   ├── span.ribbon-header-document
│   │   └── span.ribbon-header-tenant
│   ├── div.ribbon-tabbar-tabs [role="tablist"]   ← scrolls when the tabs do not fit
│   │   └── button.ribbon-tab [role="tab"]
│   ├── button.ribbon-tab-more            ← shown while tabs are folded
│   ├── button.ribbon-header-search       ← with header.search
│   ├── div.ribbon-tabbar-status          ← optional right-aligned status slot
│   │   └── [consumer HTMLElement]
│   └── button.ribbon-collapse-btn
├── div.ribbon-panel [role="tabpanel"]
│   └── div.ribbon-tab-content
│       ├── div.ribbon-group [role="group"]
│       │   ├── div.ribbon-group-content
│       │   │   ├── button.ribbon-btn-large
│       │   │   ├── div.ribbon-stack
│       │   │   │   └── button.ribbon-btn-small
│       │   │   └── div.ribbon-custom.ribbon-custom-{size}
│       │   │       ├── span.ribbon-custom-label    ← before element for small/mini
│       │   │       ├── [consumer HTMLElement]
│       │   │       └── span.ribbon-custom-label    ← after element for large
│       │   └── div.ribbon-group-label
│       └── div.ribbon-group-separator
├── div.ribbon-backstage [role="dialog"]
└── div.ribbon-keytip-layer [aria-hidden]
```

## Auto-Collapse

When the ribbon is collapsed and a user clicks a tab, the panel temporarily expands. With `autoCollapseDelay` set to a positive value (minimum 5000 ms), the panel automatically collapses after the specified delay of inactivity. Any interaction (click, tap) inside the ribbon resets the timer.

```javascript
var ribbon = createRibbon({
    tabs: [ /* ... */ ],
    collapsed: true,
    autoCollapseDelay: 8000  // auto-hide after 8 seconds
}, "container");

// Change at runtime
ribbon.setAutoCollapseDelay(5000);

// Disable
ribbon.setAutoCollapseDelay(0);
```

## State Persistence

Save and restore the ribbon's UI state across sessions using `getState()` and `restoreState()`. The returned `RibbonState` object is JSON-serialisable.

```javascript
// Save
var state = ribbon.getState();
localStorage.setItem("ribbon-state", JSON.stringify(state));

// Restore (on next load)
var saved = JSON.parse(localStorage.getItem("ribbon-state"));
if (saved) { ribbon.restoreState(saved); }
```

`restoreState()` accepts a `Partial<RibbonState>`, so consumers can restore only the fields they saved. The state includes: `activeTabId`, `collapsed`, `contextualTabs` visibility, `controlValues`, and `autoCollapseDelay`.

## Deferred State

State methods (`setControlDisabled`, `setControlActive`, `setControlHidden`, `setControlValue`) work on controls in any tab — even tabs not yet rendered. The Ribbon queues changes internally and applies them when the tab is first activated. Multiple calls before render are supported; the last value wins.

`getControlValue` and `getControlState` also return queued state for unrendered controls, so consuming apps never need to track parallel state variables.

When `setControlActive` is called on a `toggle: true` button, the Ribbon syncs the internal toggle state so the next click always produces the correct opposite value — whether the state was set by click or by API.

## Accessibility

- Tab row: the tabs sit in `div.ribbon-tabbar-tabs`, which has `role="tablist"` and holds only the tabs. The status area and the collapse button sit beside it in the row (#415). Tabs: `role="tab"`, `aria-selected`
- Panel: `role="tabpanel"`, `aria-labelledby`
- Groups: `role="group"`, `aria-label`
- Buttons: `aria-pressed` (toggles), `aria-disabled`
- Menu bar: `role="menubar"` owns its triggers, which are `role="menuitem"` with `aria-haspopup="menu"` (their wrappers are `role="none"`). Each opens a `role="menu"` of `role="menuitem"` items (#419)
- QAT: `role="toolbar"`, `aria-label="Quick Access"`
- Backstage: `role="dialog"`, `aria-modal="true"`
- KeyTip badges: `aria-hidden="true"`
- Icons: every icon the Ribbon draws has `aria-hidden="true"`. An icon font draws its glyph as content, so without it the glyph joined the name of a control named by its label, such as a menu entry (#450)
- Focus visible outlines on all interactive elements
- `prefers-reduced-motion: reduce` disables all transitions
