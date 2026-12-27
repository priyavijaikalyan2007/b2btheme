<!-- AGENT: Documentation for the OnCallSchedule component: usage, the final schedule, edit mode and accessibility. Spec: specs/oncallschedule.prd.md. -->

# OnCallSchedule

Who is on call over a day, a week or a month. A schedule has layers, each a rotation of people. A later layer takes precedence over an earlier one, and an override takes precedence over every layer. The result is the final schedule. Where no one is on call, the final schedule has a gap, shown in red.

The chart has a row for each layer, a row for the overrides and a row for the final schedule, on Gantt's time axis. Each shift shows the person's PersonChip.

The host passes each layer's shifts for the span shown, as its scheduler expands the rotation. The component does not expand a rotation itself. It computes the final schedule and its gaps from the layers and the overrides.

## Quick Start

```html
<link rel="stylesheet" href="css/custom.css">
<link rel="stylesheet" href="components/hovercard/hovercard.css">
<link rel="stylesheet" href="components/toast/toast.css">
<link rel="stylesheet" href="components/personchip/personchip.css">
<link rel="stylesheet" href="components/gantt/gantt.css">
<link rel="stylesheet" href="components/oncallschedule/oncallschedule.css">

<div id="schedule" style="height: 300px"></div>
<script src="components/gesturerecognizer/gesturerecognizer.js"></script>
<script src="components/hovercard/hovercard.js"></script>
<script src="components/toast/toast.js"></script>
<script src="components/personchip/personchip.js"></script>
<script src="components/gantt/gantt.js"></script>
<script>
    const schedule = createOnCallSchedule("schedule", {
        label: "Payments",
        // The host's layers and overrides for the week shown, from its own scheduler.
        layers: [
            { id: "primary", label: "Primary", shifts: [
                { id: "p1", person: { id: "u1", name: "Ana Diaz" }, start: new Date("2026-03-09T09:00Z"), end: new Date("2026-03-12T09:00Z") },
                { id: "p2", person: { id: "u2", name: "Sam Lee" }, start: new Date("2026-03-12T09:00Z"), end: new Date("2026-03-16T09:00Z") },
            ] },
        ],
        overrides: [],
        date: new Date("2026-03-11T12:00Z"),
        scheduleTimezone: "Europe/London",
        interactionMode: "edit",
        onRangeChange: async ({ start, end }) =>
        {
            schedule.setLayers(await api.layers(start, end));
            schedule.setOverrides(await api.overrides(start, end));
        },
        onOverrideRequest: (range) => showOverrideForm(range),
    });
</script>
```

The summary layout needs `personchip.js` and `oncallnow.js` in place of Gantt and its parts.

## Options

| Option | Type | Default | Description |
|--------|------|---------|-------------|
| `layers` | `OnCallLayer[]` | required | The layers, earliest first, each as `{ id, label, shifts }`. |
| `overrides` | `OnCallShift[]` | `[]` | The overrides. |
| `label` | `string` | `"On-call schedule"` | The schedule's name for a screen reader. |
| `layout` | `"timeline" \| "summary"` | `"timeline"` | The chart, or who is on call now and next, through OnCallNow. |
| `view` | `"day" \| "week" \| "month"` | `"week"` | The period shown. |
| `date` | `Date` | now | Any moment in the period shown. |
| `timezone` | `string` | the viewer's | The viewer's IANA zone, for the axis and the times. |
| `scheduleTimezone` | `string` | none | The schedule's own IANA zone. The hover card gives the times in it too, when it differs. |
| `weekStart` | `number` | `1` | The first day of a week, 0 for Sunday to 6 for Saturday. |
| `interactionMode` | `"view" \| "comment" \| "edit"` | `"view"` | Only `edit` lets a person ask for an override or a swap. `comment` is the same as `view`. |
| `locale` | `string` | the browser's | The locale for the dates. |
| `labels` | `OnCallScheduleLabels` | English | The words shown and read. |
| `cssClass` | `string` | none | More classes for the root element. |
| `onOpen` | `(item) => void` | none | A bar was opened, by a double click, a double tap or `Enter`. |
| `onOverrideRequest` | `(range) => void` | none | Asks for an override, with `{ start, end }`, or with no range. |
| `onSwapRequest` | `(item) => void` | none | Asks for someone to cover a shift. |
| `onRangeChange` | `(range) => void` | none | The person moved the span, with `{ view, start, end }`. |

A shift and an override are `{ id, person, start, end }`. Their ids are unique across the layers and the overrides. A person is `{ id, name, email, avatarUrl }`.

An item, as the events carry it, is `{ kind, id, layer, person, start, end }`. `kind` is `layer`, `override`, `final` or `gap`. A layer shift and an override keep the host's id. A piece of the final schedule is `final-1`, `final-2` and so on, and a gap `gap-1`. A gap has no person. The start and end are the item's own, even where the bar is cut at the edge of the span.

`createOnCallSchedule` throws when the container is missing, when two layers share an id, when two shifts or overrides share an id, when a person has no id or name, when a date is not a valid `Date` or a shift does not end after it starts, when the layout, view or mode is not known, when a zone is not known, when `weekStart` is out of range, or when a part its layout needs is not loaded.

## The final schedule

At each moment, the last override that covers it decides. Without one, the last layer with a shift that covers it decides. Without that, the moment is a gap. Two pieces of one person next to each other join into one. The final schedule covers only the span shown. `getFinal()` returns it.

The toolbar counts the gaps in the span, such as "2 gaps", in red with an icon.

## The span

The toolbar has Previous, Today and Next, the period's dates, and Day, Week and Month. A day shows by the hour, and a week or a month by the day, and the whole period fills the chart's width. Each button calls `onRangeChange`, and the host passes the shifts for the new span with `setLayers` and `setOverrides`. `setView`, `setDate` and `setState` move the span without the event.

## Edit mode: the host decides

| Gesture | Request |
|---------|---------|
| Drag across a range on any row | `onOverrideRequest` with the range, snapped to 15 minutes on a day and to the hour on a week or a month |
| Add override | `onOverrideRequest` with the selected bar's range, or with no range when nothing is selected |
| Select a shift, then Request swap | `onSwapRequest` with the shift |

The host shows its own form and adds the override with `setOverrides`. Add override is the alternative to the drag. No shift moves, and nothing links. `onOpen` lets the host change or remove an override in its own form.

## Keyboard

The chart's keys are Gantt's. The toolbar buttons are native buttons.

| Key | Action |
|-----|--------|
| `↑` / `↓` | The row above or below |
| `←` / `→` | The bar before or after |
| `Home` / `End` | The first or last bar of the row |
| `Space` | Select the bar |
| `Enter` | Open the bar |

## Handle

| Method | Returns | Description |
|--------|---------|-------------|
| `setLayers(layers)` | `void` | Replaces the layers. |
| `setOverrides(overrides)` | `void` | Replaces the overrides. |
| `setView(view)` / `setDate(date)` | `void` | Moves the span, without the event. |
| `getRange()` | `OnCallRange` | The span shown, as `{ view, start, end }`. |
| `getFinal()` | `OnCallItem[]` | The final schedule and its gaps, in order. |
| `getElement()` | `HTMLElement` | The root element. |
| `destroy()` | `void` | Removes the schedule. A second call does nothing. |
| `setData(slot, value)` | `void` | `layers` or `overrides`. |
| `on(channel, handler)` | unsubscribe | `open`, `overrideRequest`, `swapRequest` or `rangeChange`, with the same payloads as the callbacks. |
| `getState()` / `setState(state)` | | The view and the date, as an ISO string. |

## Accessibility

The schedule is a `region` with a toolbar and Gantt's `treegrid`. Day, Week and Month have `aria-pressed`. Each bar is named by the person and its times, or "No one on call" for a gap. The period's dates are read when they change. A new count of gaps is announced, such as "1 gap" or "No gaps", but not when the span moves, since the host has not yet passed the new shifts. A gap has an icon and words, so color is never the only sign.

## Agent catalog

It is `OnCallSchedule` in the A2UI and MCP Apps catalog, at `surface` conformance. It emits `open`, `overrideRequest`, `swapRequest` and `rangeChange`, and accepts `layers` and `overrides`. The dates are date-times. Its state is the view and the date. The callbacks and `cssClass` are host-only.
