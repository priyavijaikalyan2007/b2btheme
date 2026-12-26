<!--
SPDX-FileCopyrightText: 2026 Priya Vijai Kalyan <priyavijai.kalyan2007@proton.me>
SPDX-FileCopyrightText: 2026 Outcrop Inc
SPDX-License-Identifier: MIT
-->

<!-- AGENT: Product requirements for PricingTable, plan cards with a monthly and yearly switch. -->

<!-- ⚓ COMPONENT: PricingTable -->
<!-- 📜 PURPOSE: The decisions behind PricingTable's plans, prices, highlight, aligned actions and billing switch. -->
<!-- 🔗 RELATES: [[ComparisonTable]], [[SiteSection]], specs/public-surfaces.prd.md -->

# PricingTable

**Date**: 2026-12-25
**Status**: Built
**MASTER_COMPONENT_LIST**: 28.19, in Public Surfaces

## 1. Goal

Two to four plan cards side by side, each with a name, a one-line description, a price, one action and a list of what it includes, with an optional monthly and yearly switch. The request is `specs/bugreports/2026-12-23-pricingtable-for-public-pages.md`, from the www.knobby.io team, for a Pricing page once the owner publishes pricing. Enterprise plans often show "Contact us" in place of a figure.

## 2. The contract

**The CSS is the contract; the JS is a convenience**, as for the other section components. The billing switch works with no script. The optional script renders the same markup from data, or adopts a static page's markup, and adds a polite announcement of each switch. A unit test compares each README block with the factory's markup.

## 3. Decisions

| # | Decision | Choice |
|---|---|---|
| P1 | Plans | A list of plans: one column below `lg`, in the same order, and equal columns from `lg` (992 px) up. The factory refuses more than four. |
| P2 | Plan parts | `pricingtable-name`, `pricingtable-badge`, `pricingtable-description`, `pricingtable-price`, `pricingtable-action` and `pricingtable-includes`, whose items take a check mark as generated content with empty alternative text. The badge follows the name in the DOM and is lifted above it, so the name is read first. |
| P3 | Prices | A price is an amount with its period in words, such as "$12" and "per user per month", or text such as "Contact us". The factory refuses an amount with no period, so the period is never a symbol alone. |
| P4 | Highlight | `pricingtable-highlight` gives the plan a 2 px primary border, and its badge names it in text, so the highlight does not rest on color alone. At most one. |
| P5 | Aligned actions | From `lg` up, the plans are a grid of six rows, and each plan takes the six rows through `grid-template-rows: subgrid`, with each part pinned to its row. So the prices and the actions line up whatever the length of the descriptions, and a plan with no badge leaves its row empty. |
| P6 | Billing switch | The owner chose on 2026-12-24: native radio buttons that work with no script, plus an optional script that announces the change. The switch is a `fieldset` with a `legend` and two radio buttons, monthly first and checked. A plan with two prices writes both, `pricingtable-monthly` and `pricingtable-yearly`, and the stylesheet hides the one the switch does not pick, through `:has()` on the checked radio, with `display: none`, so a screen reader reads only the price that shows. A browser without `:has()` shows the monthly prices. The radios are hidden from sight under their labels, which show the checked state and the focus ring. |
| P7 | Announcement | `pricingtable-status` is a polite live region, visually hidden, present in the markup from the start so a screen reader is listening. The script writes "Prices are now shown per year." or "per month." on each switch. `adopt: true` does this for a static page's markup, and needs the switch and the status region in it. |
| P8 | Emphasis band | Inside `sitesection-emphasis`, the cards and the switch drop their fill, and their borders, the badge, the checks and the checked label take `--theme-text-on-inverse`. |
| P9 | Beside a ComparisonTable | The plans show their inclusions in brief. The full comparison is a ComparisonTable under them, with one column for each plan in the same order and `highlight` on the highlighted plan's column. |
| P10 | Over A2UI | The link rule leaves out `href`, so an agent's action is a button. A click on any action sends `action` with `{ plan, text }`, so the table is at `surface` conformance. The billing period is passing view state, so there are no `stateKeys`. `adopt` is host-only. |
| P11 | Required options | `label` and `plans` are optional in the type, since adopting ignores them, and the factory refuses either missing when it renders. |

## 4. Options

| Option | Type | Notes |
|---|---|---|
| `label` | `string` | Required unless adopting. |
| `plans` | `PricingTablePlan[]` | Required unless adopting. P1. |
| `billing` | `boolean` | P6, P7. |
| `level` | `2 \| 3 \| 4` | Default: 3. |
| `idPrefix` | `string` | The switch's ids and name. Default: a generated prefix. |
| `labels` | `{ billing?, monthly?, yearly?, nowMonthly?, nowYearly? }` | English by default. |
| `adopt` | `boolean` | P7. |
| `cssClass` | `string` | Added to the root. |

## 5. Testing

- **Unit:** each README markup block equals the factory's markup; a unique group name; the announcement on each switch; adopting a static page's markup, and refusing markup with no switch; `action`; what the factory refuses; teardown.
- **Browser, `tests/pricingtable.spec.ts`:** on a page with no script, the arrow keys switch the radio group and the yearly prices replace the monthly ones; a screen reader reads only the price that shows; with the script adopted, the switch is announced; at 1440 px the plans sit in one row with their actions on one line; at 320 px they stack and nothing scrolls sideways.
- **Browser, `tests/a2ui-components/b8-shell.spec.ts`:** an agent's action sends `action`, and an agent's `href` is rejected.

## 6. Ribbon

No. Plans on a public page are page content, not a Ribbon control.
