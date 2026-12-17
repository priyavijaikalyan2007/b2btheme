<!-- AGENT: Documentation for the ChoiceCards component: usage, API, keyboard, forms and accessibility. Spec: specs/choicecards.prd.md. -->

# ChoiceCards

A set of options shown as cards, where the person picks one, or several when allowed. Each card can carry a title, a description, an icon, a badge such as "Recommended", and a line for a price or a value. It is a radio group or a checkbox group with room to explain each option, such as a plan, a project type or a sharing level.

For actions, use RichButton. For a long list, use a select or one of the pickers.

## Quick Start

```html
<link rel="stylesheet" href="css/custom.css">
<link rel="stylesheet" href="components/choicecards/choicecards.css">

<div id="plan"></div>
<script src="components/choicecards/choicecards.js"></script>
<script>
    const plan = createChoiceCards("plan", {
        label: "Plan",
        layout: "grid",
        value: ["team"],
        choices: [
            { id: "free", title: "Free", description: "For one person.", meta: "$0" },
            { id: "team", title: "Team", description: "For a team of up to 20.", badge: "Recommended",
              meta: "$12 a month" },
        ],
        onChange: (value) => console.log("Plan", value[0]),
    });
</script>
```

## The value

The value is always an array of the chosen ids, in the order of the choices:
- For one choice, it is `[]` before a choice, then `["team"]`. Read `value[0]`.
- With `multiple`, it holds any number of ids.

One shape in every mode keeps DynamicFormSwitcher and the agent catalog simple. `onChange` fires on every change, by the person or by `setValue`, and not when `setValue` leaves the choice the same.

## In a form

Each card holds a native input, so a form submits the choice with no extra code.

```js
createChoiceCards("share", {
    label: "Who can open it",
    name: "share",
    required: true,
    choices: [...],
});

// new FormData(form).getAll("share") is the chosen ids.
```

With `required`, the browser refuses an empty submission. With `multiple`, `required` means at least one card. Call `setError(message)` to show your own message below the cards, and `setError(null)` to clear it.

In DynamicFormSwitcher, use `type: "choice-cards"`. Pass `label` in `componentOptions`, with `hideLabel: true` when the form already shows the field's label.

## Options

| Option | Type | Default | Description |
|--------|------|---------|-------------|
| `label` | `string` | required | The group's name, shown as its legend. |
| `hideLabel` | `boolean` | `false` | Hides the legend on screen. A screen reader still reads it. |
| `choices` | `ChoiceCard[]` | required | The options, in order. See below. |
| `multiple` | `boolean` | `false` | Several cards can be chosen, as checkboxes. |
| `value` | `string[]` | `[]` | The chosen ids: at most one, unless `multiple`. |
| `layout` | `"list" \| "grid"` | `"list"` | Stacked cards, or a responsive grid whose rows have even heights. |
| `minCardWidth` | `number` | `200` | The narrowest a card gets in the grid, in pixels. |
| `name` | `string` | none | The name the inputs submit under in a form. |
| `required` | `boolean` | `false` | A choice must be made before a form submits. |
| `disabled` | `boolean` | `false` | Disables every card. |
| `cssClass` | `string` | none | More classes for the root element. |
| `onChange` | `(value: string[]) => void` | none | Fires when the choice changes, by the person or by `setValue`. |

Each choice is `{ id, title, description?, icon?, badge?, meta?, disabled?, disabledReason? }`:
- `icon` is a Bootstrap Icons name, such as `"rocket"`, or icon classes.
- `badge` is a short tag, such as "Recommended".
- `meta` is a price or a value, such as "$12 a month".
- `disabledReason` is shown through HelpTooltip, so load it first.

`createChoiceCards` throws in these cases:
- The container is missing.
- `label` is empty.
- `choices` is empty, or two choices share an id.
- `value` is not an array, names no choice, or has more than one id without `multiple`.
- `layout` is not a known value.
- A `disabledReason` is given and HelpTooltip is not loaded.

## Handle

| Method | Returns | Description |
|--------|---------|-------------|
| `getValue()` | `string[]` | The chosen ids, in the order of the choices. |
| `setValue(ids)` | `void` | Chooses by id, and fires `onChange` when the choice changes. Throws on an unknown id, or on more than one without `multiple`. |
| `setChoiceDisabled(id, disabled, reason?)` | `void` | Disables or enables one card, with an optional reason. |
| `setError(message)` | `void` | Shows a message below the cards and marks them invalid. `null` clears it. |
| `enable()` / `disable()` | `void` | Enables or disables every card. A card disabled on its own stays disabled. |
| `focus()` | `void` | Focuses the chosen card, or the first enabled one. |
| `getElement()` | `HTMLElement` | The root `fieldset`. |
| `destroy()` | `void` | Removes the cards and their tooltips. A second call does nothing. |

## Keyboard

The inputs are the browser's own radios and checkboxes.

| Key | Action |
|-----|--------|
| `Tab` | Into the group of one choice, onto the chosen card; or to each card of several |
| `ArrowDown` / `ArrowRight` | One choice: choose the next card, skipping a disabled one |
| `ArrowUp` / `ArrowLeft` | One choice: choose the card before |
| `Space` | Check or uncheck a card of several, or choose a card of one |

## Agent catalog

It is `ChoiceCards` in the A2UI and MCP Apps catalog, at `field` conformance. The value is two-way: an array of the chosen ids. `name` and `cssClass` are host-only. HelpTooltip is a declared dependency, so the adapter loads it.

## Accessibility

- The group is a `fieldset` named by its `legend`. One choice is a `radiogroup`, with `aria-required` when required.
- Each input is named by the card's title, and described by its description, its badge, its value line, and a disabled reason.
- A disabled card's input is `disabled`, so the arrow keys skip it. Its reason can be reached through the help tooltip's button.
- The focus ring shows on the card whose input has the keyboard focus.
- The icons and the check marks are hidden from a screen reader.
- Under a coarse pointer, each card is at least 44 px high.

## Dependencies

| Dependency | Required | Notes |
|------------|----------|-------|
| HelpTooltip | For `disabledReason` | Shows the reason |
| Bootstrap 5 CSS | Yes | The badge, and the hidden inputs |
| Bootstrap Icons | For icons | Or an icon pack's stylesheet |
| Enterprise Theme CSS | Yes | Theme variables |
