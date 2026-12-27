<!-- AGENT: Documentation for the Breadcrumb Navigation component — hierarchical path display. -->

# Breadcrumb Navigation

Hierarchical path display with clickable segments, optional terminal dropdown actions, and overflow truncation for deep hierarchies. Extends Bootstrap 5 breadcrumb base styles.

## Assets

| Asset | Path |
|-------|------|
| CSS | `components/breadcrumb/breadcrumb.css` |
| JS | `components/breadcrumb/breadcrumb.js` |
| Types | `components/breadcrumb/breadcrumb.d.ts` |

## Requirements

- **Bootstrap CSS** — for `.breadcrumb` / `.breadcrumb-item` base classes and SCSS variables
- **Bootstrap Icons** — per-item and action icons (`bi-*` classes)
- Does **not** require Bootstrap JS.

## Quick Start

```html
<link rel="stylesheet" href="components/breadcrumb/breadcrumb.css">
<script src="components/breadcrumb/breadcrumb.js"></script>
<script>
    var bc = createBreadcrumb({
        container: document.getElementById("my-breadcrumb"),
        items: [
            { label: "Home", icon: "bi-house-fill" },
            { label: "Projects" },
            { label: "Acme Corp" }
        ],
        onItemClick: function(item, index) {
            console.log("Navigate to:", item.label);
        }
    });
</script>
```

## Canonical markup

The stylesheet lays out this markup with no script, so a static page can send the path itself. It is the markup the factory renders for a path with no actions and no truncation, and a unit test compares the two.

### A path

```html
<nav class="breadcrumb-nav" aria-label="Breadcrumb">
  <ol class="breadcrumb">
    <li class="breadcrumb-item"><a class="breadcrumb-nav-link" href="/"><span>Home</span></a></li>
    <li class="breadcrumb-item"><a class="breadcrumb-nav-link" href="/platform/"><span>Platform</span></a></li>
    <li class="breadcrumb-item active" aria-current="page"><span class="breadcrumb-nav-terminal"><span>Explorer</span></span></li>
  </ol>
</nav>
```

- **The `nav`** is named "Breadcrumb", and holds an ordered list of the path.
- **Each segment but the last** is a link, its label in a `span`. A segment can start with an icon: `<i class="bi bi-house-fill breadcrumb-nav-icon" aria-hidden="true"></i>`.
- **The last segment** is the current page: `active`, with `aria-current="page"`, its label in a `span` inside `breadcrumb-nav-terminal`.
- **The separator** is the default `/`, drawn by the stylesheet. The factory's `separator` option sets an inline style, which a strict Content-Security-Policy rejects, so a static page keeps the default.

## Adopting a static page's markup

```javascript
var bc = createBreadcrumb({
    container: document.getElementById("page-path"),
    adopt: true,
    onItemClick: function(item, index) { console.log(item.label); }
});
```

`adopt: true` takes the breadcrumb the page sent, in place of rendering one, and replaces no node:

- **The path** is read from the markup, so `getItems()` returns it, and `items`, `maxVisible`, `separator` and `size` are ignored.
- **A click** on a segment calls `onItemClick` and sends `itemClick`. A link with an `href` still follows it.
- **Actions** are added when given: the caret joins the last segment, and `setActions()` changes them.
- **The path setters,** `setItems()`, `addItem()` and `removeItem()`, throw, since they would render a new list over the page's. Write the new path in the markup, or render the breadcrumb with the factory.
- **No truncation.** An adopted breadcrumb shows every segment the page wrote, so a page writes the path it wants shown.
- **`destroy()`** removes the listeners and the caret, and leaves the markup as the page sent it.
- **Adopting needs** a `nav.breadcrumb-nav` holding an `ol.breadcrumb` in the container. The factory throws without one.

## API

### `createBreadcrumb(options): BreadcrumbHandle`

Factory function — creates and mounts a breadcrumb instance.

### BreadcrumbOptions

| Option | Type | Default | Description |
|--------|------|---------|-------------|
| `container` | `HTMLElement` | **required** | Mount target element |
| `items` | `BreadcrumbItem[]` | `[]` | Initial path segments |
| `actions` | `BreadcrumbAction[]` | `[]` | Terminal segment dropdown actions |
| `maxVisible` | `number` | `5` | Max visible items; 0 = no truncation |
| `separator` | `string` | `"/"` | Divider character between segments |
| `size` | `"sm" \| "md" \| "lg"` | `"md"` | Size variant |
| `cssClass` | `string` | — | Additional CSS class(es) on root |
| `onItemClick` | `(item, index) => void` | — | Click callback for segments |
| `onActionClick` | `(actionId, item) => void` | — | Click callback for actions |
| `adopt` | `boolean` | `false` | Adopts the breadcrumb markup already in the container. See "Adopting a static page's markup". |

### BreadcrumbItem

| Property | Type | Description |
|----------|------|-------------|
| `label` | `string` | Display text (required) |
| `href` | `string` | Navigation URL (renders `<a>` instead of `<button>`) |
| `icon` | `string` | Bootstrap Icons class (e.g. `"bi-house-fill"`) |
| `data` | `unknown` | Arbitrary payload for callbacks |

### BreadcrumbAction

| Property | Type | Description |
|----------|------|-------------|
| `id` | `string` | Unique identifier (required) |
| `label` | `string` | Display text (required) |
| `icon` | `string` | Bootstrap Icons class |
| `separator` | `boolean` | Show divider line above this action |
| `disabled` | `boolean` | Grey out and prevent click |

### BreadcrumbHandle

| Method | Returns | Description |
|--------|---------|-------------|
| `setItems(items)` | `void` | Replace all segments |
| `addItem(item)` | `void` | Append a new segment |
| `removeItem(index)` | `void` | Remove segment by index |
| `getItems()` | `BreadcrumbItem[]` | Return copy of current items |
| `setActions(actions)` | `void` | Replace terminal dropdown actions |
| `getElement()` | `HTMLElement` | Return root `<nav>` element |
| `destroy()` | `void` | Remove DOM and event listeners |

## Overflow Truncation

When the number of items exceeds `maxVisible`, middle segments collapse into an ellipsis (`…`) that opens a dropdown listing the hidden items:

```javascript
var bc = createBreadcrumb({
    container: el,
    maxVisible: 5,
    items: [
        { label: "Root" },
        { label: "Level 1" },
        { label: "Level 2" },
        { label: "Level 3" },
        { label: "Level 4" },
        { label: "Level 5" },
        { label: "Level 6" },
        { label: "Current" }
    ]
});
// Renders: Root > … > Level 4 > Level 5 > Level 6 > Current
```

## Terminal Actions

Add a dropdown menu to the last segment for contextual actions:

```javascript
var bc = createBreadcrumb({
    container: el,
    items: [
        { label: "Home" },
        { label: "Settings" }
    ],
    actions: [
        { id: "edit", label: "Edit", icon: "bi-pencil" },
        { id: "delete", label: "Delete", icon: "bi-trash", separator: true }
    ],
    onActionClick: function(actionId, item) {
        console.log("Action:", actionId, "on", item.label);
    }
});
```

## Size Variants

| Variant | Class | Font Size |
|---------|-------|-----------|
| Small | `breadcrumb-nav-sm` | 0.75rem |
| Medium | *(default)* | `$breadcrumb-font-size` (0.8125rem) |
| Large | `breadcrumb-nav-lg` | 1rem |

## Pointer and touch

- **Targets.** Under a coarse pointer each segment link, the ellipsis, the actions caret and each dropdown item are 44 px (`TOUCH_EXPERIENCE.md` section 7). Hover colors show only on a device with hover.
- **The dropdown** keeps its scroll to itself at the end.

## Keyboard

| Key | Action |
|-----|--------|
| `Tab` | Focus breadcrumb items sequentially |
| `Enter` / `Space` | Activate focused item or action |
| `Escape` | Close any open dropdown |
| `Arrow Down` / `Arrow Up` | Navigate within open dropdown |
| `Alt + D` | Focus breadcrumb (global, per KEYBOARD.md) |

## Accessibility

- Root element: `<nav aria-label="Breadcrumb">`
- Active (terminal) item: `aria-current="page"`
- Dropdown triggers: `aria-haspopup="true"`, `aria-expanded`
- Menu items: `role="menu"` / `role="menuitem"`
- Icons: `aria-hidden="true"`

## CSS Custom Properties

| Property | Default | Description |
|----------|---------|-------------|
| `--breadcrumb-nav-divider` | `"/"` | Separator character |
