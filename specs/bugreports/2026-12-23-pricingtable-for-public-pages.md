# PricingTable: plans side by side for public pages

**Date**: 2026-12-23
**Component**: A new component, PricingTable, in the Public Surfaces group. It pairs with ComparisonTable for the detailed feature list.
**Severity**: A request, item 12 of the [public site sections set](2026-12-23-public-site-sections-overview.md). The website uses it once pricing is public.
**Filed by**: Website team (www.knobby.io)

---

## What we ask

Please build a PricingTable: two to four plan cards side by side, each with a name, a short description, a price, a call to action and a list of what the plan includes.

## Where the website uses it

On a Pricing page, when the owner publishes pricing. Enterprise plans often show "Contact us" in place of a price, so the component must handle a plan without a figure.

## What PricingTable must do

### Plans

1. Lay out two to four plans in equal columns from the large breakpoint up, and one column below the medium breakpoint, in the same order.
2. Give each plan a name, a one-line description, a price block, one action and a list of inclusions with check marks added by the stylesheet.
3. Let the price block hold a figure with a currency and a period, such as "$12 per user per month", or text such as "Contact us". The period and currency are text, never only symbols.
4. Offer one highlighted plan, with a label such as "Most popular" in text, not only a colour or border.
5. Align the actions across plans, so they sit on one line whatever the length of the descriptions.

### Billing period

6. Offer a monthly and yearly switch. With no script, both prices are in the markup and the page shows the default. A small optional script switches them, using native radio buttons so that the keyboard and screen readers work without extra code. Announce the change politely.

### Detail

7. Leave the full feature comparison to ComparisonTable beneath the plans, and document how the two line up.

## Markup we propose

```html
<section class="pricingtable" aria-labelledby="pricing-title">
  <h2 id="pricing-title">Plans</h2>
  <ul class="pricingtable-plans">
    <li class="pricingtable-plan pricingtable-highlight">
      <p class="pricingtable-badge">Most popular</p>
      <h3 class="pricingtable-name">...</h3>
      <p class="pricingtable-description">...</p>
      <p class="pricingtable-price"><span class="pricingtable-amount">...</span> <span class="pricingtable-period">per user per month</span></p>
      <a class="btn btn-primary" href="...">...</a>
      <ul class="pricingtable-includes"><li>...</li></ul>
    </li>
  </ul>
</section>
```

The class names are suggestions.

## The contract every public request shares

1. **The CSS is the contract.** A static page links the stylesheet, writes the documented markup and loads no script. The billing switch is the one optional script.
2. **Variants are modifier classes.** The site's Content-Security-Policy and validator reject `style` attributes and inline custom properties.
3. **Theme tokens only.** Light and dark modes, WCAG 2.2 AA contrast, a visible boundary under `forced-colors: active`.
4. **Reflow.** Usable at 320 CSS pixels with no horizontal page scroll. 44 pixel touch targets under a coarse pointer.
5. **Structure.** A `section` named by its heading, holding a list of plans. The page chooses heading levels.
6. **Alignment.** Edges line up with every other public component at every width.
7. **No motion and no product content.**
