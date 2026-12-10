# Search values a person can read: people, items and date terms

**Status**: Draft for the owner's review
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
| `me: true` | `me` |

`zone` is written after the period with `@`, as for a date.

**A chip's value is its spelling without its zone,** such as `last-week` or `me`, so one label fits it in any
zone. The host gives it a label with `learnLabels`, such as "last week", from the API's terms file. Without a
label, the chip shows the spelling. The text the bar writes, from `getValue()`, keeps the zone.

**The builder** shows a row with a `period` or `me` value as a kept row, with the text it came from, as it shows a
`relative` date today. Part B edits them: the date presets (section 5.4) and PeoplePicker's "me" (section 5.5).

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

- **`person`**: `loadValues` searches people by name and email. Each answer's `detail` is the email. A host puts `{ value: "me", label: "Me" }` first in `values` to offer "me". **The value `me` on a person key is the `me: true` form**, not an id.
- **`item`**: `loadValues` searches items by name and path. Each answer's `detail` is the path. The facet gains `browse?: () => Promise<FacetValue | null>` (section 5.3).

### 5.2 The bar

The bar stays one line of text. For a `person` or an `item` key, the value step is the suggestion list it has today, with:

- the label and the `detail` line from section 4.1;
- for an `item` key with `browse`, a last entry, "Browse…". Choosing it calls `browse()`, and the value it returns becomes the chip.

The chip shows the label. `getValue()` writes the id, or `me`.

### 5.3 Browse

`browse()` is the host's. The apps already open ExplorerPicker in a dialog for "Move to", so the host opens it the same way and resolves with the picked item, or null on cancel. The components open nothing themselves. That keeps ExplorerPicker's API base, fetch and ontology options out of FacetSearch and ExpressionBuilder.

### 5.4 The builder: a component in each value cell, chosen by the key's type

Each row's value cell shows a component chosen by its key's `valueType`. The components are found and driven
through the field-component convention (ADR-134): `create<Name>(containerId, options)` with `value` and
`onChange`, and a handle with `getValue`, `setValue` and `destroy`. This is how DynamicFormSwitcher places a
component as a form field.

**Each type has a default control:**

| Type | Default control |
|---|---|
| `person` | **PeoplePicker** (`people-picker`), size `sm`. `multiple` when the operator is `in`, otherwise one person. `onSearch` calls the facet's `loadValues` and maps each answer to `{ id: value, name: label, email: detail }`. `frequentContacts` is the facet's `values`, so "me" shows before the person types. |
| `item` | The text input it has today, with the `detail` suggestions, and a Browse button beside it when the facet has `browse`. |
| `date` | The native date input it has today, with a presets button beside it when the facet has `values`. The button opens a menu of the presets, and a choice puts its value in the row. |
| `text`, `number`, `enum`, `boolean` | Unchanged. |

**A facet can name another component:**

```ts
interface ExpressionBuilderFacet
{
    // …
    /** A field component for this key's values, by its kebab name, such as "date-picker". */
    component?: string;
    /** Options for that component, beside the `value` and `onChange` the builder passes. */
    componentOptions?: Record<string, unknown>;
    /** Between the component's value and the row's tree values. Required with a component outside section 5.5. */
    toValues?: (componentValue: unknown) => QueryValue[];
    fromValues?: (values: QueryValue[]) => unknown;
}
```

- `component: "date-picker"` puts **DatePicker** in a date row, with its presets button beside it. The builder
  has the adapter for DatePicker's `Date` (section 5.5), so this needs no `toValues`.
- Any other ADR-134 component works with `toValues` and `fromValues`. This is how a host uses its own control
  for a type.
- **Why DatePicker is not the date default:** it is a new script. Making it the default would break every page
  that has a date facet and does not load `datepicker.js`. A host turns it on with one line.

**The resolver is shared, not copied.** DynamicFormSwitcher finds a component by its kebab name
(`toPascalCase`, `resolveFactoryName`) and wraps its handle (`wrapHandleAsAdapter`). These move into one shared
module, which both components import and the build inlines into each. Neither then loads the other.

**A missing script throws.** `createExpressionBuilder` throws when a facet's control is a component whose
`window.create<Name>` is not a function, and names its script, as TreeGrid does for `gesturerecognizer.js`. A
builder whose facets name no component and have no `person` key needs no new script, so no existing page
changes.

### 5.5 Values between the controls and the tree

| Control's value | Tree value |
|---|---|
| PeoplePicker: a person with id `me` | `{ me: true }` |
| PeoplePicker: any other person | `{ resource: id }`. Several for `in`. |
| An item, typed or from Browse | `{ resource: id }` |
| DatePicker: a `Date` | `{ date: "YYYY-MM-DD" }`, with the row's original `zone` kept |
| A date preset | Its value, read as the bar reads typed text. The host's Parse call turns it into a `relative` or `period` value. |
| A host's component | What its `toValues` returns |

A row keeps the original tree value of each value it did not change, as it does today, so a zone or a form the
builder does not edit is kept.

## 6. Tests

- **Unit, in jsdom:** each spelling in section 4.3, and null for each form with no spelling; `detail` shown and read; a hidden key left out of the key list and still a chip; the value mapping in section 5.5; the throw for a missing PeoplePicker or a missing named component; a builder with no `person` facet and no `component` creates without new scripts; a host component with `toValues` and `fromValues`; DynamicFormSwitcher's tests pass unchanged on the shared resolver.
- **Browser, in Playwright:** a person picked in a builder row, by mouse and by tap; "Browse…" calls `browse` and makes a chip; the presets menu fills a date row; `component: "date-picker"` puts DatePicker in a date row and writes its date; PeoplePicker in a row meets 44 px under a coarse pointer.
- **Each new browser test fails on main's code first.**

## 7. Not in this design

- **A component in the bar.** The bar stays text (section 3).
- **The row fitting every width** (request 5), unless the apps team reports it after using `size: "wide"`.

## 8. Questions for the owner

Where this differs from what you approved on 9 December, it says so.

1. **Browse is the host's callback** (section 5.3). I had said an item gets "ExplorerPicker, or an item search with
   Browse". This makes it the item search, and the host opens ExplorerPicker on Browse. The components then need
   none of ExplorerPicker's API, fetch and ontology options. Agreed?
2. **DatePicker is opt-in** with `component: "date-picker"`, not the date default (section 5.4). I had said `date`
   gets DatePicker. As the default it would break every existing page with a date facet. Agreed?
3. **Where the shared resolver lives** (section 5.4). I propose `components/fieldcomponent/fieldcomponent.ts`,
   listed in the fleet test's `NOT_MOUNTABLE` with its reason, as `logutility` and `gesturerecognizer` are. It is
   a service, not a component the canvas mounts. Or do you prefer another place?
4. **The value `me` on a person key is the `me: true` form** (section 5.1). An id is never `me`, but this makes it
   a reserved value. Agreed?
5. **Period and `me` labels come from the host** through `learnLabels` (section 4.3), and the chip shows the
   spelling without one. Or should the components carry English labels, such as "last week"?
