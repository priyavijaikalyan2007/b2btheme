<!-- AGENT: Documentation for the BusySpinner component — a spinner inline, over one region, or in a modal over the page. -->

# BusySpinner

A spinner that asks people to wait a moment. It shows inline in the flow, as an overlay on one region while that region loads, or as a modal dialog over the whole page with an optional Cancel. A delay keeps short waits from showing anything, and a minimum duration keeps a shown spinner on screen long enough to read.

Use **ProgressModal** for long operations with steps, a log or a result, and **SkeletonLoader** for placeholders shaped like the content that is coming.

## Assets

| Asset | Path |
|-------|------|
| CSS | `components/busyspinner/busyspinner.css` |
| JS | `components/busyspinner/busyspinner.js` |
| Types | `components/busyspinner/busyspinner.d.ts` |

**Requires:** Bootstrap CSS (for SCSS variables and the Cancel button's `.btn` classes). Does **not** require Bootstrap JS.

## Quick Start

```html
<link rel="stylesheet" href="components/busyspinner/busyspinner.css">
<script src="components/busyspinner/busyspinner.js"></script>

<span id="save-status"></span>
<div id="orders"><!-- a table --></div>

<script>
    // Inline, beside a Save button.
    var saving = createBusySpinner("save-status", { label: "Saving" });
    saving.track(saveForm());

    // Over the orders table while it reloads. Its content cannot be reached until it is done.
    var loading = createBusySpinner("orders", { mode: "region", label: "Loading orders" });
    loading.track(fetchOrders());

    // Over the page, with Cancel. The page stops its work and hides the spinner.
    var importing = createBusySpinner("modal-host", {
        mode: "modal", label: "Importing", cancelLabel: "Cancel",
        onCancel: function() { controller.abort(); importing.hide(); }
    });
    importing.show();
</script>
```

## Modes

| Mode | Where it shows | What it blocks |
|---|---|---|
| `inline` | In the container, in the flow | Nothing |
| `region` | Over the container | The container's content: it gets `inert`, and the container gets `aria-busy="true"` |
| `modal` | In a native `<dialog>` over the page | The page: the browser makes the rest inert, so focus cannot reach it |

In `region`, a container whose `position` is `static` gets the class `busyspinner-host`, which makes it `position: relative`, so the overlay can cover it. Content that was already `inert` stays that way when the spinner hides.

## Options

| Option | Type | Default | Notes |
|---|---|---|---|
| `mode` | `"inline" \| "region" \| "modal"` | `"inline"` | |
| `label` | `string` | `"Loading"` | Shown, and announced through `role="status"` |
| `hideLabel` | `boolean` | `false` | Keeps the label for screen readers only. `inline` only |
| `size` | `"sm" \| "md" \| "lg"` | `"md"` | |
| `busy` | `boolean` | `false` | Shows at once on creation, with no delay |
| `delay` | `number` | `150` | Milliseconds before a `show()` appears |
| `minDuration` | `number` | `400` | Milliseconds a shown spinner stays up at least |
| `cancelLabel` | `string` | None | A Cancel button. `region` and `modal` only |
| `cssClass` | `string` | None | |
| `onCancel` | `() => void` | None | For Cancel, and for Escape in a modal with Cancel |

The factory throws for an unknown `mode` or `size`, a negative `delay` or `minDuration`, `hideLabel` outside `inline`, and `cancelLabel` with `inline`.

## Handle

| Method | What it does |
|---|---|
| `show(label?)` | Becomes busy. The spinner appears after `delay`. A label replaces the current one |
| `hide()` | Stops being busy. A shown spinner goes once `minDuration` has passed. A `show()` before then keeps it up |
| `setLabel(text)` | Changes the label, and announces it while the spinner shows |
| `isBusy()` | True from `show()` to `hide()`, whether or not the spinner is visible yet |
| `track(promise)` | Shows the spinner until the promise settles. Returns the promise's result, or its rejection |
| `getElement()` | The root element: the inline span, the overlay, or the dialog |
| `setData`, `on`, `getState`, `setState` | The Surface contract. No slots. The channel is `cancel`. The state is `{ busy, label }` |
| `destroy()` | Removes the spinner and its timers, and gives back `inert`, `aria-busy` and the host class. Idempotent |

Cancel does not hide the spinner. It calls `onCancel`, then each `on("cancel")` handler. The host stops its work and calls `hide()`.

## Accessibility

- The label is in a `role="status"` element that is always in the page, and its text is set when the spinner shows, so a screen reader announces it once without interrupting.
- The ring is hidden from screen readers.
- A modal is labelled by its label. Focus goes to Cancel when there is one, and to the dialog when there is not. Escape sends `cancel` when there is a Cancel button, and does nothing when there is not.
- Under `prefers-reduced-motion: reduce`, the ring pulses slowly in place of spinning. Some motion stays, because it is what tells people the page is working.
