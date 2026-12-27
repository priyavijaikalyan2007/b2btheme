# FormDialog throws on a keydown that has no key, and the builder's inputs offer browser autofill

**Date**: 2026-12-10
**Component**: FormDialog (`onKeydown`), ExpressionBuilder (value inputs)
**Severity**: Medium. The owner hit both in one test of the apps' search builder.
**Filed by**: Apps team

---

## What we see

The owner opened the search page's "Edit visually" dialog and typed an email into a "Created by" row. The browser offered an email it remembered, and the owner picked it. The console showed:

```
formdialog.js:2 Uncaught TypeError: Cannot read properties of undefined (reading 'length')
onKeydown @ formdialog.js:2
boundOnKeydown @ formdialog.js:2
```

## Why

`onKeydown` starts with:

```ts
logTrace("keydown handler:", { key: e.key.length > 1 ? e.key : "(char)", ctrl: e.ctrlKey });
```

Chrome sends a `keydown` event with no `key` when a person picks a browser autofill entry. So `e.key` is `undefined`, and the handler throws before it reaches Escape, Tab or Enter. Any page that hosts a FormDialog with a text input can hit this.

The builder's value inputs are `type="text"` with no `autocomplete` attribute. So the browser offers values it saved from other forms, such as emails, on top of the builder's own suggestions.

## What we ask

1. **FormDialog:** treat a keydown with no `key` as no key, such as `const key = e.key ?? ""`, before any use of it.
2. **ExpressionBuilder:** set `autocomplete="off"` on its value inputs, and on the "Words to search for" input. The builder's own suggestion list is the only one a person should see there.

## How to check

- A unit test: dispatch `new Event("keydown")` (no `key`) on an open FormDialog. Nothing throws, and the dialog stays open.
- In the apps: open "Edit visually", focus a "Created by" value. The browser offers no saved entries.

🤖 Generated with [Claude Code](https://claude.com/claude-code)
