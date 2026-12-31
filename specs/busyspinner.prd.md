# BusySpinner

**Asked by:** the owner, 31 December 2026: "Busy Spinner: Non-Modal, Modal."
**Design chosen by the owner:** one component with three modes, 31 December 2026. "Non-modal" covers both an inline spinner and an overlay on one region.
**Component:** `components/busyspinner`, new. It goes straight to main.

## 1. Summary

A spinner that tells people to wait a moment. It has three modes:

- **`inline`** (default): a spinner with a label in the flow of the page, such as "Saving" in a toolbar. It blocks nothing.
- **`region`**: an overlay over one element, such as a grid or a card, while it loads. The rest of the page stays usable.
- **`modal`**: an overlay over the whole page, built on the native `<dialog>`, with an optional Cancel.

ProgressModal stays the choice for long operations with steps, a log or a result. BusySpinner has none of those.

## 2. Decisions

1. **One component, three modes.** The modes share the spinner, the label, the timing and the handle.
2. **No flicker.** A `delay` (default 150 ms) means an operation that ends sooner shows nothing. A `minDuration` (default 400 ms) keeps a shown spinner up long enough to be read.
3. **The browser does the blocking.** `modal` uses `showModal()`, so the browser makes the rest of the page inert and focus cannot reach it. `region` sets the `inert` attribute on the region's content, so the keyboard cannot reach behind the overlay.
4. **Cancel is reported, not acted on.** Cancel and Escape send `cancel`. The host stops its work and calls `hide()`.
5. **Reduced motion keeps some motion.** The spinner is what says the page is working, so under `prefers-reduced-motion: reduce` it pulses slowly in place of spinning.

## 3. Options

| Option | Type | Default | Notes |
|---|---|---|---|
| `mode` | `"inline" \| "region" \| "modal"` | `"inline"` | |
| `label` | `string` | `"Loading"` | The text shown and announced |
| `hideLabel` | `boolean` | `false` | Keeps the label for screen readers only. `inline` only |
| `size` | `"sm" \| "md" \| "lg"` | `"md"` | |
| `busy` | `boolean` | `false` | Shows at once on creation, with no delay |
| `delay` | `number` | `150` | Milliseconds before a `show()` appears |
| `minDuration` | `number` | `400` | Milliseconds a shown spinner stays up at least |
| `cancelLabel` | `string` | None | Shows a Cancel button with this text. `region` and `modal` only |
| `cssClass` | `string` | None | |
| `onCancel` | `() => void` | None | Called for Cancel, and for Escape in `modal` |

The factory throws for an unknown `mode` or `size`, a negative `delay` or `minDuration`, `hideLabel` outside `inline`, and `cancelLabel` with `inline`.

## 4. Handle

| Method | What it does |
|---|---|
| `show(label?)` | Becomes busy. The spinner appears after `delay`. A label replaces the current one |
| `hide()` | Stops being busy. A shown spinner goes after `minDuration` has passed |
| `setLabel(text)` | Changes the label, and announces it while busy |
| `isBusy()` | True from `show()` to `hide()`, whether or not the spinner is visible yet |
| `track(promise)` | Calls `show()`, then `hide()` when the promise settles. Returns the promise's result, or its rejection |
| `getElement()` | The root element |
| `setData`, `on`, `getState`, `setState` | The Surface contract. No slots. The channel is `cancel`. The state is `{ busy, label }` |
| `destroy()` | Removes the DOM and timers, and gives back what it changed on the region. Safe to call twice |

## 5. Markup and accessibility

- **`inline`:** `span.busyspinner.busyspinner-inline` holds the ring, `span.busyspinner-ring[aria-hidden]`, and the label in `span.busyspinner-label[role=status]`. The status element is always in the DOM, and its text is set when the spinner shows, so a screen reader announces it once. With `hideLabel`, the label is visually hidden.
- **`region`:**
  - The container gets `aria-busy="true"` while busy.
  - Every child of the container except the overlay gets `inert`, and loses it again on hide. Only the children this component made inert lose it.
  - When the container's computed `position` is `static`, it gets the class `busyspinner-host`, which makes it `position: relative`.
  - The overlay, `div.busyspinner-overlay`, holds the ring, the status label and the optional Cancel button.
- **`modal`:**
  - A `dialog.busyspinner-dialog`, labelled by its label, holds the ring, the status label and the optional Cancel button.
  - `showModal()` opens it. Focus goes to Cancel when there is one, and to the dialog when there is not.
  - Escape sends `cancel` when there is a Cancel button. Without one, Escape does nothing.
- **All modes:**
  - The ring is a CSS border ring in `--theme-primary`.
  - Overlays use the surface color at partial opacity.
  - `sm`, `md` and `lg` set the ring size.
  - Under reduced motion, the ring pulses slowly in place of spinning.
  - There is no keydown handler: Escape reaches the component as the dialog's `cancel` event, which it logs
    through `logTrace`.

## 6. Canvas and agents

- **Manifest:** at the `surface` level.
  - `emits: cancel`, with `legacyOption: "onCancel"`.
  - No `accepts`.
  - `stateKeys: ["busy", "label"]`.
- **When agents choose it:**
  - `agent.useWhen`: a short wait.
  - `agent.avoidWhen`: progress with steps or a log (use ProgressModal), and content placeholders (use SkeletonLoader).

## 7. Ribbon

The Ribbon does not need a version of this component.

## 8. Tests

- **Unit tests:**
  - Each mode's markup.
  - The checks.
  - With fake timers: the delay, `minDuration`, and `show()` during a pending hide.
  - `track`, resolving and rejecting.
  - Region `inert` and `aria-busy`, and their removal, leaving a child that was already inert as it was.
  - `busyspinner-host` only on a static container.
  - Cancel and the channel order.
  - State round trips.
  - `destroy`.
- **Browser tests, on the demo page:**
  - The modal blocks a click on the page, and Tab never reaches the page behind it.
  - Escape sends `cancel` only with a Cancel button.
  - A region's content cannot be focused while busy.
  - Reduced motion swaps the spin for the pulse.
- **The fleet's checks:** conformance, the A2UI catalog render, and a gesture test for `cancel`.
