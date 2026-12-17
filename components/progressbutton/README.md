<!-- AGENT: Documentation for the ProgressButton component: usage, API, states and accessibility. Spec: specs/progressbutton.prd.md. -->

# ProgressButton

A button that starts a long action, such as an export, and shows its progress in itself. The person can see that the action is running, and cannot start it twice by mistake. When the action ends, the button shows a check or the failure for a few seconds, and then goes back to normal.

It comes in two types:
- **Linear**: a text button with a thin bar along its bottom edge.
- **Circular**: an icon button inside a progress ring, with its label below.

For an action that must block the page, use ProgressModal. For uploads with a file list, use FileUpload.

## Quick Start

```html
<link rel="stylesheet" href="css/custom.css">
<link rel="stylesheet" href="components/progressbutton/progressbutton.css">

<div id="export"></div>
<script src="components/progressbutton/progressbutton.js"></script>
<script>
    createProgressButton("export", {
        label: "Export",
        icon: "download",
        labels: { running: "Exporting", done: "Exported", failed: "Export failed" },
        onRun: async ({ setProgress, signal }) =>
        {
            for (let page = 1; page <= 10; page++)
            {
                await exportPage(page, signal);
                setProgress(page * 10);
            }
        },
    });
</script>
```

The button shows `done` when the promise resolves, and `failed` with the error's message when it rejects.

### Driven by the host

When the end of the action comes from elsewhere, such as a server push, drive the states from the handle. A press still puts the button in `running` at once.

```js
const deploy = createProgressButton("deploy", { label: "Deploy", onRun: () => api.startDeploy() });

socket.on("deploy-progress", (p) => deploy.setProgress(p));
socket.on("deploy-done", () => deploy.succeed());
socket.on("deploy-failed", (reason) => deploy.fail(reason));
```

## States

| State | Looks like |
|-------|------------|
| `idle` | A normal button with its label. |
| `running` | The `running` label, with the bar or ring filling. With no progress yet, the bar or ring moves without end. A press does nothing. |
| `done` | The `done` label, with a check for the icon. |
| `failed` | The `failed` label, with a cross for the icon, and the reason below the button. A press tries again. |

`done` and `failed` go back to `idle` after `resetAfter` milliseconds.

Each run starts with open-ended progress. A progress value, `succeed()` or `fail()` while the button is not running is ignored, because the run may have been cancelled. The promise of an earlier run is ignored in the same way.

## Options

| Option | Type | Default | Description |
|--------|------|---------|-------------|
| `label` | `string` | required | The action's name, such as `"Export"`. |
| `icon` | `string` | none | A Bootstrap Icons name, such as `"download"`, or icon classes. Required for the circular type. |
| `type` | `"linear" \| "circular"` | `"linear"` | A bar along the bottom edge, or a ring around an icon button. |
| `variant` | `string` | `"primary"` | Bootstrap's button color, such as `"secondary"` or `"outline-primary"`. |
| `size` | `"sm" \| "default" \| "lg"` | `"default"` | Bootstrap size. |
| `disabled` | `boolean` | `false` | The button cannot be pressed. |
| `cancellable` | `boolean` | `false` | Shows a Cancel button while running. |
| `resetAfter` | `number` | `3000` | Milliseconds before `done` or `failed` go back to `idle`. `0` keeps them until the next press. |
| `labels` | `object` | see below | `{ running, done, failed, cancel }`. The defaults are the label, "Done", "Failed" and "Cancel". |
| `status` | `string` | `"idle"` | The state at the start, for a button that mounts during a run. |
| `progress` | `number \| null` | `null` | While running, a percentage from 0 to 100, or `null` for open-ended. |
| `message` | `string` | none | The reason for a failure at the start, while failed. |
| `cssClass` | `string` | none | More classes for the root element. |
| `onRun` | `(run) => Promise<void> \| void` | none | Fires on a press, with `{ setProgress, signal }`. Return a promise, and the button ends when it settles. |
| `onCancel` | `() => void` | none | Fires when the person presses Cancel. |
| `onStatusChange` | `(status) => void` | none | Fires on every change of state. |

`createProgressButton` throws in these cases:
- The container is missing.
- `label` is empty.
- `type` is `"circular"` with no `icon`.
- `variant` is not a Bootstrap button color.
- `resetAfter` is negative.
- `status` or `progress` is not a valid value. Progress is a percentage from 0 to 100, or `null`.

## Cancel

With `cancellable: true`, a Cancel button shows beside the button while it runs. Cancel aborts `signal`, calls `onCancel`, and puts the button back in `idle` at once. The focus goes back to the button. The promise of the cancelled run is then ignored, so the abort is not shown as a failure.

## Handle

| Method | Returns | Description |
|--------|---------|-------------|
| `getStatus()` | `string` | `"idle"`, `"running"`, `"done"` or `"failed"`. |
| `start()` | `void` | Begins a run that no press began. Does nothing while running. |
| `setProgress(p)` | `void` | A percentage from 0 to 100, or `null`. Throws outside 0 to 100. Ignored while not running. |
| `succeed()` | `void` | Ends the run as done. Ignored while not running. |
| `fail(reason?)` | `void` | Ends the run as failed, with the reason below the button. Ignored while not running. |
| `reset()` | `void` | Goes back to `idle` at once. |
| `enable()` / `disable()` | `void` | Enables or disables the button. |
| `focus()` | `void` | Focuses the button. |
| `getElement()` | `HTMLElement` | The root element. |
| `destroy()` | `void` | Removes the button and stops its timer. A second call does nothing. |
| `on("run" \| "cancel", handler)` | unsubscribe | The handler receives an empty record for each press or Cancel. |
| `getState()` / `setState(state)` | | `{ status, progress, message }`. `setState` applies `status` first. |

## Keyboard

The button and Cancel are plain buttons, so `Enter` and `Space` press them, and `Tab` moves between them. While the button runs, it keeps the focus.

## Agent catalog

It is `ProgressButton` in the A2UI and MCP Apps catalog, at `surface` conformance. A press sends the `run` event, and the button shows `running` at once. Cancel sends the `cancel` event. The agent reports back through the state keys: it sets `progress`, and then `status` to `done`, or to `failed` with a `message`. To show a task that started without a press, it sets `status` to `running` first. A message that arrives before `failed` is kept for it, and a new run clears it. `onRun`, `onCancel`, `onStatusChange` and `cssClass` are host-only.

## Accessibility

- While running, the button has `aria-disabled="true"`, not `disabled`, so the focus stays on it and a screen reader can still read it.
- The progress is a `role="progressbar"` beside the button, named by the `running` label, with `aria-valuenow` for a known percentage. A button's content is not read as separate elements, so the bar inside the linear button is hidden, and a hidden twin carries the role.
- A polite live region announces the start, the end, and a failure with its reason.
- A circular button takes its name from the label of its state, which also shows below it.
- Under `prefers-reduced-motion`, the open-ended state stands still, half filled.
- Under a coarse pointer, the button and Cancel are at least 44 px high.

## Dependencies

| Dependency | Required | Notes |
|------------|----------|-------|
| Bootstrap 5 CSS | Yes | The button |
| Bootstrap Icons | For icons | Or an icon pack's stylesheet. The check and the cross are Bootstrap Icons. |
| Enterprise Theme CSS | Yes | Theme variables |
