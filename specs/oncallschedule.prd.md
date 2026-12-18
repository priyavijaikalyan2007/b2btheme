<!-- AGENT: Spec for OnCallSchedule and OnCallNow, MASTER_COMPONENT_LIST.md 31.5.1. Read before changing components/oncallschedule/ or components/oncallnow/. -->

# OnCallSchedule and OnCallNow: who is on call

**Date**: 2026-12-18
**Status**: design, building
**Source**: `MASTER_COMPONENT_LIST.md` 31.5.1. Its time axis is Gantt (22.2.1), built first, as the owner chose on 17 December 2026. On 18 December 2026 the owner chose that the host passes each layer's shifts, and that "who is on call now and next" is both its own component and a layout of the schedule.

## 1. Summary

A schedule says who is on call. It has layers. Each layer is a rotation of people, and later layers take precedence over earlier ones. Overrides take precedence over every layer. The result is the final schedule. Where no one is on call, the final schedule has a gap, which is an error.

OnCallSchedule shows a schedule on a time axis of a day, a week or a month: a row for each layer, a row for the overrides, and a row for the final schedule. Each shift shows the person's PersonChip. In edit mode a person drags across a range to ask for an override, and the host decides.

OnCallNow is a small panel for a side bar or a service page. It says who is on call now and until when, and who is next and from when.

Both are built from components the library has. The axis is Gantt, and each person is a PersonChip. One existing component changes: Gantt gains `linkable`, so edit mode can leave out the link handles. That change is its own pull request, merged before these two.

## 2. Decisions

| # | Decision |
|---|---|
| C1 | Two components in two folders, as the library has one factory per folder. `createOnCallSchedule(containerId, options)` and `createOnCallNow(containerId, options)`. OnCallSchedule's `layout: "summary"` shows an OnCallNow built from its own final schedule, so a host with the layers does not compute now and next itself. |
| C2 | The host passes each layer's shifts for the span shown. The component does not expand a rotation into shifts, since rotation rules, such as their lengths, their start times and their restrictions to working hours, belong to the host's scheduler. A layer is `{ id, label, shifts }`, and a shift is `{ id, person, start, end }`. An override is `{ id, person, start, end }`. A person is `{ id, name, email, avatarUrl }`. |
| C3 | The final schedule is computed from the layers and the overrides. At each moment the last override that covers it decides, and without one, the last layer with a shift that covers it decides. Next to each other, two pieces of the same person join into one. A moment that nothing covers is a gap. The final schedule and its gaps cover only the span shown. One rule decides the final schedule, with no exceptions. |
| C4 | The rows are each layer in the order given, then "Overrides", then "Final schedule". The overrides row shows even when it is empty, since it is where a person drags. A shift is clipped to the span shown, and its hover card gives its own start and end. |
| C5 | Each shift, each override and each piece of the final schedule shows the person's PersonChip, through Gantt's `renderBar`. The chip has no email or role, so it has no tooltip of its own, and it does not take focus. A gap is a red bar with the words "No one on call". |
| C6 | `view` is `day`, `week` or `month`, `week` by default. `date` is any moment in the period shown, now by default. The span is that day, that week from `weekStart`, or that month, in `timezone`. Gantt shows it with `fit`, on the hour scale for a day and the day scale for a week or a month. |
| C7 | The toolbar has Previous, Today and Next, the period's dates, and Day, Week and Month. Each changes the span, calls `onRangeChange({ view, start, end })` and sends the `rangeChange` event, so the host passes the shifts for the new span with `setLayers` and `setOverrides`. `setView` and `setDate` change the span without the event, since the host made the change. |
| C8 | Two time zones. `timezone` is the viewer's zone, the viewer's own by default. The axis, the toolbar and the names of the bars use it. `scheduleTimezone` is the schedule's own zone. The hover card gives a shift's start and end in both, when they differ. |
| C9 | `interactionMode` is `view`, the default, `comment` or `edit`. OnCallSchedule has no comments, so `comment` is the same as `view`. In `edit` mode, a drag across a range on any row asks for an override, since an override covers the whole schedule. It calls `onOverrideRequest({ start, end })` and sends the `overrideRequest` event. The host shows its own form to choose the person, and adds the override with `setOverrides`. No shift moves, and nothing links. |
| C10 | In `edit` mode the toolbar also has Add override and Request swap. Add override asks for an override over the selected bar's range, or with no range when nothing is selected. It is the alternative to the drag that TOUCH_EXPERIENCE.md rule 4 asks for. Request swap needs a selected shift, override or piece of the final schedule. It calls `onSwapRequest(item)` and sends the `swapRequest` event, and the host asks someone to cover it. |
| C11 | A click, a tap or `Space` on a bar selects it. A double click, a double tap or `Enter` opens it, calls `onOpen(item)` and sends the `open` event, so the host can show the shift, or a form to change or remove an override. An item is `{ kind, id, layer, person, start, end }`, where `kind` is `layer`, `override`, `final` or `gap`. A gap has no person. |
| C12 | The toolbar counts the gaps in the span, such as "2 gaps", in red with an icon, so color is never the only sign. A change in the count is announced. |
| C13 | OnCallNow takes the final shifts, as `{ person, start, end }`. Each minute it shows the shift that covers now, with "until" its end and the time to it, and the first shift after now, with "from" its start. With no shift now, it says "No one on call" as an error. With no shift after now, it leaves out Next. The times are in `timezone`, the viewer's own by default. |
| C14 | In the agent catalog both are `surface` components. OnCallSchedule emits `open`, `overrideRequest`, `swapRequest` and `rangeChange`, accepts `layers` and `overrides`, and its state is the view and the date. OnCallNow emits nothing and accepts `shifts`. The callbacks and `cssClass` are host-only. OnCallSchedule declares Gantt, PersonChip and OnCallNow as dependencies, and OnCallNow declares PersonChip. |
| C15 | The words come from `labels`, so a host can translate them, and the dates are formatted in `locale`. |

## 3. API

```ts
export interface OnCallPerson { id: string; name: string; email?: string; avatarUrl?: string; }
export interface OnCallShift { id: string; person: OnCallPerson; start: Date; end: Date; }
export interface OnCallLayer { id: string; label: string; shifts: OnCallShift[]; }
export type OnCallView = "day" | "week" | "month";
export type OnCallItemKind = "layer" | "override" | "final" | "gap";

export interface OnCallItem
{
    kind: OnCallItemKind;
    id: string;
    layer?: string;
    person?: OnCallPerson;
    start: Date;
    end: Date;
}

export interface OnCallScheduleOptions
{
    label?: string;
    layers: OnCallLayer[];
    overrides?: OnCallShift[];
    layout?: "timeline" | "summary";
    view?: OnCallView;
    date?: Date;
    timezone?: string;
    scheduleTimezone?: string;
    weekStart?: number;
    interactionMode?: "view" | "comment" | "edit";
    locale?: string;
    labels?: OnCallScheduleLabels;
    cssClass?: string;
    onOpen?: (item: OnCallItem) => void;
    onOverrideRequest?: (range: { start?: Date; end?: Date }) => void;
    onSwapRequest?: (item: OnCallItem) => void;
    onRangeChange?: (range: { view: OnCallView; start: Date; end: Date }) => void;
}

export interface OnCallScheduleHandle
{
    setLayers(layers: OnCallLayer[]): void;
    setOverrides(overrides: OnCallShift[]): void;
    setView(view: OnCallView): void;
    setDate(date: Date): void;
    getRange(): { view: OnCallView; start: Date; end: Date };
    getFinal(): OnCallItem[];
    getElement(): HTMLElement;
    destroy(): void;
    setData(slot: string, value: unknown): void;
    on(channel: string, handler: (payload: unknown) => void): () => void;
    getState(): Record<string, unknown>;
    setState(state: Record<string, unknown>): void;
}

export interface OnCallNowOptions
{
    label?: string;
    shifts: Array<{ person: OnCallPerson; start: Date; end: Date }>;
    timezone?: string;
    locale?: string;
    labels?: OnCallNowLabels;
    cssClass?: string;
}

export interface OnCallNowHandle
{
    setShifts(shifts: OnCallNowOptions["shifts"]): void;
    getElement(): HTMLElement;
    destroy(): void;
    setData(slot: string, value: unknown): void;
    on(channel: string, handler: (payload: unknown) => void): () => void;
    getState(): Record<string, unknown>;
    setState(state: Record<string, unknown>): void;
}
```

OnCallNow's `on` returns an unsubscribe that does nothing and logs a warning, as CardLayout's does, since it sends no events.

`getFinal()` returns the pieces of the final schedule and its gaps, in order, for the span shown.

`createOnCallSchedule` throws when the container is missing, when two layers share an id, when two shifts or overrides share an id, when a person has no id or name, when a date is not a valid `Date` or a shift does not end after it starts, when the layout, view or mode is not known, when a zone is not known, when `weekStart` is not 0 to 6, or when a part its layout needs is not loaded: Gantt and PersonChip for the timeline, and OnCallNow for the summary. `createOnCallNow` throws when the container is missing, when a person has no id or name, when a date is not valid or a shift does not end after it starts, when the zone is not known, or when PersonChip is not loaded.

## 4. Behaviour

**Structure.** OnCallSchedule is a `role="region"` named by `label`, with a toolbar of native buttons and the Gantt `treegrid` under it. Day, Week and Month are a group of buttons with `aria-pressed`. OnCallNow is a `role="region"` named by `label`, with a list of two items, Now and Next.

**Safety.** No `innerHTML`. Text is set as text, and the chips and the chart are their own components'.

**Observability.** Each component logs a request and a change of span at debug level, and each redraw at trace level.

**Size.** OnCallSchedule computes the final schedule from every boundary of every shift in the span. A month of a few layers, with a few hundred shifts, is in scope.

## 5. Agent catalog (A2UI and MCP Apps)

OnCallSchedule's `useWhen` is "who is on call over a day, a week or a month: the layers of a rotation, the overrides, the final schedule and its gaps". OnCallNow's is "who is on call now and who is next, in a side panel or on a service page". Each `avoidWhen` points to the other, and to Gantt for a plan of tasks. The dates are ISO strings in the catalog, which the adapter turns into `Date` values.

## 6. Ribbon

No Ribbon version for either. The schedule's toolbar moves its own span, and a host with a Ribbon can call `setView` and `setDate` from its own buttons. OnCallNow has no commands.

## 7. Deliverables

- `components/oncallschedule/` and `components/oncallnow/`: the `.ts`, `.scss`, `.manifest.ts`, `.conformance.ts`, unit tests and `README.md` of each.
- Unit tests:
  - the option checks and the missing parts, for each layout;
  - the final schedule: precedence of the layers, the overrides over them, the last override, a person's pieces joined, the gaps, and the span's edges;
  - the rows, the chips, the clipping and the hover card in two zones;
  - the span for a day, a week and a month, the week start, and the toolbar's moves with `onRangeChange`, and none from `setView` and `setDate`;
  - edit mode: the range, Add override with and without a selection, Request swap, and no link handles;
  - `onOpen` for each kind, the gap count and its announcement;
  - the summary layout;
  - OnCallNow's now, next, the time to the end, the gap, no next, and its minute refresh;
  - an idempotent `destroy` for each, and the surface contracts.
- One demo page for both, registered in `demo/index.html`. It shows a schedule of two layers and an override, a gap, a made-up host that adds an override, the summary layout, OnCallNow in a narrow panel, and the dark theme.
- Playwright tests: a range dragged for an override, Next and the host's new shifts, Request swap, OnCallNow, and the catalog render for both.
- Layout Studio stencils, DiagramEngine embed entries and Component Studio entries for both, and a KEYBOARD.md section.
- The records, as for Gantt.

## 8. Not in scope

- Expanding a rotation into shifts, and editing a layer or its rotation.
- Moving or resizing an override by dragging. The host's form, from `onOpen`, changes or removes one.
- Escalation policies, and several schedules on one axis.
- Paging a person. Request swap and Add override call the host.
