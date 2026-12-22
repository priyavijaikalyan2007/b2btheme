<!--
SPDX-FileCopyrightText: 2026 Priya Vijai Kalyan <priyavijai.kalyan2007@proton.me>
SPDX-FileCopyrightText: 2026 Outcrop Inc
SPDX-License-Identifier: MIT
-->

# ChartPanel — per-component progress log

Resume-friendly session log for the ChartPanel component (slug `chartpanel`). For the API spec see `components/chartpanel/README.md`; for the design rationale see ADR-130 in `agentknowledge/decisions.yaml`.

## Status (as of 2026-04-27)

- **Shipped:** 2026-04-27 (ADR-130).
- **Tests:** 23 component tests with a Chart.js mock, all green.
- **Build:** `npm run build` clean. Dist artifacts at `dist/components/chartpanel/{chartpanel.css, .js, .d.ts}`. Built JS ~9 KB raw / **3.1 KB gzip** (target was ≤8 KB gzip; comfortable headroom).
- **Adopted by:** none yet. First adopter target: Tenant Admin analytics pages (`frontend/admin/analytics-*.html`). Subsequent adopters: Strukture analytics, Diagrams metrics overlay.
- **External dependency:** `window.Chart` (Chart.js >= 4.4, < 5). Vendored at `dist/vendor/chart.js/chart.umd.min.js` for our own demos via `npm run copy:js`.
- **Stencil:** Tier C entry in `stencils-ui-components.ts` with custom render fn (axis frame + bars + gridlines).
- **Component Studio:** entry in the *Feedback* category.
- **Demo:** `demo/components/chartpanel.html` (standalone) + section in `demo/all-components.html`.

## Origin

Filed by the apps team on 2026-04-27 in `specs/2026-04-27-tenant-admin-cdn-components.md` together with MetricCard. Initial spec asked for Chart.js to be bundled inside the wrapper; UI-team review re-routed to the established external-globals pattern.

## Decisions captured

| Decision | Outcome |
|---|---|
| Chart.js loading | **ADR-028 external-globals pattern** — wrapper reads `window.Chart`, host loads Chart.js separately. Same as CodeMirror via `codeeditor.ts`, marked / hljs / katex / mermaid / Viz via `markdownrenderer.ts`. Bundling inside would have required adding esbuild / rollup to the build pipeline (currently just tsc + wrap-iife.sh + sass) for one component. |
| Slug | Renamed from spec's `Chart` to **`chartpanel`** to avoid shadowing the global `Chart` constructor that Chart.js installs on `window`. Pattern matches `helpdrawer` / `commandpalette` / `formdialog` (descriptive of role, not dependency). |
| Theme awareness | Resolve `--theme-*` tokens via `getComputedStyle(documentElement)` at every render. `MutationObserver` on `<html>[data-bs-theme]` (`themetoggle.ts:219` is the canonical writer) re-renders without animation on theme toggle. |
| `setData` semantics | Same series IDs → in-place `chart.update("none")` (no animation, single frame, no jank on poll-driven dashboards). Different IDs → rebuild Chart.js instance. |
| Required `ariaLabel` | TS-enforced. Chart is not decorative. Visually-hidden `<table>` fallback default-on for screen readers. |
| `exportSVG` | Dropped. Chart.js renders to canvas; SVG is non-trivial. Server-side path is the option for callers who need SVG. |
| Hex fallback constants | Kept (`FALLBACK_INTENT_HEX` in `chartpanel.ts`). Only fire when `getComputedStyle` returns empty (jsdom, very early page load). Runtime paint always tries `--theme-*` first. ADR-130 amended with this rationale so the next reader doesn't flag it as drift. |
| Demo Chart.js source | Switched from CDN (`cdn.jsdelivr.net`) to vendored (`dist/vendor/chart.js/chart.umd.min.js`) after the user reported the literate error in environments where the CDN was blocked or offline. Mirrors the existing Bootstrap vendoring (`copy:js` step). |
| Synthetic missing-dep demo card | Removed. Logged a `[ERROR]` console line indistinguishable from a real failure, and left a tempting `delete window.Chart` snippet on a public demo. Literate error path is documented in the README. |

## Tooltip on sparkline

Chart.js tooltips are enabled on sparkline as well (`tooltip.enabled: true`). Originally written as `!isSpark || true` which always evaluates `true` — caught in advisor review and simplified.

## Open / parked

- Pie, donut, radar and stacked bars are no longer parked: 31.4.1 built them (see Kinds and choices).
- The range slider is part 2 of step 4 of 31.4.3, and linked charts step 5. `onRange` and `setRange` let a host keep charts in step today.
- A time axis on combo, waterfall, scatter and bubble charts is not built. Ask when one is needed.
- Server-side SVG export path — out of scope; document if/when an adopter needs it.

## Files

**New**
- `components/chartpanel/chartpanel.ts` (~600 lines)
- `components/chartpanel/chartpanel.scss`
- `components/chartpanel/chartpanel.test.ts` (23 tests)
- `components/chartpanel/README.md`
- `demo/components/chartpanel.html`
- `specs/chartpanel.md` (this file)

**Modified**
- `package.json` — `chart.js@^4.4.7` devDep + `copy:js` mirrors `node_modules/chart.js/dist/chart.umd*.js` to `dist/vendor/chart.js/`.
- `components/diagramengine/src/stencils-ui-components.ts` — Tier C entry + custom render fn.
- `components/diagramengine/diagramengine.ts` — regenerated by `bundle-diagramengine.sh`.
- `components/diagramengine/diagramengine-embed.test.ts` — pinned shape counts bumped (+1).
- `demo/all-components.html` — new `#chartpanel-section` + Chart.js script tag.
- `demo/index.html` — demo card.
- `demo/studio/component-studio.html` — Feedback-category entry + Chart.js script tag.
- `agentknowledge/decisions.yaml` — ADR-130 (with hex-fallback amendment).
- `agentknowledge/concepts.yaml` — `ChartPanel` concept.

## Large data (2026-12-19, part 2 of #347)

The benchmark on #347 found that ChartPanel slowed past 100 ms at about 1000 values with the CPU slowed 4 times. The hidden table was the largest single cost. These decisions follow from it.

| # | Decision | Choice |
|---|---|---|
| L1 | Limits as constants or options | Module constants, not options. An option is permanent API, and the right limits may move once #347 sets its budgets. Each constant's comment names the measurement behind it. |
| L2 | Animation | Off above 2000 values (`ANIMATE_MAX_VALUES`). At 5000 values the first animation blocked input for 500 to 660 ms on a line, area or sparkline. At 2000 it blocked none. |
| L3 | Dots and curve | Off above 2000 points in one series (`DOTS_MAX_POINTS`). At 10,000 points they doubled the redraw, from 116 to 216 ms. At 2000 they cost nothing measurable. The hover dot stays, so the tooltip still marks its point. Each series is judged alone. |
| L4 | Screen-reader table | Above 1000 values (`TABLE_MAX_VALUES`), a summary row for each series: points, lowest, highest, mean (to two places), first and last, with a caption that says why. A cut-down list of the first values was the other choice. It would read as complete when it is not, and the first values of a time series are seldom the ones that matter. A full table of 10,000 values cost 1.2 seconds. A gap (a value that is not a finite number) is left out of the summary. |
| L5 | Downsampling | Not here. Chart.js's decimation needs a linear or time x axis, and ChartPanel's x axis is a category axis. It comes with the time axis (31.4.3, T7). |

Ribbon: no change. These are internal limits, with no new option or control.

## Kinds and choices (2026-12-19, 31.4.1)

MASTER_COMPONENT_LIST 31.4.1 asked for the kinds Chart.js draws without a plugin. After the benchmark on #347, the owner also asked for a way to react to a click, to filter or focus other charts.

| # | Decision | Choice |
|---|---|---|
| K1 | Shapes and variants | The owner chose kinds for shapes and options for variants. New kinds: `pie`, `donut`, `polar`, `radar`, `scatter`, `bubble`, `waterfall`, `combo`. New options: `stack` (`"stacked"` or `"percent"`, bar and area), `horizontal` (bar), `y2Axis` with a series `type` and `axis` (combo), `centerLabel` (donut). |
| K2 | Points | The owner chose a `points` field. Scatter and bubble take `ChartPanelPointSeries { id, label, points: [{ x, y, r? }], intent? }`, so `ChartPanelSeries.data` stays required for every other kind. `categories` stays required, and a point kind ignores it. |
| K3 | Waterfall totals | The owner chose to name the total categories in `totals`. Each total's value must be 0, and the chart works out the running total. A rise is success, a fall danger, a total neutral. One series only. `totals` is set when the chart is made, and the owner confirmed this on 2026-12-20. The README says so on the option and under Limitations. |
| K4 | Options a kind does not read | Ignored, and documented on each option. Data a kind cannot draw throws, from the factory and from `setData`. Throwing on an unread option would also break the catalog sampler, which varies every prop not held. |
| K5 | Slice kinds | Pie, donut and polar take exactly one series and colour each slice from the palette order. Several series would draw rings whose labels the legend cannot show. A series `intent` there is ignored. |
| K6 | Palette (#351) | The automatic order drops `info`, which draws in primary since the theme has no info colour, so the first two series were the same colour. The order is primary, success, warning, danger, neutral. A series that names `info` keeps its colour. This recolours the second and later series of an existing chart with no intents. |
| K7 | Percent stack | ChartPanel works out each share. Chart.js has no percent stacking. The axis runs from 0 to 100 with a % sign. The tooltip gives the share and the value, the table and the choice give the value. Values must be 0 or more. |
| K8 | Horizontal | `indexAxis: "y"`. `yAxis` still describes the value axis, now along the bottom, so a host's options mean the same thing either way. |
| K9 | Value labels and the center label (#349) | Inline Chart.js plugins, with no new served library. Value labels print on bar, line, area, scatter, bubble, waterfall and combo, and skip a series of more than 2000 values. The donut's center label is also added to the chart's accessible label. The axis `label` options become Chart.js axis titles. |
| K10 | Choosing (`onSelect`, `select`) | An event, not state: `getState()` is `{}`. The payload is `ChartPanelSelection`, with nulls for the fields a kind does not have. `onSelect` hears first, then each listener. The manifest moves to surface conformance, with one `series` slot drawn over the current categories. A person can choose only with `onSelect` or `selectable: true`, as MetricCard's `onClick` or `clickable`. A listener alone does not count: the A2UI adapter subscribes to every declared channel, so every agent's chart would have become a tab stop whose Enter went nowhere. An agent sets `selectable` with its `onSelect` action. |
| K11 | Keyboard | A cursor of series and item. The arrow keys, Home and End move it, and Enter or Space chooses. The highlight is Chart.js's own active element and tooltip, so it works the same on a bar, a point and a slice. It redraws with `render()`, not `update("none")`, which would re-read every value on each key. |
| K12 | Role | Only a chart that takes a choice becomes `role="application"` with `aria-roledescription="chart"`, in the tab order. A chart with neither `onSelect` nor `selectable` stays `role="img"`, so existing charts, and agents' charts, announce as before. |
| K13 | No drawing context (#352) | Chart.js only logs when the canvas gives no context, and returns a chart that throws on its next update. ChartPanel now shows its render error and keeps no chart. |

Ribbon: no change. A chart is not a Ribbon control, and none of these options needs one.

## Lines and bands (2026-12-20, part 1 of 2 of 31.4.2)

MASTER_COMPONENT_LIST 31.4.2 asks for reference lines, bands and event markers, drawn with `chartjs-plugin-annotation`, which `/lib/` serves from #357. The owner chose three options, `lines`, `bands` and `markers`, a new `marker` event with `onMarker`, markers in the arrow walk, and HoverCard for a marker's details. This part builds lines and bands. Part 2 builds markers.

| # | Decision | Choice |
|---|---|---|
| R1 | Shape | `lines: ChartPanelLine[]`, each `{ id, value, label?, axis?, intent? }`, and `bands: ChartPanelBand[]`, each `{ id, from, to, label?, axis?, intent? }`. The owner chose separate options over one `annotations` array, so each takes only the fields it reads. |
| R2 | Axis | `axis` is `"y"` (the default), `"y2"` or `"x"`. As with `yAxis` and `xAxis`, `"y"` is the value axis and `"x"` the axis of categories, or the x axis of a scatter or bubble chart, so a horizontal bar chart means the same thing. `"y2"` is a combo chart's second value axis. |
| R3 | Kinds | Bar, line, area, sparkline, scatter, bubble, waterfall and combo draw them. Pie, donut, polar and radar have no straight axis and ignore them, as K4 ignores an option a kind does not read. |
| R4 | Values that cannot be drawn | Throw, from the factory and from `setData`: a value that is not a finite number on a value axis or a scatter's x axis, a value that is not a string on an axis of categories, and `"y2"` on a kind other than combo. The lines and bands are held in the conformance glue, since the sampler would make them throw. |
| R5 | A category that is not on the chart | A line or band on the axis of categories that names a category the chart does not have is not drawn, and is not in the table. A dashboard that rolls its categories forward keeps its lines without a throw on each update. The plugin would otherwise add the name to the axis as a new category. |
| R6 | The plugin is optional | A chart with no lines or bands needs only Chart.js, as before. A chart with any shows ChartPanel's missing dependency error when `window["chartjs-plugin-annotation"]` is absent. Chart.js ignores the options of a plugin it does not have, so the chart would otherwise draw without them, and say nothing. |
| R7 | Look | A line is dashed, 2 pixels wide, in its intent's colour (default neutral), drawn over the data, with its label at the end in a themed box. A band is its intent's colour at 12% over the background, drawn under the data, with its label at the top left in the muted text colour. The plugin stretches the value axis to show a line or band past the data, so a target above every value still shows. |
| R8 | Changes | `setData("lines", lines)` and `setData("bands", bands)` replace them in place, with no animation, and so do the agent slots. New categories redraw them, so R5 holds after every update. |
| R9 | Screen-reader table | A second hidden table, "Reference lines and bands", one row for each drawn line or band: its label, "Line" or "Band", and its value or "from to", in the axis's format. It stays when the main table becomes a summary. |

Ribbon: no change. A chart is not a Ribbon control.

## Markers (2026-12-20, part 2 of 2 of 31.4.2)

Part 2 of 31.4.2 builds event markers, such as deploys, incidents and config changes. The owner chose the `markers` option, a new `marker` event with `onMarker`, markers in the arrow walk, and HoverCard for a marker's details.

| # | Decision | Choice |
|---|---|---|
| M1 | Shape | `markers: ChartPanelMarker[]`, each `{ id, at, label, description?, intent? }`. `at` is a category name. 31.4.3 adds a time axis, and then `at` takes a time as well, so the type widens and the name stays. `label` is required: it is the marker's name on the chart, in the card, in the read-out and in the table. |
| M2 | Kinds | Bar, line, area, sparkline, waterfall and combo draw them: the kinds with an axis of categories. Scatter and bubble have no categories, and pie, donut, polar and radar no straight axis, so they ignore markers, as K4 ignores an option a kind does not read. |
| M3 | Values that cannot be drawn | Throw, from the factory and from `setData`: a list that is not an array, two markers with one id, an `at` that is not a string, and a `label` that is not a string. A marker at a category the chart does not have is not drawn and is not in the table, as R5. |
| M4 | Look | A solid line, 2 pixels wide, across the plot at the marker's category, in its intent's colour, drawn over the data. The default intent is primary, so a marker stands apart from a dashed reference line, which defaults to neutral. The label sits at the start of the line, at the top, in a themed box with a border in the intent's colour. The description shows only in the card. A horizontal bar chart lays the line across, at its category. |
| M5 | Card | HoverCard shows a marker's label as the title, its `at` as the subtitle, and its description. It shows when the pointer is over the line or its label, and when the arrow keys reach the marker. A host-supplied card, as Heatmap's `describeCell`, is not in this part. |
| M6 | HoverCard is optional | A chart with no markers to draw needs no HoverCard, as before. A chart with any shows ChartPanel's missing dependency error when `window.createHoverCard` is absent, as R6 does for the plugin. The card is made when the chart first draws a marker, and destroyed with the chart. |
| M7 | Event | A marker is chosen by a click on its line or label, or by Enter or Space when the arrow keys are on it. `onMarker` hears the choice first, then each `marker` listener. The payload is a fresh copy of the marker. A click on a marker does not also choose the bar under it: the plugin's click hook runs before Chart.js's own, and Chart.js's skips that event. A choice is an event, not state, so `getState()` stays `{}`. |
| M8 | Who can choose | A person can choose a marker with `onMarker` or `selectable: true`, as K10. With `selectable`, an agent's chart sends `select` and `marker` both. The chart is `role="application"` in the tab order with any of `onSelect`, `onMarker` or `selectable`. Markers alone do not make it a tab stop: every agent's chart with a deploy marker would become an application whose Enter went nowhere. A chart that takes no choice still shows a marker's card on hover, and its table lists the markers. |
| M9 | Keyboard | The markers are a row after the last series, in the order of their categories. ArrowDown past the last series enters the row, at the first marker at or after the cursor's category. ArrowUp leaves it, to the last series at that marker's category. ArrowLeft, ArrowRight, Home and End move along the row. A focused marker shows its card and is read out as "Marker: label, category". Enter or Space chooses it when markers can be chosen. |
| M10 | Changes | `setData("markers", markers)` replaces them in place, with no animation, and so does the agent slot. New categories redraw them, so M3 holds after every update. The hover and click hooks are passed to every rebuild of the plugin's options, so a marker keeps its card and its click after new series or a theme change. |
| M11 | Screen-reader table | The second hidden table, now "Reference lines, bands and markers", gains a row for each drawn marker: its label, "Marker", its category, and its description in a new "Details" column, which is empty for a line or a band. |
| M12 | Hit testing | The plugin's interaction mode is `point`, so every line, band and marker under the pointer hears it. Its default, `nearest`, hands each move to one element only, so a band or a reference line could take a marker's hover. Each marker line has a hit tolerance of 8 pixels. |
| M13 | Agents | The manifest adds the `marker` channel, the `markers` slot, and HoverCard to its components, so the A2UI adapter loads hovercard.js for every agent's chart. |

Ribbon: no change. A chart is not a Ribbon control.

## Time axis (2026-12-20, step 2 of 5 of 31.4.3)

MASTER_COMPONENT_LIST 31.4.3 asks for a real time axis, zoom and pan, brushing, linked charts and downsampling. The owner chose points with a time x, a served date-fns adapter (`/lib/chartjs-adapter-date-fns`, #361), a drag that pans with Shift-drag to brush, and linked groups that share the crosshair and the zoom. The steps are: 1 the adapter, 2 the time axis and downsampling (this part), 3 the zoom plugin in `/lib/`, 4 zoom, pan, the slider and the brush, 5 linked charts.

| # | Decision | Choice |
|---|---|---|
| T1 | Shape | `xAxis.type: "time"` on a line, area, sparkline or bar chart. Each series is a `ChartPanelPointSeries`, with `points: [{ x, y }]`, and `x` is a time in milliseconds since 1970 (UTC), as `Date.getTime()` gives. `x` stays a number: a string or a `Date` would widen `ChartPanelPoint.x`, and a host that reads `x` as a number would no longer compile. A number has no time-zone question, as an ISO string without an offset has. `categories` is ignored, as on a scatter chart (K2). |
| T2 | Kinds | Line, area, sparkline and bar. The owner named line, area and bar. Sparkline is the monitoring case. Combo, waterfall, scatter and bubble ignore `xAxis.type` in this part, as K4 ignores an option a kind does not read. |
| T3 | Data that cannot be drawn | Throws, from the factory and from `setData`: a series of `data` in place of `points`, an `x` or a `y` that is not a finite number, and points out of time order. Equal times are allowed. Chart.js's downsampling needs the points in order. |
| T4 | Options a time axis does not read | `stack` and `horizontal` are ignored, as K4 says. Series with their own sample times cannot stack by place, and a horizontal time axis would need the points the other way round. |
| T5 | Gaps | The axis places each point at its time, so a gap in the samples shows as distance. `xAxis.maxGap`, in milliseconds, breaks a line where two points are further apart than that, through Chart.js's `spanGaps`. By default the line joins every point. |
| T6 | Labels | Chart.js chooses the tick unit through the adapter, in the viewer's time zone. The tooltip's title, the read-out and the table write a time with `xAxis.format` when the host gives one, and otherwise with `Intl.DateTimeFormat` (medium date and time). `xAxis.format` is a function, so it is host-only over A2UI, as `yAxis.format` is. |
| T7 | Downsampling | A line, area or sparkline of more than 2000 points in view is drawn with Chart.js's decimation, by `min-max`, which keeps each peak and trough, so a spike in a p95 line still shows. The chart sets `parsing: false` and `normalized: true` and gives Chart.js `{ x, y, i }` objects, in order, with `i` the point's place in the host's series. Bars are never decimated: Chart.js decimates only lines. |
| T8 | Choosing on a downsampled line | The arrow keys walk the points that are drawn, and a click finds a drawn point. Each drawn point carries `i`, so the read-out, `onSelect` and the `select` event give the host's own point and its place in the series. The payload has `category: null`, `value` the point's `y`, and `point: { x, y }`. |
| T9 | Lines, bands and markers | On a time axis, a line's `value` and a band's `from` and `to` with `axis: "x"` are times, as numbers, and the axis stretches to show them, as a scatter chart's x axis does. A marker's `at` is a time, as M1 promised, so `ChartPanelMarker.at` widens to `string \| number`. A marker outside the times of the data is not drawn and is not in the table, as R5 does for a category the chart does not have, so a rolling dashboard is not stretched by yesterday's deploy. The arrow keys order the markers by time. |
| T10 | The adapter is a dependency | A chart with a time axis shows ChartPanel's missing dependency error when no date adapter is loaded. ChartPanel asks Chart.js's date adapter for its formats, which throws until an adapter is loaded. The manifest adds `chartjs-adapter-date-fns` to its libraries, so the A2UI adapter loads it for every agent's chart. |
| T11 | Screen-reader table | A time chart's table has one row for each point: the series, the time and the value. Above 1000 values, the summary of each series applies, as before. |

Ribbon: no change. A chart is not a Ribbon control.

## Dates and time zones (2026-12-21, after step 2 of 31.4.3)

After #364 the owner asked for dates and timestamps, not only milliseconds, since most backends store datetimes. They chose to read a time with no zone in UTC by default, with an option, and to show a chart's times in a chosen zone, through Luxon (`/lib/luxon`, `/lib/chartjs-adapter-luxon`, #365). This replaces T1's numbers-only rule and T6's viewer-only zone.

| # | Decision | Choice |
|---|---|---|
| Z1 | Forms of a time | `ChartPanelTime` is a number (milliseconds since 1970), an ISO 8601 string (such as `"2026-12-01T10:00:00Z"`), an SQL timestamp string (such as `"2026-12-01 10:00:00"`, as a database writes one), or a `Date`. A time series takes `ChartPanelTimeSeries`, whose points are `ChartPanelTimePoint { x: ChartPanelTime, y }`. `ChartPanelPoint` keeps `x: number`, so a host that reads a scatter point's `x` as a number still compiles. A line's `value`, a band's `from` and `to` on the time axis, and a marker's `at` take a `ChartPanelTime` too. |
| Z2 | Reading a time | A string with `Z` or an offset is exact. A string with no zone is read in `xAxis.dataTimeZone`: `"UTC"` (the default), `"local"` (the viewer's zone), or an IANA zone such as `"Asia/Kolkata"`. Most backends store UTC, and a database timestamp with no zone is UTC by convention. A string that is neither form, or a `Date` that is not valid, throws and names the point, from the factory and from `setData`. ChartPanel reads each time once, when the data is set, through Luxon, and keeps milliseconds. |
| Z3 | Showing a time | `xAxis.timeZone` is the zone of the ticks, the tooltip, the read-out and the table: `"local"` (the default, the viewer's zone, as before), `"UTC"`, or an IANA zone. The ticks come from the Luxon adapter's `zone` option. The tooltip, read-out and table write a medium date and time, and add the zone's name when a zone is set. `xAxis.format` still wins. |
| Z4 | Luxon is needed for strings and zones | A string time, `dataTimeZone` or `timeZone` needs `window.luxon`, and throws a literate error without it, from the factory and from `setData`. A time zone name that Luxon does not know throws. Numbers and `Date` objects need no Luxon. So a page that loads the date-fns adapter from #361 and gives numbers keeps working, while that adapter is retained. |
| Z5 | The choice | `select` gives `point.x` in milliseconds, whatever form the host gave, so `ChartPanelSelection.point` keeps its type. `index` is the host's place in its series. A marker's payload is a copy of the marker as given. |
| Z6 | Agents | The manifest's libraries change from `chartjs-adapter-date-fns` to `luxon` and `chartjs-adapter-luxon`, so the A2UI adapter loads about 25 KB for every agent's chart, against about 12 KB. Over A2UI, a time is a number or a string, since JSON has no `Date`. |

Ribbon: no change. A chart is not a Ribbon control.

## Zoom and pan (2026-12-21, part 1 of 2 of step 4 of 31.4.3)

The owner chose a drag that pans, with Shift and a drag to brush a range, and a brush that sends a range event. `TOUCH_EXPERIENCE.md` section 6.5 gives a mouse drag on a chart to the brush, and keeps the wheel and a pinch off an embedded chart. So the mouse follows the owner's choice, and the wheel, a pinch and a finger follow section 6.5. The plugin is `chartjs-plugin-zoom` 3.0.2, served in `/lib/` (#368). Part 2 adds the range slider under the chart, through Slider.

| # | Decision | Choice |
|---|---|---|
| V1 | Opt in | `zoomable: true`, default false, so the plugin is a dependency only of a chart that zooms. A zoomable chart with no `window.ChartZoom` shows the missing part error, as a missing annotation plugin does. |
| V2 | Kinds | Line, area and bar charts with a time axis. A sparkline is too small to zoom and has no expand button. A chart of categories, and the other kinds, ignore `zoomable`, as K4 ignores an option a kind does not read. |
| V3 | Mouse | A drag pans along x (the plugin's pan, at its 10 pixel threshold). `Shift` and a drag brush a range (the plugin's drag zoom, with `modifierKey: "shift"`): the chart zooms to it, and sends it. The click that ends a pan or a brush chooses nothing: the plugin swallows it, and a marker's click hook, which runs first, checks `isZoomingOrPanning()`. |
| V4 | Wheel, pinch and finger | An embedded chart leaves the wheel, a pinch and a finger's drag to the page (section 6.5). The plugin pans with a finger unless `onPanStart` refuses a touch pointer, and it writes `touch-action: pan-y` on the canvas, which stops a pinch from zooming the page. So a small plugin of ChartPanel's own writes `pan-y pinch-zoom` on the canvas after each update, once the zoom plugin has written its value. An expanded chart turns on the wheel with `Ctrl` and the pinch, takes a finger's pan, and sets `touch-action: none`. |
| V5 | The range event | `range` fires on a brush that changed the span, and on the "Pick the times shown" button, with `{ from, to }` in milliseconds, as `select` gives `point.x` (Z5). The button sends the span in view, or all the data's times from the first point to the last, and is the tap alternative to a brush that rule 4 of section 3 asks for. `onRange` hears first, then each listener, each with its own copy. A pan, the wheel, a pinch, the zoom buttons, the keys and the handle send nothing: they change the view, and the person picked nothing. `getRange()` reads the view. |
| V6 | Buttons | Zoom in, zoom out, show all times and pick the times shown, in a row under the chart, as section 8 asks for a pinch and rule 4 for a brush. They halve and double the span around its middle. A button that would do nothing has `aria-disabled`, not `disabled`, so it keeps the focus. Under a coarse pointer they are 44 pixels. |
| V7 | Keyboard | `+`, `-` and `0`, as Timeline's and Gantt's. A zoomable chart is a tab stop, as a chart that takes a choice is. When an arrow key moves past the edge of a zoomed chart, the chart pans just enough to show the item. On a downsampled line, Chart.js draws only the points in view, so the walk stops at the edge, and the buttons and keys pan on. |
| V8 | Limits | `limits.x` is `original` at both ends, so the span stays within the data and any line or band beyond it. The narrowest span is the smallest gap between two points, so at least two points stay in view. `setRange` keeps a span within the same limits. |
| V9 | The span is kept | The panel keeps the span in view, and draws it again after a rebuild (a state change, or new series of another shape), a new theme, which replaces the chart's options, and new data in place. A `setRange` before the chart is drawn waits for the first drawing. |

Found on the way: a time-axis bar chart with `stack: "percent"` threw, because the percent check read the series' `data`, which a time series does not have (#369). It now skips the check on a time axis, as T4 says. Over A2UI, a series of points with a numeric `x` matched two arms of the catalog's `oneOf`, so an agent's scatter, bubble or millisecond time series failed. The catalog now writes that union as `anyOf` (#370). The conformance glue gives its times as ISO strings, as an agent most often sends them.

Known gaps, not built:
- Safari on macOS sends `gesturechange` for a trackpad pinch, not `Ctrl` and the wheel, and the plugin does not read it (rule 14 of section 9). There, the buttons, the keys and `Ctrl` with the wheel zoom an expanded chart.
- Section 5 names `Cmd` and the wheel on macOS. The plugin takes one modifier key, so it is `Ctrl` everywhere. A trackpad pinch in Chrome and Firefox sends `Ctrl` and the wheel.
- The plugin's pan threshold is 10 pixels for every pointer. Section 7 gives 4 pixels for a mouse.

Ribbon: no change. A chart is not a Ribbon control.

## Tech-debt
- Performance (2026-12-19, part 1 of #347): `tests/bench/chartpanel.bench.ts` (`npm run bench:chartpanel`) records the cost of each kind at sizes up to 100,000 points on a slowed CPU. Its first results are on #347. The known costs were the hidden table with one cell for every value, rebuilt on every `setData`, a dot and a curve for every line point, no downsampling, and the animation of the first draw. Part 2 (the Large data section) dealt with all but downsampling.
- None tracked. Future adopters will likely surface real-world tunables (e.g. bar value labels, axis tick formatters for currencies / percentages); we'll add when an adopter asks rather than speculatively.
