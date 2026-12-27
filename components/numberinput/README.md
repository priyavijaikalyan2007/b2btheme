<!-- AGENT: Documentation for the NumberInput component: usage, API, keyboard and accessibility. Spec: specs/numberinput.prd.md. -->

# NumberInput

A field for one number, with a unit, the separators of a locale, limits and step buttons. The value is a number, or `null` when the field is empty.

The browser's `<input type="number">` shows no unit, and it uses the separators of the browser, not of the page. Use NumberInput for quotas, timeouts, prices, sizes and alert thresholds. For a number the person drags along a scale, use Slider. For formatted text, use MaskedEntry.

## Quick Start

```html
<link rel="stylesheet" href="css/custom.css">
<link rel="stylesheet" href="components/numberinput/numberinput.css">

<div id="timeout"></div>
<script src="components/numberinput/numberinput.js"></script>
<script>
    const timeout = createNumberInput("timeout", {
        label: "Timeout",
        value: 250,
        min: 0,
        max: 10000,
        step: 50,
        unit: "ms",
        unitLabel: "milliseconds",
        onChange: (v) => console.log("Timeout:", v),
    });
</script>
```

`createNumberInput(container, options)` takes the element to mount into, or its id. An element need not be in the document yet, so a component can mount a field into its own markup before it is placed, as the Ribbon's `number` control does. An id that is not in the document throws.

### A price in German

```js
createNumberInput("price", { value: 1234.5, decimals: 2, unit: "€", locale: "de-DE" });
// The field shows "1.234,50", and "1.299,99" typed reads as 1299.99.
```

## Options

| Option | Type | Default | Description |
|--------|------|---------|-------------|
| `value` | `number \| null` | `null` | The first value. `null` leaves the field empty. |
| `min` | `number` | none | The lowest value a step or a typed number can reach. |
| `max` | `number` | none | The highest value a step or a typed number can reach. |
| `step` | `number` | `1` | The amount one step changes the value. |
| `largeStep` | `number` | 10 steps | The amount `PageUp` and `PageDown` change the value. |
| `decimals` | `number` | digits of `step` | Fraction digits shown, from 0 to 20. |
| `unit` | `string` | none | Shown in the field, such as `"ms"`, `"%"` or `"GB"`. |
| `unitPosition` | `"start" \| "end"` | `"end"` | Where the unit sits. Use `"start"` for `"$"`. |
| `unitLabel` | `string` | `unit` | The unit a screen reader speaks, such as `"milliseconds"`. |
| `locale` | `string` | the page's `lang`, then the browser's | A BCP 47 locale, such as `"de-DE"`. |
| `buttons` | `"plus-minus" \| "up-down" \| "left-right" \| "none"` | `"plus-minus"` | Where the step buttons sit. |
| `stepperOnly` | `boolean` | `false` | The text cannot be typed. Only the buttons and keys change the value. For a touch screen. |
| `readonly` | `boolean` | `false` | Nothing changes the value. |
| `disabled` | `boolean` | `false` | Disables the field and its buttons. |
| `required` | `boolean` | `false` | Sets `aria-required`. The host validates. |
| `label` | `string` | none | A label above the field. |
| `ariaLabel` | `string` | none | The field's name for a screen reader when it has no visible label. |
| `helpText` | `string` | none | Help text below the field. |
| `placeholder` | `string` | none | Shown when the field is empty. |
| `name` | `string` | none | Adds a hidden input that holds the plain number, such as `"1234.5"`, for a native form. |
| `size` | `"sm" \| "default" \| "lg"` | `"default"` | Bootstrap size. |
| `labels` | `object` | English | `decrease`, `increase`, `outOfRange`, `atLeast` and `atMost`. `{min}` and `{max}` are filled in. |
| `cssClass` | `string` | none | More classes for the root element. |
| `onChange` | `(value: number \| null) => void` | none | Fires when the value changes, by the person or by `setValue`. |

`createNumberInput` throws when the container is missing, when `step` or `largeStep` is not above 0, when `min` is above `max`, when `decimals` is not a whole number from 0 to 20, or when `value` is not a finite number or `null`.

## Handle

| Method | Returns | Description |
|--------|---------|-------------|
| `getValue()` | `number \| null` | The value. Never `NaN`. |
| `setValue(v)` | `void` | Sets the value as given. Throws on a value that is not a finite number or `null`. |
| `setError(message)` | `void` | Shows the host's error below the field. `null` clears it. |
| `enable()` | `void` | Enables the field. |
| `disable()` | `void` | Disables the field. |
| `focus()` | `void` | Focuses the field. |
| `getElement()` | `HTMLElement` | The root element. |
| `destroy()` | `void` | Removes the field. A second call does nothing. |

## How the value changes

- **Typed text** is committed by `Enter`, by leaving the field, or by a step. `onChange` does not fire on each key press.
- **Text that is not a number** goes back to the value when it is committed. The field always shows its value.
- **A typed number** is rounded to `decimals`, and moved to the nearest limit when it is outside the limits. A typed unit, as in "250 ms", is ignored.
- **A value from the host**, through `value` or `setValue`, is kept as given, even outside the limits. The field is then marked invalid and says so, such as "Enter a number from 0 to 100". Moving it in silence would change the host's data.
- **`onChange`** fires on each change, from the person or from `setValue`. It does not fire when the value stays the same.
- **A step** rounds to `decimals`, so steps of 0.1 give 0.3, not 0.30000000000000004. From an empty field, the first step gives 0, moved into the limits.

## Keyboard

| Key | Action |
|-----|--------|
| `ArrowUp` / `ArrowDown` | Increase or decrease by one step |
| `PageUp` / `PageDown` | Increase or decrease by `largeStep` (10 steps by default, as in Slider) |
| `Home` / `End` | Go to the minimum or the maximum, when it is set |
| `Enter` | Commit the typed text. The key goes on, so a form can submit. |
| `Escape` | Put back the value when the text has changed. Otherwise the key goes on, so a dialog can close. |

The wheel does not change the value. It scrolls the page (`TOUCH_EXPERIENCE.md`). The step buttons are not in the tab order, because the keys do the same thing.

## Pointer and touch

- Holding a step button repeats the step after 400 ms, every 60 ms, until it is released or a limit is reached.
- Under a coarse pointer each button and the field are 44 px. Up and down sit side by side instead of stacked.
- `stepperOnly` asks for no on-screen keyboard (`inputmode="none"`).

## Inside a form host

In FormDialog or DynamicFormSwitcher, leave out `label` and `helpText`, because the host draws them, and pass `ariaLabel`. The component follows the DynamicFormSwitcher convention (ADR-134): `type: "number-input"` finds `createNumberInput` with no adapter code.

## Agent catalog

It is `NumberInput` in the A2UI and MCP Apps catalog, at `field` conformance. The value is two-way. Emptying the field deletes the bound value. `name` and `cssClass` are host-only.

## Accessibility

- The field has `role="spinbutton"`, with `aria-valuenow`, `aria-valuemin` and `aria-valuemax`.
- `aria-valuetext` is the shown number and the unit, such as "1,234.5 GB".
- `inputmode` is `"decimal"`, or `"numeric"` for a whole number from 0.
- An error has `role="alert"`. The field gets `aria-invalid` and `aria-describedby`.
- Each step button has a name, "Decrease" or "Increase", and is disabled at its limit.

## Dependencies

| Dependency | Required | Notes |
|------------|----------|-------|
| Bootstrap 5 CSS | Yes | The input-group and buttons |
| Bootstrap Icons | Yes | The step button icons |
| Enterprise Theme CSS | Yes | Theme variables |
