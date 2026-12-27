# Search values a person can read: people, items and date terms

**Date**: 2026-12-09
**Component**: FacetSearch, ExpressionBuilder, PeoplePicker, ExplorerPicker
**Severity**: High for search usability. One item is a latent defect (request 7).
**Filed by**: Apps team. Our specs: `specs/search/search-usability.spec.md` and `specs/ux/human-terms.spec.md` in knobbyio/apps, approved on 9 December 2026.

---

## Why

Search in the apps is complete, but hard to use. "Created by" asks for a GUID. After a pick, the chip and the builder row show the GUID. A person thinks of "Created by" as a name or an email, and of dates as "last week".

We are changing the API so that it reads names, emails, `me` and date words, and sends a name for every id. The API checks every value, so links, saved searches and AI callers stay safe. But the bar and the builder are where people search, so they need real controls for these values. That part is yours.

## What we ask

1. **Two new value types, `person` and `item`,** in `FacetDefinition.valueType`, for FacetSearch and ExpressionBuilder. Today a person or an item is `text` with suggestions.
2. **A `person` value opens PeoplePicker** in the bar's value step and in a builder row. Its search goes to a host callback, as `loadValues` does today. Our callback calls the API's value list, which searches every person the caller can see by name and email. The host may put one value first, such as "me".
3. **An `item` value opens an item search with a Browse button.** The search uses the same host callback. Browse opens ExplorerPicker on the tree, for a person who knows where an item is but not its name.
4. **A second line on a suggestion.** `FacetSearchValue` gains an optional `detail`, such as an email or a path, shown under the label in smaller text. Two people with one name then look different.
5. **The builder's row fits the modal** at every width the modal allows. Today the row is clipped on the right.
6. **Two new tree value forms,** in `QueryValue` for the bar's chips and the builder's rows:
   - `period: { unit, offset }`, with `zone` beside it as for a date. `unit` is `day`, `week`, `month`, `quarter` or `year`. The language writes it as `last-week`, `this-month`, `next-quarter`, or `today-3d` for a day. `offset` is -1, 0 or 1 for a week, month, quarter or year, and any number of days back for a day. A chip shows the API's label for it, such as "last week".
   - `me: true`, the person who runs the query. A chip shows "me".
7. **A latent defect in `relativeQueryText`.** For the anchor `today` or `yesterday`, it returns the anchor and ignores `duration`. The API never sends a non-zero duration with these anchors today. But if it did, a chip would print `today` for a different day, and the bar would then search for that wrong day. It should return null for any form it does not know, as `queryValueText` does, so the value stays text.
8. **A date facet can show host choices beside its date picker,** such as "Today", "Last 7 days" and "This month". Each choice has a label and the text it inserts, such as `last-week`. The host takes the list from our terms file.

### A chip for a key the list does not offer

The apps now offer 61 filters instead of 144. A person can still type a key the list leaves out, such as `rel.typed_as:…`, and the API reads it. Today the bar draws a chip only for a key in `getFacets`, so such a key stays plain text. We ask for a way to give the bar a key that it draws as a chip but leaves out of the key list, such as a `hidden: true` flag on a facet.

## What stays as it is

- The stored form of a person or an item stays its id. The bar and the builder show names, from the labels the API sends.
- Until requests 1 to 3 ship, our page uses `loadValues` with the new value list. Names and emails then show as suggestions, and chips show labels.
- Until request 6 ships, a `period` or `me` value stays as text in the bar, because `queryValueText` returns null for it. That is safe, and it is why request 7 matters.

## How to check

- In the apps' search page, choose "Created by". A people picker opens. Type part of an email, and the person appears with the email as a second line. Pick them, and the chip shows the name.
- Type `created_at:last-week`. The chip shows "last week", and the builder row shows the same.
- A unit test: `queryValueText({ relative: { anchor: "today", duration: "-P3D" } })` returns null.

🤖 Generated with [Claude Code](https://claude.com/claude-code)
