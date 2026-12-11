# The builder's person cell runs past the dialog, and its list does not open on a click

**Date**: 2026-12-10
**Component**: ExpressionBuilder (person value cell), PeoplePicker
**Severity**: Low. Both work around. A person cannot see the "Me" you offer until they type or press Down.
**Filed by**: Apps team

---

## What we see

The search page's "Edit visually" opens a FormDialog with `size: "wide"`, in a 1280 by 720 window. One row: "Created by", "is", "a value", and the person cell.

1. **The person cell runs past the dialog's right edge.** "Search people..." is cut, and the "Needs a value" note beside it shows only "Ne". The row's own controls take the width before it.
2. **A click in the cell does not open its list.** The picker has focus, and `aria-expanded` stays `false`. ArrowDown opens it, and "Me" is first, as you said. Your note says the cell "offers the key's `values` before the person types", so we expected a click to show them.

## What we ask

1. Fit the value cell in the row at the dialog's narrowest wide width, 960px. The draft note could go under the cell rather than beside it.
2. Open the list on a click or on focus when the key has `values`, so "Me" shows at once.

## How to check

- A builder in a 960px dialog, with a person row and no value: the whole cell and its note are inside the dialog.
- A click in an empty person cell shows "Me" first, with no key pressed.

🤖 Generated with [Claude Code](https://claude.com/claude-code)
