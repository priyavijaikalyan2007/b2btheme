<!-- AGENT: Spec for ProgressButton, MASTER_COMPONENT_LIST.md 31.2.3. Read before changing components/progressbutton/. -->

# ProgressButton: a button that shows the progress of the action it starts

**Date**: 2026-12-16
**Status**: design, building
**Source**: `MASTER_COMPONENT_LIST.md` 31.2.3, accepted by the owner on 15 December 2026.

## 1. Summary

A button that starts a long action, such as an export, and shows its progress in itself. The person can see that the action is running without another indicator, and cannot start it twice by mistake. When the action ends, the button shows a check or the failure for a few seconds, and then goes back to normal.

It comes in two types:
- **Linear**: a text button with a thin bar along its bottom edge.
- **Circular**: an icon button inside a progress ring, with an optional label below.

ProgressModal (2.1, 2.2) is for an action that must block the page. FileUpload (14.1) is for uploads with a file list. No existing component changes.

## 2. Decisions

| # | Decision |
|---|---|
| P1 | `createProgressButton(containerId, options)` returns a handle. It is container-first. |
| P2 | The button has four states: `idle`, `running`, `done` and `failed`. |
| P3 | A press calls `onRun({ setProgress, signal })`. When it returns a promise, the button runs until the promise settles. It shows `done` when the promise resolves, and `failed`, with the error's message, when it rejects. The button never shows done or failed on its own. |
| P4 | A host whose action is reported from elsewhere, such as a server push, drives the states with `start()`, `setProgress()`, `succeed()`, `fail(reason)` and `reset()`. `onRun` may then return nothing. |
| P5 | Progress is a fraction from 0 to 1, or `null` for an open-ended "working" state. The bar or ring fills for a fraction, and moves without end for `null`. A value outside 0 to 1 throws. |
| P6 | While running, the button cannot be pressed again. It uses `aria-disabled`, not `disabled`, so the focus stays on it and a screen reader can still read it. |
| P7 | With `cancellable: true`, a Cancel button shows beside it while running. Cancel aborts `signal` and calls `onCancel`. The button goes back to `idle` when the promise settles after the abort. The abort is not shown as a failure. |
| P8 | `done` and `failed` go back to `idle` after `resetAfter` milliseconds, 3000 by default. `resetAfter: 0` keeps them until `reset()` or the next press. In `failed`, the reason shows below the button, and a press tries again. |
| P9 | A polite live region announces the start, the end and a failure with its reason. The labels come from `labels`: `running`, `done` and `failed`, such as "Exporting", "Exported" and "Export failed". |
| P10 | The progress is a `role="progressbar"` inside the button, hidden from the button's name, with `aria-valuenow` for a fraction. The button's name stays the action's label, such as "Export". |
| P11 | In the agent catalog it is a `surface`. A press sends the `run` event. The agent reports back by setting `status`, `progress` and `message`, which are state keys. An agent cannot return a promise, so `onRun` is host-only. |
| P12 | The motion of the open-ended state stops under `prefers-reduced-motion`. The bar then shows a still, half-filled stripe. |

## 3. API

```ts
export type ProgressButtonStatus = "idle" | "running" | "done" | "failed";

export interface ProgressButtonRun
{
    /** A fraction from 0 to 1, or null for open-ended. */
    setProgress(progress: number | null): void;
    /** Aborted when the person presses Cancel. */
    signal: AbortSignal;
}

export interface ProgressButtonOptions
{
    label: string;
    /** A Bootstrap Icons name, such as "download", or icon classes. Required for "circular". */
    icon?: string;
    type?: "linear" | "circular";
    variant?: "primary" | "secondary" | "outline-primary" | "outline-secondary" | …;
    size?: "sm" | "default" | "lg";
    disabled?: boolean;
    cancellable?: boolean;
    /** Milliseconds before done or failed go back to idle. Default 3000. 0 keeps them. */
    resetAfter?: number;
    labels?: { running?: string; done?: string; failed?: string; cancel?: string };
    cssClass?: string;
    onRun?: (run: ProgressButtonRun) => Promise<void> | void;
    onCancel?: () => void;
    onStatusChange?: (status: ProgressButtonStatus) => void;
}

export interface ProgressButtonHandle
{
    getStatus(): ProgressButtonStatus;
    start(): void;
    setProgress(progress: number | null): void;
    succeed(): void;
    fail(reason: string): void;
    reset(): void;
    enable(): void;
    disable(): void;
    focus(): void;
    getElement(): HTMLElement;
    destroy(): void;
    setData(slot: string, value: unknown): void;
    on(channel: string, handler: (payload: unknown) => void): () => void;
    getState(): Record<string, unknown>;
    setState(state: Record<string, unknown>): void;
}
```

`createProgressButton` throws when the container is missing, when `label` is empty, when `type` is `"circular"` with no `icon`, when `variant` is not a Bootstrap button color, or when `resetAfter` is negative.

## 4. Behaviour

**Linear.** The bar is 3 pixels high, along the inside of the button's bottom edge, in the button's text color. The label changes to `labels.running` while running, and to `labels.done` with a check, or `labels.failed` with a cross, at the end.

**Circular.** The ring is an SVG circle around the icon. The label below, when given, changes as in the linear type. The icon becomes a check or a cross at the end.

**Safety.** No `innerHTML` with caller strings. Labels and reasons are set as text, and icon classes go through `classList`.

**Observability.** It logs each state change at debug level, a failure's reason as a warning, and a callback that throws as an error.

## 5. Agent catalog (A2UI and MCP Apps)

The manifest declares `surface` conformance. The `run` event has no payload of its own. `status`, `progress` and `message` are state keys, so the agent writes `running`, a fraction and then `done`, or `failed` with a message. `onRun`, `onCancel`, `onStatusChange` and `cssClass` are host-only. The agent's `useWhen` is "a button that starts a long task and shows its progress, such as Export or Generate report". Its `avoidWhen` points to ProgressModal for a task that must block the page.

## 6. Deliverables

- `components/progressbutton/`: `progressbutton.ts`, `.scss`, `.manifest.ts`, `.conformance.ts`, unit tests and `README.md`.
- Unit tests:
  - the option checks;
  - each state and its look;
  - the promise path, both settled ways;
  - the host path;
  - progress values, and `null`;
  - cancel;
  - `resetAfter`;
  - the announcements;
  - a second press while running;
  - the surface contract.
- A demo page, registered in `demo/index.html`. It shows both types, a known and an open-ended action, a failure, Cancel and the dark theme.
- Playwright tests:
  - a run to done;
  - a failure and a retry;
  - Cancel;
  - the focus staying on the button;
  - reduced motion.

  It also needs the catalog render, and a gesture test for A2UI.
- A Layout Studio stencil, a DiagramEngine embed entry and a Component Studio entry.
- The records, as for SplitButton.

## 7. Not in scope

- A queue of several runs.
- A time estimate.
- Changing Toolbar, Ribbon or FileUpload to use it.
