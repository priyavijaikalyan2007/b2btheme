<!-- AGENT: Spec for UptimeBar, MASTER_COMPONENT_LIST.md 31.5.5. Read before changing components/uptimebar/. -->

# UptimeBar: a service's recent availability at a glance

**Date**: 2026-12-16
**Status**: design, building
**Source**: `MASTER_COMPONENT_LIST.md` 31.5.5, accepted by the owner on 15 December 2026. The owner decided that operations components live in this library (31.7).

## 1. Summary

A row of thin segments, one per day or hour, each colored by the service's status in that period, with the overall availability as a percentage. It shows a service's recent history at a glance, as a status page does.

The status names and colors are StatusBadge's (20.1). Each status also has its own pattern, so the bar does not depend on color alone. A hover card per segment, from HoverCard, gives the date, the availability and the incidents. No existing component changes.

## 2. Decisions

| # | Decision |
|---|---|
| U1 | `createUptimeBar(containerId, options)` returns a handle. It is container-first. |
| U2 | A segment is `{ start, status, availability, incidents }`. `start` is a `Date`, as the library's other dates are, so the agent catalog gives it as a date-time. `status` is one of StatusBadge's `operational`, `degraded`, `down` and `maintenance`, or `unknown` for a period with no data. `availability` is a percentage from 0 to 100. `incidents` is a list of short titles. Only `start` and `status` are required. The segments are in time order, oldest first. |
| U3 | `period` is `"day"`, the default, or `"hour"`. It decides how a segment's date is read and shown. |
| U4 | The overall percentage is `overall` when the host gives it. Otherwise it is the mean availability of the segments that have one, with `unknown` segments left out. It shows with `decimals`, 2 by default, and the words "uptime" from `labels`. |
| U5 | Each status has its StatusBadge color and its own pattern: operational is solid, degraded is striped, down is cross-hatched, maintenance is dotted, and unknown is an empty outline. |
| U6 | The bar is one tab stop. The arrow keys move across the segments, and `Home` and `End` go to the first and the last. Each segment is named by its date, its status, its availability and its number of incidents, such as "12 Mar 2026, Degraded, 99.2 percent, 1 incident". |
| U7 | A pointer hover or the keyboard focus on a segment opens one shared hover card, with the date, a badge for the status, the availability and the incidents, joined with dots. A tap opens it pinned (`TOUCH_EXPERIENCE.md` section 8). HoverCard is a declared dependency, and the factory throws without it. |
| U8 | A click, a tap, `Enter` or `Space` on a segment calls `onSelect(segment)` and sends the `select` event, for a host that opens that day's detail. |
| U9 | When the bar is too narrow for each segment to be at least 3 pixels wide with its gap, it joins neighboring segments into fewer, wider ones. A joined segment takes the worst status of its parts, the mean of their availabilities, all their incidents, and a date range. A ResizeObserver watches the width. |
| U10 | Under the bar, the first and last dates show at the ends, such as "90 days ago" and "Today" when the last segment is today, or the dates themselves otherwise. |
| U11 | In the agent catalog it is a `surface`, with the `select` event and no state. `onSelect` and `cssClass` are host-only. |
| U12 | The words come from `labels`: the status names, `uptime`, `incident`, `incidents`, `today`, `daysAgo` and `availability`, so a host can translate them. The dates come from `Intl.DateTimeFormat` with `locale`. |

## 3. API

```ts
export type UptimeStatus = "operational" | "degraded" | "down" | "maintenance" | "unknown";

export interface UptimeSegment
{
    /** The start of the period. */
    start: Date;
    status: UptimeStatus;
    /** A percentage from 0 to 100. */
    availability?: number;
    /** Short titles of the incidents in the period. */
    incidents?: string[];
}

export interface UptimeBarOptions
{
    /** The service's name, such as "API". */
    label: string;
    segments: UptimeSegment[];
    period?: "day" | "hour";
    /** The overall availability, a percentage. Default: the mean of the segments. */
    overall?: number;
    decimals?: number;
    locale?: string;
    labels?: UptimeBarLabels;
    cssClass?: string;
    onSelect?: (segment: UptimeSegment) => void;
}

export interface UptimeBarHandle
{
    setSegments(segments: UptimeSegment[], overall?: number): void;
    getOverall(): number | null;
    focus(): void;
    getElement(): HTMLElement;
    destroy(): void;
    setData(slot: string, value: unknown): void;
    on(channel: string, handler: (payload: unknown) => void): () => void;
    getState(): Record<string, unknown>;
    setState(state: Record<string, unknown>): void;
}
```

`createUptimeBar` throws when the container is missing, when `label` is empty, when a segment has a `start` that is not a valid `Date` or a `status` that is not known, when an availability or `overall` is outside 0 to 100, or when HoverCard is not loaded.

## 4. Behaviour

**Structure.** The bar is a `role="group"` named by the label and the overall percentage. Each segment is an element with `role="button"`, since a press selects it. Only one segment at a time has `tabindex="0"`, the roving tab index, so the bar is one tab stop.

**Safety.** No `innerHTML`. Text is set as text, and the hover card's content goes through HoverCard, which sets text.

**Observability.** It logs a selection at debug level, and each resize and key move at trace level.

**Motion.** None.

## 5. Agent catalog (A2UI and MCP Apps)

The manifest declares `surface` conformance with the `select` event, a record of the segment. The agent's `useWhen` is "a service's availability over recent days or hours, as on a status page". Its `avoidWhen` points to Readout for one live value and to a chart for a trend.

## 6. Ribbon

No Ribbon version. A Ribbon holds commands and settings, not history.

## 7. Deliverables

- `components/uptimebar/`: `uptimebar.ts`, `.scss`, `.manifest.ts`, `.conformance.ts`, unit tests and `README.md`.
- Unit tests:
  - the option checks;
  - the overall percentage, given and computed, with unknown left out;
  - each status's class and name;
  - the keys and the roving focus;
  - the hover card's content;
  - a selection by click and by key;
  - the joining of segments on a narrow bar;
  - `setSegments`;
  - the surface contract.
- A demo page, registered in `demo/index.html`. It shows 90 days for three services, an hourly bar, a narrow bar, and the dark theme.
- Playwright tests: the hover card on hover and on focus, the arrow keys, a selection, the patterns, and a narrow bar that joins segments. It also needs the catalog render, and a gesture test for A2UI.
- A Layout Studio stencil, a DiagramEngine embed entry, a Component Studio entry and a KEYBOARD.md section.
- The records, as for Readout.

## 8. Not in scope

- Fetching the data. The host passes the segments.
- A status page layout of several services. That is the Service Status Board (31.5.6).
