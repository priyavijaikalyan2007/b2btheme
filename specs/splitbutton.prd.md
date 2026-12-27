<!-- AGENT: Spec for SplitButton, MASTER_COMPONENT_LIST.md 31.2.2. Read before changing components/splitbutton/. -->

# SplitButton: a button with a default action and a menu of related ones

**Date**: 2026-12-16
**Status**: design, building
**Source**: `MASTER_COMPONENT_LIST.md` 31.2.2, accepted by the owner on 15 December 2026.

## 1. Summary

A standalone button in two parts. The main part runs the default action. The arrow part opens a menu of related actions, such as "Save" with "Save as" and "Save a copy". Toolbar (7.1) and Ribbon (2.6) draw split buttons inside themselves. This one can sit anywhere, such as a form footer or a card.

It is a new component. No existing component changes.

## 2. Decisions

| # | Decision |
|---|---|
| S1 | `createSplitButton(containerId, options)` returns a handle. It is container-first, as AGENTS.md asks of new components. |
| S2 | The menu is a ContextMenu (12.10), so it looks and works as every other menu, including the sheet on a narrow screen. ContextMenu must be loaded. SplitButton throws a clear error when it is not. There is no fallback menu. |
| S3 | `actions` lists the actions. `primary` names the one on the main part, and is the first action by default. Without `rememberLast`, the menu lists the other actions. |
| S4 | With `rememberLast: true`, an action picked from the menu runs and becomes the main part's action. The menu then lists every action, and marks the current one. The host keeps the choice across visits: `onPrimaryChange` tells it the new id, and `primary` puts it back. |
| S5 | `options` adds checkbox items after a separator, such as "With comments". A pick flips the checkbox and closes the menu, as ContextMenu does. Each action receives the options that are on, so "Export" knows to include comments. |
| S6 | Each action fires `onAction(id, options)`. The main part and a menu pick call the same function, so a host has one place to act. |
| S7 | The main part and the arrow part can each be disabled, with `primaryDisabled` and `menuDisabled`. `disabled` disables both. A single action can be disabled, and the menu shows it greyed. |
| S8 | The arrow part is a button with `aria-haspopup="menu"` and `aria-expanded`. Its name is "More actions", and `menuLabel` can change it. `Enter`, `Space` and `ArrowDown` on it open the menu. `Alt` + `ArrowDown` on the main part opens it too, as on a combobox. When the menu closes, the focus goes back to the arrow part. |
| S9 | The look follows Bootstrap's split button dropdown: a `btn-group` of two buttons with the `variant` color, such as `"primary"` or `"outline-secondary"`. Under a coarse pointer each part is 44 pixels high, and the arrow part 44 pixels wide. |
| S10 | In the agent catalog it is a `surface`. The `action` event carries `{ id, options }`. `getState()` holds `{ primary, options }`, so a rebuilt button keeps the remembered action and the checkboxes. `onAction` takes two parameters, so it is host-only, and the event is how an agent hears it. ContextMenu is a declared dependency. |

## 3. API

```ts
export interface SplitButtonAction
{
    id: string;
    label: string;
    /** A Bootstrap Icons name, such as "save", or icon classes, as ContextMenu takes them. */
    icon?: string;
    disabled?: boolean;
    /** Red in the menu, for an action that deletes or discards. */
    danger?: boolean;
}

export interface SplitButtonOption
{
    id: string;
    label: string;
    checked?: boolean;
}

export interface SplitButtonOptions
{
    actions: SplitButtonAction[];
    primary?: string;
    rememberLast?: boolean;
    options?: SplitButtonOption[];
    variant?: "primary" | "secondary" | "success" | "danger" | "warning" | "info" | "light" | "dark"
        | "outline-primary" | "outline-secondary" | "outline-success" | "outline-danger"
        | "outline-warning" | "outline-info" | "outline-light" | "outline-dark";
    size?: "sm" | "default" | "lg";
    disabled?: boolean;
    primaryDisabled?: boolean;
    menuDisabled?: boolean;
    /** The arrow part's name for a screen reader. Default "More actions". */
    menuLabel?: string;
    cssClass?: string;
    onAction?: (id: string, options: Record<string, boolean>) => void;
    onPrimaryChange?: (id: string) => void;
    onOptionChange?: (id: string, checked: boolean) => void;
}

export interface SplitButtonHandle
{
    getPrimary(): string;
    setPrimary(id: string): void;
    getOptions(): Record<string, boolean>;
    setOption(id: string, checked: boolean): void;
    setActionDisabled(id: string, disabled: boolean): void;
    setPrimaryDisabled(disabled: boolean): void;
    setMenuDisabled(disabled: boolean): void;
    enable(): void;
    disable(): void;
    openMenu(): void;
    closeMenu(): void;
    isMenuOpen(): boolean;
    focus(): void;
    getElement(): HTMLElement;
    destroy(): void;
    /** The surface contract: SplitButton has no data slots, so this throws. */
    setData(slot: string, value: unknown): void;
    on(channel: string, handler: (payload: unknown) => void): () => void;
    getState(): Record<string, unknown>;
    setState(state: Record<string, unknown>): void;
}
```

`createSplitButton` throws when the container is missing, when ContextMenu is not loaded, when there is no second action and no option, so the menu would be empty, when two actions or two options share an id, when `primary` names no action, or when `variant` is not one of the list. `setPrimary`, `setOption` and `setActionDisabled` throw on an id they do not know.

## 4. Behaviour

**The main part** shows the primary action's icon and label. A press calls `onAction` with its id, unless that action is disabled. A disabled primary action disables the main part.

**The menu** opens below the arrow part, aligned to the button's left edge. The menu lists:
- the actions, as described in S3 and S4;
- a separator;
- the options, each with its check mark.

A pick of an action closes the menu and calls `onAction`. With `rememberLast`, it then sets the primary action, which calls `onPrimaryChange`. A pick of an option flips it, calls `onOptionChange`, and closes the menu.

**Safety.** The component never uses `innerHTML` with caller strings. Labels are set as text, and icon classes go through `classList`.

**Observability.** It logs with the library's log prefix pattern: an action at debug level, and a callback that throws as an error.

## 5. Agent catalog (A2UI and MCP Apps)

The manifest declares `surface` conformance. Its `action` channel sends `{ id, options }` under `eventData`. `primary` and `options` are state, so `setState` restores them. `onAction`, `onPrimaryChange`, `onOptionChange` and `cssClass` are host-only. The agent's `useWhen` is "one main action with related ones, such as Save and Save as". Its `avoidWhen` points to Button for a single action and to Toolbar for many unrelated actions. ContextMenu is a declared dependency, so the adapter loads it. Adding the component is additive. The catalog baseline is updated in the same change, and the major version stays 1.

## 6. Deliverables

- `components/splitbutton/`: `splitbutton.ts`, `.scss`, `.manifest.ts`, `.conformance.ts`, unit tests and `README.md`.
- Unit tests:
  - the option checks;
  - the main part and a menu pick;
  - `rememberLast` and `onPrimaryChange`;
  - options and what each action receives;
  - each disabled state;
  - the keys of S8, and the focus going back;
  - the surface contract.
- A demo page, registered in `demo/index.html`. It shows Save and Save as, a remembered choice, Export with options, the disabled states and the dark theme.
- Playwright tests:
  - a click on each part;
  - the keys;
  - a remembered choice;
  - options.

  It also needs the catalog render, and a gesture test for A2UI.
- A Layout Studio stencil, a DiagramEngine embed entry and a Component Studio entry.
- Records:
  - `KEYBOARD.md`;
  - `MASTER_COMPONENT_LIST.md` 31.2.2 and the section 29 matrix;
  - `MASTER_COMPONENT_INDEX.md`;
  - the CHANGELOG and history;
  - `concepts.yaml`;
  - the catalog baseline;
  - the regenerated references.

## 7. Not in scope

- Submenus. A split button with nested choices is a Toolbar's job.
- Changing Toolbar or Ribbon to use this component.
- Storing the remembered action. The host stores it, as S4 says.

## 8. Ribbon

Checked on 2026-12-26, in part 4 of the Ribbon sweep. The Ribbon's `split-button` is the Ribbon version, drawn in the Ribbon's own sizes and code:

- `rememberLast`, `primary` and `options` match S3 to S5, from #399 (`specs/ribbon.prd.md` section 12).
- The keys of S8 match since #401: the menu takes the focus when it opens, the arrows, Home and End move through it, Alt+ArrowDown opens it, and closing returns the focus to the arrow part (`specs/ribbon.prd.md` section 12, RS10).
- The Ribbon keeps the remembered action through its own `getControlValue()`, not a `primary` option change event, and its options' checks in `getState().splitOptions` (section 12, RS8).
