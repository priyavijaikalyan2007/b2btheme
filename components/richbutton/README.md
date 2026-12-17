<!-- AGENT: Documentation for the RichButton component: usage, API and accessibility. Spec: specs/richbutton.prd.md. -->

# RichButton

A button with a label, a description of up to two lines, and optional icons before and after the text. Use it for an action that a short label cannot explain, such as "Import from CSV" with "Columns are matched by name". The icon sits beside the text, for a list, or above it, for a tile. A set of rich buttons can fill a grid.

For a short action, use a plain button. For picking one option from several, use ChoiceCards.

## Quick Start

```html
<link rel="stylesheet" href="css/custom.css">
<link rel="stylesheet" href="components/richbutton/richbutton.css">

<div id="import"></div>
<script src="components/richbutton/richbutton.js"></script>
<script>
    createRichButton("import", {
        label: "Import from CSV",
        description: "Columns are matched by name.",
        icon: "filetype-csv",
        trailingIcon: "chevron-right",
        onClick: () => openImport(),
    });
</script>
```

### A grid of tiles

```js
for (const tile of tiles)
{
    createRichButton(tile.containerId, {
        label: tile.label,
        description: tile.description,
        icon: tile.icon,
        layout: "vertical",
        fullWidth: true,
        fullHeight: true,
        onClick: tile.run,
    });
}
```

Put the containers in a CSS grid. With `fullHeight`, every tile in a row has the same height.

### Disabled, with a reason

A reason is shown through HelpTooltip, so load it first.

```html
<link rel="stylesheet" href="components/helptooltip/helptooltip.css">
<script src="components/helptooltip/helptooltip.js"></script>
```

```js
createRichButton("sync", {
    label: "Sync with the warehouse",
    disabled: true,
    disabledReason: "An administrator has to connect the warehouse first.",
});
```

## Options

| Option | Type | Default | Description |
|--------|------|---------|-------------|
| `label` | `string` | required | The action's name, on one line. |
| `description` | `string` | none | What the action does. Two lines on screen, cut with an ellipsis. A screen reader reads all of it. |
| `icon` | `string` | none | An icon before the text: a Bootstrap Icons name, such as `"upload"`, or icon classes. |
| `trailingIcon` | `string` | none | An icon after the text, such as `"chevron-right"` for an action that goes somewhere. |
| `layout` | `"horizontal" \| "vertical"` | `"horizontal"` | The icon beside the text, or above it for a tile. |
| `variant` | `"default" \| "primary"` | `"default"` | A bordered surface, or the same with the accent color, for the recommended action. |
| `fullWidth` | `boolean` | `false` | Stretches the button to the width of its container. |
| `fullHeight` | `boolean` | `false` | Stretches the button to the height of its container. |
| `href` | `string` | none | Makes the button a link. It must be an `http`, `https` or relative address. |
| `disabled` | `boolean` | `false` | The button cannot be pressed. It stays in the tab order. |
| `disabledReason` | `string` | none | Why it is disabled, read by a screen reader and shown in a help tooltip. Needs HelpTooltip. |
| `cssClass` | `string` | none | More classes for the root element. |
| `onClick` | `(event) => void` | none | Fires on a press, before a link is followed. |

`createRichButton` throws in these cases:
- The container is missing.
- `label` is empty.
- `layout` or `variant` is not a known value.
- `href` is not an `http`, `https` or relative address, such as `javascript:`.
- `disabledReason` is given and HelpTooltip is not loaded.

## Handle

| Method | Returns | Description |
|--------|---------|-------------|
| `setLabel(label)` | `void` | Changes the label. Throws on an empty label. |
| `setDescription(text)` | `void` | Changes the description. An empty string removes it. |
| `enable()` | `void` | Enables the button, and drops its reason. |
| `disable(reason?)` | `void` | Disables the button, with an optional reason, which needs HelpTooltip. |
| `isDisabled()` | `boolean` | Whether the button is disabled. |
| `focus()` | `void` | Focuses the button. |
| `getElement()` | `HTMLElement` | The root element. |
| `destroy()` | `void` | Removes the button and its tooltip. A second call does nothing. |
| `on("press", handler)` | unsubscribe | The handler receives an empty record for each press. |
| `getState()` / `setState(state)` | | RichButton keeps no view state, so these are empty. |

## Keyboard

It is a native button or link, so `Enter` presses it, and `Space` presses a button. It adds no keys of its own.

## Agent catalog

It is `RichButton` in the A2UI and MCP Apps catalog, at `surface` conformance with no state. A press sends the `press` event. `onClick` and `cssClass` are host-only. HelpTooltip is a declared dependency, so the adapter loads it.

## Accessibility

- The accessible name is the label. The accessible description is the whole description, and then the disabled reason.
- The description is cut on screen only. A `title` holds the whole text for a pointer user.
- A disabled button has `aria-disabled="true"`, not `disabled`, so it stays in the tab order and its reason can be read. A disabled link loses its `href`, and keeps `role="link"` and a tab stop.
- The icons are hidden from a screen reader.
- Under a coarse pointer, it is at least 44 px high.

## Dependencies

| Dependency | Required | Notes |
|------------|----------|-------|
| HelpTooltip | For `disabledReason` | Shows the reason |
| Bootstrap Icons | For icons | Or an icon pack's stylesheet |
| Enterprise Theme CSS | Yes | Theme variables |
