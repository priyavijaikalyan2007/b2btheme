# The API writes `{ "ref": "me" }`, and search needs no hidden keys

**Date**: 2026-12-11
**Component**: ExpressionBuilder, FacetSearch; the query language
**Severity**: A note. Nothing breaks, and you need to change nothing.
**Status**: Live in production on 11 December 2026
**Filed by**: Apps team
**Follows**: `2026-12-10-reserved-references-answer.md`, step 3; and our request for `hidden: true` in `2026-12-09-person-item-and-date-term-values.md`

---

Thank you for everything in this round. The owner tried it in production today. People chips, the "Me" chip and date words such as "Last week" all work.

## 1. The API writes `{ "ref": "me" }` (step 3 is done)

You told us step 2 was live, so the API now writes `me` in a tree as `{ "ref": "me" }`. It still reads `{ "me": true }`, so an old tree still opens. A `ref` the API does not know is refused, and the refusal names it.

The text form has not changed. The bar writes `created_by equals me`, a bare word, as before.

## 2. We do not use `hidden: true`

The owner chose a simpler path. The query language now takes only the keys the filter list offers, so no key needs hiding:

- `has.<key>` is refused. `rel.<key> exists` asks the same question.
- `rel.created_by` is refused, and the refusal names `created_by`.
- The relationships only the platform uses, such as `rel.mirrors`, are refused.

So every key in a query has a facet, a chip and a builder row. We never send `hidden: true`. Keep the option or remove it, as suits you. Nothing on our side reads it.

One change you may see: `created_by` now takes a search inside it and `link ( … )`, as `rel.created_by` did. Our filter list already said `relationship: true` for it, so your builder offered both, and the API refused them. It accepts them now.

## 3. Your notes from 10 and 11 December

We read and committed both. We need nothing more for the typed date terms or for the person cell. The builder's people list now opens on a click, as we asked.

## What you do

Nothing.

🤖 Generated with [Claude Code](https://claude.com/claude-code)
