<!-- AGENT: Documentation for the UptimeBar component: usage, API, keyboard and accessibility. Spec: specs/uptimebar.prd.md. -->

# UptimeBar

A row of thin segments, one per day or hour, each colored by a service's status in that period, with the overall availability as a percentage. It shows a service's recent history at a glance, as a status page does.

The status names and colors are StatusBadge's. Each status also has its own pattern, so the bar does not depend on color alone. A hover card per segment gives the date, the availability and the incidents.

## Quick Start

The hover card is a HoverCard, so load it first.

```html
<link rel="stylesheet" href="css/custom.css">
<link rel="stylesheet" href="components/hovercard/hovercard.css">
<link rel="stylesheet" href="components/uptimebar/uptimebar.css">

<div id="api-uptime"></div>
<script src="components/hovercard/hovercard.js"></script>
<script src="components/uptimebar/uptimebar.js"></script>
<script>
    createUptimeBar("api-uptime", {
        label: "API",
        segments: days.map((d) => ({
            start: new Date(d.date),
            status: d.status,                 // "operational", "degraded", "down", "maintenance" or "unknown"
            availability: d.availability,     // a percentage
            incidents: d.incidentTitles,
        })),
        onSelect: (segment) => openDay(segment.start),
    });
</script>
```

## Statuses

| `status` | Color | Pattern |
|----------|-------|---------|
| `"operational"` | Green | Solid |
| `"degraded"` | Amber | Striped |
| `"down"` | Red | Cross-hatched |
| `"maintenance"` | Orange | Dotted |
| `"unknown"` | None | An empty outline, for a period with no data |

## Options

| Option | Type | Default | Description |
|--------|------|---------|-------------|
| `label` | `string` | required | The service's name, such as "API". |
| `segments` | `UptimeSegment[]` | required | The periods, oldest first: `{ start, status, availability?, incidents? }`. `start` is a `Date`. |
| `period` | `"day" \| "hour"` | `"day"` | A day or an hour per segment. It decides how dates are shown. |
| `overall` | `number` | the mean | The overall availability, a percentage. Default: the mean of the segments that have one, leaving out `unknown`. |
| `decimals` | `number` | `2` | Decimals of a percentage, from 0 to 6. |
| `locale` | `string` | the browser's | The locale for dates and numbers. |
| `labels` | `object` | English | The words: each status, `uptime`, `incident`, `incidents`, `today`, `daysAgo` (with `{n}`) and `availability`. |
| `cssClass` | `string` | none | More classes for the root element. |
| `onSelect` | `(segment) => void` | none | Fires when the person picks a segment. A joined segment covers several periods. |

`createUptimeBar` throws when the container is missing, when `label` is empty, when a segment's `start` is not a valid `Date` or its `status` is not known, when an availability or `overall` is outside 0 to 100, or when HoverCard is not loaded.

## A narrow bar

When the bar is too narrow for each segment to be at least 3 pixels wide, it joins neighboring periods into fewer, wider segments. A joined segment takes the worst status of its periods, the mean of their availabilities, all their incidents, and a date range. The bar watches its width, so it joins and splits again as it resizes.

## Handle

| Method | Returns | Description |
|--------|---------|-------------|
| `setSegments(segments, overall?)` | `void` | Replaces the periods, and the overall percentage when given. |
| `getOverall()` | `number \| null` | The overall percentage shown, or `null` when no segment has an availability. |
| `focus()` | `void` | Focuses the current segment. |
| `getElement()` | `HTMLElement` | The root element. |
| `destroy()` | `void` | Removes the bar and its hover card. A second call does nothing. |
| `on("select", handler)` | unsubscribe | The handler receives the segment. |
| `getState()` / `setState(state)` | | UptimeBar keeps no view state, so these are empty. |

## Keyboard

| Key | Action |
|-----|--------|
| `Tab` | Into the bar, onto the current segment. The bar is one tab stop |
| `ArrowLeft` / `ArrowRight` | The segment before or after, with its hover card |
| `Home` / `End` | The first or the last segment |
| `Enter` / `Space` | Pick the segment |

## Pointer and touch

- A pointer over a segment opens its hover card. A tap opens it pinned, and also picks the segment.
- Under a coarse pointer, the bar is 44 px high.

## Agent catalog

It is `UptimeBar` in the A2UI and MCP Apps catalog, at `surface` conformance. A pick sends the `select` event with the segment. Each segment's `start` is a date-time. HoverCard is a declared dependency, so the adapter loads it. `onSelect` and `cssClass` are host-only.

## Accessibility

- The bar is a `role="group"` named by the label and the overall percentage.
- Each segment has `role="button"` and a name such as "Mar 12, 2026, Degraded, 98.00%, 1 incident".
- Each status has its own pattern, not color alone.

## Ribbon

No Ribbon version. A Ribbon holds commands and settings, not history.
