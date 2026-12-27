# Search values a person can read: people, items and date terms

**Status**: Part A shipped (#279). Part B's design approved by the owner on 9 December 2026 (section 8).
**Date**: 2026-12-09
**Components**: FacetSearch, ExpressionBuilder. PeoplePicker is used, not changed.
**Answers**: `specs/bugreports/2026-12-09-person-item-and-date-term-values.md` (the apps team's 8 requests and the hidden key)
**Apps specs**: `specs/search/search-usability.spec.md` and `specs/ux/human-terms.spec.md` in knobbyio/apps

---

## 1. Why

Search in the apps asks for a GUID for "Created by". After a pick, the chip and the builder row show the GUID. The apps' API now reads names, emails, `me` and date words, and returns a label and a detail for every id. The bar and the builder need controls that show those.

## 2. Where each request goes

| Request | What | Where |
|---|---|---|
| 1 | `person` and `item` value types | Part B |
| 2 | A `person` value opens PeoplePicker | Part B: the builder (section 5.4). The bar keeps its suggestion list (section 5.2). |
| 3 | An `item` value has a search and a Browse button | Part B (sections 5.1 and 5.3) |
| 4 | A second line, `detail`, on a suggestion | Part A (section 4.1) |
| 5 | The builder's row fits the modal | Shipped in #275 as FormDialog `size: "wide"`. Fixed further only if the apps team reports the row still clips. |
| 6 | `period` and `me` value forms | Part A (section 4.3) |
| 7 | `relativeQueryText` wrote the wrong day | Shipped in #277 (#276) |
| 8 | Date presets beside the date picker | The bar: Part A (section 4.4). The builder: Part B (section 5.4). |
| — | A key the bar draws as a chip but leaves out of the key list | Part A (section 4.2) |

## 3. Principles

- **Never break an existing user.** Every new option is optional. A facet without the new fields works and looks as it does today.
- **The bar is for typing. The builder is for editing.** The bar stays one line of text with a suggestion list. Rich controls go in the builder's value cells.
- **The stored form is the id.** A person or an item is stored and sent as its id. The bar and the builder show its label.
- **No fallback.** When a needed script is not loaded, the component throws at creation and names the script, as TreeGrid does for `gesturerecognizer.js`.
- **The host owns the data.** Labels, details, `me` and the date presets come from the host's callbacks and lists. The components hold no English date terms.

## 4. Part A: the bar and the shared types

Part A is one PR. It has no design choices beyond those here.

### 4.1 A second line on a suggestion (request 4)

`FacetValue`'s object form gains an optional `detail`:

```ts
export type FacetValue = string | { value: string; label: string; detail?: string };
```

- **FacetSearch** shows `detail` under the label in the value dropdown, in smaller, muted text. A screen reader reads it after the label. A labeled value shows its stored value as a hint today. With a `detail`, that hint is left out, because for a person or an item it is an id. A typed filter on `values` matches the detail too.
- **ExpressionBuilder** takes the same shape in `values` and `loadValues`. Its text value input suggests through a `datalist`, which shows one line, so the option's label there is `label — detail`.
- A chip shows the label only. `detail` is for telling two suggestions apart.

### 4.2 A key the bar draws as a chip but does not offer (the hidden key)

`FacetDefinition` and `ExpressionBuilderFacet` gain `hidden?: boolean`.

- **FacetSearch** leaves a hidden key out of the key suggestions. A typed `key:value`, or a filter on it in `setParsed`'s tree, still becomes a chip with the facet's label.
- **ExpressionBuilder** leaves a hidden key out of a new row's key list. A row that already uses the key shows it as its chosen key.

### 4.3 `period` and `me` values (request 6)

`QueryValue` gains two forms, in both components, in the shape the apps' `TreeJson.cs` writes:

```ts
/** A whole day, week, month, quarter or year, counted from the current one. `zone` sits beside it. */
period?: { unit: "day" | "week" | "month" | "quarter" | "year"; offset: number };
/** The person who runs the query. */
me?: true;
```

The bar writes them as the apps' printer (`Formats.Period`, and the rule at `TreeJson.cs` line 231) does, and as null for any form it has no spelling for, so the value stays text:

| Value | Written |
|---|---|
| `period` day, `offset` -2 or less | `today-3d` for -3 |
| `period` day, `offset` -1, 0 or above | null. The API writes those days as the relative `yesterday` and `today`. |
| `period` week, month, quarter or year, `offset` -1, 0 or 1 | `last-week`, `this-month`, `next-quarter` |
| `period` with any other `offset` | null |
| `ref`, a word such as `me` or `my-team` | the bare word |
| `me: true`, the older form of `ref: "me"` | `me` |

`zone` is written after the period with `@`, as for a date.

**A chip's value is its spelling without its zone,** such as `last-week` or `me`, so one label fits it in any
zone. The host gives it a label with `learnLabels`, such as "last week", from the API's terms file. Without a
label, the chip shows the spelling. The text the bar writes, from `getValue()`, keeps the zone.

**The builder** showed a row with a `period` or `me` value as a kept row, with the text it came from, as it showed a
`relative` date. Part B edits them: the date presets (section 5.4) and PeoplePicker's "me" (section 5.5).

### 4.4 Date presets in the bar (request 8, the bar's half)

The bar already offers a date facet's `values` as suggestions. A host passes its presets as labeled values:

```js
{ key: "created_at", label: "Created on", valueType: "date",
  values: [{ value: "today", label: "Today" }, { value: "-7d", label: "Last 7 days" }, { value: "this-month", label: "This month" }] }
```

Part A adds a test for the question that matters: with `syntax: "query"`, a chosen preset must be written as the
bare term, such as `created_at:-7d`, not as the quoted text `"-7d"`, which the API reads as text. The bar
already writes a date facet's value bare, so the test passes on main and guards it. The README documents the presets. The bar has no date picker today, and this design adds none.

## 5. Part B: people and items

Part B is a second PR, after Part A, because it uses `detail`.

### 5.1 The types

`FacetValueType` and `ExpressionBuilderFacet.valueType` gain `"person"` and `"item"`. A value of either is a `resource` id in the tree, as a `relationship` key's value is today.

- **`person`**: `loadValues` searches people by name and email. Each answer's `detail` is the email. A host puts `{ value: "@me", label: "Me" }` first in `values` to offer "me". **A value of `@` and a word on a person key is a reference**, such as `@me`, not an id. The word is lower case letters, digits and hyphens, and starts with a letter, so no email and no id matches it. The tree writes `{ ref: "me" }`, and the query text writes the bare word `me`, because `@` marks a zone in the language. A reference chip's value is `@` and its word, in place of the `me` Part A gave it, so the host's one label fits both. The components read the older `{ me: true }` as `@me`.
- **`item`**: `loadValues` searches items by name and path. Each answer's `detail` is the path. The facet gains `browse?: () => Promise<FacetValue | null>` (section 5.3).

### 5.2 The bar

The bar stays one line of text. For a `person` or an `item` key, the value step is the suggestion list it has today, with:

- the label and the `detail` line from section 4.1;
- for a key with `browse`, usually an `item` key, a last entry, "Browse…". Choosing it calls `browse()`, and the value it returns is written as a pick from the list is.

The chip shows the label. `getValue()` writes the id quoted, or a reference's word bare, such as `me` for `@me`. A quoted `"me"` would be read
by the API as a search for an item named "me".

### 5.3 Browse

`browse()` is the host's. The apps already open ExplorerPicker in a dialog for "Move to", so the host opens it the same way and resolves with the picked item, or null on cancel. The components open nothing themselves. That keeps ExplorerPicker's API base, fetch and ontology options out of FacetSearch and ExpressionBuilder.

### 5.4 The builder: a component in each value cell, chosen by the key's type

Each row's value cell shows a component chosen by its key's `valueType`, driven through the field-component
convention (ADR-134): `create<Name>(containerId, options)` with `value` and `onChange`, and a handle with
`getValue`, `setValue` and `destroy`.

**Each type has a default control:**

| Type | Default control |
|---|---|
| `person` | **PeoplePicker**, size `sm`. `multiple` when the operator is `in`, otherwise one person. `onSearch` calls the facet's `loadValues` and maps each answer to `{ id: value, name: label, email: detail }`. `frequentContacts` is the facet's `values`, so "me" shows before the person types. |
| `item` | The text input it has today, with the `detail` suggestions, and a Browse button beside it when the facet has `browse`. |
| `date` | **DatePicker**, with a term box beside it (#291). The box takes any term the language writes, and lists the facet's `values` as presets when it takes a tap or a click, as the `item` search lists its answers. A pick or a typed term puts it in the row. B2b shipped a native select of the presets, which took no typed term (section 8, item 7). |
| `text`, `number`, `enum`, `boolean` | Unchanged. |

**The builder finds its components through `window`,** as TreeGrid finds `window.createGestureRecognizer`. The
build compiles each component alone and shares nothing between them at build time, so there is no shared module.
DynamicFormSwitcher is not changed.

**A missing script throws.** `createExpressionBuilder` throws when a facet's type needs a component whose
`window.create<Name>` is not a function, and names its script: `peoplepicker.js` for a `person` key and
`datepicker.js` for a `date` key. There is no fallback to a plain input.

**DatePicker is the date default, so a page with a date facet must load `datepicker.js`.** The only page with a
builder is the apps' search page, which does not load it yet. The apps team is asked to load it first
(`2026-12-09-search-page-load-datepicker.md` in knobbyio/apps), and Part B merges after they confirm it is live.

**A host's own control for a type** is a function on the facet, as DynamicFormSwitcher's `mount` is:

```ts
interface ExpressionBuilderFacet
{
    // …
    /** The value cell's control in place of the type's default. The builder calls it once for each row. */
    mount?: (host: HTMLElement, context: ValueCellContext) => ValueCellControl;
}

interface ValueCellContext
{
    /** The row's values. One, or several for `in`. */
    values: QueryValue[];
    /** Whether the operator takes several values. */
    multiple: boolean;
    disabled: boolean;
    /** Call with the new values when the person commits a change. */
    onChange(values: QueryValue[]): void;
}

interface ValueCellControl
{
    destroy(): void;
}
```

The control speaks the tree's values, so it needs no adapter. The builder draws every row again after each edit,
so it calls `mount` on each draw and `destroy` before the next, and a control needs no `setValues`.

**Labels.** A tree from Parse holds ids. Without names, PeoplePicker's chip, the item search and the line's
announcement would show ids, which is the defect this request began with. `learnLabels(key, values)` on the
handle, as FacetSearch has it, gives the builder the names from Parse's answer. One map of known labels also fills
from the facets' `values`, `loadValues` answers, Browse and PeoplePicker's picks. Every row and announcement shows
a value by its label when one is known.

**The item search is the builder's own.** No component in the library searches as a person types and shows a name
while holding an id: EditableComboBox has no async search. So the item cell is an input that shows the item's name,
a list of answers with each one's `detail`, and the Browse button. Only a pick sets the value. It chooses on the
release, as SearchBox and FacetSearch do, and its list is fixed to the window, because the grid scrolls sideways.

**PeoplePicker shows emails.** Its rows showed a person's email only in PersonChip's tooltip, which a finger cannot
read, so two people with one name looked the same. PeoplePicker gains `showEmail`, off by default, and the builder
turns it on. PeoplePicker's single mode hides its input after a pick, so the builder uses its chips for every row,
and a one-person row keeps the last pick.

**Part B2 is two PRs.** B2a holds the person and item cells, labels, `mount` and `showEmail`. It needs nothing new
on the apps' search page, which loads PeoplePicker. B2b holds DatePicker as the date default and the presets, and
merges after the apps' search page loads `datepicker.js`.

**A preset's tree form (decided in B2b).** A preset such as `-7d` is text the bar writes, but the builder emits a
tree, and `{ date: "-7d" }` is not one Print takes. The builder reads the spellings of section 4.3 backwards. The
set is closed: `now`, `today`, `yesterday`, a count such as `-7d` or `+2mo`, a day such as `today-3d`, and `last-`,
`this-` or `next-` with `week`, `month`, `quarter` or `year`. Each becomes the value the apps' API makes of it
(`Formats.Duration` and `TreeBuilder.cs`), such as `{ relative: { anchor: "now", duration: "-P7D" } }`. So the
host gives presets as the bar takes them, `{ value, label }`, and gives no tree. A term is the language's word,
not English, and its label still comes from the host. Unit tests read each term from its tree and write it back.

### 5.5 Values between the controls and the tree

| Control's value | Tree value |
|---|---|
| PeoplePicker: a person with id `@` and a word, such as `@me` | `{ ref: "me" }`. The builder reads `{ me: true }` as `@me`. |
| PeoplePicker: any other person | `{ resource: id }`. Several for `in`. |
| An item, typed or from Browse | `{ resource: id }` |
| DatePicker: a `Date` | `{ date: "YYYY-MM-DD" }`, with the row's original `zone` kept |
| A date preset, or a term the row holds | The `relative` or `period` value the API makes of the term (section 5.4), with the row's original `zone` kept |
| A host's `mount` control | What it passes to `onChange` |

A row keeps the original tree value of each value it did not change, as it does today, so a zone or a form the
builder does not edit is kept.

## 6. Tests

- **Unit, in jsdom:** each spelling in section 4.3, and null for each form with no spelling; `detail` shown and read; a hidden key left out of the key list and still a chip; the value mapping in section 5.5; the throw for a missing PeoplePicker or DatePicker, naming the script; a builder with no `person` and no `date` facet creates without new scripts; a host's `mount` control; a reference such as `@me` written as `me` in the bar and as `{ ref: "me" }` in the builder.
- **Browser, in Playwright:** a person picked in a builder row, by mouse and by tap; "Browse…" calls `browse` and makes a chip; a preset picked, or a term typed, in the term box fills a date row, and the presets are 44 px under a coarse pointer; DatePicker in a date row writes its date; PeoplePicker in a row meets 44 px under a coarse pointer.
- **Each new browser test fails on main's code first.**

## 7. Not in this design

- **A component in the bar.** The bar stays text (section 3).
- **The row fitting every width** (request 5), unless the apps team reports it after using `size: "wide"`. They reported it on 10 December 2026 (`2026-12-10-builder-person-cell-clipped-and-closed-on-click.md`): a person draft row ran past a 960 px dialog. #295 put a draft's note on a line under the value, so the row fits there. A row wider than its dialog still scrolls sideways in the grid.

## 8. The owner's decisions, 9 December 2026

1. **Browse is the host's callback** (section 5.3). The owner might pick the components opening ExplorerPicker for
   one app, but the callback is right for a general library.
2. **DatePicker is the date default** (section 5.4). The apps load `datepicker.js` on the search page first, and
   Part B merges after they confirm.
3. **No shared resolver.** The build shares no code between components, so a shared module would be one more
   script, and DynamicFormSwitcher's pages would break without it. The builder finds its defaults through
   `window`, and a host's own control is a `mount` function on the facet.
4. **`@me` is reserved** on a person key (section 5.1). The owner sees the same pattern in other values the API
   decides at run time, such as today, my team, my manager and my org unit. The apps team is asked how the
   language and the tree should hold them (`2026-12-09-reserved-references-me-today-team.md` in knobbyio/apps).
   Part B ships `@me` alone, and a general form, if they choose one, is added beside it.
   **Their answer** (`2026-12-10-reserved-references-answer.md`): one general form. The text writes a bare word,
   and the tree writes `{ "ref": word }`. Only `me` for now, on person keys; each later word, such as `my-team`,
   comes with its label in the key's `values`. The order: the API reads `ref` and `me: true`; the components read
   and write `ref` for any word and still read `me: true`; then the API writes `ref`.
5. **Labels come from the host** through `learnLabels` and the facet's `values` (section 4.3).
6. **A preset's tree form** (section 5.4, decided in B2b, for the owner to confirm): the builder reads the
   language's terms backwards, so a host's presets stay `{ value, label }`.
7. **A typed term** (#291, 10 December 2026): the owner asked that a person can type a term such as `-7d` in a
   date row. B2b's select offered only the presets, so it became a term box with the presets in a list that opens
   on a tap. A native select opened its menu on any device, and the list keeps that. Text that is neither a day nor
   a term leaves the row a draft, which says it needs a day or a term.
