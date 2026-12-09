# FormDialog needs a size wider than `xl`, for the expression builder

**Date**: 2026-12-09
**Component**: FormDialog (`size`), with ExpressionBuilder inside it
**Severity**: Medium. The search page's "Edit visually" dialog scrolls sideways, and its row actions are cut off.
**Filed by**: Apps team. It goes with request 5 of `2026-12-09-person-item-and-date-term-values.md`.

---

## What we see

The search page opens ExpressionBuilder in a FormDialog with `size: "xl"`. `xl` sets the dialog's `max-width` to 960 px, inline. One builder row holds a drag handle, a checkbox, And or Or, Not, the key, the operator, the value kind, the value, a remove button and a menu. At default font sizes that row needs about 1,150 px. So the dialog shows a horizontal scroll bar under the rows, and the menu button at the end of each row is cut off.

On a large screen, 960 px is also a small part of the screen: about a third of the width of a 2,560 px display. The owner asked for the builder to use about 40 to 50% of the screen.

## What we ask

A size for dialogs that hold wide editors, such as `size: "wide"`, or an option for the width and height:

- **Width:** 70% of the viewport, never less than 960 px, and never more than the viewport less its margins.
- **Height:** 60% of the viewport, with the body scrolling inside it when the content is taller.

That is about 42% of the screen's area. On a narrow screen, the dialog takes the full width, as the other sizes do.

We do not override the dialog's width on our side, because the inline `max-width` would need `!important`, and a change on your side could break it.

## How to check

Open the apps' search page, choose "Edit visually", and add two conditions. On a 1,440 px wide window, no row scrolls sideways, and each row's menu button is visible.

🤖 Generated with [Claude Code](https://claude.com/claude-code)
