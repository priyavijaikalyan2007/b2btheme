<!-- AGENT: Documentation for the Heatmap component: usage, the two forms, the colors, the filter and accessibility. Spec: specs/heatmap.prd.md. -->

# Heatmap

Values as colors in a grid, with a legend of the colors. One component with two forms:

- **Matrix**: labeled rows by labeled columns, such as pages by hour and weekday, or errors by service and hour.
- **Calendar**: days in weeks, with the months over them, such as a year of activity.

The legend is a continuous ramp, or a few stepped bands. A press on a band shows only the cells in it. Each cell has a hover card, and a person moves across the cells with the arrow keys, with each value read out.

Chart.js draws the cells with the `chartjs-chart-matrix` plugin. A visually hidden table holds every value for a screen reader.

## Quick Start

```html
<link rel="stylesheet" href="css/custom.css">
<link rel="stylesheet" href="components/hovercard/hovercard.css">
<link rel="stylesheet" href="components/heatmap/heatmap.css">

<div id="pages" style="height: 240px"></div>
<script src="lib/chart.js-4.5.1.js"></script>
<script src="lib/chartjs-chart-matrix-3.1.0.js"></script>
<script src="components/hovercard/hovercard.js"></script>
<script src="components/heatmap/heatmap.js"></script>
<script>
    createHeatmap("pages", {
        label: "Pages by hour and weekday",
        rows: [{ id: "mon", label: "Mon" }, { id: "tue", label: "Tue" }],
        columns: [{ id: "h9", label: "09:00" }, { id: "h10", label: "10:00" }],
        cells: [
            { row: "mon", column: "h9", value: 3 },
            { row: "tue", column: "h10", value: 7 },
        ],
        unit: "pages",
        onSelect: (cell) => console.log(cell),
    });
</script>
```

Chart.js loads first, since the plugin registers itself with `window.Chart` when it loads. Both are served from `/lib/` with their integrity hashes, as `CDN_CONTRACT.md` lists them.

A calendar:

```js
createHeatmap("activity", {
    label: "Deploys over the year",
    form: "calendar",
    cells: deploys.map((d) => ({ date: d.day, value: d.count })),
    scale: "stepped",
    steps: [1, 3, 6, 10],
    tone: "success",
});
```

## Options

| Option | Type | Default | Description |
|--------|------|---------|-------------|
| `label` | `string` | required | The chart's name for a screen reader. |
| `form` | `"matrix" \| "calendar"` | `"matrix"` | Rows by columns, or days in weeks. |
| `rows`, `columns` | `HeatmapAxisItem[]` | required for a matrix | Each `{ id, label }`, rows top to bottom and columns left to right. Empty lists are an empty grid. |
| `cells` | `HeatmapCell[]` | `[]` | The values. A matrix cell has `row` and `column`, and a calendar cell has `date`. |
| `start`, `end` | `Date` | the 53 weeks that end with today's week | The calendar's first and last day. |
| `timezone` | `string` | the viewer's | The IANA zone that counts the calendar's days. |
| `weekStart` | `number` | `1` | The first day of a week, 0 for Sunday to 6 for Saturday. |
| `scale` | `"continuous" \| "stepped"` | `"continuous"` | A ramp, or bands. |
| `steps` | `number[]` | five even bands | The start of each band after the first, ascending. |
| `min`, `max` | `number` | the smallest and largest values | The domain of the colors. A value past it takes the end color. |
| `tone` | `"primary" \| "info" \| "success" \| "warning" \| "danger"` | `"primary"` | The theme color of the values. |
| `unit` | `string` | none | Follows each value, such as "pages". |
| `locale` | `string` | the browser's | The locale for the numbers and dates. |
| `labels` | `HeatmapLabels` | English | The words shown and read. |
| `cssClass` | `string` | none | More classes for the root element. |
| `format` | `(value) => string` | none | The text of a value, in place of the number and the unit. |
| `describeCell` | `(cell) => HoverCardInput` | none | The hover card for a cell, in place of the default one. |
| `onSelect` | `(cell) => void` | none | A cell was selected, by a click, a tap, `Enter` or `Space`. |
| `onFilter` | `(range) => void` | none | A person changed the filter from the legend, with `{ min, max }` or `null`. |

A cell is `{ row, column, date, value }`. A cell with no entry, or with `value: null`, has no data. It shows as an empty outlined square, never as the lowest color, since no data is not zero.

`createHeatmap` throws when the container is missing, when `label` is empty, when the form, scale or tone is not known, when a matrix's rows or columns are not lists, when two rows or two columns share an id, when a matrix cell names no row or column, or has a date, when a calendar cell has no date, or has a row or a column, when two cells fall in one place, when a value is not a finite number or null, when a date is not valid or `end` is before `start`, when `min` is not below `max`, when `steps` are not ascending, when the zone is not known, when `weekStart` is out of range, or when Chart.js, the matrix plugin or HoverCard is not loaded.

## The colors and the filter

Continuous mixes from a light tint of the tone at the domain's low end to the full tone at its high end. Stepped gives each band one color. The colors come from the theme's tokens, and a change between light and dark draws them again.

A filter is a range, `{ min, max }`, from `min` up to but not including `max`. Either end can be left out. A stepped legend's bands are buttons: a press shows only the cells in that band and dims the rest, and a second press clears it. `setFilter(range)` filters by any range in either scale, and `setFilter(null)` clears it, without calling `onFilter`.

## Keyboard

The chart is one tab stop.

| Key | Action |
|-----|--------|
| `←` `→` `↑` `↓` | Move to the next cell. A move off the grid, or to a day outside the calendar's span, stays put |
| `Home` / `End` | The first or last cell of the row |
| `Ctrl` + `Home` / `Ctrl` + `End` | The first or last cell of the grid |
| `Enter` / `Space` | Select the cell |

Each move draws a ring round the cell, opens its hover card and reads it out, such as "Tue, 14:00: 12 pages".

## Handle

| Method | Returns | Description |
|--------|---------|-------------|
| `setCells(cells)` | `void` | Replaces the values. |
| `setFilter(range)` / `getFilter()` | | Sets or reads the filter. |
| `getElement()` | `HTMLElement` | The root element. |
| `destroy()` | `void` | Removes the heatmap and its chart. A second call does nothing. |
| `setData("cells", cells)` | `void` | The same as `setCells`. |
| `on(channel, handler)` | unsubscribe | `select`, with the cell, or `filter`, with the range or `null`. |
| `getState()` / `setState(state)` | | The filter. |

## Accessibility

The root is a `figure` named by `label`. The canvas is `aria-hidden`, inside an element with `role="application"` that takes the focus and names its keys. The hidden table has the rows and the columns, or the days and the weeks, with every value, and "No data" where there is none. Each move of the focus is read out through a polite live region. A pressed band has `aria-pressed` and a border, so color is never the only sign.

## Agent catalog

It is `Heatmap` in the A2UI and MCP Apps catalog, at `surface` conformance. It emits `select` and `filter`, accepts `cells`, and its state is the filter. The dates are date-times. The callbacks, `format`, `describeCell` and `cssClass` are host-only. It loads the `chart.js` and `chartjs-chart-matrix` libraries and HoverCard.
