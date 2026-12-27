<!-- AGENT: Spec for Readout and ReadoutList, MASTER_COMPONENT_LIST.md 31.2.7. Read before changing components/readout/ or components/readoutlist/. -->

# Readout and ReadoutList: live values with their quality

**Date**: 2026-12-16
**Status**: design, building
**Source**: `MASTER_COMPONENT_LIST.md` 31.2.7, accepted by the owner on 15 December 2026.

## 1. Summary

A Readout is a compact display of one live value: its label, its unit, its source, and optionally a target and a suggested value. A ReadoutList stacks readouts as rows, with their columns lined up. Both are denser than a MetricCard (10.2), for a panel with many values, such as a device's sensors or a service's health.

The main idea is **data quality**. A value can be marked stale, estimated or invalid. It then looks different, and says so in words, on screen and to a screen reader. A value can also be in an alert state, which the host decides from its own thresholds.

MetricCard is for a headline number with a trend. Gauge is for a value on a scale. PropertyInspector is for values the person edits. No existing component changes.

## 2. Decisions

| # | Decision |
|---|---|
| D1 | Two components in two folders, as the library has one factory per folder. `createReadout(containerId, options)` shows one value. `createReadoutList(containerId, options)` shows a list, and builds each row with `createReadout`. So Readout is a declared dependency of ReadoutList, and the rows look and behave the same as a single readout. |
| D2 | A reading is `{ value, unit, source, target, suggested, quality, alert }`. Only `label` is required. The value is a number, a string or `null`. A number is formatted with `Intl.NumberFormat`, with `decimals` and `locale`. `null` shows a dash, read as "No value". |
| D3 | `quality` is `"good"`, the default, `"stale"`, `"estimated"` or `"invalid"`. Each one other than good changes the look and adds a word. Stale is dimmed, with a clock icon and "Stale". Estimated has a tilde before the value and "Estimated". Invalid is struck through, with "Invalid". The word is visible text, not color alone. |
| D4 | `alert` is `"none"`, the default, `"warning"` or `"critical"`. The host decides it from its own thresholds, so Readout holds no threshold rules. An alert adds a colored edge, an icon, and the word "Warning" or "Critical". |
| D5 | A change into `warning` or `critical` is announced through a polite live region. A change of value is not announced, because a live value can change every second, and a screen reader would read nothing else. In a ReadoutList, the list announces for all its rows, as "CPU: Critical", so there is one live region, not one per row. |
| D6 | `layout: "vertical"`, the default for a single readout, puts the label above a large value, with the target and source below. `layout: "horizontal"` puts them in one row. Every row of a ReadoutList is horizontal. |
| D7 | In a ReadoutList, the label, value, unit, target, source and status columns line up across rows, through CSS subgrid. A column that no row uses takes no space. |
| D8 | `update(partial)` changes any part of a reading without a rebuild. `getReading()` returns it. There is no `getValue` or `setValue`, because a readout is not a form field. |
| D9 | The words come from `labels`: `target`, `suggested`, `stale`, `estimated`, `invalid`, `warning`, `critical` and `noValue`, so a host can translate them. |
| D10 | In the agent catalog, both are `display` components. A changed prop builds them again, which is cheap, since they hold no state and take no focus. |
| D11 | ReadoutList's `items` each carry an `id`. `update(id, partial)` changes one row. `setItems(items)` replaces the rows. An unknown id throws. |

## 3. API

```ts
export type ReadoutQuality = "good" | "stale" | "estimated" | "invalid";
export type ReadoutAlert = "none" | "warning" | "critical";

export interface ReadoutReading
{
    value?: number | string | null;
    unit?: string;
    source?: string;
    target?: number | string;
    suggested?: number | string;
    quality?: ReadoutQuality;
    alert?: ReadoutAlert;
}

export interface ReadoutOptions extends ReadoutReading
{
    label: string;
    layout?: "vertical" | "horizontal";
    decimals?: number;
    locale?: string;
    labels?: ReadoutLabels;
    cssClass?: string;
}

export interface ReadoutHandle
{
    update(partial: ReadoutReading): void;
    getReading(): ReadoutReading;
    getElement(): HTMLElement;
    destroy(): void;
}

export interface ReadoutListItem extends ReadoutReading
{
    id: string;
    label: string;
}

export interface ReadoutListOptions
{
    /** The list's name for a screen reader, such as "Sensors". */
    label: string;
    items: ReadoutListItem[];
    decimals?: number;
    locale?: string;
    labels?: ReadoutLabels;
    cssClass?: string;
}

export interface ReadoutListHandle
{
    update(id: string, partial: ReadoutReading): void;
    setItems(items: ReadoutListItem[]): void;
    getElement(): HTMLElement;
    destroy(): void;
}
```

`createReadout` throws when the container is missing, when `label` is empty, or when `quality`, `alert`, `layout` or `decimals` is not a valid value. `createReadoutList` throws when the container is missing, when `label` is empty, when two items share an id, or when Readout is not loaded.

## 4. Behaviour

**Structure.** A Readout is a `role="group"` named by its label. A ReadoutList is a `role="list"` named by its label, and each row is a `role="listitem"` that holds a Readout.

**Safety.** No `innerHTML` with caller strings. Text is set as text.

**Observability.** It logs each alert change at debug level and each update at trace level.

**Motion.** No animation, so nothing changes under `prefers-reduced-motion`.

## 5. Agent catalog (A2UI and MCP Apps)

Both declare `display` conformance with no events. Readout's `useWhen` is "one live value with its unit and source, and whether it is stale, estimated or invalid". ReadoutList's is "a panel of live values, such as a device's sensors or a service's health". Each `avoidWhen` points to MetricCard for a headline number with a trend, and Gauge for a value on a scale. ReadoutList declares Readout as a dependency, so the adapter loads it.

## 6. Ribbon

No Ribbon version is needed. A Ribbon holds commands and settings, not live values.

## 7. Deliverables

- `components/readout/` and `components/readoutlist/`: the `.ts`, `.scss`, `.manifest.ts`, unit tests and `README.md` of each, and a `.conformance.ts` where the gate needs one.
- Unit tests:
  - the option checks;
  - the value formats, and `null`;
  - each quality and each alert, in words;
  - the announcements, and no announcement for a value;
  - `update` and `getReading`;
  - the list's rows, `update` by id and `setItems`;
  - one live region for a list;
  - an idempotent `destroy`.
- One demo page for both, registered in `demo/index.html`. It shows single readouts in both layouts, a list of sensors that update live, each quality and each alert, and the dark theme.
- Playwright tests: the list's columns line up, each quality is read in words, and an alert is announced. It also needs the catalog render for both.
- Layout Studio stencils, DiagramEngine embed entries and Component Studio entries for both.
- The records, as for ChoiceCards.

## 8. Not in scope

- Thresholds inside the component. The host decides the alert.
- A sparkline or a trend. That is MetricCard.
- Editing a value. That is PropertyInspector.
