<!-- AGENT: Spec for NumberInput, MASTER_COMPONENT_LIST.md 31.2.6. Read before changing components/numberinput/. -->

# NumberInput: a number field with a unit, limits and step buttons

**Date**: 2026-12-16
**Status**: design, building
**Source**: `MASTER_COMPONENT_LIST.md` 31.2.6, accepted by the owner on 15 December 2026.

## 1. Summary

A field for one number. It shows a unit, such as "ms" or "GB", and formats the number with the separators of a locale. It has a minimum, a maximum, a step and step buttons. The value is a number, or `null` when the field is empty.

The browser's `<input type="number">` shows no unit, and it uses the separators of the browser, not of the page. MaskedEntry (3.3) formats text, not numbers. Slider (3.6) is for a number the person drags.

It is a new component. No existing component changes.

## 2. Decisions

| # | Decision |
|---|---|
| N1 | `createNumberInput(containerId, options)` returns a handle. It is container-first, as AGENTS.md asks of new components. |
| N2 | The value is a finite number or `null`. `null` means the field is empty. `getValue()` never returns `NaN`. |
| N3 | Typed text is committed by `Enter`, by leaving the field, or by a step. It is not committed on each key press. `onChange` fires on each commit that changes the value, and on each `setValue` that changes it (ADR-134). It does not fire when the value stays the same. |
| N4 | Text that is not a number goes back to the last value when it is committed. The field always shows its value, so a host never reads a value that the field does not show. |
| N5 | A typed number outside the limits is moved to the nearest limit when it is committed. A typed number is rounded to `decimals`, so the value is what the field shows. |
| N6 | A value from the host, through `value` or `setValue`, is kept as given. It is not moved into the limits. When it is outside them, the field is marked invalid and says so, until the person or the host changes it. Moving a stored value in silence would change the host's data. |
| N7 | `ArrowUp` and `ArrowDown` step. `PageUp` and `PageDown` step by `largeStep`, which is 10 steps by default, as in Slider. `Home` and `End` go to the minimum and the maximum, when they are set. `Escape` puts back the last value when the text has changed. Otherwise it does nothing, so a dialog around the field can close. `ArrowLeft` and `ArrowRight` move the caret, as in any text field. |
| N8 | The wheel does not change the value. It scrolls the page, as TOUCH_EXPERIENCE.md asks. |
| N9 | The locale comes from `locale`, then the page's `lang`, then the browser. `Intl.NumberFormat` formats the number. Parsing takes the group and decimal separators from the same formatter, so "1.234,5" reads as 1234.5 in German. |
| N10 | `decimals` sets how many fraction digits are shown. By default it is the number of fraction digits of `step`, so a step of 0.25 shows two. |
| N11 | `buttons` is `"plus-minus"` (the default), `"up-down"`, `"left-right"` or `"none"`. Plus and minus, and left and right, sit at the two ends of the field. Up and down are stacked at the end. On a touch screen each button is 44 pixels, and up and down sit side by side. |
| N12 | The step buttons are not in the tab order, because the keys do the same thing. Each has a name, "Decrease" and "Increase", which `labels` can change. A button is disabled at its limit. Holding a button down repeats the step. |
| N13 | `stepperOnly: true` is for a touch screen. The text cannot be typed, and only the buttons and keys change the value. `readonly: true` is the same as a read-only input: nothing changes the value. `disabled: true` disables the field and its buttons. |
| N14 | `unit` is shown inside the field, at the end, or at the start with `unitPosition: "start"`, as for "$". A screen reader hears the number and the unit, through `aria-valuetext`. `unitLabel` gives the spoken unit, such as "milliseconds" for "ms". |
| N15 | The field has the spinbutton role, with `aria-valuenow`, `aria-valuemin` and `aria-valuemax`. It uses `inputmode="decimal"`, or `"numeric"` when `decimals` is 0 and the minimum is not below 0. |
| N16 | `label`, `helpText` and `required` are optional. Inside FormDialog or DynamicFormSwitcher, the host draws them, so leave them out. The host's label is not tied to the field inside, so pass `ariaLabel` to name it for a screen reader. `setError(message)` shows an error below the field, as FormDialog does. The error has the alert role, the field gets `aria-invalid`, and `setError(null)` clears it. A host error is shown in place of the range error of N6. |
| N17 | `name` adds a hidden input that holds the plain number, such as "1234.5", or "" when empty. A native form then submits a value a server can read. |
| N18 | It is a `field` in the agent catalog. `onChange` passes the number, so the value is two-way over A2UI and needs no change event. The protocol name is `NumberInput`. `name` and `cssClass` are host-only. |

## 3. API

```ts
export interface NumberInputOptions
{
    /** The first value. null, or no value, leaves the field empty. */
    value?: number | null;
    min?: number;
    max?: number;
    /** The amount one step changes the value. Default 1. Must be above 0. */
    step?: number;
    /** The amount PageUp and PageDown change the value. Default 10 steps. */
    largeStep?: number;
    /** Fraction digits shown. Default: the fraction digits of step. */
    decimals?: number;
    /** Shown in the field, such as "ms", "%" or "GB". */
    unit?: string;
    unitPosition?: "start" | "end";
    /** The unit a screen reader speaks, such as "milliseconds". Default: unit. */
    unitLabel?: string;
    /** A BCP 47 locale, such as "de-DE". Default: the page's lang, then the browser's. */
    locale?: string;
    buttons?: "plus-minus" | "up-down" | "left-right" | "none";
    stepperOnly?: boolean;
    readonly?: boolean;
    disabled?: boolean;
    required?: boolean;
    label?: string;
    /** The field's name for a screen reader when it has no visible label. */
    ariaLabel?: string;
    helpText?: string;
    placeholder?: string;
    /** The name of a hidden input for a native form. */
    name?: string;
    size?: "sm" | "default" | "lg";
    labels?: { decrease?: string; increase?: string; outOfRange?: string; atLeast?: string; atMost?: string };
    cssClass?: string;
    onChange?: (value: number | null) => void;
}

export interface NumberInputHandle
{
    getValue(): number | null;
    setValue(value: number | null): void;
    /** Shows the host's error below the field, or clears it with null. */
    setError(message: string | null): void;
    enable(): void;
    disable(): void;
    focus(): void;
    getElement(): HTMLElement;
    destroy(): void;
}
```

`createNumberInput` throws when the container is missing, when `step` or `largeStep` is not above 0, when `min` is above `max`, when `decimals` is not a whole number from 0 to 20, or when `value` is not a finite number or null. `setValue` throws on a value that is not a finite number or null.

The range error is `labels.outOfRange`, "Enter a number from {min} to {max}". With only a minimum it is `labels.atLeast`, "Enter {min} or more". With only a maximum it is `labels.atMost`, "Enter {max} or less".

## 4. Behaviour

**Stepping.** A step starts from the value and adds or takes away `step`. The result is rounded to `decimals`, so 0.1 + 0.2 shows 0.3, and then moved into the limits. From an empty field, the first step gives 0, moved into the limits.

**Holding a button.** The first step happens on press. After 400 ms it repeats every 60 ms, until the pointer is released or leaves the button, or a limit is reached.

**Safety.** The component never uses `innerHTML` with caller strings. Labels, the unit and errors are set as text.

**Observability.** It logs with the library's log prefix pattern: a commit at debug level, a value from the host outside the limits as a warning, and a callback that throws as an error.

## 5. Agent catalog (A2UI and MCP Apps)

The manifest declares `field` conformance. The value is two-way. `onChange` writes the number, or null, to the bound path. The agent's `useWhen` is "a typed number with a unit or limits". Its `avoidWhen` points to RangeSlider for a number on a scale, and to DurationPicker for a length of time. Adding the component is additive, so the catalog baseline is updated in the same change and the major version stays 1.

## 6. Deliverables

- `components/numberinput/`: `numberinput.ts`, `.scss`, `.manifest.ts`, `.conformance.ts`, unit tests and `README.md`.
- Unit tests:
  - parsing and formatting in two locales;
  - the commit rules N3 to N6;
  - each key of N7;
  - the limits and the disabled buttons;
  - `stepperOnly`, `readonly` and `disabled`;
  - errors;
  - the hidden input;
  - a round trip through DynamicFormSwitcher.
- A demo page, registered in `demo/index.html`. It shows each button layout, a unit at each end, a German locale, the stepper-only mode, an error and the dark theme.
- Playwright tests: typing and committing, keys, holding a button, and the catalog render and a gesture test for A2UI.
- A Layout Studio stencil and a Component Studio entry.
- Records:
  - `KEYBOARD.md`;
  - `MASTER_COMPONENT_LIST.md` 31.2.6 and the section 29 matrix;
  - `MASTER_COMPONENT_INDEX.md`;
  - the CHANGELOG and history;
  - `concepts.yaml` and an ADR-134 follow-up;
  - the catalog baseline;
  - the regenerated references.

## 7. Not in scope

- Expressions, such as typing "2*8".
- Currency formatting from a currency code. A host passes the symbol as `unit`.
- Large numbers beyond the safe range of a JavaScript number.
- A drag on the unit to change the value, as in design tools.

## 8. Ribbon

Checked on 2026-12-26, in part 4 of the Ribbon sweep. The Ribbon's `number` control is the Ribbon version. Since #398 it is built on NumberInput (`specs/ribbon.prd.md` section 11), so its keys, its parsing, its limits and its unit are NumberInput's own. An emptied Ribbon field reports nothing, where NumberInput reports `null`, so the Ribbon's `onChange` keeps its `number` type.
