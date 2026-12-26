<!--
SPDX-FileCopyrightText: 2026 Priya Vijai Kalyan <priyavijai.kalyan2007@proton.me>
SPDX-FileCopyrightText: 2026 Outcrop Inc
SPDX-License-Identifier: MIT
-->

<!-- AGENT: Documentation for the PricingTable component — plan cards with a billing switch, CSS-first. -->

<!-- ⚓ COMPONENT: PricingTable -->
<!-- 📜 PURPOSE: Markup contract for plans, prices, the highlighted plan and the monthly and yearly switch. -->
<!-- 🔗 RELATES: [[ComparisonTable]], [[SiteSection]], specs/pricingtable.prd.md -->

# PricingTable

Two to four plan cards on a public page, each with a name, a one-line
description, a price, one action and a list of what it includes. A plan can
show text such as "Contact us" in place of a figure. One plan can be
highlighted, with a label in text. An optional switch shows the monthly or
the yearly prices.

**The CSS is the contract; the JS is a convenience.** The switch is two
native radio buttons, and the stylesheet shows the prices of the one that is
checked, so it works with no script. The optional script adds one thing CSS
cannot: a polite announcement that the prices changed. It renders the same
markup from data, or adopts a static page's markup with `adopt: true`. A unit
test compares each markup block below with the factory's own.

## Assets

| Asset | Path |
|-------|------|
| CSS | `components/pricingtable/pricingtable.css` |
| JS (optional) | `components/pricingtable/pricingtable.js` |
| Types | `components/pricingtable/pricingtable.d.ts` |

## Requirements

- **Bootstrap CSS**, for the `--theme-*` tokens, the page tokens and the buttons.
- Does **not** require Bootstrap JS or Bootstrap Icons.
- No inline script, no inline style and no inline event handler, so it works under a strict Content-Security-Policy.

## Canonical markup

Put a table in a SiteSection, so its edges line up with the header, the hero and the footer. The section's header names the plans.

### Plans with a billing switch

```html
<section class="pricingtable" aria-label="Plans">
  <fieldset class="pricingtable-billing">
    <legend>Billing period</legend>
    <input type="radio" name="plans-billing" id="plans-monthly" value="monthly" checked>
    <label for="plans-monthly">Monthly</label>
    <input type="radio" name="plans-billing" id="plans-yearly" value="yearly">
    <label for="plans-yearly">Yearly</label>
  </fieldset>
  <ul class="pricingtable-plans">
    <li class="pricingtable-plan pricingtable-highlight">
      <h3 class="pricingtable-name">Team</h3>
      <p class="pricingtable-badge">Most popular</p>
      <p class="pricingtable-description">For a team that plans with its agents.</p>
      <p class="pricingtable-price pricingtable-monthly"><span class="pricingtable-amount">$12</span> <span class="pricingtable-period">per user per month</span></p>
      <p class="pricingtable-price pricingtable-yearly"><span class="pricingtable-amount">$120</span> <span class="pricingtable-period">per user per year</span></p>
      <p class="pricingtable-action"><a class="btn btn-primary" href="/signup/">Start</a></p>
      <ul class="pricingtable-includes">
        <li>Every app</li>
        <li>A record of every change</li>
      </ul>
    </li>
    <li class="pricingtable-plan">
      <h3 class="pricingtable-name">Enterprise</h3>
      <p class="pricingtable-description">For an organization with its own controls.</p>
      <p class="pricingtable-price">Contact us</p>
      <p class="pricingtable-action"><a class="btn btn-outline-secondary" href="/contact/">Talk to us</a></p>
    </li>
  </ul>
  <p class="pricingtable-status" aria-live="polite"></p>
</section>
```

- **The switch** is a `fieldset` with a `legend` and two native radio buttons, monthly first and `checked`. The keyboard and screen readers work as they do for any radio group. Give the group a `name` and ids unique on the page.
- **Each plan with two prices** writes both: `pricingtable-monthly` and `pricingtable-yearly`. The stylesheet shows the one the switch picks, and hides the other with `display: none`, so a screen reader reads only the price that shows. A browser without `:has()` shows the monthly prices.
- **A plan with one price,** such as "Contact us", writes it with no period class, and it shows for both.
- **A price is text.** Write the currency and the period in words, such as "per user per month", never as symbols alone.
- **`pricingtable-highlight`** marks the plan a page points to, with a heavier border. Its `pricingtable-badge`, such as "Most popular", names it in text. The badge follows the name in the markup, and the stylesheet lifts it above the name.
- **The actions line up.** From 992 px up, the plans share rows, so their prices and actions sit on one line whatever the length of the descriptions. Below it, the plans stack in the same order.
- **`pricingtable-status`** is the polite live region the optional script writes to. With no script it stays empty.

### Plans with one price each

```html
<section class="pricingtable" aria-label="Plans">
  <ul class="pricingtable-plans">
    <li class="pricingtable-plan">
      <h3 class="pricingtable-name">Free</h3>
      <p class="pricingtable-price"><span class="pricingtable-amount">$0</span> <span class="pricingtable-period">for up to three people</span></p>
      <p class="pricingtable-action"><a class="btn btn-primary" href="/signup/">Start</a></p>
    </li>
  </ul>
</section>
```

- **No switch, no status.** A table with one price for each plan needs neither.

## The announcement

```js
createPricingTable("plans-host", { adopt: true });
```

On a static page, `adopt: true` takes the markup already in the container and announces each switch of the billing period in the polite live region: "Prices are now shown per year." The stylesheet has already swapped the prices. Adopting needs a `.pricingtable-billing` switch and a `.pricingtable-status` in the markup.

## Beside a ComparisonTable

The plans show what each plan includes in brief. For the full comparison, put a ComparisonTable under them, in the same SiteSection or the next one, with one column for each plan in the same order, and `highlight` on the highlighted plan's column.

## From data

```js
createPricingTable("plans-host", {
    label: "Plans",
    billing: true,
    plans: [
        { name: "Team", badge: "Most popular", highlight: true,
          description: "For a team that plans with its agents.",
          price: { amount: "$12", period: "per user per month" },
          yearly: { amount: "$120", period: "per user per year" },
          action: { text: "Start", href: "/signup/", primary: true },
          includes: ["Every app", "A record of every change"] },
        { name: "Enterprise", description: "For an organization with its own controls.",
          price: { text: "Contact us" }, action: { text: "Talk to us", href: "/contact/" } },
    ],
});
```

## Options

| Option | Type | Default | Description |
|--------|------|---------|-------------|
| `label` | `string` | required unless adopting | The region's name. |
| `plans` | `PricingTablePlan[]` | required unless adopting | Up to four. |
| `billing` | `boolean` | `false` | Shows the monthly and yearly switch and the status region. |
| `level` | `2`, `3` or `4` | `3` | The heading level of each plan's name. |
| `idPrefix` | `string` | a generated prefix | The start of the switch's ids and name. |
| `labels` | `PricingTableLabels` | English | `{ billing?, monthly?, yearly?, nowMonthly?, nowYearly? }`. |
| `adopt` | `boolean` | `false` | Adopts the markup in the container and announces each switch. The content options are ignored. |
| `cssClass` | `string` | none | Extra classes on the root. |

A plan is `{ name, description?, price, yearly?, badge?, highlight?, action, includes? }`. A price is `{ amount, period }` or `{ text }`. An action is `{ text, href?, primary? }`. An action with no `href` is a button, as when an agent writes it, and a click on any action sends `action` with `{ plan, text }`.

### What the factory refuses

The factory throws, naming the problem, when:

- `label` is missing or empty, or `plans` is not a list, unless adopting;
- `plans` holds more than four, or more than one is highlighted;
- a plan has no `name`, or no action with its text;
- a price has both an amount and text, or neither, or an amount with no period;
- `level` is not 2, 3 or 4;
- `adopt` finds no `.pricingtable` with a switch and a status region.

## Handle

| Method | Description |
|--------|-------------|
| `getElement()` | The root `<section>`. |
| `on("action", handler)` | A click on a plan's action sends `{ plan, text }`. Returns the unsubscribe. |
| `destroy()` | Removes the table. For adopted markup, removes only the listeners. Idempotent. |

`setData` throws, since the plans are options. `getState` returns `{}`: the billing period is passing view state.

## Accessibility

- A list of plans, each named by its heading. The highlight is a border and a text badge, never color alone.
- The switch is a native radio group with a legend, and the price that is hidden is not read.
- A switch is announced politely when the script is loaded.
- Prices are text, with their currency and period in words.
- All text keeps WCAG 2.2 AA contrast in light and dark modes. Under a coarse pointer, the switch's labels and the actions are 44 px tall.
- The table ships no motion. Usable at 320 px with no horizontal page scroll.
