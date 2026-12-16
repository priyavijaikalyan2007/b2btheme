<!-- AGENT: Documentation for the SplitButton component: usage, API, keyboard and accessibility. Spec: specs/splitbutton.prd.md. -->

# SplitButton

A button in two parts. The main part runs the default action. The arrow part opens a menu of related actions, such as "Save" with "Save as" and "Save a copy". The menu can also hold checkbox options, such as "With comments", which every action receives.

Toolbar and Ribbon draw split buttons inside themselves. Use SplitButton anywhere else, such as a form footer or a card. For a single action, use a plain button.

## Quick Start

ContextMenu draws the menu, so load it first.

```html
<link rel="stylesheet" href="css/custom.css">
<link rel="stylesheet" href="components/contextmenu/contextmenu.css">
<link rel="stylesheet" href="components/splitbutton/splitbutton.css">

<div id="save"></div>
<script src="components/contextmenu/contextmenu.js"></script>
<script src="components/splitbutton/splitbutton.js"></script>
<script>
    createSplitButton("save", {
        actions: [
            { id: "save", label: "Save", icon: "save" },
            { id: "save-as", label: "Save as" },
            { id: "copy", label: "Save a copy" },
        ],
        onAction: (id) => console.log("Run", id),
    });
</script>
```

### Remember the last choice, with options

```js
const exporter = createSplitButton("export", {
    actions: [
        { id: "pdf", label: "Export as PDF", icon: "filetype-pdf" },
        { id: "csv", label: "Export as CSV", icon: "filetype-csv" },
    ],
    primary: localStorage.getItem("export-format") ?? "pdf",
    rememberLast: true,
    options: [{ id: "comments", label: "With comments" }],
    onAction: (id, options) => runExport(id, options.comments),
    onPrimaryChange: (id) => localStorage.setItem("export-format", id),
});
```

## Options

| Option | Type | Default | Description |
|--------|------|---------|-------------|
| `actions` | `SplitButtonAction[]` | required | `{ id, label, icon?, disabled?, danger? }`. Ids must be unique. |
| `primary` | `string` | the first action | The id of the action on the main part. |
| `rememberLast` | `boolean` | `false` | An action picked from the menu runs and becomes the main part's action. The menu then lists every action and marks the current one. |
| `options` | `SplitButtonOption[]` | none | `{ id, label, checked? }`. Checkbox items after the actions. |
| `variant` | `string` | `"primary"` | Bootstrap's button color, such as `"secondary"` or `"outline-primary"`. |
| `size` | `"sm" \| "default" \| "lg"` | `"default"` | Bootstrap size. |
| `disabled` | `boolean` | `false` | Disables both parts. |
| `primaryDisabled` | `boolean` | `false` | Disables the main part only. |
| `menuDisabled` | `boolean` | `false` | Disables the arrow part only. |
| `menuLabel` | `string` | `"More actions"` | The arrow part's name for a screen reader. |
| `cssClass` | `string` | none | More classes for the root element. |
| `onAction` | `(id, options) => void` | none | Fires for each action, from the main part or the menu, with each option's id and whether it is on. |
| `onPrimaryChange` | `(id) => void` | none | Fires when the main part's action changes. Store the id to keep the choice across visits. |
| `onOptionChange` | `(id, checked) => void` | none | Fires when an option is turned on or off. |

An icon is a Bootstrap Icons name, such as `"save"`, or icon classes, as ContextMenu takes them.

`createSplitButton` throws in these cases:
- The container is missing.
- ContextMenu is not loaded.
- There is no second action and no option, so the menu would be empty.
- Two actions, or two options, share an id.
- `primary` names no action.
- `variant` is not a Bootstrap button color.

## Handle

| Method | Returns | Description |
|--------|---------|-------------|
| `getPrimary()` | `string` | The id of the main part's action. |
| `setPrimary(id)` | `void` | Puts an action on the main part. Throws on an unknown id. |
| `getOptions()` | `Record<string, boolean>` | Each option's id, and whether it is on. |
| `setOption(id, checked)` | `void` | Turns an option on or off. Throws on an unknown id. |
| `setActionDisabled(id, disabled)` | `void` | Disables or enables one action. Throws on an unknown id. |
| `setPrimaryDisabled(d)` / `setMenuDisabled(d)` | `void` | Disables or enables one part. |
| `enable()` / `disable()` | `void` | Enables or disables both parts. |
| `openMenu()` / `closeMenu()` / `isMenuOpen()` | | Opens, closes or reports the menu. |
| `focus()` | `void` | Focuses the main part. |
| `getElement()` | `HTMLElement` | The root element. |
| `destroy()` | `void` | Removes the button and an open menu. A second call does nothing. |
| `on("action", handler)` | unsubscribe | The handler receives `{ id, options }` for each action. |
| `getState()` / `setState(state)` | | `{ primary, options }`. |

## Keyboard

| Key | Where | Action |
|-----|-------|--------|
| `Enter` / `Space` | Main part | Run the main action |
| `Enter` / `Space` / `ArrowDown` | Arrow part | Open the menu |
| `Alt` + `ArrowDown` | Main part | Open the menu, as on a combobox |
| `ArrowUp` / `ArrowDown`, `Enter`, `Escape` | Menu | Move, pick and close, as in every ContextMenu |

When the menu closes, the focus goes back to the arrow part.

## Pointer and touch

- Under a coarse pointer each part is 44 px high, and the arrow part 44 px wide.
- On a screen less than 768 px wide, the menu opens as a sheet at the bottom of the screen, as every ContextMenu does.

## Agent catalog

It is `SplitButton` in the A2UI and MCP Apps catalog, at `surface` conformance. Each action sends the `action` event with `{ id, options }`. `primary` and `options` are state, so a rebuilt button keeps them. `onAction`, `onPrimaryChange`, `onOptionChange` and `cssClass` are host-only. ContextMenu is a declared dependency, so the adapter loads it.

## Accessibility

- The two parts sit in a `role="group"`.
- The arrow part has `aria-haspopup="menu"`, `aria-expanded` and a name.
- The menu marks the remembered action and each option with `aria-checked`, and a disabled action with `aria-disabled`.

## Dependencies

| Dependency | Required | Notes |
|------------|----------|-------|
| ContextMenu | Yes | Draws the menu |
| Bootstrap 5 CSS | Yes | The button group and the caret |
| Bootstrap Icons | For icons | Or an icon pack's stylesheet |
| Enterprise Theme CSS | Yes | Theme variables |
