<!-- AGENT: Documentation for the ChartPanel component. ADR-130. -->

# ChartPanel

Theme-aware Chart.js wrapper for bar, line, area, and sparkline charts. Reads `window.Chart` (Chart.js >= 4.4, < 5) — the consuming application loads Chart.js itself via a `<script>` tag, mirroring the established external-globals pattern (CodeMirror, marked, hljs, KaTeX, mermaid). See [ADR-028](../../agentknowledge/decisions.yaml) (the precedent) and [ADR-130](../../agentknowledge/decisions.yaml) (this component).

## Assets

| Asset | Path |
|-------|------|
| CSS | `components/chartpanel/chartpanel.css` |
| JS  | `components/chartpanel/chartpanel.js`  |

**Requires:** Bootstrap Icons CSS, for the expand button's glyph. Without it the button is an empty square. A chart made with `expandable: false`, and a sparkline, need no icons.

## External dependency

Chart.js must be loaded **before** `chartpanel.js`. The build vendors a copy under `dist/vendor/chart.js/` (via `npm run copy:js`), so the demos and apps that ship from this CDN can load it locally:

```html
<!-- Option A: this origin, versioned and hashed. Preferred. -->
<script src="https://static.knobby.io/lib/chart.js-4.5.1.js"
        integrity="sha384-jb8JQMbMoBUzgWatfe6COACi2ljcDdZQ2OxczGA3bGNeWe+6DChMTBJemed7ZnvJ"
        crossorigin="anonymous"></script>

<!-- Option B: the unversioned copy, for bundles that ship from this CDN. -->
<!-- Same 4.5.1 bytes today, but the path carries no version, so it is -->
<!-- not immutable and cannot be hashed. -->
<script src="vendor/chart.js/chart.umd.min.js"></script>

<link rel="stylesheet" href="components/chartpanel/chartpanel.css">
<script src="components/chartpanel/chartpanel.js"></script>
```

If Chart.js is missing at instantiation time, the panel renders a literate error block instead of throwing — the same shape as `CodeEditor` does for missing CodeMirror.

## Quick start

```html
<div id="visits-chart" style="height:240px;"></div>

<script>
    var visits = createChartPanel({
        container: document.getElementById("visits-chart"),
        kind:      "bar",
        ariaLabel: "Visits per weekday",
        categories: ["Mon","Tue","Wed","Thu","Fri","Sat","Sun"],
        series: [
            { id: "v", label: "Visits",
              data: [120, 190, 140, 220, 180, 250, 90],
              intent: "primary" }
        ]
    });

    // Live refresh — same series IDs, no animation jank.
    setInterval(function() {
        visits.setData(
            ["Mon","Tue","Wed","Thu","Fri","Sat","Sun"],
            [{ id: "v", label: "Visits", data: nextSnapshot(), intent: "primary" }]
        );
    }, 30000);
</script>
```

## API

### `createChartPanel(options)` → `ChartPanelHandle`

Factory: constructs a panel and mounts it into `options.container`.

### `ChartPanelOptions`

| Option              | Type                                                      | Default        | Description |
|---------------------|-----------------------------------------------------------|----------------|-------------|
| `container`         | `HTMLElement`                                             | required       | Mount point. |
| `kind`              | `"bar" \| "line" \| "area" \| "sparkline"`                | required       | Chart kind. `area` is `line` with fill. `sparkline` is `line` with no axes/legend. |
| `categories`        | `string[]`                                                | required       | x-axis labels. |
| `series`            | `ChartPanelSeries[]`                                      | required       | One or more series. |
| `yAxis`             | `{min?, max?, integer?, label?, format?, grid?}`          | —              | y-axis options. |
| `xAxis`             | `{label?, grid?, rotate?}`                                | —              | x-axis options. |
| `showLegend`        | `boolean`                                                 | `series.length > 1` | Show legend. |
| `showValueLabels`   | `boolean`                                                 | `false`        | Draw values atop bars/points. |
| `smoothing`         | `"none" \| "monotone"`                                    | `"monotone"`   | Line/area only. |
| `state`             | `"ready" \| "loading" \| "error" \| "empty"`              | `"ready"`      | Lifecycle state. |
| `errorText`         | `string`                                                  | —              | Shown when `state === "error"`. |
| `emptyText`         | `string`                                                  | `"No data"`    | Shown when `state === "empty"`. |
| `ariaLabel`         | `string`                                                  | **required**   | TS-enforced. The chart is not decorative. |
| `fallbackTable`     | `boolean`                                                 | `true`         | Renders a visually-hidden `<table>` with the same data, for screen readers. |
| `height`            | `string`                                                  | 100% of the container, at least 80px | CSS height, such as `"240px"`. Give one where the container has no definite height, such as an A2UI surface. |
| `expandable`        | `boolean`                                                 | `true`         | Shows the expand button, which opens the chart to fill the window. A sparkline never shows it. |
| `cssClass`          | `string`                                                  | —              | Extra CSS class(es). |
| `id`                | `string`                                                  | —              | DOM id on the root. |

#### `ChartPanelSeries`

| Field    | Type                                                                  | Notes |
|----------|-----------------------------------------------------------------------|-------|
| `id`     | `string`                                                              | Stable ID. Same ID across `setData` calls => no animation, just data swap. |
| `label`  | `string`                                                              | Shown in legend and screen-reader table. |
| `data`   | `number[]`                                                            | One value per category. |
| `intent` | `"primary"\|"success"\|"warning"\|"danger"\|"info"\|"neutral"`        | Maps to a `--theme-*` colour. If omitted, the wrapper cycles a stable palette across series index. |

### `ChartPanelHandle`

| Method                                | Description |
|---------------------------------------|-------------|
| `setData(categories, series)`         | Update data. If series IDs match the previous shape, the chart updates in place with no animation; otherwise it rebuilds. |
| `setState(state, errorText?)`         | Switch lifecycle state. Drops the chart instance for non-`ready` states; re-creates it on the way back to `ready`. |
| `resize()`                            | Force a Chart.js resize (already handled automatically via `ResizeObserver` debounced 100 ms). |
| `exportPNG()`                         | `Promise<Blob>` — canvas PNG. |
| `getRootElement()`                    | Returns the root `HTMLElement` (or `null` after `destroy`). |
| `expand()`                            | Opens the chart to fill the window. Throws on a sparkline, on a chart made with `expandable: false`, and after `destroy`. |
| `collapse()`                          | Puts an expanded chart back in its place. Does nothing on a chart that is not expanded. |
| `isExpanded()`                        | `true` while the chart fills the window. |
| `destroy()`                           | Tear down: disconnect observers, destroy the Chart.js instance, detach the root. Idempotent. |

`exportSVG` is intentionally not provided — Chart.js renders to canvas. If you need SVG, render server-side from the same data.

## Theme awareness

- All paint colours are resolved from `--theme-*` CSS variables via `getComputedStyle(document.documentElement)` at render time.
- A `MutationObserver` watches `<html>[data-bs-theme]` and re-renders without animation when the user toggles theme. (`themetoggle.ts:219` is the canonical writer of that attribute.)
- `data-bs-theme` is the same attribute Bootstrap's dark-mode mechanism uses.

## States

| State     | Visual                                                              | Chart.js instance |
|-----------|---------------------------------------------------------------------|-------------------|
| `ready`   | Canvas + axes + tooltip. Standard.                                  | Created           |
| `loading` | Skeleton shimmer fills the panel. `aria-busy="true"`.               | Destroyed         |
| `empty`   | `emptyText` centred. No axes.                                       | Destroyed         |
| `error`   | Literate error block with `errorText`.                              | Destroyed         |

Transitioning back to `ready` recreates the Chart.js instance from the current `categories` / `series`.

The expand button shows only in `ready`. An expanded chart keeps its button in every state, so a person can always close it.

There is no `disabled` or read-only state. A chart takes no input that changes data.

## Pointer and touch

`TOUCH_EXPERIENCE.md` section 6.5 applies.

- **Embedded.** A vertical drag scrolls the page, and a pinch zooms the page (`touch-action: pan-y pinch-zoom`). A horizontal drag moves Chart.js's tooltip. An embedded chart never stops the page scroll.
- **Tooltip.** A tap on a bar or a point pins Chart.js's tooltip, and a tap on the plot's background removes it. A tap outside the plot, on an axis or the padding, leaves it. With a mouse, the tooltip follows the pointer.
- **Legend.** A tap or a click on a legend item shows or hides its series.
- **Expand.** The button at the top right opens the chart to fill the window, over the page and under the dialogs. The same button closes it, and so does `Escape`, wherever the focus is. `Escape` then goes no further, so a dialog around the chart stays open. Focus moves to the button. The page behind the chart is not locked, and a chart inside an element with a `transform` fills that element, not the window, as MarkdownEditor's full screen does. With a mouse, the button shows on the chart's hover or the button's focus. On a device without hover it always shows. Under a coarse pointer it is 44 px.
- **Not provided.** The chart has no zoom of its own, so it has no zoom buttons. It has no drag, so it needs no non-drag alternative.

## Performance

- ResizeObserver on the container, debounced at 100 ms.
- `setData` with the same series IDs reuses the Chart.js instance and calls `update("none")` — single-frame swap, no animation.
- Initial render < 50 ms for 30 datapoints (target).
- Large data. Three limits keep a large chart usable on a slow computer. Each comes from the benchmark on #347 (`npm run bench:chartpanel`):
  - Above 2000 values (series times points), the chart draws without animating.
  - Above 2000 points in a series, a line has no dots and no curve. The tooltip still marks the point under the pointer.
  - Above 1000 values, the screen-reader table holds a summary of each series in place of every value (see Accessibility).
- Wrapper is ≤ 8 KB gzip; Chart.js itself is the consumer's load (caches across apps).

## Accessibility

- `ariaLabel` is **required** by the TS type — the chart announces itself.
- The canvas wrap has `role="img"` and the `ariaLabel`. The root is a `figure` with the same label, so the expand button and the table sit beside the image. An image's children are presentational in ARIA.
- The expand button's name is "Expand the chart", and "Close the expanded chart" while open, with `aria-expanded`.
- A visually-hidden `<table>` (`fallbackTable: true`, default) renders the same data for screen-reader users. Disable only if the data is also presented elsewhere on the page.
- Above 1000 values, the table lists a summary of each series: its number of points, lowest, highest, mean, first and last value. Its caption says the chart has too many values to list. A table that long took seconds to lay out on a slow computer, and no one reads it out in full. A host whose readers need every value should offer the data as a download or a grid.
- With the system's reduced-motion setting on, the chart draws and redraws without animation.
- Tooltips are themed (`--theme-surface-raised-bg` / `--theme-border-color` / `--theme-text-primary`).

## Limitations

- Pie / donut / radar / stacked / grouped variants are out of scope for v1 (per spec).
- `exportSVG` not provided.
- Drill-down / linked charts not provided.

## See also

- [`gauge`](../gauge/) — single-value radial/linear/tile gauge for a single metric (use this when a chart would be overkill).
- [`metriccard`](../metriccard/) — KPI strip cards (often paired with ChartPanel on dashboards; ADR-129).
