<!--
SPDX-FileCopyrightText: 2026 Priya Vijai Kalyan <priyavijai.kalyan2007@proton.me>
SPDX-FileCopyrightText: 2026 Outcrop Inc
SPDX-License-Identifier: MIT
-->

<!-- AGENT: Product requirements for StatusBadge's adopt mode, for static pages. -->

<!-- ⚓ COMPONENT: StatusBadge -->
<!-- 📜 PURPOSE: The decisions behind StatusBadge's canonical markup, custom labels and adopt mode. -->
<!-- 🔗 RELATES: [[Pill]], [[Breadcrumb]], [[DocViewer]], specs/breadcrumb.prd.md -->

# StatusBadge: adopt mode

**Date**: 2026-12-26
**Status**: Built
**Component**: StatusBadge, `components/statusbadge/`

## 1. Goal

The www.knobby.io team shows "Shipped" and "Coming soon" on its Platform and Roadmap pages, and asked for them to be in the markup the site's build sends, so they show with scripts blocked, in a reader view and to a search engine. Request: `specs/bugreports/2026-12-23-adopt-mode-for-breadcrumb-badges-and-tables.md`, items 1 to 3, 5 and 6. It follows Breadcrumb's adopt mode (`specs/breadcrumb.prd.md` section 9) and DocViewer's (#380). StatusBadge had no spec, so this one holds only these decisions.

## 2. Decisions

| # | Decision | Choice |
|---|---|---|
| SA1 | Opt in | `adopt: true`, with the container's id as before. `status` becomes optional in the type, and render mode throws without it, so existing callers see no change. |
| SA2 | The contract | The README's "Canonical markup": the `statusbadge` root with its size, status and variant classes, `role="status"` and `aria-label` "Status: " and the label, holding `statusbadge-dot` and `statusbadge-label`. It is the markup the factory renders with `pulse: false`. A unit test compares the two, leaving out the factory's `id` and the root's tag. |
| SA3 | A span | The page writes a `span`, so a badge can sit inside a paragraph or a heading, where a `div` is not allowed. The factory still renders a `div`, its output unchanged. The stylesheet styles the root by class, so both look alike. |
| SA4 | No pulse | The pulse is the `statusbadge-pulse` class on the dot, which the factory adds for operational and in-progress. A static badge leaves it out, so it never moves. Adopting adds it only for `pulse: true`. |
| SA5 | Custom labels | The label is any text, and the status chooses the color. The README maps each of the seven statuses to its color and to labels it fits, such as "Shipped" for operational and "Coming soon" for in-progress. The color repeats the label, never replaces it. The `custom` status writes an inline color, which a strict Content-Security-Policy rejects, so a static page uses the seven. |
| SA6 | Behavior | Adopting reads the status, label and variant from the markup, and adds what the options ask for: `clickable` and `onClick` (the class, `role="button"`, `tabindex="0"`, the click and Enter and Space), `tooltip` and `pulse: true`. `setStatus()`, `setLabel()` and `setPulse()` change the page's badge in place. |
| SA7 | Teardown | `destroy()` removes the listeners and what adopting added, and restores the attributes it changed, leaving the badge as the page sent it. |
| SA8 | Refusal | Adopting throws, naming the markup it needs, when the container holds no `.statusbadge`. |
| SA9 | Over A2UI | `adopt` is host-only. |

Ribbon: no change. A status badge is not a Ribbon control.
