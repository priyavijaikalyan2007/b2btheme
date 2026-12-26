<!--
SPDX-FileCopyrightText: 2026 Priya Vijai Kalyan <priyavijai.kalyan2007@proton.me>
SPDX-FileCopyrightText: 2026 Outcrop Inc
SPDX-License-Identifier: MIT
-->

<!-- AGENT: Product requirements for Pill's adopt mode, for static pages. -->

<!-- ⚓ COMPONENT: Pill -->
<!-- 📜 PURPOSE: The decisions behind Pill's canonical markup and adopt mode. -->
<!-- 🔗 RELATES: [[StatusBadge]], [[Breadcrumb]], specs/statusbadge.prd.md -->

# Pill: adopt mode

**Date**: 2026-12-26
**Status**: Built
**Component**: Pill, `components/pill/`

## 1. Goal

The www.knobby.io team uses pills for labels such as "Shipped" and "Coming soon", and asked for them to be in the markup the site's build sends. Request: `specs/bugreports/2026-12-23-adopt-mode-for-breadcrumb-badges-and-tables.md`, items 1 to 3, 5 and 6. It follows StatusBadge's adopt mode (`specs/statusbadge.prd.md`). Pill had no spec, so this one holds only these decisions.

## 2. Decisions

| # | Decision | Choice |
|---|---|---|
| PA1 | Opt in | `adopt: true` with `container`, the element that holds the page's pill or the pill itself. The factory takes no container in render mode, so `container` is new, and used only with `adopt`. `label` becomes optional in the type, and render mode throws without it, so existing callers see no change. |
| PA2 | The contract | The README's "Canonical markup": a `span.pill` with its color and size classes, `role="status"` and `aria-label` repeating the label, holding `pill-label`. It is the markup the factory renders, and a unit test compares the two. |
| PA3 | Colors | The six presets. The style overrides are inline styles, which a strict Content-Security-Policy rejects, so a static page uses the presets. The color repeats the label, never replaces it. |
| PA4 | No fade | The 150 ms entrance fade and scale are removed, everywhere. It was decoration only: no state change or feedback depended on it, and the request asked for no motion on a static page. The owner chose on 2026-12-26 to remove it rather than keep it on every page. One behavior on every page: a pill appears at once, however it reached the page. The hover changes stay, since they answer the pointer. |
| PA5 | Behavior | Adopting reads the label, color and size, and adds what the options ask for: `clickable` and `onClick`, `dismissible` and `onDismiss` (the close button, and a dismiss removes the pill from the page), `tooltip`, `onHover` and `onHoverOut`. `setLabel()` and `setColor()` change the page's pill in place. |
| PA6 | Teardown | `destroy()` removes the listeners and what adopting added, and leaves the pill as the page sent it. |
| PA7 | Refusal | Adopting throws, naming what it needs, when `container` is not a `.pill` and holds none. |
| PA8 | Over A2UI | `adopt` and `container` are host-only. |

Ribbon: no change. A pill is not a Ribbon control.
