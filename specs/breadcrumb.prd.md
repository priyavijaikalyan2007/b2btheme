<!-- AGENT: PRD specification for the Breadcrumb Navigation component (MASTER_COMPONENT_LIST §15.3). -->

# Breadcrumb Navigation — PRD

## 1. Overview

Hierarchical path display with clickable segments and an optional quick-action dropdown on the terminal segment. Supports overflow truncation for deep hierarchies.

**MASTER_COMPONENT_LIST §15.3** | **ADR-042**

## 2. Use Cases

- Nested settings navigation (Settings → General → Notifications)
- Folder path display (Root → Projects → Acme → src)
- Entity hierarchy traversal (Organization → Team → Member)
- SPA route visualisation with programmatic navigation

## 3. References

- Atlassian breadcrumbs
- AWS Console hierarchy navigation
- Shopify admin breadcrumbs
- WAI-ARIA Breadcrumb Pattern (APG)

## 4. Functional Requirements

### 4.1 Core Display
- Render an ordered list of labelled path segments with separator dividers
- Each non-terminal segment is a clickable link (or callback target)
- Terminal segment displays as static text with `aria-current="page"`
- Support optional per-item Bootstrap Icons

### 4.2 Terminal Dropdown Actions
- Optional actions dropdown on the terminal (last) segment
- Renders a caret button next to the terminal label
- Dropdown menu with action items, separators, disabled items
- Positioned with `position: fixed` (ADR-040 pattern) to avoid overflow clipping

### 4.3 Overflow Truncation
- When `items.length > maxVisible` (default 5), collapse middle items into an ellipsis "…"
- Ellipsis is clickable and opens a dropdown listing collapsed items
- First item and last `ceil(maxVisible/2)` items always visible

### 4.4 Programmatic API
- `setItems(items)` — replace all breadcrumb items
- `addItem(item)` — append a new segment
- `removeItem(index)` — remove by index
- `getItems()` — return current items array
- `setActions(actions)` — update terminal dropdown actions
- `getElement()` — return root DOM element
- `destroy()` — clean up DOM and listeners

### 4.5 Size Variants
- `sm` / `md` (default) / `lg` matching project convention

### 4.6 Keyboard
- `Tab` — focus breadcrumb items sequentially
- `Enter` / `Space` — activate focused item or action
- `Escape` — close any open dropdown
- `Alt + D` — focus breadcrumb (KEYBOARD.md §2)

## 5. Non-Functional Requirements

- Accessibility: `<nav aria-label="Breadcrumb">`, `aria-current="page"` on active item
- Performance: DOM reuse where possible; no full re-render on single item add/remove
- Security: `textContent` only — never `innerHTML` with user content
- Reduced motion: dropdowns open/close instantly when `prefers-reduced-motion: reduce`

## 6. Technical Design

### 6.1 CSS Strategy
- Root wrapper: `.breadcrumb-nav` (avoids Bootstrap `.breadcrumb` collision)
- Inside: Bootstrap `.breadcrumb` + `.breadcrumb-item` for base layout
- Custom classes prefixed `breadcrumb-nav-`
- Reuse `$breadcrumb-*` variables from `_variables.scss`
- Dropdowns: `position: fixed`, `z-index: 1060`

### 6.2 TypeScript Pattern
- Class `Breadcrumb` with factory `createBreadcrumb(options)`
- DOM helpers: `createElement`, `setAttr` (component-local)
- Window export: `createBreadcrumb`
- IIFE-wrapped (no ES module imports)

## 7. Demo Sections

1. Basic breadcrumb (3 items, no actions)
2. With icons and terminal dropdown actions
3. Deep hierarchy with overflow truncation (8+ items, maxVisible=5)
4. Size variants (sm / md / lg)

## 8. Status

| Phase | Status |
|-------|--------|
| PRD | Complete |
| TypeScript | Complete |
| SCSS | Complete |
| README | Complete |
| Demo | Complete |
| Build | Complete |

## 9. Adopt mode (added 2026-12-26)

The www.knobby.io team asked for the breadcrumb on every capability and docs page to be in the markup the site's build sends, so it shows with scripts blocked, in a reader view and to a search engine. Request: `specs/bugreports/2026-12-23-adopt-mode-for-breadcrumb-badges-and-tables.md`, items 1 to 4. It follows DocViewer's adopt mode (#380).

| # | Decision | Choice |
|---|---|---|
| BA1 | Opt in | `adopt: true` with the `container`. Render mode, its options and its output are unchanged. |
| BA2 | The contract | The README's "Canonical markup": a `nav.breadcrumb-nav` named "Breadcrumb", an `ol.breadcrumb`, a `breadcrumb-nav-link` with its label in a `span` for each segment but the last, and an `active` last segment with `aria-current="page"` and its label in a `span` inside `breadcrumb-nav-terminal`. It is the markup the factory renders for a path with no actions and no truncation, and a unit test compares the two, leaving out the factory's `id`. The stylesheet lays it out with no script. |
| BA3 | The path | Read from the markup: each segment's label, `href` and icon class. `getItems()` returns it. `items`, `maxVisible`, `separator` and `size` are ignored. |
| BA4 | Clicks | A listener on each link calls `onItemClick` and sends `itemClick`. A link with an `href` still follows it. |
| BA5 | Actions | Given `actions`, the caret joins the last segment, and `setActions()` changes them. |
| BA6 | Setters | `setItems()`, `addItem()` and `removeItem()` throw, since they render a new list, which would replace the page's nodes. |
| BA7 | No truncation | An adopted breadcrumb shows every segment the page wrote. Truncating in place would hide segments and insert an ellipsis, for paths the website says are short. The page writes the path it wants shown. |
| BA8 | Separator | The page keeps the default `/`. The `separator` option writes an inline style, which a strict Content-Security-Policy rejects, so adopt mode never writes one. |
| BA9 | Teardown | `destroy()` removes the listeners, the caret and any class it added, and leaves the markup as the page sent it. |
| BA10 | Refusal | Adopting throws, naming the markup it needs, when the container holds no `nav.breadcrumb-nav` with an `ol.breadcrumb`. |
| BA11 | Over A2UI | `adopt` is host-only: an agent's surface has no page markup to adopt. |

Ribbon: no change. The breadcrumb is not a Ribbon control.

