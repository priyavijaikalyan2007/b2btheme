<!-- AGENT: Documentation for the SlaTimer component: usage, API, business hours and accessibility. Spec: specs/slatimer.prd.md. -->

# SlaTimer

One or more timers for one record, such as a support ticket or an incident. Each timer counts down to a due time, or counts up from a start. A timer with a due time has a state: within the target, warning, breached, paused or met. Each state has a color, an icon and a word, so it never depends on color alone.

With business hours, the clock only moves inside the working days and hours of one time zone.

The host's SLA engine decides the due times and the pauses. SlaTimer shows them, and says when a state changes, so the host can escalate.

## Quick Start

```html
<link rel="stylesheet" href="css/custom.css">
<link rel="stylesheet" href="components/slatimer/slatimer.css">

<div id="ticket-sla"></div>
<script src="components/slatimer/slatimer.js"></script>
<script>
    const sla = createSlaTimer("ticket-sla", {
        label: "Service targets",
        timers: [
            { id: "first-response", label: "First response",
              start: new Date(ticket.createdAt), due: new Date(ticket.firstResponseDue) },
            { id: "resolution", label: "Resolution",
              start: new Date(ticket.createdAt), due: new Date(ticket.resolutionDue), warnBefore: 60 },
        ],
        businessHours: { timeZone: "Europe/London", holidays: ["2026-12-25", "2026-12-28"] },
        onStateChange: (change) => escalate(change.id, change.state),
    });

    // The first reply was sent.
    sla.update("first-response", { stoppedAt: new Date() });
</script>
```

## States

| State | When | Shown as |
|-------|------|----------|
| `within` | A due time, and more than `warnBefore` left | A green clock, and no word |
| `warning` | `warnBefore` minutes or less left | An amber triangle and "Warning" |
| `breached` | The due time has passed | A red octagon, "Breached", and the time overdue |
| `paused` | `pausedAt` is set, before the due time | A pause icon and "Paused". The clock holds |
| `met` | `stoppedAt` is before the due time | A green check and "Met" |
| `running` | No due time | A stopwatch, and no word |
| `stopped` | No due time, and `stoppedAt` is set | A stop icon and "Stopped" |

A timer stopped or paused after its due time stays `breached`.

## Options

| Option | Type | Default | Description |
|--------|------|---------|-------------|
| `timers` | `SlaTimerItem[]` | required | The timers, one per target. |
| `label` | `string` | none | The group's name for a screen reader, such as "Service targets". |
| `layout` | `"inline" \| "stacked"` | `"inline"` | One row, for a header, or a row for each timer with the parts lined up. |
| `businessHours` | `SlaBusinessHours` | none | With these, every time is counted in business time. |
| `locale` | `string` | the browser's | The locale for the times. |
| `labels` | `object` | English | The words: `left` and `overdue` (each with `{time}`), `outsideHours`, and a word for each state. |
| `cssClass` | `string` | none | More classes for the root element. |
| `onStateChange` | `(change) => void` | none | Called with `{ id, state, previous }` when a timer becomes warning, breached, met or stopped. |

A timer is:

| Field | Type | Description |
|-------|------|-------------|
| `id` | `string` | Required. Names the timer in `update` and in the event. |
| `label` | `string` | Required. The target's name, such as "First response". |
| `start` | `Date` | Required. When the clock started. |
| `due` | `Date` | When the target is due. Without it, the timer is a plain clock. |
| `show` | `"remaining" \| "elapsed"` | The time shown. `"remaining"` is the default with a due time, and `"elapsed"` without one. |
| `warnBefore` | `number` | Minutes before the due time when the state becomes warning. Default a quarter of the time from start to due. |
| `pausedAt` | `Date` | The clock stops here, until the host clears it. When the pause ends, the host moves `due` on. |
| `stoppedAt` | `Date` | The timer ended here. |

`createSlaTimer` throws when the container is missing, when a timer has no id or label, when two timers share an id, when a date is not a valid `Date`, when `due` is before `start`, when `show` is `"remaining"` without a due time, when `warnBefore` is negative, when `layout` is not known, or when the business hours are not valid.

## Business hours

| Field | Type | Default | Description |
|-------|------|---------|-------------|
| `timeZone` | `string` | required | An IANA time zone, such as `"Europe/London"`. |
| `days` | `number[]` | `[1, 2, 3, 4, 5]` | The working days, 0 for Sunday to 6 for Saturday. |
| `start` | `string` | `"09:00"` | The opening time. |
| `end` | `string` | `"17:00"` | The closing time. |
| `holidays` | `string[]` | none | Dates such as `"2026-12-25"`, in the time zone, that are not worked. |

Every time, the time left, the time overdue, the time passed and the default warning, counts only the working hours. A change to or from summer time is counted correctly. Outside the hours, a running timer shows "Outside hours" and does not move. That is not a change of state.

The due time itself decides a breach. So a timer due at 09:00 on Monday is not breached on Friday evening, even though no business time is left.

## Times

A time shows its two largest units, such as "3d 4h", "2h 14m" or "14m 5s", in the locale's own units. A screen reader reads the long form, such as "2 hours, 14 minutes left". The component ticks once a second and computes each time from the current clock, so it never drifts. When the page comes back from the background, it ticks at once.

## Handle

| Method | Returns | Description |
|--------|---------|-------------|
| `update(id, partial)` | `void` | Changes one timer, such as `{ stoppedAt }` when the target is met. An unknown id throws. |
| `setTimers(timers)` | `void` | Replaces the timers. Their states are the new starting point, so none is reported as a change. |
| `getTimerState(id)` | `{ state, ms, outsideHours }` | The state, the time shown in milliseconds (negative when overdue), and whether it waits for the working hours. |
| `getElement()` | `HTMLElement` | The root element. |
| `destroy()` | `void` | Stops the tick and removes the component. A second call does nothing. |
| `on("stateChange", handler)` | unsubscribe | The handler receives `{ id, state, previous }`. |
| `getState()` / `setState(state)` | | SlaTimer keeps no view state, so these are empty. |

## Styling hooks

Each timer's element carries `data-id`, its timer's id, and `data-state`, its state, so a host can style or find one.

## State changes

A change into `warning`, `breached`, `met` or `stopped` calls `onStateChange`, sends the `stateChange` event, and is announced, such as "First response: Warning, 30 minutes left". The state when the timer is created, or after `setTimers`, is not a change, so reloading a page does not escalate again. An `update` that changes the state is a change.

## Agent catalog

It is `SlaTimer` in the A2UI and MCP Apps catalog, at `surface` conformance. A state change sends the `stateChange` event. The dates are date-times. `onStateChange` and `cssClass` are host-only.

## Accessibility

- The component is a `role="group"`, named by `label`.
- Each timer is a `role="timer"`, named by its label. A timer is not live, so a tick is never read out.
- One polite live region announces the state changes.
- Each state other than the default has a word, and each has its own icon.

## Ribbon

No Ribbon version. A Ribbon holds commands and settings, not timers.
