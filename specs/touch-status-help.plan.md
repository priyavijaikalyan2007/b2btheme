# Touch, family 3: status, help and feedback

> Executed inline. The owner asked for no subagents.

**Goal:** The status, help and feedback family follows `TOUCH_EXPERIENCE.md`, as `specs/2026-11-18-touch-ux-review.md` sections 4 and 5.3 say. Part of #181. It covers Toast, EmptyState, SkeletonLoader, StatusBadge, Pill, PersonChip, PresenceIndicator, TypeBadge, HoverCard, HelpTooltip, HelpDrawer, GuidedTour, Feedback, ReasoningAccordion, MarketingHero and SiteFooter.

## Decisions

- **The owner, 4 December 2026: HoverCard opens on a tap only when the host asks** (`TOUCH_EXPERIENCE.md` rules 4 and 6, section 8).
  - `attachHoverCard` decides by pointer, not by device. A mouse or pen hover opens the card, and so does keyboard focus. A touch pointer never opens it by default, because its anchors already act on a tap: ActionItems rows, and the graph nodes in the apps.
  - Today `attachHoverCard` does nothing on a device without hover. On a laptop with a touch screen, a tap opens the card only when the browser sends mouse events after it. Both change: a mouse on any device opens the card, and a tap does not.
  - A new `openOnTap` option makes a tap pin the card, for an anchor with no tap action of its own. A second tap on the anchor, a tap outside, `Escape`, a scroll or a resize closes it.
  - `show()` takes an optional `{ pinned: true }`, for hosts that call it themselves. A pinned card opens at once and closes on a tap outside.
  - Focus opens the card only when the anchor shows keyboard focus (`:focus-visible`). A tap that focuses an anchor does not open it.

## Work

1. **HoverCard,** as the decision says, with unit tests:
   - a mouse hover opens the card, and a touch pointer does not;
   - a tap opens a pinned card only with `openOnTap`;
   - a second tap, a tap outside and `Escape` close it;
   - focus from a tap does not open it.
   The HoverCard spec, section 4.7, and the README change to match.
2. **Hover callbacks by pointer.** Pill's and PersonChip's `onHover` and `onHoverOut` listen for `pointerenter` and `pointerleave` and skip a touch pointer. Toast pauses its timer on `pointerenter` for every pointer, so a finger on a toast holds it. Unit tests for each.
3. **HelpDrawer's resize drag** puts back the width on `pointercancel` (section 9, item 5). Its handle declares `touch-action: pan-y` and is 44 px wide under a coarse pointer. The drawer sizes with `100dvh`. A unit test for the cancel.
4. **The section 4 work** for the sixteen:
   - hover styles in `@media (hover: hover)`;
   - 44 px targets under a coarse pointer;
   - `overscroll-behavior: contain` on inner scroll areas, with a region name;
   - `100dvh` for Toast's stack and HelpDrawer;
   - a **Pointer and touch** section in each README.
5. **A browser test** with a touch screen. It measures each component's targets, checks that a tap does not open an attached HoverCard and that `openOnTap` pins it, and checks HelpDrawer's `touch-action`.
6. **Counts and documents:**
   - lower the ratchets;
   - CHANGELOG and one history line;
   - the references.
7. **Verify:** `npm run build`, `npm test`, `npm run test:structure`, then `npm run test:e2e` alone. Then push, open the PR, and wait for CI.
