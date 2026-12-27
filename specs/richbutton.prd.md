<!-- AGENT: Spec for RichButton, MASTER_COMPONENT_LIST.md 31.2.1. Read before changing components/richbutton/. -->

# RichButton: a button that explains its action

**Date**: 2026-12-16
**Status**: design, building
**Source**: `MASTER_COMPONENT_LIST.md` 31.2.1, accepted by the owner on 15 December 2026. The owner decided that Rich Button and Choice Cards stay two components (31.7).

## 1. Summary

A button with a label, a description of up to two lines, and optional icons before and after the text. It is for an action that a short label cannot explain, such as "Import from CSV" with "Columns are matched by name". It can sit beside text, as in a list, or above it, as a tile. A set of them can fill a grid.

A group of options where the person picks one is Choice Cards (31.2.5), not a set of rich buttons. No existing component changes.

## 2. Decisions

| # | Decision |
|---|---|
| R1 | `createRichButton(containerId, options)` returns a handle. It is container-first. |
| R2 | The label is one line, cut with an ellipsis. The description is up to two lines, cut with an ellipsis. The button's accessible name is the label, and its accessible description is the whole description, through `aria-describedby`. The cut is visual only, so a screen reader reads all of it. A `title` holds the whole text for a pointer user. |
| R3 | `icon` goes before the text, and `trailingIcon` after it, such as `"chevron-right"` for an action that goes somewhere. Each is a Bootstrap Icons name, or icon classes as ContextMenu takes them. Both are hidden from a screen reader. |
| R4 | `layout: "horizontal"`, the default, puts the icon beside the text, for a list. `layout: "vertical"` puts the icon above the text, centered, for a tile. |
| R5 | `fullWidth` and `fullHeight` stretch the button to its container, so a set of them can fill a grid with even heights. |
| R6 | `variant` is `"default"`, a bordered surface, or `"primary"`, the same with the accent color on the border and the icon, for the action the page recommends. |
| R7 | With `href`, the button is a link, an `<a>`. A press still calls `onClick`, before the browser follows the link. Without `href`, it is a `<button type="button">`. |
| R8 | A disabled rich button uses `aria-disabled`, not `disabled`, so it stays in the tab order and a screen reader can read why. A press does nothing. A link loses its `href` while disabled. |
| R9 | `disabledReason` explains a disabled button. It is added to the accessible description, and shown through HelpTooltip (12.8) beside the button. A reason needs HelpTooltip loaded, so the factory throws without it. A button with no reason does not need HelpTooltip. |
| R10 | In the agent catalog it is a `surface` with no state. A press sends the `press` event, with an empty record. `onClick` and `cssClass` are host-only. HelpTooltip is a declared dependency, so the adapter loads it. |

## 3. API

```ts
export interface RichButtonOptions
{
    label: string;
    description?: string;
    /** A Bootstrap Icons name, such as "upload", or icon classes. */
    icon?: string;
    trailingIcon?: string;
    layout?: "horizontal" | "vertical";
    variant?: "default" | "primary";
    fullWidth?: boolean;
    fullHeight?: boolean;
    href?: string;
    disabled?: boolean;
    disabledReason?: string;
    cssClass?: string;
    onClick?: (event: MouseEvent) => void;
}

export interface RichButtonHandle
{
    setLabel(label: string): void;
    setDescription(description: string): void;
    enable(): void;
    /** Disables the button, with an optional reason. */
    disable(reason?: string): void;
    isDisabled(): boolean;
    focus(): void;
    getElement(): HTMLElement;
    destroy(): void;
    setData(slot: string, value: unknown): void;
    on(channel: string, handler: (payload: unknown) => void): () => void;
    getState(): Record<string, unknown>;
    setState(state: Record<string, unknown>): void;
}
```

`createRichButton` throws when the container is missing, when `label` is empty, when `layout` or `variant` is not a known value, when `href` is not an `http:`, `https:` or relative URL, or when `disabledReason` is given and HelpTooltip is not loaded.

## 4. Behaviour

**Keys.** It is a native button or link, so `Enter`, and `Space` on a button, press it. It adds no key handling of its own. A disabled link has no `href`, so `Enter` does nothing on it.

**Safety.** No `innerHTML` with caller strings. Text is set as text, icon classes go through `classList`, and `href` is checked for its scheme, so `javascript:` is refused.

**Observability.** It logs a press at debug level, and a callback that throws as an error.

**Touch.** Under a coarse pointer, it is at least 44 pixels high.

## 5. Agent catalog (A2UI and MCP Apps)

The manifest declares `surface` conformance with no state keys. The `press` event carries an empty record. The agent's `useWhen` is "an action that needs a sentence to explain it, such as the first steps of a wizard or an empty page". Its `avoidWhen` points to Button for a short action and ChoiceCards for picking one option.

## 6. Deliverables

- `components/richbutton/`: `richbutton.ts`, `.scss`, `.manifest.ts`, `.conformance.ts`, unit tests and `README.md`.
- Unit tests:
  - the option checks;
  - the content, each layout and the icons;
  - the accessible name and description;
  - a press, and a link;
  - each disabled state, with and without a reason;
  - the surface contract.
- A demo page, registered in `demo/index.html`. It shows a list, a grid of tiles, a link, a disabled button with a reason, and the dark theme.
- Playwright tests: a press, the description read in full, a disabled button with its reason, and a tile grid of even heights. It also needs the catalog render, and a gesture test for A2UI.
- A Layout Studio stencil, a DiagramEngine embed entry and a Component Studio entry.
- The records, as for SplitButton.

## 7. Not in scope

- A selected state. That is Choice Cards.
- A badge on the button.
- Changing EmptyState, FormDialog or the Stepper to use it.

## 8. Ribbon

Checked on 2026-12-26, in part 4 of the Ribbon sweep. No Ribbon version. The Ribbon's own `button`, with an icon and a label at its large size, is its rich command, and a Ribbon row has no room for a description of up to two lines. A Ribbon button explains itself with its `tooltip` instead.
