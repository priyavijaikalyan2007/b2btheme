# FacetSearch opens its dropdown again after Enter

**Component:** `components/facetsearch/facetsearch.ts` in the theme
**Found by:** the apps Legal app's Playwright test, 30 December 2026
**Severity:** low. The dropdown covers the page after a search, until the person clicks away or presses Escape.

## What happens

A person types a query and presses Enter within 50 ms of the last keystroke. Enter closes the dropdown. Then the dropdown opens again by itself. It shows the "Facets" list, because Enter turned the typed text into a chip and the input is now empty.

A person who types at a normal pace rarely sees it. These people see it every time:

- a person who pastes a query and presses Enter at once
- a password manager or browser autofill that fills the field and submits it
- a test that types and then presses Enter, as Playwright does

In the apps Legal app, the dropdown then covers the "Add as a search" button, and the click lands on the dropdown's header.

## Why

Each keystroke schedules a refresh of the suggestions 50 ms later. The input handler stores that timer in `parseTimer` and calls `updateSuggestions()` when it fires.

`handleEnter()` calls `closeDropdown()`, but nothing clears `parseTimer`. So a refresh scheduled before Enter still runs after it. It calls `updateSuggestions()`, which finds the "keys" context and calls `openDropdown()`.

A value load that is still in flight is not a cause: `closeDropdown()` increases `suggestionRequest`, so the load is ignored when it returns. The timer is the only path.

## Steps

1. Open `demo/components/facetsearch.html`.
2. Paste `type:diagram` into the field, and press Enter at once. Alternatively, run Playwright's `PressSequentiallyAsync("type:diagram")` and then `PressAsync("Enter")`.
3. The chip appears and the dropdown closes. About 50 ms later, the "Facets" list opens.

## What we expect

After Enter, the dropdown stays closed until the person types, focuses the field again, or presses an arrow key.

## A suggested fix

In `closeDropdown()`, clear `parseTimer` and set it to null, as it already increases `suggestionRequest` for a value load.

A unit test can type a character, press Enter at once, advance the fake timers by 50 ms, and check that the dropdown is still closed.

## What apps did meanwhile

The apps Legal test first waited for any suggestion to show before it pressed Enter. That was not enough. Focusing the bar runs `updateSuggestions()` at once, and with no text it opens the "Facets" list. So a suggestion showed before the input's timer ran, and the test still failed about one run in two when other test classes ran first.

A probe that recorded each change of `aria-expanded` showed the order, in milliseconds from page load:

- 623: the fill focuses the bar, and `handleFocus` opens "Facets".
- 636: Enter, and `handleEnter` closes the list.
- 666: Escape, with the list already closed.
- 685: the input's timer fires, and `updateSuggestions` opens "Facets" again.

The test now fills the bar, which is one input event and so one timer. It then waits for the "Type values" header, which only that timer's refresh shows. The component still has the defect, and the suggested fix above still applies.
