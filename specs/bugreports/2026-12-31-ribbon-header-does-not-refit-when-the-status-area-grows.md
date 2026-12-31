# Bug report: the Ribbon header does not fit its row again when the status area grows

**Reported:** 31 December 2026, by the knobby.io apps team (`~/Work/knobby/apps`, branch `fix/icon-class-theme-icons`)
**Component:** Ribbon header (`header` option), `components/ribbon/ribbon.ts`, `fitRow` and the row's ResizeObserver
**Seen in:** Diagrams, with a diagram open, at a 1200 px window

## What happens

The More button covers part of the last tab that stays in the row. In Diagrams the row showed Home, View, Insert and half of "Draw", with More drawn on top of the rest of "Draw".

The status area grew after the Ribbon fitted its row. Two things in it change after the page draws:

- The PresenceIndicator adds the people in the diagram once the collaboration connection opens.
- The app shows its metadata (diagram type, version, access) once a diagram opens.

The row's own width does not change, so the ResizeObserver on the row does not fire, and `fitRow` does not run again. The tabs keep the room they had before the status area grew.

Making the window 1 px narrower runs `fitRow`, and the row is then right: Home, View, Insert, then More (Draw, Tools and Frames in its menu), with nothing covered.

## Measured

At 1200 px, with "Billing Data Model" open:

| | Tabs in the row | More |
| :--- | :--- | :--- |
| Before a resize | Home 300–360, View 360–412, Insert 412–472, Draw (half covered) | over Draw |
| After resizing to 1199 px | Home 300–360, View 360–412, Insert 412–472 | 472–540 |

## The fix we ask for

Fit the row again when the size of the status area, or of the header's start, changes, and not only when the row's size changes. For example, observe the status area element (`statusBar`) and the header's start with the same ResizeObserver.

A test could create a Ribbon with a header and a status area, append a wide element to the status area after the first fit, and check that a tab moves into More.

## What the apps do until then

Nothing. The apps add no workaround. A person sees the covered tab until the window size changes.
