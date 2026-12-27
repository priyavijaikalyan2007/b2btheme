<!-- AGENT: Spec for ChoiceCards, MASTER_COMPONENT_LIST.md 31.2.5. Read before changing components/choicecards/. -->

# ChoiceCards: options shown as cards, for one choice or several

**Date**: 2026-12-16
**Status**: design, building
**Source**: `MASTER_COMPONENT_LIST.md` 31.2.5, accepted by the owner on 15 December 2026. The owner decided that Rich Button and Choice Cards stay two components (31.7).

## 1. Summary

A set of options shown as cards, where the person picks one, or several when allowed. Each card can carry a title, a description, an icon, a badge such as "Recommended", and a line for a price or a value. It is a radio group or a checkbox group with room to explain each option, such as a plan, a project type or a sharing level.

RichButton (31.2.1) is for actions, not choices. The pickers of section 1 are for long lists. No existing component changes.

## 2. Decisions

| # | Decision |
|---|---|
| C1 | `createChoiceCards(containerId, options)` returns a handle. It is container-first. |
| C2 | Each card holds a native input, a radio for one choice and a checkbox for several, hidden on screen and labelled by the card. So the keys, the form submission and the required check are the browser's own. Arrow keys move and select among radios, `Space` toggles a checkbox, and `Tab` moves between groups or checkboxes. |
| C3 | The group is a `fieldset` with a `legend` from `label`, which is required. `hideLabel` hides the legend on screen only. For one choice, the fieldset has `role="radiogroup"`. |
| C4 | A card's input is named by the title. The description, the badge, the value line and a disabled reason are its description, through `aria-describedby`. |
| C5 | The value is always an array of the chosen ids, in the order of the choices: `[]` or one id for one choice, any number for several. One shape in every mode keeps the agent catalog and DynamicFormSwitcher simple, and a host reads `value[0]` for one choice. `onChange` fires on every change, by the person or by `setValue`, as ADR-134 asks, and not when `setValue` leaves the choice the same, as NumberInput does (#339). `setValue` throws on an unknown id, or on more than one id without `multiple`. |
| C6 | With `name`, the inputs submit with a form, under that name, with each choice's id as the value. `required` makes the browser refuse an empty submission. For several choices, `required` means at least one, through `setCustomValidity`. |
| C7 | `layout: "list"`, the default, stacks the cards. `layout: "grid"` places them in a responsive grid, with `minCardWidth`, 200 pixels by default. The cards in a grid row have even heights. |
| C8 | A disabled choice uses the input's `disabled`, so the arrow keys skip it. Its `disabledReason` joins its description and is shown through HelpTooltip, whose button can take the focus. A reason needs HelpTooltip loaded, so the factory throws without it. `disabled` on the options disables every card. |
| C9 | A chosen card shows a thicker accent border and a check. The focus ring shows on the card when its input has the keyboard focus. |
| C10 | `setError(message)` shows a message below the cards, marks the inputs `aria-invalid`, and joins the group's description. `setError(null)` clears it. |
| C11 | In the agent catalog it is a `field`. The value is two-way. `onChange` is the change event. `cssClass` is host-only. HelpTooltip is a declared dependency. |
| C12 | DynamicFormSwitcher finds it as `type: "choice-cards"`, as it finds NumberInput, with no change to DynamicFormSwitcher. |

## 3. API

```ts
export interface ChoiceCard
{
    id: string;
    title: string;
    description?: string;
    /** A Bootstrap Icons name, such as "rocket", or icon classes. */
    icon?: string;
    /** A short tag, such as "Recommended". */
    badge?: string;
    /** A price or a value, such as "$12 a month". */
    meta?: string;
    disabled?: boolean;
    disabledReason?: string;
}

export interface ChoiceCardsOptions
{
    label: string;
    hideLabel?: boolean;
    choices: ChoiceCard[];
    multiple?: boolean;
    value?: string[];
    layout?: "list" | "grid";
    minCardWidth?: number;
    name?: string;
    required?: boolean;
    disabled?: boolean;
    cssClass?: string;
    onChange?: (value: string[]) => void;
}

export interface ChoiceCardsHandle
{
    getValue(): string[];
    setValue(value: string[]): void;
    setChoiceDisabled(id: string, disabled: boolean, reason?: string): void;
    setError(message: string | null): void;
    enable(): void;
    disable(): void;
    focus(): void;
    getElement(): HTMLElement;
    destroy(): void;
}
```

`createChoiceCards` throws when the container is missing, when `label` is empty, when `choices` is empty, when two choices share an id, when `value` is not an array, names no choice, or has more than one id without `multiple`, when `layout` is not a known value, or when a `disabledReason` is given and HelpTooltip is not loaded.

## 4. Behaviour

**Focus.** `focus()` focuses the chosen radio, or the first enabled input.

**Safety.** No `innerHTML` with caller strings. Text is set as text, and icon classes go through `classList`.

**Observability.** It logs a change at debug level, and a callback that throws as an error.

**Touch.** A whole card is the target, and under a coarse pointer it is at least 44 pixels high.

## 5. Agent catalog (A2UI and MCP Apps)

The manifest declares `field` conformance. The agent's `useWhen` is "pick one option, or several, where each needs a sentence, such as a plan, a project type or a sharing level". Its `avoidWhen` points to a select or the pickers for a long list, and RichButton for actions.

## 6. Deliverables

- `components/choicecards/`: `choicecards.ts`, `.scss`, `.manifest.ts`, `.conformance.ts`, unit tests and `README.md`.
- Unit tests:
  - the option checks;
  - the content and the accessible names;
  - one choice and several, by pointer;
  - `setValue`, and `onChange` only on a person's change;
  - the form value and `required`, for each mode;
  - disabled choices, with and without a reason;
  - `setError`;
  - the field contract;
  - the DynamicFormSwitcher round trip.
- A demo page, registered in `demo/index.html`. It shows a plan picker in a grid, a list with several choices, a form with `required`, a disabled choice with its reason, and the dark theme.
- Playwright tests: the arrow keys among radios, skipping a disabled card; `Space` on a checkbox; a form submission with the chosen values; the required check; and grid rows of even heights. It also needs the catalog render, and a gesture test for A2UI.
- A Layout Studio stencil, a DiagramEngine embed entry, a Component Studio entry and a KEYBOARD.md section.
- The records, as for RichButton.

## 7. Not in scope

- Search or filtering among the cards.
- A card with its own controls inside it.
- Changing FormDialog or the Stepper to use it.

## 8. Ribbon

Checked on 2026-12-26, in part 4 of the Ribbon sweep. No Ribbon version. Choice Cards is a form field with room to explain each option, and a Ribbon holds commands and settings, not forms. The Ribbon's `gallery` does a nearby job, picking one of several visual options such as a style, and its pick applies at once as a command does.
