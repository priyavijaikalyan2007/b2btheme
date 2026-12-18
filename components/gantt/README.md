<!-- AGENT: Documentation for the Gantt component: usage, API, the axis, edit mode and accessibility. Spec: specs/gantt.prd.md. -->

# Gantt

Bars on a horizontal time axis. The left column holds the row labels, in a tree of groups that expand and collapse. Each row holds one bar or many. A bar shows its progress, a bar with no length is a milestone, and arrows link one bar to another. A group row shows a summary bar over everything beneath it. A line marks the current time.

In `edit` mode a person can move a bar, change its start or end, link two bars, and drag across an empty part of a row to choose a time range. The host decides each one. Gantt shows the result only when the host calls `updateBar`, or replaces the bars.

A project plan gives each task its own row with one bar. A rota gives each person or layer one row of many shifts.

## Quick Start

```html
<link rel="stylesheet" href="css/custom.css">
<link rel="stylesheet" href="components/hovercard/hovercard.css">
<link rel="stylesheet" href="components/toast/toast.css">
<link rel="stylesheet" href="components/gantt/gantt.css">

<div id="plan" style="height: 360px"></div>
<script src="components/gesturerecognizer/gesturerecognizer.js"></script>
<script src="components/hovercard/hovercard.js"></script>
<script src="components/toast/toast.js"></script>
<script src="components/gantt/gantt.js"></script>
<script>
    const gantt = createGantt("plan", {
        label: "Release plan",
        rows: [
            { id: "design", label: "Design" },
            { id: "wireframes", label: "Wireframes", parentId: "design" },
            { id: "review", label: "Review", parentId: "design" },
            { id: "launch", label: "Launch" },
        ],
        bars: [
            { id: "w", row: "wireframes", start: new Date("2026-03-02"), end: new Date("2026-03-06"), progress: 0.6 },
            { id: "r", row: "review", start: new Date("2026-03-06"), end: new Date("2026-03-09") },
            { id: "go", row: "launch", start: new Date("2026-03-16"), end: new Date("2026-03-16"), label: "Go live" },
        ],
        links: [{ id: "w-r", from: "w", to: "r" }],
        interactionMode: "edit",
        onChange: async (change) =>
        {
            await api.reschedule(change.bar, change.start, change.end);
            gantt.updateBar(change.bar, { start: change.start, end: change.end });
        },
    });
</script>
```

## Options

| Option | Type | Default | Description |
|--------|------|---------|-------------|
| `rows` | `GanttRow[]` | required | The rows, in order, each under its parent. |
| `bars` | `GanttBar[]` | `[]` | The bars. |
| `links` | `GanttLink[]` | `[]` | The arrows between bars. |
| `label` | `string` | `"Gantt chart"` | The chart's name for a screen reader. |
| `start`, `end` | `Date` | the bars' span | The axis. Pass both or neither. Without them the axis covers the bars, with one more unit on each side. |
| `scale` | `"hour" \| "day" \| "week" \| "month" \| "quarter"` | `"day"` | The column. Reset zoom returns to it. |
| `fit` | `boolean` | `false` | Stretches the whole axis to the chart's width, with no sideways scroll. The zoom is off, and the host moves the span with `setRange`. |
| `timezone` | `string` | the viewer's | The IANA zone of the header, the snap and the hover card. |
| `weekStart` | `number` | `1` | The first day of a week, 0 for Sunday to 6 for Saturday. |
| `snap` | `number` | `1440`, or `15` on the hour scale | Minutes a move snaps to, 1 to 1440, counted from local midnight. |
| `labelWidth` | `number` | `200` | The label column's width in pixels. |
| `interactionMode` | `"view" \| "comment" \| "edit"` | `"view"` | Only `edit` lets a person change or link bars, or choose a range. Gantt has no comments, so `comment` is the same as `view`. |
| `linkable` | `boolean` | `true` | `false` keeps a person from linking bars in edit mode: no link handles and no `L` key. The links the host passes still show. |
| `locale` | `string` | the browser's | The locale for the dates. |
| `labels` | `GanttLabels` | English | The words shown and read. |
| `cssClass` | `string` | none | More classes for the root element. |
| `renderBar` | `(bar, element) => void` | none | Fills a bar with the host's own content in place of its label, such as a PersonChip. The content must not take focus. |
| `describeBar` | `(bar) => HoverCardInput` | none | The hover card for a bar, in place of the default one. |
| `onSelect` | `(bar) => void` | none | A bar was selected, by a click, a tap or Space. |
| `onOpen` | `(bar) => void` | none | A bar was opened, by a double click, a double tap or Enter. |
| `onChange` | `(change) => void \| Promise` | none | Asks the host to move a bar or change an end, with `{ bar, start, end }`. |
| `onLink` | `(link) => void` | none | Asks the host to link two bars, with `{ from, to, type }`. |
| `onRangeSelect` | `(range) => void` | none | A range was chosen on a row in edit mode, with `{ row, start, end }`. |

A row is `{ id, label, parentId, collapsed }`. A row with child rows is a group. It holds no bars of its own, and shows a summary bar from the earliest start to the latest end beneath it. `collapsed: true` starts a group collapsed. Without `collapsed`, a row keeps its state across `setRows`.

A bar is `{ id, row, start, end, label, progress, tone, draggable }`. A bar whose end equals its start is a milestone, shown as a diamond. `progress`, from 0 to 1, fills the bar from its start. `tone` is `danger`, `warning`, `info`, `success` or `neutral`. `draggable: false` keeps the bar where it is, even in edit mode. Without `label`, a bar is named by its row.

A link is `{ id, from, to, type }`. `type` is `finishToStart`, the default, or `startToStart`. A link to a bar in a collapsed group ends at the group.

`createGantt` throws when the container is missing, when two rows, bars or links share an id, when a parent names no row or the parents form a loop, when a bar names no row or a group row, when a date is not a valid `Date` or a bar ends before it starts, when `progress` is outside 0 to 1, when a link names no bar or links a bar to itself, when `end` is not after `start`, when a scale, mode, tone or link type is not known, when the zone is not known, when `weekStart`, `snap` or `labelWidth` is out of range, or when GestureRecognizer, HoverCard or Toast is not loaded.

## The axis

The header has two tiers: day over hour, month over day, month over week, year over month, and year over quarter. Every unit is counted in `timezone`, so a day with a change of clocks has 23 or 25 hours on the hour scale. A line marks each column, and a red line marks now. It moves once a minute.

The toolbar has Zoom out, Zoom in, Reset zoom and Today. A zoom steps through the scales and keeps the time under the pointer, or the middle of the chart, in place. `Ctrl` + wheel, a trackpad pinch and a two-finger pinch zoom too. With `fit` the toolbar is left out, since the host owns the span.

## Edit mode: the host decides

| Gesture | Request |
|---------|---------|
| Drag a bar | `onChange` with a new start and end, the same length |
| Drag either end of a bar | `onChange` with that end changed |
| Drag from the round handle at either end to another bar | `onLink`. From the end it is `finishToStart`, and from the start `startToStart` |
| Drag across an empty part of a row | `onRangeSelect` |

Moves snap to `snap`. While `onChange` runs, the bar shows its new place. A returned promise keeps it there, with `aria-busy`, until it settles. Then the bar shows what Gantt holds, so the host accepts a change by calling `updateBar` before it returns or before its promise settles. A rejection logs a warning. A pointer change the host accepted shows a toast with Undo, which asks the host again with the old start and end.

Outside edit mode a drag across a row zooms to that range, and a drag on a bar moves nothing.

Every drag has an alternative that needs no drag: the keyboard below, and the host's own form, which `onOpen` can show.

## Keyboard

The chart is one tab stop, with a roving focus over the row labels and the bars.

| Key | Action |
|-----|--------|
| `↑` / `↓` | The row above or below, to the bar nearest in time |
| `←` / `→` | The bar before or after, or between a label and its first bar |
| `→` / `←` on a group label | Expand or collapse the group. `←` on a child row goes to its group |
| `Home` / `End` | The first or last bar of the row |
| `Space` | Select the bar |
| `Enter` | Open the bar, or expand or collapse a group |
| `Alt` + `←` / `→` | In edit mode, move the bar by one snap |
| `Alt` + `Shift` + `←` / `→` | In edit mode, move the bar's end by one snap |
| `L`, then `Enter` on another bar | In edit mode, ask for a `finishToStart` link. `Escape` stops |
| `+` / `-` / `0` | Zoom in, zoom out, reset the zoom |
| `T` | Scroll to today |

## Handle

| Method | Returns | Description |
|--------|---------|-------------|
| `setRows(rows)` | `void` | Replaces the rows. |
| `setBars(bars)` | `void` | Replaces the bars. A link to a bar that is gone is dropped. |
| `setLinks(links)` | `void` | Replaces the links. |
| `updateBar(id, partial)` | `void` | Changes one bar, such as the host's answer to `onChange`. |
| `setRange(start, end)` | `void` | Sets the axis. |
| `setScale(scale)` | `void` | Sets the column, and makes it the scale Reset zoom returns to. |
| `getScale()` | `GanttScale` | The column shown now. |
| `toggleRow(id, expanded?)` | `void` | Expands or collapses a group. |
| `selectBar(id)` / `getSelectedBar()` | | Selects a bar, or none, without calling `onSelect`. |
| `scrollToDate(date)` | `void` | Scrolls the date to the middle. With `fit` it does nothing. |
| `getElement()` | `HTMLElement` | The root element. |
| `destroy()` | `void` | Removes the chart. A second call does nothing. |
| `on(channel, handler)` | unsubscribe | `select`, `open`, `change`, `rangeSelect` or `link`, with the same payloads as the callbacks. |
| `getState()` / `setState(state)` | | The selected bar, the scale and the collapsed rows. |

## Accessibility

The chart is a `treegrid`. Each row has a label cell and a cell for its bars. A group row has `aria-expanded`, each row has `aria-level`, and each bar is named by its label, its dates and its progress, such as "Wireframes, Mar 2, 2026 to Mar 6, 2026, 60% done". The selected bar has `aria-current`. An accepted change, a link and a range are announced through a polite live region. The hover card opens on keyboard focus as well as on hover.

## Agent catalog

It is `Gantt` in the A2UI and MCP Apps catalog, at `surface` conformance. It emits `select`, `open`, `change`, `rangeSelect` and `link`, and accepts `rows`, `bars` and `links`. The dates are date-times. The callbacks, `renderBar`, `describeBar` and `cssClass` are host-only.
