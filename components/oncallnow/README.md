<!-- AGENT: Documentation for the OnCallNow component: usage, options and accessibility. Spec: specs/oncallschedule.prd.md. -->

# OnCallNow

A small panel that says who is on call now and until when, and who is next and from when. It fits a side panel or the top of a service page.

The host passes the final schedule's shifts, such as the next few days of them. Each minute the panel picks the shift that covers now and the first shift after it. When no shift covers now, it says "No one on call" as an error. OnCallSchedule's `layout: "summary"` shows this panel from its own layers and overrides.

## Quick Start

```html
<link rel="stylesheet" href="css/custom.css">
<link rel="stylesheet" href="components/personchip/personchip.css">
<link rel="stylesheet" href="components/oncallnow/oncallnow.css">

<div id="oncall"></div>
<script src="components/personchip/personchip.js"></script>
<script src="components/oncallnow/oncallnow.js"></script>
<script>
    const panel = createOnCallNow("oncall", {
        label: "Payments primary",
        shifts: [
            { person: { id: "u1", name: "Ana Diaz" }, start: new Date("2026-03-10T09:00Z"), end: new Date("2026-03-10T17:00Z") },
            { person: { id: "u2", name: "Sam Lee" }, start: new Date("2026-03-10T17:00Z"), end: new Date("2026-03-11T01:00Z") },
        ],
    });
</script>
```

## Options

| Option | Type | Default | Description |
|--------|------|---------|-------------|
| `shifts` | `OnCallNowShift[]` | required | The final schedule's shifts, as `{ person, start, end }`. |
| `label` | `string` | none | The schedule's name, shown as the heading and naming the region. Without it the region is named "On call". |
| `timezone` | `string` | the viewer's | The IANA zone of the times. |
| `locale` | `string` | the browser's | The locale for the times. |
| `labels` | `OnCallNowLabels` | English | The words shown and read. |
| `cssClass` | `string` | none | More classes for the root element. |

A person is `{ id, name, email, avatarUrl }`. The panel shows the name and the avatar in a PersonChip.

`createOnCallNow` throws when the container is missing, when a person has no id or name, when a date is not a valid `Date` or a shift does not end after it starts, when the zone is not known, or when PersonChip is not loaded.

## What it shows

| Case | Now | Next |
|------|-----|------|
| A shift covers now | The person, "until" the end, and the time to it | The first shift after now, "from" its start |
| No shift covers now | "No one on call" in red with an icon, and "until" the next start | As above |
| No shift after now | As above | Left out |

The times read like "until Tue, Mar 10, 5:00 PM (in 3 hours)".

## Handle

| Method | Returns | Description |
|--------|---------|-------------|
| `setShifts(shifts)` | `void` | Replaces the shifts. |
| `getElement()` | `HTMLElement` | The root element. |
| `destroy()` | `void` | Removes the panel and stops the refresh. A second call does nothing. |
| `setData("shifts", shifts)` | `void` | The same as `setShifts`. |
| `on(channel, handler)` | unsubscribe | OnCallNow sends no events, so the handler is never called. It logs a warning. |
| `getState()` / `setState(state)` | | OnCallNow keeps no view state. |

## Accessibility

The panel is a `region` with a description list of Now and Next. A change of the person on call is announced through a polite live region, such as "On call now: Sam Lee", and so is "No one is on call now". Nothing is announced at creation, or when only the time to go changes. No one on call has an icon and words, so color is never the only sign.

## Agent catalog

It is `OnCallNow` in the A2UI and MCP Apps catalog, at `surface` conformance. It accepts `shifts`, whose dates are date-times, and sends no events. `cssClass` is host-only.
