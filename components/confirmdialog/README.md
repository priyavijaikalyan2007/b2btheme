<!-- AGENT: Documentation for the ConfirmDialog general-purpose confirmation modal component. -->

# ConfirmDialog

A general-purpose confirmation modal with customizable title, message, icon, buttons, and a promise-based API. Use this for "Are you sure?" / "Do you want to proceed?" flows. Distinct from ErrorDialog, which is designed for literate error messages with technical details and correlation IDs.

## Assets

| Asset | Path |
|-------|------|
| CSS | `components/confirmdialog/confirmdialog.css` |
| JS | `components/confirmdialog/confirmdialog.js` |
| Types | `components/confirmdialog/confirmdialog.d.ts` |

## Requirements

- **Bootstrap CSS** -- for SCSS variables and `.btn-*` classes
- **Bootstrap Icons** -- variant icons (`bi-question-circle`, `bi-exclamation-triangle`, etc.)
- **Enterprise theme CSS** -- `css/custom.css`
- Does **not** require Bootstrap JS.

## Quick Start

```html
<link rel="stylesheet" href="css/custom.css">
<link rel="stylesheet" href="icons/bootstrap-icons.css">
<link rel="stylesheet" href="components/confirmdialog/confirmdialog.css">

<script src="components/confirmdialog/confirmdialog.js"></script>
<script>
    async function handleDelete() {
        const confirmed = await showConfirmDialog({
            title: "Delete Item",
            message: "Are you sure you want to delete this item? This action cannot be undone.",
            variant: "danger",
            confirmLabel: "Delete",
        });

        if (confirmed) {
            deleteItem();
        }
    }

    // Danger shortcut
    async function handleQuickDelete() {
        const confirmed = await showDangerConfirmDialog(
            "This will permanently delete the project and all its data."
        );
        if (confirmed) { deleteProject(); }
    }
</script>
```

## API

### Global Functions

| Function | Returns | Description |
|----------|---------|-------------|
| `showConfirmDialog(options)` | `Promise<boolean>` | Show confirmation dialog; resolves `true` on confirm, `false` on cancel |
| `showDangerConfirmDialog(message, title?)` | `Promise<boolean>` | Danger variant shortcut with "Delete" label |

### Class: `ConfirmDialog`

```js
const dialog = new ConfirmDialog({ message: "Proceed with this action?" });
const confirmed = await dialog.show();
```

- `show()` -- Builds, mounts, and displays the dialog. Returns `Promise<boolean>`.

## ConfirmDialogOptions

| Option | Type | Default | Description |
|--------|------|---------|-------------|
| `title` | `string` | `"Confirm"` | Dialog title text |
| `message` | `string` | **required** | Main message body |
| `icon` | `string` | Per variant | Bootstrap Icons class (e.g. `"bi-exclamation-triangle"`) |
| `variant` | `string` | `"default"` | `"default"`, `"danger"`, `"warning"`, `"info"` |
| `confirmLabel` | `string` | `"Confirm"` | Confirm button text |
| `cancelLabel` | `string` | `"Cancel"` | Cancel button text |
| `showCancel` | `boolean` | `true` | Whether to show the cancel button |
| `onConfirm` | `() => void` | -- | Callback fired on confirm (in addition to promise) |
| `onCancel` | `() => void` | -- | Callback fired on cancel (in addition to promise) |
| `closeOnBackdrop` | `boolean` | `true` | Close the dialog when the backdrop is clicked |
| `cssClass` | `string` | -- | Additional CSS class on the dialog root |
| `keyBindings` | `Partial<Record<string, string>>` | -- | Override default key combos |
| `slide` | `{ label?, icon?, pressAgain? }` | -- | Confirm by sliding a handle, in place of the confirm button. See below |

## Slide to confirm

For an action that must not happen by accident, such as a purge or a forced deploy, pass `slide`. The dialog then shows a track with a handle in place of the confirm button, and the person drags the handle to the end. Pass it even empty to use the defaults.

```js
showConfirmDialog({
    title: "Purge records",
    message: "This deletes 12 records and their history. It cannot be undone.",
    variant: "danger",
    confirmLabel: "Purge",
    slide: { label: "Slide to purge 12 records", icon: "trash", pressAgain: "Press again to purge" },
}).then((purged) => { /* ... */ });
```

| Field | Default | Description |
|-------|---------|-------------|
| `label` | `"Slide to confirm"` | The text on the track |
| `icon` | `"arrow-right"` | A Bootstrap Icons name for the handle |
| `pressAgain` | `"Press again to confirm"` | Shown and announced after a first press |

- **A drag** past 85 percent of the track confirms. A shorter drag, or a canceled one, springs back. A vertical swipe on the track still scrolls the page.
- **The handle is a button**, named by `confirmLabel`. A press, by `Enter`, `Space`, a click or a screen reader, arms it: the track shows `pressAgain`, and a live region announces it. A second press within 3 seconds confirms. So a single stray press never confirms, and the dialog never needs a pointer.
- The track takes the variant's color. In a right-to-left page, the handle slides to the left.
- Without `slide`, the dialog works as it always has.

## Contained mode and the handle (ADR-246)

`createConfirmDialog(options)` returns a handle. A page modal from it waits for `show()`, as `new ConfirmDialog(...)` does. Pass `contained: true` with a `container` element and the dialog shows at once inside that element, with no backdrop. It takes no focus on open and traps none, and Escape and Enter work only while focus is inside it. `contained` defaults to `false`, today's page modal.

| Member | Description |
|---|---|
| `show()` | Shows the dialog. While it is open, a second call returns the same promise; after an answer it opens again |
| `on("confirm" \| "cancel", handler)` | Subscribes to the answer, which fires after `onConfirm` or `onCancel` with `{}`. Returns the unsubscribe |
| `getState()` / `setState(state)` | Nothing to restore |
| `setData(slot, value)` | Throws: the dialog has no data slots |
| `getElement()` | The dialog's root while it is open, or `null` |
| `destroy()` | Removes the dialog without answering it. Idempotent |

### Over A2UI

ConfirmDialog is in the A2UI catalog. It is always contained, so it renders in its surface and blocks nothing outside it. Confirm sends `onConfirm` and cancel sends `onCancel`. The answered dialog closes.

## Variants

| Variant | Icon | Button Class | Use Case |
|---------|------|-------------|----------|
| `default` | `bi-question-circle` | `btn-primary` | General confirmation |
| `danger` | `bi-exclamation-triangle` | `btn-danger` | Destructive actions (delete, remove) |
| `warning` | `bi-exclamation-circle` | `btn-warning` | Potentially risky actions |
| `info` | `bi-info-circle` | `btn-info` | Informational confirmation |

## Pointer and touch

- **A tap outside** closes the dialog as before. It holds no input, so nothing is lost (`TOUCH_EXPERIENCE.md` section 6.1).
- **Targets.** Under a coarse pointer the close button and both buttons are 44 px. Hover colors show only on a device with hover.

## Keyboard

| Key | Action |
|-----|--------|
| `Escape` | Cancel (resolve `false`) |
| `Enter` | Confirm -- only when the confirm button is focused |
| `Tab` | Cycle focus between cancel and confirm buttons (focus trap) |
| `Enter` / `Space` | With `slide`, on the handle: the first press arms it, and a second within 3 seconds confirms |

Key bindings can be overridden via the `keyBindings` option:

```js
showConfirmDialog({
    message: "Proceed?",
    keyBindings: { confirm: "Ctrl+Enter" },
});
```

## Accessibility

- Dialog uses `role="alertdialog"` and `aria-modal="true"`
- Title linked via `aria-labelledby`
- Message linked via `aria-describedby`
- Focus is trapped within the dialog buttons (Tab cycles between them)
- On open, focus moves to the confirm button, or with `slide` to the handle, where one press only arms it
- On close, focus returns to the previously focused element
- Close button has `aria-label="Close"`
- Animations respect `prefers-reduced-motion: reduce`

## DOM Structure

```
div.confirmdialog-backdrop
  div.confirmdialog.confirmdialog-{variant} [role="alertdialog" aria-modal="true"]
    div.confirmdialog-header
      i.bi.{icon}.confirmdialog-icon.confirmdialog-icon-{variant}
      h5.confirmdialog-title "Confirm Action"
      button.confirmdialog-close [aria-label="Close"]
    div.confirmdialog-body
      p.confirmdialog-message "Are you sure?"
    div.confirmdialog-footer
      button.confirmdialog-cancel.btn.btn-secondary "Cancel"
      button.confirmdialog-confirm.btn.btn-{variant} "Confirm"
```

## Features

- **Promise-based** -- `await showConfirmDialog(...)` returns `true`/`false`
- **Four variants** -- default, danger, warning, info with matching icon and button colours
- **Focus trap** -- Tab cycles within the dialog; no focus escape
- **Focus restore** -- Returns focus to the previously active element on close
- **Backdrop dismiss** -- Click outside to cancel (configurable)
- **XSS safe** -- All content set via `textContent`, never `innerHTML`
- **Auto-cleanup** -- DOM is removed when the dialog resolves
- **No Bootstrap JS dependency** -- Fully standalone modal implementation
