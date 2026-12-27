<!--
SPDX-FileCopyrightText: 2026 Priya Vijai Kalyan <priyavijai.kalyan2007@proton.me>
SPDX-FileCopyrightText: 2026 Outcrop Inc
SPDX-License-Identifier: MIT
-->

<!-- AGENT: Product requirements for FAQList, questions whose answers open in place, on details and summary. -->

<!-- ⚓ COMPONENT: FAQList -->
<!-- 📜 PURPOSE: The decisions behind FAQList's rows, marker, answers, headings and split layout. -->
<!-- 🔗 RELATES: [[SiteSection]], specs/public-surfaces.prd.md -->

# FAQList

**Date**: 2026-12-24
**Status**: Built
**MASTER_COMPONENT_LIST**: 28.14, in Public Surfaces

## 1. Goal

A list of questions whose answers open in place, built on `details` and `summary`, so it needs no script. The request is `specs/bugreports/2026-12-23-faq-list-for-public-pages.md`, from the www.knobby.io team, for the Support and Compare pages, and later Docs and Security. Bootstrap's accordion needs Bootstrap's script, which the website does not load, and the theme had no styles for `details`.

## 2. The contract

**The CSS is the contract; the JS is a convenience**, as for the other section components. A static page links `faqlist.css` and writes the markup in the README. `createFAQList(container, options)` renders the same markup from data, and a unit test compares each README block with it.

## 3. Decisions

| # | Decision | Choice |
|---|---|---|
| Q1 | Rows | Each `details.faqlist-item` is a row with a bottom divider, and the list has a top one. |
| Q2 | Question | `summary.faqlist-question`, the whole row, at `--theme-item-title` and semibold. It takes `--theme-focus-border` as its focus ring, and is at least 44 px tall under a coarse pointer. |
| Q3 | Marker | The browser's marker is hidden in every engine: `list-style: none`, `::marker` with empty content, and `::-webkit-details-marker` with `display: none`. A chevron drawn from two borders on `::after` turns when the row opens, with no animation. It has no text, so nothing extra reaches a screen reader. |
| Q4 | Answer | `faqlist-answer` holds paragraphs, lists, links and inline code, at 70ch, in the primary text color for reading. |
| Q5 | Find in page | A closed answer is hidden only by its `details`, so the browser opens the row that holds a match. Nothing else hides an answer. |
| Q6 | Headings | The question is plain text in `summary`, since a heading inside `summary` loses its role in some screen readers. Group headings go before each list, outside it. |
| Q7 | Split | `faqlist-split` holds a SiteSection header and the list: one column, and from `lg` (992 px) up, 4 to 8 columns with the header on the left. The header's bottom margin goes in the split, since the gap replaces it. The factory's `header` renders this. |
| Q8 | Emphasis band | Inside `sitesection-emphasis`, the dividers and the focus ring take `--theme-text-on-inverse`. |
| Q9 | Over A2UI | `display`: no events and no value. Which answers are open is passing view state, so there are no `stateKeys`. The factory writes each answer as one paragraph of plain text. |

## 4. Options

| Option | Type | Notes |
|---|---|---|
| `items` | `{ question, answer, open? }[]` | Required, at least one. |
| `header` | `{ title, titleId?, level?, eyebrow?, lede? }` | Q7. |
| `cssClass` | `string` | Added to the root. |

## 5. Testing

- **Unit:** each README markup block equals the factory's markup; the generated title id; the answer is plain text; what the factory refuses; teardown.
- **Browser, `tests/faqlist.spec.ts`:** a click on the question opens the answer and turns the chevron; the keyboard opens it with Enter; the browser's marker is hidden; the split layout puts the header to the left at 1440 px and above at 600 px; nothing scrolls sideways at 320 px.

## 6. Ribbon

No. A list of questions on a public page is page content, not a Ribbon control.

## 7. Accepted limits

- No test drives find in page, since a test cannot open the browser's find bar. Q5 holds because the stylesheet sets no `display`, `visibility` or height on an answer, so only `details` hides it.
