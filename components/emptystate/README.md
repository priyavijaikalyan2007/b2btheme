<!-- AGENT: Documentation for the EmptyState component — centered placeholder for empty views. -->

# EmptyState

A centered placeholder component shown when a view, list, table, or container has no data. Presents a large icon (or custom illustration, or an animated scene), heading, optional description, primary CTA button, and secondary link. Supports three size variants and compact mode.

## Assets

| Asset | Path |
|-------|------|
| CSS | `components/emptystate/emptystate.css` |
| JS | `components/emptystate/emptystate.js` |
| Types | `components/emptystate/emptystate.d.ts` |

## Requirements

- **Bootstrap CSS** — for SCSS variables (`$gray-*`) and `.btn-*` classes
- **Bootstrap Icons** — for default and CTA button icons
- Does **not** require Bootstrap JS.

## Quick Start

```html
<link rel="stylesheet" href="components/emptystate/emptystate.css">
<script src="components/emptystate/emptystate.js"></script>
<script>
    var empty = createEmptyState("my-container", {
        heading: "No projects found",
        description: "Create your first project to get started.",
        actionLabel: "Create Project",
        actionIcon: "bi-plus-lg",
        onAction: function() { console.log("Create clicked"); }
    });
</script>
```

## Options (EmptyStateOptions)

| Option | Type | Default | Description |
|--------|------|---------|-------------|
| `icon` | `string` | `"bi-inbox"` | Bootstrap Icons class |
| `iconColor` | `string` | — | CSS colour for icon |
| `heading` | `string` | **required** | Primary heading text |
| `description` | `string` | — | Descriptive text below heading |
| `actionLabel` | `string` | — | Primary CTA button label |
| `actionIcon` | `string` | — | CTA button icon class |
| `actionVariant` | `string` | `"primary"` | Bootstrap button variant |
| `onAction` | `function` | — | CTA click handler |
| `secondaryLabel` | `string` | — | Secondary link text |
| `onSecondary` | `function` | — | Secondary link handler |
| `illustration` | `HTMLElement` | — | Custom element replacing icon |
| `animation` | `"inbox" \| "search" \| "folder" \| "done" \| "disconnected" \| "error"` | — | An animated scene replacing icon. See [Animation](#animation) |
| `size` | `"sm" \| "md" \| "lg"` | `"md"` | Size variant |
| `compact` | `boolean` | `false` | Reduced padding for panels |
| `cssClass` | `string` | — | Additional CSS class(es) |

## API

| Method | Returns | Description |
|--------|---------|-------------|
| `show(containerId?)` | `void` | Append to container (or body) |
| `hide()` | `void` | Remove from DOM, keep state |
| `destroy()` | `void` | Hide, clean up, null references |
| `getElement()` | `HTMLElement` | Root DOM element |
| `setHeading(text)` | `void` | Update heading text |
| `setDescription(text)` | `void` | Update description text |
| `setIcon(iconClass)` | `void` | Replace icon class. Throws on an animated EmptyState |
| `showAction(label, callback)` | `void` | Show/update CTA button |
| `hideAction()` | `void` | Hide CTA button |

### Global Exports

```
window.createEmptyState
```

## Animation

`animation` shows a small scene in place of the icon. Each scene plays a set number of times, then rests on its drawing. Without `animation`, nothing changes.

```js
createEmptyState("results", {
    animation: "search",
    heading: "No results",
    description: "Try a different search term."
});
```

| Scene | For | Plays | Rests on |
|---|---|---|---|
| `inbox` | Nothing has arrived | 3 times | The empty tray |
| `search` | No results | 3 times | The magnifier |
| `folder` | An empty folder or project | 3 times | The open, empty folder |
| `done` | All caught up | Once | The circle and the check |
| `disconnected` | No connection | 3 times | Plug and socket apart, with a spark |
| `error` | Could not load | Twice | The warning triangle |

- The lines draw in `--theme-text-muted`, or `--theme-success` for `done` and `--theme-danger` for `error`. `iconColor` sets them.
- `animation` replaces `icon` when both are set. With `illustration` it throws, because both are the picture. An unknown name throws.
- `hide()` then `show()` plays the scene again.
- The scene is 3.5rem for `sm`, 5rem for `md` and 7rem for `lg`, one step smaller with `compact`.

## Pointer and touch

- **Targets.** Under a coarse pointer the action button and the secondary link are 44 px (`TOUCH_EXPERIENCE.md` section 7). Hover colors show only on a device with hover.

## Accessibility

- Heading uses native `<h3>`/`<h4>`/`<h5>` for document outline
- Icon/illustration/animation has `aria-hidden="true"` (decorative)
- Under `prefers-reduced-motion: reduce`, an animation shows only its rest frame
- CTA button references description via `aria-describedby`
- Secondary link is a native `<button>` element

See `specs/emptystate.prd.md` for the complete specification.
