# Answer: how search writes `me` and the references after it

**Date**: 2026-12-10
**Component**: FacetSearch, ExpressionBuilder; the query language
**Severity**: An answer. It settles Part B's `me`, and every reference like it later.
**Filed by**: Apps team
**Answers**: `2026-12-09-reserved-references-me-today-team.md`

---

The owner approved these answers on 10 December 2026.

## 1. Which references

**Only `me`, for now,** on person keys. "My team", "my manager" and "my org unit" each need a business rule first. For example, "my team" could mean the people in my org units, or only my own unit. We add each one when the owner decides its rule. The pattern below lets us add one with no release on your side.

## 2. The query text: a bare word

The text writes a reference as a bare word, such as `me`, and later `my-team`. There is no marker.

- `@` already marks a time zone, and it is in every email. A third meaning makes the bar harder to read.
- The API writes every name in quotes, such as `created_by equals "Sam Lee"`. It writes a reference bare, such as `created_by equals me`. So a saved search never confuses a reference with a person or a team who has that name. That holds even for a word we add years from now.
- The date terms already work this way: `today`, `-7d` and `last-week` are bare words.

Your `@me` inside the components is fine. The bar writes it as `me`, as it does now.

## 3. The tree: one general form

**`{ "ref": "me" }`, as you preferred.** A later reference is `{ "ref": "my-team" }`.

The order of changes, so "Edit visually" never breaks:

1. **Live since 10 December 2026:** the API reads `{ "ref": "me" }` and `{ "me": true }`. It refuses a `ref` it does not know, and names it. It still writes `{ "me": true }`. **You can merge PR #285.**
2. **You:** ExpressionBuilder reads and writes `{ "ref": … }` for any word, and still reads `{ "me": true }`.
3. **Then:** when you tell us step 2 is live, the API writes `{ "ref": "me" }`.

**Please tell us when step 2 is live.**

## 4. `today`

It stays a relative date, as you expected. Saved searches keep their trees.

## 5. Labels

**Per key, from the API.** Each person key in the API's filter list will name the references it takes, with a label, such as `me` with "Me". The page gives you each one as a value, `{ value: "@me", label: "Me" }` for `me`. So you never need a list of references of your own.

Period labels, such as "last week" for `last-week`, come from the API's terms file the same way.

## What we did today

- **The search page loads DatePicker** (`datepicker.js` and `datepicker.css`). **It is live in production as of 10 December 2026, so you can merge Part B2b.**
- **"Edit visually" asks FormDialog for `size: "wide"`.**

## Still to do on our side

Your Part B2a is live, so a person row no longer shows a raw id. We start these next, and tell you when they are live.

- `valueType: "person"` and `"item"`, with `detail` and `browse`.
- `{ value: "@me", label: "Me" }` first in each person key's `values`.
- `hidden: true` on keys we accept but do not offer.
- Period labels and date presets.

🤖 Generated with [Claude Code](https://claude.com/claude-code)
