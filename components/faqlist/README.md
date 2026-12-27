<!--
SPDX-FileCopyrightText: 2026 Priya Vijai Kalyan <priyavijai.kalyan2007@proton.me>
SPDX-FileCopyrightText: 2026 Outcrop Inc
SPDX-License-Identifier: MIT
-->

<!-- AGENT: Documentation for the FAQList component — questions whose answers open in place, on details and summary. -->

<!-- ⚓ COMPONENT: FAQList -->
<!-- 📜 PURPOSE: Markup contract for a list of questions, group headings, and a header beside the list. -->
<!-- 🔗 RELATES: [[SiteSection]], specs/faqlist.prd.md -->

# FAQList

A list of questions whose answers open in place, built on `details` and
`summary`, so it needs no script. Each question is a row with a divider and a
chevron that turns when the row opens. Find in page still reaches a closed
answer.

**The CSS is the contract; the JS is a convenience.** FAQList needs no
script. A static page links the stylesheet and writes the markup below. The
factory renders the same markup from data. A unit test compares each markup
block below with the factory's own.

## Assets

| Asset | Path |
|-------|------|
| CSS | `components/faqlist/faqlist.css` |
| JS (optional) | `components/faqlist/faqlist.js` |
| Types | `components/faqlist/faqlist.d.ts` |

## Requirements

- **Bootstrap CSS**, for the `--theme-*` tokens and the page tokens.
- **SiteSection's stylesheet**, only for a header beside the list.
- Does **not** require Bootstrap JS or Bootstrap Icons.
- No inline script, no inline style and no inline event handler, so it works under a strict Content-Security-Policy.

## Canonical markup

Put a list in a SiteSection, so its edges line up with the header, the hero and the footer.

### A list of questions

```html
<div class="faqlist">
  <details class="faqlist-item">
    <summary class="faqlist-question">Where is my data stored?</summary>
    <div class="faqlist-answer">
      <p>In the region you choose when you create your workspace.</p>
    </div>
  </details>
  <details class="faqlist-item" open>
    <summary class="faqlist-question">Can I export my data?</summary>
    <div class="faqlist-answer">
      <p>Yes, at any time, as JSON.</p>
    </div>
  </details>
</div>
```

- **The whole question row is the target,** with the theme's focus ring. Under a coarse pointer it is at least 44 px tall.
- **Write the question as plain text.** A heading inside `summary` loses its role in some screen readers. To group questions, put a heading before each list, outside it.
- **The answer** holds paragraphs, lists, links and inline code, at a readable measure.
- **`open`** on a `details` shows its answer when the page loads.
- **Find in page works.** A closed answer is hidden only by its `details`, so the browser opens the row that holds a match. Do not hide an answer any other way.
- **The browser's own marker is hidden** in every engine, and the stylesheet draws the chevron. The chevron has no text, so a screen reader hears only the question and whether it is open.

### A header beside the list

```html
<div class="faqlist-split">
  <header class="sitesection-header">
    <h2 class="sitesection-title" id="faq-title">Questions</h2>
    <p class="sitesection-lede">What teams ask before they start.</p>
  </header>
  <div class="faqlist">
    <details class="faqlist-item">
      <summary class="faqlist-question">Where is my data stored?</summary>
      <div class="faqlist-answer">
        <p>In the region you choose when you create your workspace.</p>
      </div>
    </details>
  </div>
</div>
```

- **`faqlist-split`** puts a SiteSection header on the left and the questions on the right, 4 to 8 columns, from 992 px up. Below it, the header sits above the questions.
- **Name the section by the header's heading,** with `aria-labelledby` on the SiteSection that holds the list.

## Bands

A list works on the page surface and on both SiteSection bands. On the emphasis band, the dividers and the focus ring take the band's ink.

## From data

```js
createFAQList("faq-host", {
    header: { title: "Questions", lede: "What teams ask before they start." },
    items: [
        { question: "Where is my data stored?", answer: "In the region you choose when you create your workspace." },
        { question: "Can I export my data?", answer: "Yes, at any time, as JSON.", open: true },
    ],
});
```

## Options

| Option | Type | Default | Description |
|--------|------|---------|-------------|
| `items` | `FAQListItem[]` | required | At least one. An item is `{ question, answer, open? }`. |
| `header` | `FAQListHeader` | none | `{ title, titleId?, level?, eyebrow?, lede? }`. Renders `faqlist-split` with the header on the left. |
| `cssClass` | `string` | none | Extra classes on the root. |

The factory writes each answer as one paragraph of plain text. For lists, links or code in an answer, write the markup.

### What the factory refuses

The factory throws, naming the problem, when:

- `items` is missing or empty, or an item has no `question` or no `answer`;
- a `header` has no `title`, or its `level` is not 2, 3 or 4.

## Handle

| Method | Description |
|--------|-------------|
| `getElement()` | The root: the `faqlist`, or the `faqlist-split` that holds it. |
| `destroy()` | Removes the list from the page. Idempotent. |

## Accessibility

- Each question is a `summary`, which a screen reader announces as a control that opens and closes, with its state.
- The chevron turns with no animation, so the list ships no motion.
- All text keeps WCAG 2.2 AA contrast in light and dark modes. The dividers are borders, so they hold under forced colors.
- Usable at 320 px with no horizontal page scroll.
