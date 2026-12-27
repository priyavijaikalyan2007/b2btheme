<!-- AGENT: Spec for ConfirmDialog's slide to confirm, MASTER_COMPONENT_LIST.md 31.3.5. Read before changing the slide in components/confirmdialog/. -->

# ConfirmDialog: slide to confirm

**Date**: 2026-12-16
**Status**: design, building
**Source**: `MASTER_COMPONENT_LIST.md` 31.3.5, accepted by the owner on 15 December 2026. The owner decided that slide to confirm is an option of ConfirmDialog, not a new component (31.7).

## 1. Summary

A slide mode for an action that must not happen by accident, such as a purge or a forced deploy. In place of the confirm button, the dialog shows a track with a handle that the person drags to the end. It is a deliberate gesture, and it suits touch better than a second click.

The confirm button stays the default. A dialog that does not ask for the slide works as it does today.

## 2. Decisions

| # | Decision |
|---|---|
| S1 | One new option, `slide`. When it is present, even as `{}`, the dialog confirms by sliding. Its fields are `label`, the text on the track, `icon`, a leading icon on the handle, and `pressAgain`, the words a keyboard or screen reader user hears after the first press. Without `slide`, nothing changes. |
| S2 | A drag of the handle past 85 percent of its travel confirms. A shorter drag springs back. The handle follows the pointer with pointer capture. `pointercancel`, or a lost capture, springs back. The track has `touch-action: pan-y`, so a vertical swipe still scrolls (`TOUCH_EXPERIENCE.md`). |
| S3 | The handle is a `button`, named by `confirmLabel`. It is the keyboard and screen reader path. A press, by `Enter`, `Space`, a click or a screen reader's activation, arms the slide: the track shows `pressAgain`, and a polite live region announces it. A second press within 3 seconds confirms. After 3 seconds, the handle disarms. So a single stray press never confirms, and the dialog never needs a pointer (`UI_EXPERIENCE.md`). |
| S4 | A click that ends a drag is not a press. A drag never arms, and a press never moves the handle. |
| S5 | On open, the handle takes the focus, as the confirm button does today. One press only arms it, so a stray `Enter` is safe. The focus trap includes the handle. |
| S6 | The track takes the variant's color: red for `danger`, amber for `warning`, and the primary color otherwise. |
| S7 | The handle moves toward the end of the line, so in a right-to-left page it slides to the left. |
| S8 | Under `prefers-reduced-motion`, the spring back is instant. |
| S9 | `slide` is a catalog prop, so an agent can ask for it. The `confirm` and `cancel` channels are unchanged. |
| S10 | The defaults are English: "Slide to confirm" on the track, and "Press again to confirm". A host passes its own words through `slide`. |

## 3. API

```ts
export interface ConfirmDialogSlide
{
    /** The text on the track, such as "Slide to delete 12 records". Default "Slide to confirm". */
    label?: string;
    /** A Bootstrap Icons name for the handle, such as "trash". Default: an arrow. */
    icon?: string;
    /** Shown and announced after the first press. Default "Press again to confirm". */
    pressAgain?: string;
}

export interface ConfirmDialogOptions
{
    // ... every option as today ...
    /** Confirm by sliding a handle to the end of a track, in place of the confirm button. */
    slide?: ConfirmDialogSlide;
}
```

The handle has no handle method of its own. `show()` resolves `true` on a slide or a second press, as it does for the confirm button.

## 4. Behaviour

**Copy.** `Ctrl` + `C` copies the track's label in place of the confirm button's.

**Safety.** No `innerHTML`. The label and the words are set as text.

**Observability.** It logs the arm, the disarm and the confirm at debug level, and each pointer move at trace level.

## 5. Ribbon

No Ribbon version. A Ribbon holds commands, and a confirmation is a dialog that a command opens.

## 6. Deliverables

- The option in `components/confirmdialog/confirmdialog.ts` and its styles in `confirmdialog.scss`.
- Unit tests:
  - no `slide` builds the dialog as today;
  - the track, the handle and their names;
  - a press arms and announces, and a second press confirms;
  - the arm runs out after 3 seconds;
  - a drag past the threshold confirms, and a short drag springs back;
  - `pointercancel` springs back;
  - a click after a drag is not a press;
  - the focus on open and the focus trap.
- The demo page gains a "Slide to delete" example.
- Playwright tests: a real drag to the end, a short drag, two `Enter` presses, and a single press that runs out.
- The README, KEYBOARD.md and the records. The catalog baseline gains the prop.

## 7. Not in scope

- A hold-to-confirm button.
- Typing a name to confirm, as some deletions ask.
