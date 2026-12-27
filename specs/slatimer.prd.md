<!-- AGENT: Spec for SlaTimer, MASTER_COMPONENT_LIST.md 22.3.2. Read before changing components/slatimer/. -->

# SlaTimer: time left or time passed against a target

**Date**: 2026-12-17
**Status**: design, building
**Source**: `MASTER_COMPONENT_LIST.md` 22.3.2. The owner decided on 17 December 2026 to build it before 31.5.4 Incident Header and Responder Roster, which shows its elapsed times through it.

## 1. Summary

A compact display of one or more timers for one record, such as a support ticket or an incident. Each timer counts down to a due time, or counts up from a start. A timer with a due time has a state: within the target, warning, breached, paused or met. The state shows as a color, an icon and a word, so it never depends on color alone.

Business hours are optional. With them, the clock only moves inside the working days and hours of one time zone, so an evening or a holiday does not use up the target.

The host's SLA engine decides the due times. SlaTimer shows them and says when a state changes, so the host can escalate. No existing component changes.

## 2. Decisions

| # | Decision |
|---|---|
| S1 | `createSlaTimer(containerId, options)` returns a handle. One component shows one or more timers, since a record often has several targets, such as first response and resolution. |
| S2 | A timer is `{ id, label, start, due, show, warnBefore, pausedAt, stoppedAt }`. `id`, `label` and `start` are required. `start`, `due`, `pausedAt` and `stoppedAt` are `Date` values. |
| S3 | `show` is `"remaining"`, the default when there is a due time, or `"elapsed"`, the default without one. A timer without a due time is a plain clock, with the state `running`. |
| S4 | A timer with a due time is `within` until `warnBefore` minutes are left, then `warning`, then `breached` when the time left reaches zero. The default `warnBefore` is a quarter of the time from start to due. |
| S5 | `pausedAt` stops the clock at that moment, with the state `paused`, such as while the team waits for the customer. When the pause ends, the host clears `pausedAt` and moves `due` on, because its SLA engine owns the rules. |
| S6 | `stoppedAt` ends the timer at that moment. It is `met` when it stopped before the due time, and stays `breached` when it stopped after. A timer without a due time becomes `stopped`. |
| S7 | `businessHours` is `{ timeZone, days, start, end, holidays }`. The days default to Monday to Friday, and the hours to 09:00 to 17:00. A holiday is a date such as `"2026-12-25"` in that time zone. With business hours, every time is counted in business time, and outside them the timer shows "Outside hours" and does not move. That is not a state change. |
| S8 | A time shows its two largest units, such as "3d 4h", "2h 14m" or "14m 5s", through `Intl.NumberFormat` units in `locale`. A screen reader gets the long form, such as "2 hours, 14 minutes". The text is "{time} left" or "{time} overdue" for a countdown, and the time alone for an elapsed clock. |
| S9 | The component ticks once a second, and computes each time from the current clock, so it never drifts. It writes to the page only when a text changes. When the page comes back from the background, it ticks at once. |
| S10 | A change into `warning`, `breached`, `met` or `stopped` calls `onStateChange({ id, state, previous })`, sends the `stateChange` event, and is announced through one polite live region, such as "First response: Warning, 30 minutes left". A change of time is not announced. The state at creation, or after `setTimers`, is not a change, so a reload does not escalate again. |
| S11 | `layout: "inline"`, the default, puts the timers in one row, for a header. `layout: "stacked"` puts each in its own row, with the labels lined up. |
| S12 | `update(id, partial)` changes one timer. `setTimers(timers)` replaces them. `getTimerState(id)` returns a timer's state, and its time in milliseconds. An unknown id throws. |
| S13 | In the agent catalog it is a `surface`, with the `stateChange` event and no state. `onStateChange` and `cssClass` are host-only. |
| S14 | The words come from `labels`, so a host can translate them: `left`, `overdue`, `outsideHours` and a name for each state. |

## 3. API

```ts
export type SlaState = "running" | "within" | "warning" | "breached" | "paused" | "met" | "stopped";

export interface SlaTimerItem
{
    id: string;
    /** Such as "First response". */
    label: string;
    start: Date;
    due?: Date;
    show?: "remaining" | "elapsed";
    /** Minutes before the due time when the state becomes warning. */
    warnBefore?: number;
    pausedAt?: Date;
    stoppedAt?: Date;
}

export interface SlaBusinessHours
{
    /** An IANA time zone, such as "Europe/London". */
    timeZone: string;
    /** 0 is Sunday. Default Monday to Friday. */
    days?: number[];
    /** "HH:MM". Default "09:00". */
    start?: string;
    /** "HH:MM". Default "17:00". */
    end?: string;
    /** Dates such as "2026-12-25", in the time zone. */
    holidays?: string[];
}

export interface SlaTimerOptions
{
    /** The group's name for a screen reader, such as "Service targets". */
    label?: string;
    timers: SlaTimerItem[];
    layout?: "inline" | "stacked";
    businessHours?: SlaBusinessHours;
    locale?: string;
    labels?: SlaTimerLabels;
    cssClass?: string;
    onStateChange?: (change: SlaStateChange) => void;
}

export interface SlaStateChange { id: string; state: SlaState; previous: SlaState; }

export interface SlaTimerHandle
{
    update(id: string, partial: Partial<Omit<SlaTimerItem, "id">>): void;
    setTimers(timers: SlaTimerItem[]): void;
    getTimerState(id: string): { state: SlaState; ms: number; outsideHours: boolean };
    getElement(): HTMLElement;
    destroy(): void;
    setData(slot: string, value: unknown): void;
    on(channel: string, handler: (payload: unknown) => void): () => void;
    getState(): Record<string, unknown>;
    setState(state: Record<string, unknown>): void;
}
```

`createSlaTimer` throws when the container is missing, when a timer has no id or label, when two timers share an id, when a date is not a valid `Date`, when `due` is before `start`, when `warnBefore` is negative, when `show` or `layout` is not known, or when the business hours have an unknown time zone, a bad time, an end before the start, a day outside 0 to 6, or no days.

## 4. Behaviour

**Structure.** The component is a `role="group"`, named by `label` when it has one. Each timer is a `role="timer"`, named by its label, with its time and state as text. A visually hidden long form goes with the short time, so a screen reader reads "2 hours, 14 minutes left".

**Business time.** The time between two moments counts only the overlap with each working day's hours, day by day in the time zone. A day's open and close are turned into moments with that zone's offset on that day, so a change to or from summer time is counted correctly.

**Safety.** No `innerHTML`. Text is set as text.

**Observability.** It logs each state change at debug level and each `setTimers` and `update` at trace level. It does not log the ticks.

**Motion.** None. The time changes as text.

## 5. Agent catalog (A2UI and MCP Apps)

The manifest declares `surface` conformance with the `stateChange` event. The agent's `useWhen` is "time left or time passed against a service target, such as a ticket's first response or the time since an incident's last update". Its `avoidWhen` points to Readout for a value that is not a time, and to DurationPicker for entering a duration.

## 6. Ribbon

No Ribbon version. A Ribbon holds commands and settings, not timers.

## 7. Deliverables

- `components/slatimer/`: `slatimer.ts`, `.scss`, `.manifest.ts`, `.conformance.ts`, unit tests and `README.md`.
- Unit tests:
  - the option checks;
  - each state, and the default warning;
  - a pause and a stop, met and breached;
  - the time format and the long form;
  - business time across a night, a weekend, a holiday and a change to summer time;
  - "Outside hours";
  - the state changes, their announcements, and none at creation;
  - `update`, `setTimers` and `getTimerState`;
  - an idempotent `destroy`, which stops the tick and removes the page visibility listener;
  - the surface contract.
- A demo page, registered in `demo/index.html`. It shows a ticket's three targets, each state, a timer in business hours, an incident's two elapsed clocks, and the dark theme.
- Playwright tests: the tick, a change into warning with its announcement, and the catalog render. The tests set the browser clock.
- A Layout Studio stencil, a DiagramEngine embed entry and a Component Studio entry.
- The records, as for UptimeBar.

## 8. Not in scope

- The SLA rules: which targets a record has, and when they pause. The host's SLA engine decides, and passes the times.
- Sending notifications. The host does that on `onStateChange`.
