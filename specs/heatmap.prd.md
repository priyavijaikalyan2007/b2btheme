<!-- AGENT: Spec for Heatmap, MASTER_COMPONENT_LIST.md 31.4.5. Read before changing components/heatmap/. -->

# Heatmap: values as colors in a grid

**Date**: 2026-12-18
**Status**: design, building
**Source**: `MASTER_COMPONENT_LIST.md` 31.4.5. It is drawn with the `chartjs-chart-matrix` plugin, which the owner approved on 17 December 2026, served pinned in `/lib/` next to Chart.js 4.5.1. On 18 December 2026 the owner chose one configurable component for both forms, so that another heatmap is a matter of options.

## 1. Summary

A grid of cells whose color shows a value, with a legend of the colors. The matrix form has labeled rows and columns, such as the hours of a day by the days of a week. The calendar form lays out days in weeks, with the months over them, such as a year of activity.

The legend is continuous, a ramp from the lowest value to the highest, or stepped, a few bands of values. A press on a band of a stepped legend shows only the cells in it. Each cell has a hover card. A person moves across the cells with the arrow keys, and each cell's value is read out.

Chart.js draws the cells on a canvas. A visually hidden table holds every value for a screen reader, as ChartPanel's does. No existing component changes.

## 2. Decisions

| # | Decision |
|---|---|
| M1 | `createHeatmap(containerId, options)` returns a handle. One component with two forms, `form: "matrix"`, the default, or `"calendar"`, as the owner chose. Both forms share the colors, the legend, the card, the keys and the events. `cells` is the one list of values in both forms, so an agent rewrites one slot whichever form it chose. |
| M2 | A cell is `{ row, column, date, value }`. The matrix form takes `rows` and `columns`, each a list of `{ id, label }` in the order shown, and empty lists are an empty grid, and cells with a `row` and a `column`. A row shows top to bottom and a column left to right. A cell with no entry, or with `value: null`, has no data. It shows as an empty outlined square, never as the lowest color, since no data is not zero. |
| M3 | The calendar form takes cells with a `date`, and `start` and `end`. Without them it shows the 53 weeks that end with the week that holds today, as a contribution graph does. A column is a week, from `weekStart`, Monday by default, and a row is a day of the week. The months label the weeks they start in, and Mon, Wed and Fri label the rows. A day is counted in `timezone`, the viewer's by default. Two cells on one day throw. A day outside the span is not drawn. A day in the span with no entry has no data. |
| M4 | `scale` is `continuous`, the default, or `stepped`. The domain is `min` to `max`, the smallest and largest values by default. Continuous mixes from a light tint to the full tone. Stepped has `steps`, the lower bounds of the bands after the first, in ascending order. Without them it has five even bands. A value below the domain takes the first color, and a value above it the last. |
| M5 | `tone` is `primary`, the default, `info`, `success`, `warning` or `danger`. The colors come from the theme's tokens, read from the page when the chart draws. A change of the theme between light and dark redraws them. |
| M6 | The legend sits under the chart. A continuous legend is a ramp with the lowest and highest values. A stepped legend is a swatch for each band with its range, such as "5 to 9". Each swatch is a button with `aria-pressed`. A press shows only the cells in its band, and dims the rest. A second press, or a press on another band, changes it. `setFilter({ min, max })` filters by any range, in either scale, and `setFilter(null)` clears it. A change by a person calls `onFilter(range)` and sends the `filter` event. |
| M7 | A hover card per cell, through HoverCard. It gives the row and the column, or the date, and the value. `describeCell(cell)` returns the host's own card instead. The card opens on hover, on a tap, and on keyboard focus of a cell, so a hover is never the only way to see it. |
| M8 | The values are formatted with `Intl.NumberFormat` in `locale`, followed by `unit` when given, such as "12 pages". `format(value)` returns the host's own text instead. |
| M9 | The keyboard. The chart is one tab stop. The arrow keys move a focused cell, drawn with a ring. `Home` and `End` go to the first and last cell of the row, and `Ctrl` + `Home` and `Ctrl` + `End` to the first and last cell of the grid. Each move reads the cell out, such as "Tue, 14:00: 12 pages", through a polite live region, and opens its card. `Enter` or `Space` selects the cell. |
| M10 | A click, a tap, `Enter` or `Space` on a cell selects it, calls `onSelect(cell)` and sends the `select` event. The cell carries its `row` and `column` in the matrix form, and its `date` in the calendar form. A cell with no data has `value: null`. |
| M11 | The structure. The root is a `figure` named by `label`. The canvas is `aria-hidden`, inside a focusable element with `role="application"`, named by `label`, with a hint of the keys. The hidden table has the rows and the columns, or the weeks and the days, with every value. |
| M12 | In the agent catalog it is a `surface`. It emits `select` and `filter`. It accepts `cells`. Its state is the filter. The callbacks, `format`, `describeCell` and `cssClass` are host-only. It depends on the `chart.js` and `chartjs-chart-matrix` libraries and on HoverCard. |
| M13 | The words come from `labels`, so a host can translate them. |

## 3. API

```ts
export type HeatmapForm = "matrix" | "calendar";
export type HeatmapScale = "continuous" | "stepped";
export type HeatmapTone = "primary" | "info" | "success" | "warning" | "danger";

export interface HeatmapAxisItem { id: string; label: string; }
/** row and column in the matrix form; date in the calendar form. */
export interface HeatmapCell { row?: string; column?: string; date?: Date; value: number | null; }
export interface HeatmapRange { min: number; max: number; }

export interface HeatmapOptions
{
    label: string;
    form?: HeatmapForm;
    rows?: HeatmapAxisItem[];
    columns?: HeatmapAxisItem[];
    cells?: HeatmapCell[];
    start?: Date;
    end?: Date;
    timezone?: string;
    weekStart?: number;
    scale?: HeatmapScale;
    steps?: number[];
    min?: number;
    max?: number;
    tone?: HeatmapTone;
    unit?: string;
    locale?: string;
    labels?: HeatmapLabels;
    cssClass?: string;
    format?: (value: number) => string;
    describeCell?: (cell: HeatmapCell) => HoverCardInput;
    onSelect?: (cell: HeatmapCell) => void;
    onFilter?: (range: HeatmapRange | null) => void;
}

export interface HeatmapHandle
{
    setCells(cells: HeatmapCell[]): void;
    setFilter(range: HeatmapRange | null): void;
    getFilter(): HeatmapRange | null;
    getElement(): HTMLElement;
    destroy(): void;
    setData(slot: string, value: unknown): void;
    on(channel: string, handler: (payload: unknown) => void): () => void;
    getState(): Record<string, unknown>;
    setState(state: Record<string, unknown>): void;
}
```

`createHeatmap` throws when the container is missing, when `label` is empty, when the form, scale or tone is not known, when the matrix form's rows or columns are not lists, when two rows or two columns share an id, when a matrix cell names no row or column, or has a date, when two cells share a row and a column, when a calendar cell has no date, or has a row or a column, when two calendar cells share a day, when a date is not a valid `Date`, when `end` is before `start`, when a value is not a finite number or null, when `min` is not below `max`, when `steps` are not ascending, when the zone is not known, when `weekStart` is not 0 to 6, or when Chart.js, the matrix plugin or HoverCard is not loaded. `setCells` checks the cells by the same rules.

## 4. Behaviour

**Layout.** The chart fills its container's width. The matrix form fills its height too, so each cell is as wide and as tall as the space allows. The calendar form keeps its cells square, and takes the height that needs.

**Safety.** No `innerHTML`. Text is set as text.

**Observability.** Heatmap logs a selection and a filter at debug level, and each redraw at trace level.

**Motion.** Chart.js animation is off, so a filter or new data shows at once.

**Size.** A year of days, or a matrix of a few thousand cells, is in scope.

## 5. Agent catalog (A2UI and MCP Apps)

`useWhen` is "values as colors in a grid: a matrix of rows by columns, such as pages by hour and weekday, or a calendar of days, such as activity over a year". `avoidWhen` points to ChartPanel for a trend over time, and to UptimeBar for up or down by day. The dates are ISO strings in the catalog, which the adapter turns into `Date` values.

## 6. Ribbon

No Ribbon version. A heatmap has no commands of its own besides its legend's filter, which `setFilter` sets from any host control.

## 7. Deliverables

- `components/heatmap/`: the `.ts`, `.scss`, `.manifest.ts`, `.conformance.ts`, unit tests and `README.md`.
- Unit tests, with Chart.js stood in, as ChartPanel's are:
  - the option checks and the missing parts;
  - the matrix cells, the empty cells and the hidden table;
  - the calendar's weeks, its months, its default span, the week start and the zone;
  - the continuous and stepped colors, the domain and the tone;
  - the legend, its filter, `setFilter` and the event;
  - the keyboard, the read-out, the card and the selection;
  - the theme redraw, an idempotent `destroy` and the surface contracts.
- A demo page registered in `demo/index.html`: pages by hour and weekday, a year of activity, a stepped legend that filters, and the dark theme.
- Playwright tests: the real plugin draws both forms, a hover card on a cell, the keyboard read-out, a filter from the legend, and the catalog render.
- A Layout Studio stencil, a DiagramEngine embed entry, a Component Studio entry, and a KEYBOARD.md section.
- The records, as for Gantt.

## 8. Not in scope

- A diverging scale, with a middle color, and the host's own colors.
- A two-handle range control on the continuous legend. `setFilter` filters by any range.
- Several years stacked in one calendar.
- Zoom and pan.
