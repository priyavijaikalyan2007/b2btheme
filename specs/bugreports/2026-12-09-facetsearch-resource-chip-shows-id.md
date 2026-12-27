# A chip for a person or an item shows its id, though the host taught its name

**Date**: 2026-12-09
**Component**: FacetSearch, `syntax: "query"`, `chipsFromNode` and `withLabel`
**Severity**: High. The owner saw `created_by:"2a221431-1…"` in the search bar, where the chip should read the person's name.
**Filed by**: Apps team

---

## What happens

The apps' Parse call writes a person or an item as a `resource` value in the tree, such as `{ "resource": "2a221431-195a-4786-8f8a-d60c1429f2f6" }`. The apps then call `learnLabels("created_by", [{ value: "2a221431-…", label: "Test User" }])`.

`chipsFromNode` builds each chip's value as `v.text ?? literal`. A `resource` value has no `text`, so the chip's value is the literal that `queryValueText` writes, which is the quoted id: `"2a221431-…"`, with its quotes. `withLabel` then looks up that quoted string, and the label is stored under the id without quotes. So the lookup misses, and the chip shows the id.

## What we ask

Use the bare id as a resource chip's value, as `learnLabels` and `getFacets` expect:

```ts
chips.push(this.withLabel({ key: fd.key, operator: op, value: v.text ?? v.resource ?? literal, negated, literal }));
```

Please check the same for any other value form whose literal is quoted.

## How to check

A unit test: parse a tree with `{ "kind": "filter", "key": "created_by", "op": "Equals", "value": { "resource": "u1" } }`, call `learnLabels("created_by", [{ value: "u1", label: "Asha" }])`, and the chip reads "Asha".

In the apps: choose a person for "Created by" in the builder, and Apply. The chip shows the person's name.

🤖 Generated with [Claude Code](https://claude.com/claude-code)
