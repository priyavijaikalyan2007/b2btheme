# FAQ list: questions and answers that open in place, for public pages

**Date**: 2026-12-23
**Component**: A new component, FAQList, in the Public Surfaces group.
**Severity**: A request, item 7 of the [public site sections set](2026-12-23-public-site-sections-overview.md).
**Filed by**: Website team (www.knobby.io)

---

## What we ask

Please style a list of questions whose answers open in place, built on `details` and `summary`, so that it needs no script.

## Where the website uses it

- **Support:** common questions before a visitor opens a request.
- **Compare:** questions such as how Knobby works alongside a tool a team already uses.
- **Docs and Security:** later.

## Why it needs the theme

Bootstrap's accordion needs Bootstrap's script, and the website loads none. The compiled theme has no styles for `details` or `summary`, so the browser's default triangle shows. Nothing matches the theme's type, borders or focus ring.

## What the FAQ list must do

1. Style each `details` as a row with a divider, a question in the item-title size and a disclosure mark added by the stylesheet that turns when open.
2. Keep the whole question row the target, at least 44 pixels high under a coarse pointer, with the theme's focus ring.
3. Style the answer for paragraphs, lists, links and inline code, within a readable measure.
4. Hide the browser's default marker in every engine, including `::-webkit-details-marker`.
5. Keep find-in-page working. Browsers open a closed `details` to show a match, so do not hide answers in any other way.
6. Offer an optional two-column layout from the large breakpoint up: a SiteSection header on the left and the questions on the right.
7. Advise on headings. A heading inside `summary` loses its role in some screen readers. We suggest plain text in `summary`, with group headings outside the list. Please document what you choose.

## Markup we propose

```html
<div class="faqlist">
  <details class="faqlist-item">
    <summary class="faqlist-question">Where is my data stored?</summary>
    <div class="faqlist-answer">
      <p>...</p>
    </div>
  </details>
</div>
```

The class names are suggestions.

## The contract every public request shares

1. **The CSS is the contract.** A static page links the stylesheet, writes the documented markup and loads no script.
2. **Variants are modifier classes.** The site's Content-Security-Policy and validator reject `style` attributes and inline custom properties.
3. **Theme tokens only.** Light and dark modes, WCAG 2.2 AA contrast, a visible boundary under `forced-colors: active`.
4. **Reflow.** Usable at 320 CSS pixels with no horizontal page scroll. 44 pixel touch targets under a coarse pointer.
5. **Structure.** Native `details` and `summary`. The page chooses any heading levels around the list.
6. **Alignment.** Edges line up with every other public component at every width.
7. **No motion and no product content.** The disclosure mark may turn without animation, or with one that respects `prefers-reduced-motion`.
