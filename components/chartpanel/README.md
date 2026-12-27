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

<!-- Only for a time axis: Luxon and its date adapter, after Chart.js. -->
<script src="https://static.knobby.io/lib/luxon-3.7.2.js"
        integrity="sha384-MPG/j0tMZel8D/wdSK2M2n+fUXFQ6lHE3r5wnJZ25xVC8KKtBOvT9BGMOmLfSxGT"
        crossorigin="anonymous"></script>
<script src="https://static.knobby.io/lib/chartjs-adapter-luxon-1.3.1.js"
        integrity="sha384-7cWzHabR6ZyfMWzZgVssYaOQRTccHUWZ0F09AanlF3RAJ/JNyFnIma2JTYIVKEUP"
        crossorigin="anonymous"></script>

<!-- Only for lines, bands and markers: the annotation plugin, after Chart.js. -->
<script src="https://static.knobby.io/lib/chartjs-plugin-annotation-3.1.0.js"
        integrity="sha384-3N9GHhCtN3CQef6tNfqgZlv7sQLYIkcChN+uaTZ7xVdzKYp/SjBNPxa92+hM7EAY"
        crossorigin="anonymous"></script>

<!-- Only for zoom and pan: the zoom plugin, after Chart.js, and Slider for the range slider. -->
<script src="https://static.knobby.io/lib/chartjs-plugin-zoom-3.0.2.js"
        integrity="sha384-2Sy2OtYjj5HL+3RIPPXqceG6z7wB+96eO7Ud1ZMQiOBCNzt/WSq6zNPfwQWdtrVY"
        crossorigin="anonymous"></script>
<link rel="stylesheet" href="components/slider/slider.css">
<script src="components/slider/slider.js"></script>

<!-- Only for markers: HoverCard shows a marker's details. -->
<link rel="stylesheet" href="components/hovercard/hovercard.css">
<script src="components/hovercard/hovercard.js"></script>

<link rel="stylesheet" href="components/chartpanel/chartpanel.css">
<script src="components/chartpanel/chartpanel.js"></script>
```

If Chart.js is missing at instantiation time, the panel renders a literate error block instead of throwing — the same shape as `CodeEditor` does for missing CodeMirror.

A chart with lines, bands or markers also needs the `chartjs-plugin-annotation` plugin, loaded after Chart.js. It registers itself with Chart.js as it loads. A chart without them does not need it. If a chart has lines, bands or markers and the plugin is missing, the panel shows "The chart annotation plugin is not loaded." in place of the chart. It does not draw the chart without them.

A chart with a time axis also needs Luxon (`window.luxon`) and its date adapter, `chartjs-adapter-luxon`, loaded after Chart.js. The adapter sets Chart.js's date adapter as it loads, and publishes no global. A chart without a time axis needs neither. If a chart has a time axis and no date adapter is loaded, the panel shows "The Chart.js date adapter is not loaded." in place of the chart. A time string, `xAxis.timeZone` or `xAxis.dataTimeZone` without Luxon throws, and the error names Luxon.

A page that loads the date-fns adapter from `/lib/chartjs-adapter-date-fns-3.0.0.js` and gives its times as numbers or `Date` objects keeps working, in the viewer's zone, while that file is retained, until 2027-02-19. Time strings and time zones need Luxon.

A zoomable chart also needs the `chartjs-plugin-zoom` plugin (`window.ChartZoom`), loaded after Chart.js. It registers itself with Chart.js as it loads. A chart that does not zoom does not need it. If a chart is zoomable and the plugin is missing, the panel shows "The chart zoom plugin is not loaded." in place of the chart. A zoomable chart also needs the Slider component, for its range slider. If `window.createSlider` is missing, the panel shows "Slider is not loaded." in place of the chart.

A chart with markers also needs the HoverCard component, which shows a marker's details. A chart without markers does not need it. If a chart has markers and `window.createHoverCard` is missing, the panel shows "HoverCard is not loaded." in place of the chart. Once the lines, bands or markers that need a missing part are gone, the chart draws again.

If Chart.js cannot get a drawing context from the canvas, it only logs. The panel then shows "ChartPanel failed to render." with the reason, and keeps no chart.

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
| `kind`              | see [Kinds](#kinds)                                       | required       | Chart kind. |
| `categories`        | `string[]`                                                | required       | x-axis labels, or the slices of a pie, donut or polar chart, or the spokes of a radar. A scatter or bubble chart ignores them: pass `[]`. |
| `series`            | `Array<ChartPanelSeries \| ChartPanelPointSeries>`        | required       | One or more series. A scatter or bubble chart takes `ChartPanelPointSeries`, every other kind `ChartPanelSeries`. A pie, donut, polar or waterfall chart takes exactly one. |
| `yAxis`             | `{min?, max?, integer?, label?, format?, grid?}`          | —              | The value axis. `label` is drawn as the axis title. On a horizontal bar chart it is the axis along the bottom. On a radar or polar chart it is the round axis. |
| `xAxis`             | `{label?, grid?, rotate?, type?, maxGap?, format?, timeZone?, dataTimeZone?}` | —              | The category axis, or the x axis of a scatter or bubble chart. `label` is drawn as the axis title. `type: "time"` makes it a time axis on a line, area, sparkline or bar chart, with `maxGap` and `format`. See [Time axis](#time-axis). |
| `showLegend`        | `boolean`                                                 | `series.length > 1`, and always on a pie, donut or polar chart, never on a waterfall | Show legend. |
| `showValueLabels`   | `boolean`                                                 | `false`        | Prints each value over its bar or point, in a bar, line, area, scatter, bubble, waterfall or combo chart. Other kinds ignore it. A series of more than 2000 values gets none. |
| `stack`             | `"stacked" \| "percent"`                                  | —              | Stacks the series of a bar or area chart. `"percent"` shows each as its share of the category's total, from 0 to 100, and needs values of 0 or more. Other kinds ignore it. |
| `horizontal`        | `boolean`                                                 | `false`        | Draws a bar chart's bars across. Other kinds ignore it. |
| `y2Axis`            | `{min?, max?, integer?, label?, format?, grid?}`          | —              | The second value axis of a combo chart, on the right, for the series with `axis: "y2"`. Its grid lines are not drawn across the plot. |
| `centerLabel`       | `string`                                                  | —              | Text in the hole of a donut, such as the total. The chart's label says it too, for screen readers. Other kinds ignore it. |
| `totals`            | `string[]`                                                | —              | The categories of a waterfall that show the running total. Each one's value must be 0. Other kinds ignore it. Set when the chart is made: `setData` does not change it. To change the totals, destroy the chart and make a new one. |
| `lines`             | `ChartPanelLine[]`                                        | —              | Lines across the chart at a value, such as a threshold or a target. Needs the annotation plugin. See [Lines and bands](#lines-and-bands). |
| `bands`             | `ChartPanelBand[]`                                        | —              | Shaded ranges across the chart, such as a normal range. Needs the annotation plugin. See [Lines and bands](#lines-and-bands). |
| `markers`           | `ChartPanelMarker[]`                                      | —              | Events at categories, such as deploys and incidents, each with a card of its details. Needs the annotation plugin and HoverCard. See [Markers](#markers). |
| `onSelect`          | `(selection: ChartPanelSelection) => void`                | —              | Called when a person chooses a bar, point or slice, by a click, or by `Enter` or `Space` after the arrow keys. With it, the chart takes the keyboard focus. See [Choosing an item](#choosing-an-item). |
| `onMarker`          | `(marker: ChartPanelMarker) => void`                      | —              | Called with a copy of a marker when a person chooses it, by a click, or by `Enter` or `Space` after the arrow keys. With it, the chart takes the keyboard focus. See [Markers](#markers). |
| `selectable`        | `boolean`                                                 | `false`        | Lets a person choose a bar, point or slice for the `select` event, and a marker for the `marker` event, when there is no `onSelect` or `onMarker`, as on an agent's chart. |
| `zoomable`          | `boolean`                                                 | `false`        | Lets a person zoom and pan a line, area or bar chart with a time axis. Needs the zoom plugin and Slider. Other kinds ignore it. See [Zoom and pan](#zoom-and-pan). |
| `onRange`           | `(range: ChartPanelRange) => void`                        | —              | Called with the range a person picked, with `Shift` and a drag once the chart has zoomed to it, or with the "Pick the times shown" button. See [Zoom and pan](#zoom-and-pan). |
| `linkGroup`         | `string`                                                  | —              | Links the chart to every chart on the page with the same name. Charts with a time axis share a crosshair, and the zoomable ones the span shown. Other kinds ignore it. See [Linked charts](#linked-charts). |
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
| `intent` | `"primary"\|"success"\|"warning"\|"danger"\|"info"\|"neutral"`        | Maps to a `--theme-*` colour. If omitted, the series takes the next colour in the order primary, success, warning, danger, neutral. A pie, donut or polar chart colours each slice in that order instead, and ignores it. |
| `type`   | `"bar"\|"line"`                                                       | In a combo chart, bars or a line. Default `"bar"`. A line draws over the bars. Other kinds ignore it. |
| `axis`   | `"y"\|"y2"`                                                           | In a combo chart, `"y2"` puts the series on the second value axis. Default `"y"`. |

#### `ChartPanelPointSeries`

For a scatter or bubble chart, and for a chart with a time axis.

| Field    | Type                                  | Notes |
|----------|---------------------------------------|-------|
| `id`     | `string`                              | Stable ID, as in `ChartPanelSeries`. |
| `label`  | `string`                              | Shown in the legend and the screen-reader table. |
| `points` | `Array<{x: number, y: number, r?: number}>` | The items. `r` is the bubble's radius in pixels: required in a bubble chart, ignored in a scatter chart. On a time axis, a series may be a `ChartPanelTimeSeries` instead, whose `x` is any `ChartPanelTime` (see [Time axis](#time-axis)), with the points in time order. |
| `intent` | as above                              | The series colour. |

#### `ChartPanelSelection`

What `onSelect` and the `select` event receive.

| Field         | Type                          | Notes |
|---------------|-------------------------------|-------|
| `seriesId`    | `string`                      | The series' id. |
| `seriesLabel` | `string`                      | The series' label. |
| `index`       | `number`                      | The item's place in its series. |
| `category`    | `string \| null`              | The item's category, or `null` in a scatter or bubble chart and on a time axis. |
| `value`       | `number \| null`              | The value as given, or `null` in a scatter or bubble chart. In a waterfall, the change, or the running total for a total. In a percent stack, the value, not the share. On a time axis, the point's `y`. |
| `point`       | `{x, y, r?} \| null`          | The item in a scatter or bubble chart or on a time axis, or `null`. |

#### `ChartPanelLine`

| Field    | Type                    | Notes |
|----------|-------------------------|-------|
| `id`     | `string`                | Unique among the lines. |
| `value`  | `number \| string \| Date` | Where the line sits: a number on a value axis or a scatter or bubble chart's x axis, a category name on an axis of categories, or a `ChartPanelTime` on a time axis. |
| `label`  | `string`                | Shown at the end of the line. |
| `axis`   | `"y"\|"y2"\|"x"`        | The axis `value` is on. Default `"y"`. See [Lines and bands](#lines-and-bands). |
| `intent` | as in `ChartPanelSeries` | The line's colour. Default `"neutral"`. |

#### `ChartPanelBand`

| Field    | Type                    | Notes |
|----------|-------------------------|-------|
| `id`     | `string`                | Unique among the bands. |
| `from`   | `number \| string \| Date` | Where the range starts, as for a line's `value`. |
| `to`     | `number \| string \| Date` | Where the range ends. It may come before `from`. |
| `label`  | `string`                | Shown at the top left of the band. |
| `axis`   | `"y"\|"y2"\|"x"`        | The axis the range is on. Default `"y"`. |
| `intent` | as in `ChartPanelSeries` | The band's colour, drawn faint under the data. Default `"neutral"`. |

#### `ChartPanelMarker`

| Field         | Type                     | Notes |
|---------------|--------------------------|-------|
| `id`          | `string`                 | Unique among the markers. |
| `at`          | `string \| number \| Date` | The category the event is at, or on a time axis its time, as a `ChartPanelTime`. |
| `label`       | `string`                 | Required. The event's name: at the top of its line, the title of its card, and in the read-out. |
| `description` | `string`                 | More about the event, in its card and in the hidden table. |
| `intent`      | as in `ChartPanelSeries` | The line's colour. Default `"primary"`. |

#### `ChartPanelRange`

| Field  | Type     | Notes |
|--------|----------|-------|
| `from` | `number` | The first time in the span, in milliseconds since 1970. |
| `to`   | `number` | The last time in the span, in milliseconds since 1970. |

### Kinds

| Kind        | Draws | Data |
|-------------|-------|------|
| `bar`       | Bars across categories. `stack` and `horizontal` apply. | `ChartPanelSeries` |
| `line`      | Lines across categories. | `ChartPanelSeries` |
| `area`      | Filled lines. `stack` applies. | `ChartPanelSeries` |
| `sparkline` | A line with no axes, legend or expand button. | `ChartPanelSeries` |
| `pie`       | Each category as a slice of a circle. | One `ChartPanelSeries` |
| `donut`     | A pie with a hole, and `centerLabel` in it. | One `ChartPanelSeries` |
| `polar`     | Each category as a sector whose radius shows its value. | One `ChartPanelSeries` |
| `radar`     | Each category as a spoke, and each series as a shape over them, such as a scorecard. | `ChartPanelSeries` |
| `scatter`   | Points by two measures. | `ChartPanelPointSeries` |
| `bubble`    | Points by two measures, sized by a third. | `ChartPanelPointSeries` |
| `waterfall` | A total and the changes that make it, as floating bars: a rise in the success colour, a fall in danger, a total in neutral. `totals` names the totals. | One `ChartPanelSeries` |
| `combo`     | Bars and lines together, with each series' `type`, and an optional second value axis. | `ChartPanelSeries` |

An option that a kind does not read is ignored. Data that a kind cannot draw throws, from the factory and from `setData`: points on a kind that takes values, values on a scatter or bubble chart, other than one series on a pie, donut, polar or waterfall chart, a waterfall total whose value is not 0 or that names no category, a bubble point with no `r`, and a negative value in a percent stack. A waterfall's `totals` are set when it is made, so a waterfall whose total categories change is made again.

### `ChartPanelHandle`

| Method                                | Description |
|---------------------------------------|-------------|
| `setData(categories, series)`         | Update data. If the series have the same ids, each the same sort of series with the same `type` and `axis`, the chart updates in place with no animation. Otherwise it rebuilds. Checks the data as the factory does. |
| `setData("series", series)`           | The surface contract: the same, over the current categories. |
| `setData("lines", lines)`             | Replaces the lines, in place with no animation. Checks them as the factory does. |
| `setData("bands", bands)`             | Replaces the bands, in the same way. |
| `setData("markers", markers)`         | Replaces the markers, in the same way. |
| `setState(state, errorText?)`         | Switch lifecycle state. Drops the chart instance for non-`ready` states; re-creates it on the way back to `ready`. Handed a record (the surface contract), it does nothing. |
| `on("select", handler)`               | Subscribes to choices: the handler gets a `ChartPanelSelection`, after `onSelect`. Returns the unsubscribe. A listener alone does not let a person choose: set `onSelect` or `selectable`. A channel other than `select`, `marker` and `range` throws. |
| `on("marker", handler)`               | Subscribes to chosen markers: the handler gets a copy of the `ChartPanelMarker`, after `onMarker`. Returns the unsubscribe. A listener alone does not let a person choose: set `onMarker` or `selectable`. |
| `on("range", handler)`                | Subscribes to picked ranges: the handler gets a `ChartPanelRange`, after `onRange`. Returns the unsubscribe. |
| `getRange()`                          | The `ChartPanelRange` a zoomable chart shows, or `null` on a chart that does not zoom or is not drawn. |
| `setRange(from, to)`                  | Zooms a zoomable chart to show `from` to `to`, each a `ChartPanelTime`. The span is kept within the data, and is no narrower than the smallest gap between two points. Sends no event. Throws on a chart that does not zoom, and when `from` is not before `to`. |
| `resetZoom()`                         | Zooms a zoomable chart out to all its times. Sends no event. Throws on a chart that does not zoom. |
| `getState()`                          | Returns `{}`: a choice is an event, not state. |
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

## Lines and bands

A line marks one value across the chart, such as a threshold, a target or a service level objective. A band shades a range, such as the normal range of a value, or the days of an incident.

```js
createChartPanel({
    container, kind: "line", ariaLabel: "Response time",
    categories: ["Mon", "Tue", "Wed", "Thu", "Fri"],
    series: [{ id: "p95", label: "p95", data: [210, 240, 520, 260, 230] }],
    yAxis: { format: (v) => `${v} ms` },
    lines: [{ id: "slo", value: 300, label: "SLO", intent: "danger" }],
    bands: [
        { id: "normal", from: 150, to: 250, label: "Normal", intent: "success" },
        { id: "incident", from: "Wed", to: "Wed", axis: "x", label: "Incident", intent: "warning" },
    ],
});
```

- **Axis.** `"y"`, the default, is the value axis, and `"y2"` a combo chart's second value axis. `"x"` is the axis of categories, or a scatter or bubble chart's x axis. As with `yAxis` and `xAxis`, a horizontal bar chart keeps these meanings, so `"y"` is still the value axis, now along the bottom.
- **Kinds.** Bar, line, area, sparkline, scatter, bubble, waterfall and combo charts draw them. Pie, donut, polar and radar charts have no straight axis and ignore them.
- **Look.** A line is dashed, in its intent's colour, over the data, with its label at its end. A band is its intent's colour, faint, under the data, with its label at its top left. The value axis stretches to show a line or band past the data, so a target above every value still shows.
- **Categories.** A band over categories covers its first and last category whole, so a band from `"Wed"` to `"Wed"` covers Wednesday's bar. A line or band that names a category the chart does not have is not drawn, and is not in the table. So a dashboard that rolls its categories forward keeps its lines, and each shows again once its category is back.
- **Errors.** These throw, from the factory and from `setData`: a position that is not a finite number on a value axis or a scatter or bubble chart's x axis, a position that is not a category name on an axis of categories, `"y2"` on a kind other than combo, and two lines or two bands with one id.
- **Changes.** `setData("lines", lines)` and `setData("bands", bands)` replace them in place, with no animation. New categories redraw them.
- **Screen readers.** A second hidden table, "Reference lines, bands and markers", lists each line and band the chart draws: its label, "Line" or "Band", and where it is, in the axis's format. It stays when the main table becomes a summary.

## Markers

A marker is an event at a category, such as a deploy, an incident or a config change. Each is a solid line across the plot with its label at the top, and a card of its details.

```js
createChartPanel({
    container, kind: "line", ariaLabel: "Errors by day",
    categories: ["Mon", "Tue", "Wed", "Thu", "Fri"],
    series: [{ id: "err", label: "Errors", data: [12, 14, 48, 31, 13] }],
    markers: [
        { id: "deploy", at: "Tue", label: "Deploy v2.4", description: "Rolled out the new checkout service." },
        { id: "incident", at: "Wed", label: "Incident", intent: "danger" },
    ],
    onMarker: (m) => openTimeline(m.id),
});
```

- **Kinds.** Bar, line, area, sparkline, waterfall and combo charts draw them: the kinds with an axis of categories. Scatter, bubble, pie, donut, polar and radar charts ignore them. On a horizontal bar chart, a marker's line lies across, at its category.
- **Look.** A marker's line is solid, in its intent's colour, over the data, so it stands apart from a dashed reference line. Its label is at the top of the line, or at the left on a horizontal bar chart. Its description shows only in its card.
- **Card.** HoverCard shows the label, the category and the description, when the pointer is on the line or its label, and when the arrow keys reach the marker.
- **Choosing.** With `onMarker`, or with `selectable: true`, a click on a marker's line or label chooses it, and so do `Enter` and `Space` when the arrow keys are on it. `onMarker` hears first, then each `marker` listener, each with its own copy. A click on a marker never also chooses the bar under it. Markers alone do not put the chart in the tab order: a chart with markers but no `onSelect`, `onMarker` or `selectable` stays an image, and its card shows on hover.
- **Keyboard.** The markers are a row after the last series, in the order of their categories. `ArrowDown` past the last series reaches the first marker at or after the highlighted category. `ArrowLeft`, `ArrowRight`, `Home` and `End` move along the markers, and `ArrowUp` goes back to the last series, at the marker's category. A live region reads the marker out, such as "Marker: Deploy v2.4, Tue".
- **Categories.** A marker at a category the chart does not have is not drawn, and is not in the table, as a line or band is not. 31.4.3 adds a time axis, and then `at` also takes a time.
- **Errors.** These throw, from the factory and from `setData`: a list that is not an array, two markers with one id, an `at` that is not a string, and a `label` that is not a string.
- **Changes.** `setData("markers", markers)` replaces them in place, with no animation. New categories redraw them.
- **Screen readers.** Each drawn marker is a row of the "Reference lines, bands and markers" table: its label, "Marker", its category, and its description, under "Details".

## Time axis

With `xAxis: { type: "time" }`, a line, area, sparkline or bar chart places each point at its time. Each series is a `ChartPanelTimeSeries`, whose `points` are `{ x, y }`, and `categories` is ignored. `x` is a `ChartPanelTime`:

- a number, milliseconds since 1970, as `Date.getTime()` gives;
- an ISO 8601 string, such as `"2026-12-01T10:00:00Z"` or `"2026-12-01T15:30:00+05:30"`;
- an SQL timestamp string, such as `"2026-12-01 10:00:00"`, as a database writes one;
- a `Date`.

```js
createChartPanel({
    container, kind: "line", ariaLabel: "p95 response time", categories: [],
    xAxis: { type: "time", maxGap: 2 * 3600000, timeZone: "UTC" },
    yAxis: { format: (v) => `${v} ms` },
    series: [{ id: "p95", label: "p95", points: rows.map((r) => ({ x: r.recorded_at, y: r.p95 })) }],
});
```

- **Time zones.** A string with `Z` or an offset is exact. A string with no zone is read in `xAxis.dataTimeZone`, which is `"UTC"` by default, since most backends store UTC. `xAxis.timeZone` is the zone the ticks, the tooltip, the read-out and the table show, and is the viewer's own by default. Each takes `"local"`, `"UTC"` or an IANA zone such as `"Asia/Kolkata"`, and an unknown zone throws. With a zone set, the tooltip and the table add its name, such as "UTC".
- **The choice.** `onSelect` and the `select` event give `point.x` in milliseconds, whatever form the host gave. `index` is the point's place in the host's series.

- **Gaps.** A gap in the samples shows as distance along the axis. With `maxGap`, in milliseconds, a line breaks where two points are further apart than that. By default it joins every point.
- **Labels.** Chart.js chooses the tick unit, in `xAxis.timeZone`. The tooltip's title, the read-out and the table write a time with `xAxis.format` when given, and otherwise as a medium date and time. Bars take one label each, in the unit of their spacing.
- **Downsampling.** A line, area or sparkline of more than 2000 points is drawn with Chart.js's decimation, by `min-max`, which keeps each peak and trough. The arrow keys walk the drawn points, and a choice gives the host's own point and its place in the series. Bars are never downsampled.
- **Lines, bands and markers.** A line's `value`, a band's `from` and `to` with `axis: "x"`, and a marker's `at` are times. The axis stretches to show a line or band, as a value axis does. A marker outside the times of the data is not drawn, and is not in the table.
- **Errors.** These throw, from the factory and from `setData`: a series of `data` in place of `points`, an `x` that is not a time, a `y` that is not a finite number, and points out of time order. Equal times are allowed.
- **Ignored.** `stack` and `horizontal` are ignored on a time axis. Combo, waterfall, scatter and bubble charts ignore `xAxis.type`.
- **Screen readers.** The table has a row for each point: the series, the time and the value.

## Zoom and pan

With `zoomable: true`, a person can zoom and pan a line, area or bar chart with a time axis. A sparkline, a chart of categories and the other kinds ignore it.

```js
createChartPanel({
    container, kind: "line", ariaLabel: "Request rate", categories: [],
    xAxis: { type: "time" }, zoomable: true,
    series: [{ id: "rate", label: "Requests a minute", points }],
    onRange: ({ from, to }) => dashboard.filter(from, to),
});
```

- **Mouse.** A drag pans a zoomed chart. `Shift` and a drag pick a range: the chart zooms to it, and `onRange` hears it, then each `range` listener. The range is a `ChartPanelRange`, `{ from, to }`, in milliseconds since 1970. A click that ends a pan or a pick chooses nothing.
- **Buttons.** A row under the chart holds "Zoom in", "Zoom out", "Show all times" and "Pick the times shown". Zoom in and out halve and double the span, around its middle. "Pick the times shown" sends the span in view, or all the data's times, as a brush does, so a person with one finger or a keyboard can pick a range too. A button that would do nothing has `aria-disabled="true"`, and keeps the focus.
- **Range slider.** The zoom bar also holds a range slider of all the chart's times. Its thumbs, "Start of the times shown" and "End of the times shown", mark the span in view, and a drag or a key on a thumb moves it. An arrow key moves a thumb by a hundredth of all the times, and `PageUp` and `PageDown` by a tenth. The thumbs follow every other zoom and pan. A screen reader reads each thumb's time. A thumb sends no `range`, as a pan sends none.
- **Keyboard.** The chart is in the tab order. `+` zooms in, `-` zooms out, and `0` shows all times, as on Timeline and Gantt. When an arrow key moves past the edge of a zoomed chart, the chart pans just enough to show the next point. `Home` and `End` reach the first and last point.
- **Wheel and touch.** An embedded chart never stops the page scroll (`TOUCH_EXPERIENCE.md` section 6.5): the wheel scrolls the page, and a pinch zooms the page. A finger's drag does not pan it. An expanded chart zooms with `Ctrl` and the wheel, a trackpad pinch, or a pinch, and pans with one finger.
- **Limits.** The span stays within the data, and is no narrower than the smallest gap between two points. A line or band beyond the data stretches the axis, and the span can reach it.
- **The span is kept.** New data in place, a rebuild after a state change, and a new theme keep the span, within the new times.
- **The read-out.** A zoom from the buttons, the keys or a pick is read out, such as "Showing Dec 1, 2026, 6:00:00 AM to Dec 2, 2026, 6:00:00 AM".
- **The handle.** `getRange()`, `setRange(from, to)` and `resetZoom()` read and set the span. They send no event.

## Linked charts

Charts with a time axis and the same `linkGroup` are linked. A person can compare them at one point in time.

```js
createChartPanel({ container: rateEl, kind: "line", ariaLabel: "Request rate", categories: [],
    xAxis: { type: "time" }, zoomable: true, linkGroup: "service-health", series: [rate] });
createChartPanel({ container: errorsEl, kind: "bar", ariaLabel: "Errors an hour", categories: [],
    xAxis: { type: "time" }, zoomable: true, linkGroup: "service-health", series: [errors] });
```

- **Crosshair.** The time under the pointer on one chart shows on each chart of the group as a dashed line. The other charts also highlight the nearest point of each series, with their tooltip. Leaving the plot clears them. A time outside the span a chart shows draws nothing there.
- **Keyboard.** The arrow keys on one chart show the time of the item, or the marker, on the others.
- **Zoom.** When a zoomable chart of the group zooms or pans, each other zoomable chart shows the same span, within its own times. Only the chart a person brushed sends `range`. A zoomable chart added to a zoomed group shows the group's span.
- **Scope.** The group is every chart on the page with that name. A chart of categories ignores `linkGroup`. `destroy()` takes a chart out of its group.

## Choosing an item

With `onSelect`, or with `selectable: true`, a person can choose a bar, a point or a slice. A listener on the `select` event alone does not do it, since an agent's host listens to every channel, whether or not the agent asked for the event. Over A2UI, an agent sets `selectable` with its `onSelect` action.

- **Pointer.** A click or a tap on an item chooses it. The pointer is a hand over an item. A click on empty space chooses nothing.
- **Keyboard.** The chart is in the tab order. On focus, the first item of the first series is highlighted, as a hover would, with its tooltip, and a live region reads it out, such as "Errors, Tue: 9". `ArrowLeft` and `ArrowRight` move along the series, `Home` and `End` go to its first and last item, and `ArrowUp` and `ArrowDown` move to the series before or after. The keys stop at the ends. `Enter` or `Space` chooses the item. New data keeps the highlight on an item that still exists.
- **Roles.** A chart that takes a choice is `role="application"` with `aria-roledescription="chart"`, so a screen reader passes the arrow keys to it. A chart with neither `onSelect` nor `selectable` stays `role="img"`, out of the tab order, as before. The hidden table stays the way to read every value.

## Pointer and touch

`TOUCH_EXPERIENCE.md` section 6.5 applies.

- **Embedded.** A vertical drag scrolls the page, and a pinch zooms the page (`touch-action: pan-y pinch-zoom`). A horizontal drag moves Chart.js's tooltip. An embedded chart never stops the page scroll.
- **Tooltip.** A tap on a bar or a point pins Chart.js's tooltip, and a tap on the plot's background removes it. A tap outside the plot, on an axis or the padding, leaves it. With a mouse, the tooltip follows the pointer.
- **Legend.** A tap or a click on a legend item shows or hides its series.
- **Expand.** The button at the top right opens the chart to fill the window, over the page and under the dialogs. The same button closes it, and so does `Escape`, wherever the focus is. `Escape` then goes no further, so a dialog around the chart stays open. Focus moves to the button. The page behind the chart is not locked, and a chart inside an element with a `transform` fills that element, not the window, as MarkdownEditor's full screen does. With a mouse, the button shows on the chart's hover or the button's focus. On a device without hover it always shows. Under a coarse pointer it is 44 px.
- **Choose.** With `onSelect`, a tap or a click on a bar, point or slice chooses it (see [Choosing an item](#choosing-an-item)). With `onMarker`, a tap or a click on a marker's line or label chooses it (see [Markers](#markers)).
- **Zoom.** A chart that does not zoom has no zoom buttons, and no drag. A zoomable chart follows the [Zoom and pan](#zoom-and-pan) rules: an embedded one leaves the wheel, a pinch and a finger's drag to the page, and an expanded one takes them (`touch-action: none`). Its buttons and its range slider are the tap alternatives to a pinch (section 8). Under a coarse pointer the buttons are 44 px. A sideways drag on the range slider moves a thumb, and a vertical drag scrolls the page.

## Performance

- ResizeObserver on the container, debounced at 100 ms.
- `setData` with the same series IDs reuses the Chart.js instance and calls `update("none")` — single-frame swap, no animation.
- Initial render < 50 ms for 30 datapoints (target).
- Large data. Three limits keep a large chart usable on a slow computer. Each comes from the benchmark on #347 (`npm run bench:chartpanel`):
  - Above 2000 values (series times points), the chart draws without animating.
  - Above 2000 points in a series, a line has no dots and no curve. The tooltip still marks the point under the pointer.
  - Above 1000 values, the screen-reader table holds a summary of each series in place of every value (see Accessibility).
- On a time axis, a line of more than 2000 points is downsampled by Chart.js, keeping each peak and trough (see [Time axis](#time-axis)).
- Wrapper is ≤ 8 KB gzip; Chart.js itself is the consumer's load (caches across apps).

## Accessibility

- `ariaLabel` is **required** by the TS type — the chart announces itself.
- The canvas wrap has `role="img"` and the `ariaLabel`. The root is a `figure` with the same label, so the expand button and the table sit beside the image. An image's children are presentational in ARIA.
- The expand button's name is "Expand the chart", and "Close the expanded chart" while open, with `aria-expanded`.
- A visually-hidden `<table>` (`fallbackTable: true`, default) renders the same data for screen-reader users. Disable only if the data is also presented elsewhere on the page.
- Above 1000 values, the table lists a summary of each series: its number of points, lowest, highest, mean, first and last value. Its caption says the chart has too many values to list. A table that long took seconds to lay out on a slow computer, and no one reads it out in full. A host whose readers need every value should offer the data as a download or a grid.
- With the system's reduced-motion setting on, the chart draws and redraws without animation.
- A chart that takes a choice is an application in the tab order, moved through with the arrow keys and read out by a live region (see [Choosing an item](#choosing-an-item)). One that does not stays an image.
- Lines, bands and markers are in a second hidden table (see [Lines and bands](#lines-and-bands) and [Markers](#markers)). The arrow keys reach the markers on a chart that takes a choice.
- A scatter or bubble chart's table lists each point with its measures. A waterfall's table lists the changes and the running total.
- Tooltips are themed (`--theme-surface-raised-bg` / `--theme-border-color` / `--theme-text-primary`).

## Limitations

- Grouped bars are the default for several series. There is no grouped-and-stacked mix.
- A pie, donut or polar chart takes one series, so there are no rings of several series.
- A waterfall's `totals` are set when the chart is made. `setData` cannot change them, and it throws if a total is no longer one of the categories. To change the totals, destroy the chart and make a new one.
- `exportSVG` not provided.
- In Safari on macOS, a trackpad pinch over an expanded chart zooms the page, not the chart. Safari sends `gesturechange` for it, which the zoom plugin does not read. `Ctrl` and the wheel, the buttons and the keys zoom the chart there.
- Combo, waterfall, scatter and bubble charts have no time axis.

## See also

- [`gauge`](../gauge/) — single-value radial/linear/tile gauge for a single metric (use this when a chart would be overkill).
- [`metriccard`](../metriccard/) — KPI strip cards (often paired with ChartPanel on dashboards; ADR-129).
- [`hovercard`](../hovercard/) — the card that shows a marker's details.
