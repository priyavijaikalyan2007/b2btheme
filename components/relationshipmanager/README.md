# RelationshipManager

Component for creating, viewing, and managing typed relationships between entities. Embeddable in any resource detail view as a "Relationships" section.

## Usage

```html
<link rel="stylesheet" href="components/relationshipmanager/relationshipmanager.css" />
<script src="components/relationshipmanager/relationshipmanager.js"></script>
<!-- Optional: TypeBadge for rich type display -->
<script src="components/typebadge/typebadge.js"></script>
```

```javascript
const rm = createRelationshipManager({
    container: document.getElementById("relationships"),
    resourceId: "proj-123",
    resourceType: "work.project",
    resourceDisplayName: "Payment Redesign",
    relationshipDefinitions: [
        {
            key: "aligns_to",
            displayName: "aligns to",
            inverseName: "aligned by",
            targetTypeKeys: ["strategy.okr", "strategy.goal"],
            sourceTypeKeys: null,
            cardinality: "MANY_TO_MANY"
        }
    ],
    relationships: [
        {
            id: "rel-1",
            relationshipKey: "aligns_to",
            relationshipDisplayName: "aligns to",
            direction: "outbound",
            otherResourceId: "okr-456",
            otherResourceDisplayName: "Q2 Revenue Growth OKR",
            otherResourceType: "strategy.okr",
            properties: {},
            provenance: "manual",
            createdAt: "2026-02-15"
        }
    ],
    onCreateRelationship: async (req) => { /* POST to API */ },
    onDeleteRelationship: async (id) => { /* DELETE from API */ },
    onSearchResources: async (query, types) => { /* GET search results */ },
    onNavigate: (resourceId) => { /* Navigate to resource */ }
});
```

## Features

- **Grouped list** — Relationships grouped by type with collapsible sections
- **AI suggestions** — Special section for AI-inferred relationships with confirm/dismiss
- **3-step add flow** — Inline panel (not modal): select type, search target, set properties
- **TypeBadge integration** — Uses `window.createTypeBadge` if available, fallback to plain text
- **ConfirmDialog integration** — Uses `window.showConfirmDialog` if available, fallback to `confirm()`

## Options

| Option | Type | Default | Description |
|--------|------|---------|-------------|
| `container` | `HTMLElement` | — | Mount point |
| `resourceId` | `string` | — | Current resource ID |
| `resourceType` | `string` | — | Current resource type key |
| `resourceDisplayName` | `string` | — | Display name |
| `relationshipDefinitions` | `RelationshipDefinitionSummary[]` | — | Available relationship types |
| `relationships` | `RelationshipInstance[]` | — | Current relationships |
| `readOnly` | `boolean` | `false` | Disable add/delete |
| `showAddButton` | `boolean` | inferred | Show the "+Add" button (see below) |
| `allowedRelationshipKeys` | `string[]` | all | Restrict creatable types |
| `showProvenance` | `boolean` | `true` | Show provenance badges |
| `showConfidence` | `boolean` | `true` | Show AI confidence % |
| `groupByType` | `boolean` | `true` | Group by relationship type |
| `showInlineToolbar` | `boolean` | `false` | Mount the optional InlineToolbar in the panel header (ADR-128) |
| `initialSortMode` | `"asc" \| "desc" \| null` | `null` | Initial group sort mode applied to relationship-type group keys |
| `initialCollapsed` | `"all" \| "none"` | `"none"` | Whether all groups start collapsed |
| `onSortModeChange` | `(mode) => void` | — | Fires when sort mode changes (toolbar or imperative `setSortMode`) |
| `onCollapseStateChange` | `(state) => void` | — | Fires after `expandAll` / `collapseAll`. State: `"all-collapsed"` \| `"all-expanded"` \| `"mixed"` |

## Inline toolbar (optional, ADR-128)

When `showInlineToolbar: true` AND the InlineToolbar bundle (`components/inlinetoolbar/inlinetoolbar.js`) is loaded, RelationshipManager mounts a small icon-row inside its panel header offering:

| Action | Icon | Wired to |
|--------|------|----------|
| Sort group names A→Z | `sort-alpha-down` | `setSortMode("asc")` (toggles off on second click) |
| Sort group names Z→A | `sort-alpha-up` | `setSortMode("desc")` (toggles off on second click) |
| Expand all groups | `arrows-expand` | `expandAll()` |
| Collapse all groups | `arrows-collapse` | `collapseAll()` |

This is RelationshipManager's adoption of the **CategorizedDataInlineToolbar** UX pattern (ADR-128). Defaults are off — the host opts in. All actions emit hookable callbacks (`onSortModeChange`, `onCollapseStateChange`) and apply state internally, so consuming apps can run controlled or uncontrolled. If `window.createInlineToolbar` is unavailable when opted in, the constructor **throws** and names the bundle to load (FALLBACK-14). The option is opt-in, so asking for a toolbar and receiving an empty header strip was the wrong answer.

## Public API additions (ADR-128)

| Method | Description |
|--------|-------------|
| `setSortMode(mode)` | Set group sort to `"asc"`, `"desc"`, or `null` (insertion order). Idempotent. |
| `getSortMode()` | Read current group sort mode. |

## Add Button Visibility

By default, the "+Add" button is shown only when `onCreateRelationship` is provided and `readOnly` is `false`. Use the explicit `showAddButton` option to override inference:

```
show = showAddButton ?? (typeof onCreateRelationship === 'function')
effective = !readOnly && show
```

| Scenario | Result |
|----------|--------|
| `onCreateRelationship` provided, no override | Button visible |
| No `onCreateRelationship`, no override | Button hidden |
| `showAddButton: false` with callback | Button hidden |
| `showAddButton: true` without callback | Button visible (openAddPanel warns) |
| `readOnly: true` | Always hidden regardless |

## Public API

- `setRelationships(rels)` — Replace all relationships
- `addRelationship(rel)` — Add one relationship
- `removeRelationship(id)` — Remove by ID
- `setReadOnly(readOnly)` — Toggle read-only mode
- `expandAll()` / `collapseAll()` — Group expand/collapse
- `refresh()` — Re-render
- `destroy()` — Clean up

## Pointer and touch

- **Targets.** Under a coarse pointer the Add button, the group headers, each row's actions, and the add panel's items, search and fields are 44 px (`TOUCH_EXPERIENCE.md` section 7).
- **Hover and scroll.** Hover colors show only on a device with hover. A swipe on the list, or on the search results, scrolls it, and then the page, so a finger on a short one still scrolls the page (#304).

## Dark Mode

All text colours use `var(--theme-*)` CSS custom properties that automatically adapt to `data-bs-theme="dark"`. The confidence badge uses component-scoped tokens `--rm-confidence-color` and `--rm-confidence-bg` on `.rm-root`, with a dark mode override block for `[data-bs-theme="dark"]`.

## Global

```javascript
window.createRelationshipManager(options)
```
