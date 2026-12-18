<!-- AGENT: Spec for Gantt, MASTER_COMPONENT_LIST.md 22.2.1. Read before changing components/gantt/. -->

# Gantt: bars on a shared time axis

**Date**: 2026-12-17
**Status**: design, building
**Source**: `MASTER_COMPONENT_LIST.md` 22.2.1. On 17 December 2026 the owner chose to build it before 31.5.1 On-Call Schedule, which takes its time axis from Gantt. The touch rules are TOUCH_EXPERIENCE.md section 6.5, and the keys are KEYBOARD.md section 6.

## 1. Summary

A chart of bars on a horizontal time axis. The left column holds the row labels, in a tree of groups that expand and collapse. Each row holds one bar or many. A bar shows its progress, a bar with no length is a milestone, and arrows link one bar to another. A group row shows a summary bar over everything beneath it. A line marks today.

In `edit` mode a person can move a bar, change its start or end, link two bars, and drag across an empty part of a row to choose a time range. In each case the host decides. Gantt shows the result only when the host calls `updateBar`, or replaces the bars.

A project plan gives each task its own row with one bar. On-Call Schedule (31.5.1) gives each layer one row of many shifts. Some decisions below exist for On-Call Schedule, and they say so. No existing component changes.

## 2. Decisions

| # | Decision |
|---|---|
| G1 | `createGantt(containerId, options)` returns a handle. Rows and bars are separate lists, so a row can hold many bars. |
| G2 | A row is `{ id, label, parentId, collapsed }`. Rows show in the order given, each under its parent. A row with child rows is a group. It has an expand control and a summary bar from the earliest start to the latest end of the bars beneath it. A group row holds no bars of its own, so a bar on a group row throws. One rule decides a summary, with no exceptions. |
| G3 | A bar is `{ id, row, start, end, label, progress, tone, draggable }`. `start` and `end` are `Date` values. A bar whose end equals its start is a milestone, shown as a diamond. `progress`, from 0 to 1, fills the bar from its start. `tone` is `danger`, `warning`, `info`, `success` or `neutral`. |
| G4 | The label sits inside the bar when it fits, and after the bar when it does not. `renderBar(bar, element)` lets the host fill a bar with its own content instead. On-Call Schedule needs this to show a PersonChip in each shift. The host's content must not take focus, since the bar is the focus stop. |
| G5 | A hover card per bar, through HoverCard. By default it gives the label, the start, the end, the time zone and the progress. `describeBar(bar)` returns the host's own card instead. On-Call Schedule needs this to show the schedule's own zone. The card opens on hover and on keyboard focus, so a hover is never the only way to see it. |
| G6 | `links` are `{ id, from, to, type }` between bars. `type` is `finishToStart`, the default, or `startToStart`. Each is an elbow arrow in one SVG layer. A link to a bar in a collapsed group ends at the group's summary bar. |
| G7 | The axis runs from `start` to `end`. Without them it runs from the start of the scale unit that holds the earliest bar to the end of the unit that holds the latest, with one more unit on each side. With no bars it is the unit that holds today, with one more on each side. `end` before or at `start` throws. |
| G8 | `scale` is `hour`, `day`, `week`, `month` or `quarter`, `day` by default. Each has a column width and a header in two tiers: day over hour, month over day, month over week, year over month, and year over quarter. The weeks start on `weekStart`, Monday by default. The axis scrolls sideways when it is wider than the chart. |
| G9 | `fit: true` stretches the whole axis to the chart's width, with no sideways scroll, and redraws when the width changes. On-Call Schedule needs this for a day, a week or a month that fills its panel. With `fit`, the host owns the span: the zoom buttons, their keys, the pinch and the range zoom are off, and the host moves the span with `setRange`. |
| G10 | `timezone` is an IANA zone, the viewer's own by default. The header, the day lines, the snap and the hover card all use it. An unknown zone throws. On-Call Schedule shows the viewer's zone this way. |
| G11 | Zoom steps through the scales and keeps the time under the pointer, or the middle of the chart, in place. The toolbar has Zoom out, Zoom in, Reset zoom and Today. The keys are `-`, `+`, `0` and `T`, as KEYBOARD.md section 6 says. `Ctrl` + wheel, a trackpad pinch, and the Safari gesture events zoom too. Reset zoom returns to the host's `scale`. Today is off when today is outside the axis. |
| G12 | `interactionMode` is `view`, the default, `comment` or `edit`, as TOUCH_EXPERIENCE.md section 3 says. Gantt has no comments, so `comment` is the same as `view`. Only `edit` lets a person change a bar, link bars or choose a range. A bar with `draggable: false` never moves, which On-Call Schedule uses for its layer shifts. |
| G13 | The pointer, as TOUCH_EXPERIENCE.md section 6.5 says. A one-finger drag on the background pans. Two fingers pan, and a pinch zooms. The wheel scrolls. In `edit` mode a one-finger drag or a primary drag on a bar moves it, and a drag on either end of a bar changes that end. A primary drag on the background chooses a range. All of it goes through GestureRecognizer. |
| G14 | In `edit` mode a chosen range calls `onRangeSelect({ row, start, end })` and sends the `rangeSelect` event. On-Call Schedule creates an override this way. In `view` and `comment` mode the chart zooms to the range instead: it takes the finest scale that shows the whole range, and scrolls the range's start to the left edge. With `fit`, there is no zoom, so in those modes a range does nothing. A range lies on one row, not on a group row, and snaps as a move does. Neither rule depends on whether the host set a callback, since an agent sets none and hears the event. |
| G15 | Moves snap to `snap` minutes, from 1 to 1440, counted from local midnight in `timezone`. The default is one day, and 15 minutes on the hour scale. A snap of a day falls on local midnight, so a day is still a day across a change of clocks. |
| G16 | The host decides each change, as ControlLock and IncidentHeader do. A move or a new end calls `onChange({ bar, start, end })` and sends the `change` event. While the callback runs the bar shows the new place. A returned promise keeps it there, with `aria-busy`, until it settles. A rejection logs a warning. After that the bar shows what Gantt holds. The host accepts a change by calling `updateBar` before it returns or before its promise settles. |
| G17 | After a pointer move or a new end that the host accepted, a toast says so, with Undo, as TOUCH_EXPERIENCE.md section 6.5 says. Undo calls `onChange` with the old start and end, and the host decides again. |
| G18 | In `edit` mode each bar has a small link handle at either end. A drag from a handle to another bar asks for a link: from the end it is `finishToStart`, and from the start `startToStart`. It calls `onLink({ from, to, type })` and sends the `link` event. The host adds the link with `setLinks`. `linkable: false` leaves out the handles and the `L` key, so a person cannot ask for a link. On-Call Schedule needs this, since it uses edit mode for its overrides and its shifts have no links. The links the host passes still show. |
| G19 | A tap or a click on a bar selects it, calls `onSelect(bar)` and sends the `select` event. A double tap, a double click or `Enter` opens it, calls `onOpen(bar)` and sends the `open` event. The host's form is the alternative to every drag that TOUCH_EXPERIENCE.md rule 4 asks for, since it can set any start, end or link. |
| G20 | The keyboard. The chart is one tab stop with a roving focus over the row labels and the bars. `↑` and `↓` go to the row above or below, to the bar nearest in time. `←` and `→` go between the bars of a row, and between the label and its first bar. On a group label, `→` expands it and `←` collapses it. `Home` and `End` go to the first and the last bar of a row. In `edit` mode, `Alt` + `←` or `→` moves a bar by one snap, and `Alt` + `Shift` + `←` or `→` moves its end by one snap. `L` starts a link from the focused bar, `Enter` on another bar ends it, and `Escape` stops it. |
| G21 | The structure is a `treegrid`. Each row has a label cell and a cell for its bars. A group row has `aria-expanded`, each row has `aria-level`, and each bar is a focusable element named by its label, its start and its end. A change, a link, and a range are announced through one polite live region. |
| G22 | A line marks the current time, and moves once a minute. |
| G23 | In the agent catalog it is a `surface`. It emits `select`, `open`, `change`, `rangeSelect` and `link`. It accepts `rows`, `bars` and `links`. Its state is the selected bar, the scale and the collapsed rows. The callbacks, `renderBar`, `describeBar` and `cssClass` are host-only. It depends on GestureRecognizer, HoverCard and Toast. |
| G24 | The words come from `labels`, and the dates are formatted in `locale`. |

## 3. API

```ts
export type GanttScale = "hour" | "day" | "week" | "month" | "quarter";
export type GanttTone = "danger" | "warning" | "info" | "success" | "neutral";
export type GanttLinkType = "finishToStart" | "startToStart";
export type GanttInteractionMode = "view" | "comment" | "edit";

export interface GanttRow
{
    id: string;
    label: string;
    parentId?: string;
    collapsed?: boolean;
}

export interface GanttBar
{
    id: string;
    row: string;
    start: Date;
    end: Date;
    label?: string;
    progress?: number;
    tone?: GanttTone;
    draggable?: boolean;
}

export interface GanttLink
{
    id: string;
    from: string;
    to: string;
    type?: GanttLinkType;
}

export interface GanttOptions
{
    label?: string;
    rows: GanttRow[];
    bars?: GanttBar[];
    links?: GanttLink[];
    start?: Date;
    end?: Date;
    scale?: GanttScale;
    fit?: boolean;
    timezone?: string;
    weekStart?: number;
    snap?: number;
    labelWidth?: number;
    interactionMode?: GanttInteractionMode;
    locale?: string;
    labels?: GanttLabels;
    cssClass?: string;
    renderBar?: (bar: GanttBar, element: HTMLElement) => void;
    describeBar?: (bar: GanttBar) => HoverCardInput;
    onSelect?: (bar: GanttBar) => void;
    onOpen?: (bar: GanttBar) => void;
    onChange?: (change: { bar: string; start: Date; end: Date }) => void | Promise<unknown>;
    onLink?: (link: { from: string; to: string; type: GanttLinkType }) => void;
    onRangeSelect?: (range: { row: string; start: Date; end: Date }) => void;
}

export interface GanttHandle
{
    setRows(rows: GanttRow[]): void;
    setBars(bars: GanttBar[]): void;
    setLinks(links: GanttLink[]): void;
    updateBar(id: string, partial: Partial<Omit<GanttBar, "id">>): void;
    setRange(start: Date, end: Date): void;
    setScale(scale: GanttScale): void;
    getScale(): GanttScale;
    toggleRow(id: string, expanded?: boolean): void;
    selectBar(id: string | null): void;
    getSelectedBar(): GanttBar | null;
    scrollToDate(date: Date): void;
    getElement(): HTMLElement;
    destroy(): void;
    setData(slot: string, value: unknown): void;
    on(channel: string, handler: (payload: unknown) => void): () => void;
    getState(): Record<string, unknown>;
    setState(state: Record<string, unknown>): void;
}
```

`createGantt` throws when:

- the container is missing;
- two rows, two bars or two links share an id;
- a `parentId` names no row, or the parents form a loop;
- a bar's `row` names no row, or names a group row;
- a date is not a valid `Date`, or a bar ends before it starts;
- `progress` is outside 0 to 1;
- a link names no bar, or links a bar to itself;
- `end` is not after `start`;
- `scale`, `interactionMode` or a link `type` is not known;
- `timezone` is not a zone the browser knows;
- `weekStart` is not 0 to 6;
- `snap` is not 1 to 1440 minutes, or `labelWidth` is not a positive number;
- GestureRecognizer, HoverCard or Toast is not loaded.

`setRows`, `setBars`, `setLinks` and `updateBar` check what they are given in the same way, and an unknown id throws.

## 4. Behaviour

**Layout.** One element scrolls in both directions. The header stays at the top, and the label column stays at the left, both with `position: sticky`, so the labels and the bars never drift apart. The label column is `labelWidth` pixels wide, 200 by default.

**Safety.** No `innerHTML`. Text is set as text. The host's `renderBar` content is the host's.

**Observability.** Gantt logs a change, a link, a range and a zoom at debug level, and each redraw at trace level.

**Motion.** Today scrolls smoothly, and at once under `prefers-reduced-motion`. A zoom is instant, so the time under the pointer stays put.

**Size.** Gantt redraws the visible rows and bars on each change. A few hundred rows and a few thousand bars are in scope. More than that needs virtual rows, which are not in this version.

## 5. Agent catalog (A2UI and MCP Apps)

`useWhen` is "a plan or a rota on a time axis: tasks or shifts as bars in rows, with groups, progress, milestones and links". `avoidWhen` points to Timeline for dated events, and to SpineMap for a roadmap of hubs and branches. The dates are ISO strings in the catalog, which the adapter turns into `Date` values.

## 6. Ribbon

No Ribbon version. Gantt's commands are its own toolbar's zoom and Today. A host with a Ribbon can call `setScale` and `scrollToDate` from its own buttons.

## 7. Deliverables

- `components/gantt/`: the `.ts`, `.scss`, `.manifest.ts`, `.conformance.ts`, unit tests and `README.md`.
- Unit tests:
  - the option checks and the missing dependencies;
  - the rows, the groups, the summary bars, collapse and expand;
  - the axis span, each scale's header, `fit`, the time zone and the week start;
  - the bars, the milestones, the progress, the tones, `renderBar` and the hover card;
  - the links, and a link into a collapsed group;
  - zoom by the buttons and the keys, and Today;
  - the keyboard focus, the moves, the new ends and the link by key;
  - `onChange` with no change until `updateBar`, the promise, the rejection and Undo;
  - `onRangeSelect`, and the range zoom without it;
  - `view` mode and `draggable: false`;
  - the announcements, an idempotent `destroy` and the surface contracts.
- A demo page registered in `demo/index.html`: a project plan with groups, milestones and links, an edit mode switch, a host that accepts the changes, a week in `fit` mode, and the dark theme.
- Playwright tests:
  - a bar moved by the pointer, with the host's answer;
  - an end changed;
  - a range chosen;
  - a link drawn;
  - zoom and Today;
  - the catalog render.
- A Layout Studio stencil, a DiagramEngine embed entry, a Component Studio entry, and a KEYBOARD.md section.
- The records, as for SlaTimer.

## 8. Not in scope

- The critical path. The entry lists it as optional, and On-Call Schedule does not need it.
- Moving a bar to another row, and reordering the rows by dragging.
- Baselines, and a resource view.
- More columns in the label column, such as an owner or a duration. A host that needs them can put TreeGrid beside the chart.
- Virtual rows for very large plans.
- A context menu. A long press and a secondary click do nothing on a bar until a later version adds one.
