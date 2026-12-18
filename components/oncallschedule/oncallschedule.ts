/**
 * SPDX-FileCopyrightText: 2026 Priya Vijai Kalyan <priyavijai.kalyan2007@proton.me>
 * SPDX-FileCopyrightText: 2026 Outcrop Inc
 * SPDX-License-Identifier: MIT
 * Created: 2026-12-18
 */
/*
 * ----------------------------------------------------------------------------
 * ⚓ COMPONENT: OnCallSchedule
 * 📜 PURPOSE: Who is on call over a day, a week or a month: a row per layer,
 *    a row of overrides, and the final schedule with its gaps, on Gantt's
 *    time axis (specs/oncallschedule.prd.md, MASTER_COMPONENT_LIST.md 31.5.1).
 * 🔗 RELATES: [[Gantt]], [[PersonChip]], [[OnCallNow]]
 * ⚡ FLOW: [host layers, overrides] -> [final schedule, gaps] -> [Gantt bars]
 *          [range drag, Add override] -> [onOverrideRequest] -> [host] -> [setOverrides]
 *          [Previous, Next, view] -> [onRangeChange] -> [host] -> [setLayers]
 * 🔒 SECURITY: No innerHTML. Text is set as text; the chart and chips are
 *    their own components'.
 * ----------------------------------------------------------------------------
 */

import type { GanttBar, GanttHandle, GanttRow, createGantt } from "../gantt/gantt";
import type { HoverCardContent } from "../hovercard/hovercard";
import type { OnCallNowHandle, OnCallNowShift, OnCallPerson, createOnCallNow } from "../oncallnow/oncallnow";
import type { createPersonChip } from "../personchip/personchip";

// @entrypoint

// ============================================================================
// CONSTANTS
// ============================================================================

/** Log prefix for all console messages from this component. */
const LOG_PREFIX = "[OnCallSchedule]";

const _lu = (typeof window.createLogUtility === "function")
    ? window.createLogUtility().getLogger(LOG_PREFIX.slice(1, -1))
    : null;
const LOCAL_HOSTS = /^(localhost|127\.0\.0\.1|\[::1\]|.+\.localhost)$/;
// LOG-6. Read per call, never captured. A const freezes the flag at script
// evaluation, so a console toggle on a live page did nothing. The semantics
// match isGlobalFlagSet in logutility.ts: unset means "decide from the host"
// for debug and "off" for trace. See FRONTEND_LOGGING.md section 1.3.
function _dbg(): boolean
{
    const f = window.__ebt_debug_logging;
    return f === undefined ? LOCAL_HOSTS.test(location.hostname) : !!f;
}
function _trc(): boolean { return !!window.__ebt_trace_logging; }
function logInfo(...a: unknown[]): void
{
    _lu ? _lu.info(...a) : console.log(new Date().toISOString(), "[INFO]", LOG_PREFIX, ...a);
}
function logWarn(...a: unknown[]): void
{
    _lu ? _lu.warn(...a) : console.warn(new Date().toISOString(), "[WARN]", LOG_PREFIX, ...a);
}
function logError(...a: unknown[]): void
{
    _lu ? _lu.error(...a) : console.error(new Date().toISOString(), "[ERROR]", LOG_PREFIX, ...a);
}
function logDebug(...a: unknown[]): void
{
    _lu ? _lu.debug(...a) : _dbg() && console.debug(new Date().toISOString(), "[DEBUG]", LOG_PREFIX, ...a);
}
function logTrace(...a: unknown[]): void
{
    _lu ? _lu.trace(...a) : _trc() && console.debug(new Date().toISOString(), "[TRACE]", LOG_PREFIX, ...a);
}

// LOG-4a DECLARES ALL FIVE SHIMS IN EVERY COMPONENT, used or not, so a
// developer adding a log line never has to wire one up. `noUnusedLocals`
// is on (UNUSED-1), and this reference is what says that uniformity is
// deliberate rather than an oversight. Deleting a shim to silence the
// compiler is the wrong repair: `dynamicVerboseShims` holds the logDebug
// and logTrace population as a floor, and the preamble is the contract
// FRONTEND_LOGGING.md section 1.1 states.
void [logInfo, logWarn, logError, logDebug, logTrace];

const CLS = "oncallschedule";

const VIEWS = ["day", "week", "month"] as const;
const LAYOUTS = ["timeline", "summary"] as const;
const MODES = ["view", "comment", "edit"] as const;
const CHANNELS = ["open", "overrideRequest", "swapRequest", "rangeChange"] as const;

/** C4. The rows after the layers. A layer's row id has a prefix, so no layer id can clash with them. */
const OVERRIDES_ROW = "@overrides";
const FINAL_ROW = "@final";

/** C6. A day is shown by the hour, and a week or a month by the day; moves snap to these minutes. */
const SNAP: Record<OnCallView, number> = { day: 15, week: 60, month: 60 };

const DEFAULT_LABELS: Required<OnCallScheduleLabels> = {
    title: "On-call schedule", rows: "Layer", overrides: "Overrides", final: "Final schedule",
    nobody: "No one on call", previous: "Previous", today: "Today", next: "Next", views: "View",
    day: "Day", week: "Week", month: "Month", addOverride: "Add override", requestSwap: "Request swap",
    gapOne: "1 gap", gapMany: "{n} gaps", noGaps: "No gaps", override: "Override", gap: "Gap",
    start: "Start", end: "End", timeZone: "Time zone", scheduleTime: "Schedule time", email: "Email",
    range: "{start} to {end}",
};

// ============================================================================
// INTERFACES
// ============================================================================

export type { OnCallPerson };

/** One stretch of time a person is on call, in a layer or as an override. */
export interface OnCallShift
{
    /** Names the shift in the open and swapRequest events. Unique across the layers and the overrides. */
    id: string;
    person: OnCallPerson;
    start: Date;
    end: Date;
}

/** One layer of the schedule: a rotation, as the host's scheduler expanded it for the span shown. */
export interface OnCallLayer
{
    id: string;
    /** Such as "Primary" or "Weekend". */
    label: string;
    shifts: OnCallShift[];
}

/** "day", "week" or "month". */
export type OnCallView = typeof VIEWS[number];

/** "layer", "override", "final" or "gap". */
export type OnCallItemKind = "layer" | "override" | "final" | "gap";

/** C11. A bar on the schedule, as the events carry it. */
export interface OnCallItem
{
    kind: OnCallItemKind;
    /** The host's shift id for a layer shift or an override, and "final-1" or "gap-1" for the others. */
    id: string;
    /** The layer's id, for a layer shift. */
    layer?: string;
    /** The person, for all but a gap. */
    person?: OnCallPerson;
    start: Date;
    end: Date;
}

/** C9, C10. The range of an override asked for; no range when nothing was selected. */
export interface OnCallOverrideRequest
{
    start?: Date;
    end?: Date;
}

/** C7. The span shown. */
export interface OnCallRange
{
    view: OnCallView;
    start: Date;
    end: Date;
}

/** The words shown and read, so a host can translate them. */
export interface OnCallScheduleLabels
{
    /** The region's name when the host gives no label. Default "On-call schedule". */
    title?: string;
    /** The label column's heading. Default "Layer". */
    rows?: string;
    overrides?: string;
    final?: string;
    /** A gap's words. Default "No one on call". */
    nobody?: string;
    previous?: string;
    today?: string;
    next?: string;
    /** The view buttons' group name. Default "View". */
    views?: string;
    day?: string;
    week?: string;
    month?: string;
    addOverride?: string;
    requestSwap?: string;
    gapOne?: string;
    /** The count of gaps, with {n}. Default "{n} gaps". */
    gapMany?: string;
    /** Announced when the last gap is filled. Default "No gaps". */
    noGaps?: string;
    /** The hover card's subtitle for an override. */
    override?: string;
    /** The hover card's badge for a gap. */
    gap?: string;
    start?: string;
    end?: string;
    timeZone?: string;
    /** The hover card's row for the times in the schedule's zone. Default "Schedule time". */
    scheduleTime?: string;
    email?: string;
    /** Two times or dates, with {start} and {end}. Default "{start} to {end}". */
    range?: string;
}

export interface OnCallScheduleOptions
{
    /** The schedule's name, for a screen reader. Default "On-call schedule". */
    label?: string;
    /** The layers, earliest first. A later layer takes precedence over an earlier one. */
    layers: OnCallLayer[];
    /** The overrides, which take precedence over every layer. */
    overrides?: OnCallShift[];
    /** "timeline", the chart, or "summary", who is on call now and next. Default "timeline". */
    layout?: "timeline" | "summary";
    /** "day", "week" or "month". Default "week". */
    view?: OnCallView;
    /** Any moment in the period shown. Default now. */
    date?: Date;
    /** The viewer's IANA time zone, for the axis and the times. Default the viewer's own. */
    timezone?: string;
    /** The schedule's own IANA time zone, shown in the hover card. */
    scheduleTimezone?: string;
    /** The first day of a week, 0 for Sunday to 6 for Saturday. Default 1, Monday. */
    weekStart?: number;
    /** "view", "comment" or "edit". Only edit lets a person ask for an override or a swap. Default "view". */
    interactionMode?: "view" | "comment" | "edit";
    /** The locale for the dates. Default the browser's. */
    locale?: string;
    /** The words shown and read, so a host can translate them. Default English. */
    labels?: OnCallScheduleLabels;
    /** More classes for the root element. */
    cssClass?: string;
    /** A bar was opened. */
    onOpen?: (item: OnCallItem) => void;
    /** Asks the host for an override over a range. The host adds it with setOverrides. */
    onOverrideRequest?: (range: OnCallOverrideRequest) => void;
    /** Asks the host for someone to cover a shift. */
    onSwapRequest?: (item: OnCallItem) => void;
    /** The person moved the span. The host passes the shifts for it with setLayers and setOverrides. */
    onRangeChange?: (range: OnCallRange) => void;
}

export interface OnCallScheduleHandle
{
    /** Replaces the layers. */
    setLayers(layers: OnCallLayer[]): void;
    /** Replaces the overrides. */
    setOverrides(overrides: OnCallShift[]): void;
    /** Shows a day, a week or a month, without the rangeChange event. */
    setView(view: OnCallView): void;
    /** Shows the period that holds the date, without the rangeChange event. */
    setDate(date: Date): void;
    /** The span shown. */
    getRange(): OnCallRange;
    /** The final schedule and its gaps, in order. */
    getFinal(): OnCallItem[];
    getElement(): HTMLElement;
    /** Removes the schedule and its chart. Safe to call twice. */
    destroy(): void;

    /** The surface contract: the slots are "layers" and "overrides". */
    setData(slot: string, value: unknown): void;
    /** Subscribes to "open", "overrideRequest", "swapRequest" or "rangeChange". Returns the unsubscribe. */
    on(channel: string, handler: (payload: unknown) => void): () => void;
    /** The view and the date, as an ISO string. */
    getState(): Record<string, unknown>;
    /** Restores the view and the date, without the rangeChange event. */
    setState(state: Record<string, unknown>): void;
}

/** The toolbar's buttons, each named by the label of the same key. */
type ToolbarAction = "previous" | "today" | "next" | "addOverride" | "requestSwap" | OnCallView;

/** The factories the schedule is built from, read from window once the factory has checked them. */
interface Parts
{
    createGantt?: typeof createGantt;
    createPersonChip?: typeof createPersonChip;
    createOnCallNow?: typeof createOnCallNow;
}

// ============================================================================
// THE ZONE'S CALENDAR
// ============================================================================

/** C6. The first moment of a day, a week or a month in one IANA zone, as Gantt counts them. */
class ZoneClock
{
    private readonly fmt: Intl.DateTimeFormat;

    constructor(zone: string, private readonly weekStart: number)
    {
        this.fmt = new Intl.DateTimeFormat("en-US", {
            timeZone: zone, hourCycle: "h23",
            year: "numeric", month: "numeric", day: "numeric", hour: "numeric", minute: "numeric", second: "numeric",
        });
    }

    /** The first moment of the period that holds t. */
    startOf(view: OnCallView, t: number): number
    {
        const p = this.parts(t);

        switch (view)
        {
            case "day": return this.moment(Date.UTC(p.year, p.month - 1, p.day));
            case "week": return this.moment(Date.UTC(p.year, p.month - 1, p.day - this.daysIntoWeek(p)));
            case "month": return this.moment(Date.UTC(p.year, p.month - 1, 1));
        }
    }

    /** The first moment of the period after the one that holds t. */
    next(view: OnCallView, t: number): number
    {
        const p = this.parts(t);

        switch (view)
        {
            case "day": return this.moment(Date.UTC(p.year, p.month - 1, p.day + 1));
            case "week": return this.moment(Date.UTC(p.year, p.month - 1, p.day - this.daysIntoWeek(p) + 7));
            case "month": return this.moment(Date.UTC(p.year, p.month, 1));
        }
    }

    private daysIntoWeek(p: { year: number; month: number; day: number }): number
    {
        return (new Date(Date.UTC(p.year, p.month - 1, p.day)).getUTCDay() - this.weekStart + 7) % 7;
    }

    /** The moment of a wall time, given as the UTC timestamp of its fields. */
    private moment(wall: number): number
    {
        const first = wall - this.offset(wall);

        return wall - this.offset(first);
    }

    /** The zone's offset from UTC at moment t, in milliseconds. */
    private offset(t: number): number
    {
        const p = this.parts(t);
        const whole = Math.floor(t / 1000) * 1000;

        return Date.UTC(p.year, p.month - 1, p.day, p.hour, p.minute, p.second) - whole;
    }

    private parts(t: number): Record<"year" | "month" | "day" | "hour" | "minute" | "second", number>
    {
        const out = { year: 0, month: 0, day: 0, hour: 0, minute: 0, second: 0 };

        for (const part of this.fmt.formatToParts(t))
        {
            if (part.type in out) { out[part.type as keyof typeof out] = Number(part.value); }
        }

        return out;
    }
}

// ============================================================================
// THE FINAL SCHEDULE (C3)
// ============================================================================

/** The person of the last shift in the list that covers t, or null. */
function cover(shifts: OnCallShift[], t: number): OnCallPerson | null
{
    for (let i = shifts.length - 1; i >= 0; i--)
    {
        if (shifts[i].start.getTime() <= t && t < shifts[i].end.getTime()) { return shifts[i].person; }
    }

    return null;
}

/**
 * C3. Between two boundaries nothing changes, so the moment at the first
 * decides the piece: the last override that covers it, or else the last
 * layer with a shift that covers it, or else nobody. Pieces of one person,
 * or two gaps, next to each other join into one.
 */
function finalSchedule(layers: OnCallLayer[], overrides: OnCallShift[], from: number, to: number): OnCallItem[]
{
    const cuts = new Set<number>([from, to]);

    for (const shift of [...layers.flatMap((l) => l.shifts), ...overrides])
    {
        for (const t of [shift.start.getTime(), shift.end.getTime()])
        {
            if (t > from && t < to) { cuts.add(t); }
        }
    }

    const times = [...cuts].sort((a, b) => a - b);
    const out: OnCallItem[] = [];

    for (let i = 0; i < times.length - 1; i++)
    {
        const at = times[i];
        let person = cover(overrides, at);

        for (let l = layers.length - 1; l >= 0 && person === null; l--) { person = cover(layers[l].shifts, at); }

        const last = out[out.length - 1];
        const same = last !== undefined && (person === null ? last.kind === "gap" : last.person?.id === person.id);

        if (same)
        {
            last.end = new Date(times[i + 1]);
            continue;
        }

        out.push(person === null
            ? { kind: "gap", id: "", start: new Date(at), end: new Date(times[i + 1]) }
            : { kind: "final", id: "", person, start: new Date(at), end: new Date(times[i + 1]) });
    }

    let finals = 0;
    let gaps = 0;

    for (const item of out) { item.id = item.kind === "gap" ? `gap-${++gaps}` : `final-${++finals}`; }

    return out;
}

// ============================================================================
// HELPERS
// ============================================================================

function el(tag: string, cls: string): HTMLElement
{
    const node = document.createElement(tag);

    node.className = cls;

    return node;
}

function isDate(value: unknown): value is Date
{
    return value instanceof Date && !Number.isNaN(value.getTime());
}

function checkShift(s: OnCallShift, where: string): void
{
    if (typeof s?.id !== "string" || s.id === "") { throw new Error(`${LOG_PREFIX} ${where}.id is required.`); }

    const person = s.person;

    if (typeof person?.id !== "string" || person.id === "" || typeof person.name !== "string"
        || person.name.trim() === "")
    {
        throw new Error(`${LOG_PREFIX} ${where}.person needs an id and a name, such as { id: "u1", name: "Sam Lee" }.`);
    }

    if (!isDate(s.start) || !isDate(s.end))
    {
        throw new Error(`${LOG_PREFIX} ${where} needs a valid start and end Date.`);
    }

    if (s.end.getTime() <= s.start.getTime())
    {
        throw new Error(`${LOG_PREFIX} ${where} ends at or before its start.`);
    }
}

function checkUnique(ids: string[], what: string, where: string): void
{
    const seen = new Set<string>();

    for (const id of ids)
    {
        if (seen.has(id)) { throw new Error(`${LOG_PREFIX} ${where}: two ${what} have the id "${id}".`); }
        seen.add(id);
    }
}

function checkLayers(layers: unknown, where: string): asserts layers is OnCallLayer[]
{
    if (!Array.isArray(layers)) { throw new Error(`${LOG_PREFIX} ${where}: layers must be a list.`); }

    layers.forEach((layer: OnCallLayer, i) =>
    {
        if (typeof layer?.id !== "string" || layer.id === "" || typeof layer.label !== "string"
            || layer.label.trim() === "")
        {
            throw new Error(`${LOG_PREFIX} ${where}: layers[${i}] needs an id and a label.`);
        }

        if (!Array.isArray(layer.shifts))
        {
            throw new Error(`${LOG_PREFIX} ${where}: layers[${i}].shifts must be a list.`);
        }

        layer.shifts.forEach((s, j) => checkShift(s, `${where}: layers[${i}].shifts[${j}]`));
    });
    checkUnique(layers.map((l: OnCallLayer) => l.id), "layers", where);
}

function checkOverrides(overrides: unknown, where: string): asserts overrides is OnCallShift[]
{
    if (!Array.isArray(overrides)) { throw new Error(`${LOG_PREFIX} ${where}: overrides must be a list.`); }

    overrides.forEach((s: OnCallShift, i) => checkShift(s, `${where}: overrides[${i}]`));
}

/** Shift ids name a shift in the events, so they are unique across the layers and the overrides. */
function checkShiftIds(layers: OnCallLayer[], overrides: OnCallShift[], where: string): void
{
    checkUnique([...layers.flatMap((l) => l.shifts), ...overrides].map((s) => s.id), "shifts or overrides", where);
}

/** The layers' rows, so a change of shifts alone keeps the chart's rows. */
function rowKey(layers: OnCallLayer[]): string
{
    return JSON.stringify(layers.map((l) => [l.id, l.label]));
}

function checkView(view: unknown, where: string): asserts view is OnCallView
{
    if (!(VIEWS as readonly unknown[]).includes(view))
    {
        throw new Error(`${LOG_PREFIX} ${where}: view is "${String(view)}"; use one of ${VIEWS.join(", ")}.`);
    }
}

function checkZone(zone: string | undefined, name: string): void
{
    if (zone === undefined) { return; }

    try
    {
        new Intl.DateTimeFormat("en-US", { timeZone: zone });
    }
    catch
    {
        throw new Error(`${LOG_PREFIX} createOnCallSchedule: ${name} "${zone}" is not a known IANA zone.`);
    }
}

// ============================================================================
// IMPLEMENTATION
// ============================================================================

class OnCallScheduleImpl implements OnCallScheduleHandle
{
    private readonly opts: OnCallScheduleOptions;
    private readonly labels: Required<OnCallScheduleLabels>;
    private readonly parts: Parts;
    private readonly zone: string;
    private readonly clock: ZoneClock;
    private readonly time: Intl.DateTimeFormat;
    private readonly scheduleTime: Intl.DateTimeFormat | null;
    private readonly handlers = new Map<string, Set<(p: unknown) => void>>(CHANNELS.map((c) => [c, new Set()]));
    private readonly root: HTMLElement;
    private readonly body: HTMLElement;
    private readonly liveEl: HTMLElement;
    private readonly toolbar: HTMLElement | null = null;
    private readonly periodEl: HTMLElement | null = null;
    private readonly gapsEl: HTMLElement | null = null;
    private readonly viewButtons = new Map<OnCallView, HTMLButtonElement>();
    private readonly swapButton: HTMLButtonElement | null = null;
    private layers: OnCallLayer[];
    private overrides: OnCallShift[];
    private view: OnCallView;
    private date: number;
    private items = new Map<string, OnCallItem>();
    private final: OnCallItem[] = [];
    private gantt: GanttHandle | null = null;
    private now: OnCallNowHandle | null = null;
    /** C12. The gap count to announce a change against, or null at the start and after a move of the span. */
    private gapBaseline: number | null = null;
    private destroyed = false;

    constructor(container: HTMLElement, opts: OnCallScheduleOptions, parts: Parts)
    {
        this.opts = opts;
        this.parts = parts;
        this.labels = { ...DEFAULT_LABELS, ...opts.labels };
        this.zone = opts.timezone ?? Intl.DateTimeFormat().resolvedOptions().timeZone;
        this.clock = new ZoneClock(this.zone, opts.weekStart ?? 1);
        this.time = this.formatter(this.zone);
        this.scheduleTime = opts.scheduleTimezone && opts.scheduleTimezone !== this.zone
            ? this.formatter(opts.scheduleTimezone) : null;
        this.layers = [...opts.layers];
        this.overrides = [...(opts.overrides ?? [])];
        this.view = opts.view ?? "week";
        this.date = (opts.date ?? new Date()).getTime();

        this.root = el("section", `${CLS} ${CLS}-${this.layout()}${opts.cssClass ? ` ${opts.cssClass}` : ""}`);
        this.root.setAttribute("role", "region");
        this.root.setAttribute("aria-label", opts.label ?? this.labels.title);
        this.body = el("div", `${CLS}-body`);
        this.body.id = `${container.id}-oncallschedule-body`;
        this.liveEl = el("span", "visually-hidden");
        this.liveEl.setAttribute("aria-live", "polite");

        if (this.layout() === "timeline")
        {
            this.toolbar = el("div", `${CLS}-toolbar`);
            this.periodEl = el("span", `${CLS}-period`);
            this.gapsEl = el("span", `${CLS}-gaps`);
            this.swapButton = this.button("requestSwap", "arrow-left-right", () => this.requestSwap());
            this.buildToolbar(this.toolbar);
            this.root.append(this.toolbar);
        }

        this.root.append(this.body, this.liveEl);
        container.appendChild(this.root);
        this.mount();
        logDebug("created", this.layout(), this.view, this.layers.length, "layers", this.overrides.length, "overrides");
    }

    // ── Public ──────────────────────────────────────────────────────────

    setLayers(layers: OnCallLayer[]): void
    {
        checkLayers(layers, "setLayers");
        checkShiftIds(layers, this.overrides, "setLayers");
        logTrace("setLayers", layers.length);

        const rows = rowKey(layers) !== rowKey(this.layers);

        this.layers = [...layers];
        this.refresh(rows);
    }

    setOverrides(overrides: OnCallShift[]): void
    {
        checkOverrides(overrides, "setOverrides");
        checkShiftIds(this.layers, overrides, "setOverrides");
        logTrace("setOverrides", overrides.length);
        this.overrides = [...overrides];
        this.refresh(false);
    }

    setView(view: OnCallView): void
    {
        checkView(view, "setView");
        this.view = view;
        this.moved();
    }

    setDate(date: Date): void
    {
        if (!isDate(date)) { throw new Error(`${LOG_PREFIX} setDate: ${String(date)} is not a valid Date.`); }

        this.date = date.getTime();
        this.moved();
    }

    getRange(): OnCallRange
    {
        const [start, end] = this.span();

        return { view: this.view, start: new Date(start), end: new Date(end) };
    }

    getFinal(): OnCallItem[]
    {
        return this.final.map((item) => this.copy(item));
    }

    getElement(): HTMLElement
    {
        return this.root;
    }

    destroy(): void
    {
        if (this.destroyed) { return; }

        this.destroyed = true;
        this.gantt?.destroy();
        this.now?.destroy();
        for (const set of this.handlers.values()) { set.clear(); }
        this.root.remove();
        logDebug("destroyed");
    }

    // ── Surface contract (C14) ──────────────────────────────────────────

    setData(slot: string, value: unknown): void
    {
        if (slot === "layers") { this.setLayers(value as OnCallLayer[]); }
        else if (slot === "overrides") { this.setOverrides(value as OnCallShift[]); }
        else { throw new Error(`${LOG_PREFIX} setData("${slot}"): the slots are "layers" and "overrides".`); }
    }

    on(channel: string, handler: (payload: unknown) => void): () => void
    {
        const set = this.handlers.get(channel);

        if (!set)
        {
            const names = CHANNELS.map((c) => `"${c}"`).join(", ");

            throw new Error(`${LOG_PREFIX} on("${channel}"): the channels are ${names}.`);
        }

        set.add(handler);

        return () => { set.delete(handler); };
    }

    getState(): Record<string, unknown>
    {
        return { view: this.view, date: new Date(this.date).toISOString() };
    }

    setState(state: Record<string, unknown>): void
    {
        if (state.view !== undefined) { checkView(state.view, "setState"); }

        const date = state.date === undefined ? undefined : new Date(state.date as string);

        if (date !== undefined && !isDate(date))
        {
            throw new Error(`${LOG_PREFIX} setState: date is ${String(state.date)}; pass an ISO date-time.`);
        }

        if (state.view !== undefined) { this.view = state.view as OnCallView; }
        if (date !== undefined) { this.date = date.getTime(); }
        this.moved();
    }

    // ── The span (C6, C7) ───────────────────────────────────────────────

    private layout(): "timeline" | "summary"
    {
        return this.opts.layout ?? "timeline";
    }

    private editing(): boolean
    {
        return this.opts.interactionMode === "edit";
    }

    /** C6. The period that holds the date. */
    private span(): [number, number]
    {
        return [this.clock.startOf(this.view, this.date), this.clock.next(this.view, this.date)];
    }

    /** The span moved: the gaps of the new span are counted again once the host passes its shifts, silently. */
    private moved(): void
    {
        this.mount();
        this.gapBaseline = null;
    }

    /** C7. The span moved by the person: the host hears it and passes the new shifts. */
    private go(date: number, view: OnCallView = this.view): void
    {
        this.date = date;
        this.view = view;
        this.moved();

        const range = this.getRange();

        logDebug("rangeChange", range.view, range.start.toISOString(), range.end.toISOString());
        this.opts.onRangeChange?.(range);
        this.emit("rangeChange", range);
    }

    // ── Toolbar (C7, C10, C12) ──────────────────────────────────────────

    private buildToolbar(toolbar: HTMLElement): void
    {
        const nav = el("div", `${CLS}-nav`);
        const views = el("div", `${CLS}-views btn-group btn-group-sm`);

        toolbar.setAttribute("role", "toolbar");
        toolbar.setAttribute("aria-label", this.opts.label ?? this.labels.title);
        nav.append(
            this.button("previous", "chevron-left",
                () => this.go(this.clock.startOf(this.view, this.span()[0] - 1)), true),
            this.button("today", "", () => this.go(Date.now())),
            this.button("next", "chevron-right", () => this.go(this.span()[1]), true),
        );
        this.periodEl!.setAttribute("aria-live", "polite");
        this.gapsEl!.hidden = true;
        views.setAttribute("role", "group");
        views.setAttribute("aria-label", this.labels.views);

        for (const view of VIEWS)
        {
            const button = this.button(view, "", () => this.go(this.date, view));

            this.viewButtons.set(view, button);
            views.append(button);
        }

        toolbar.append(nav, this.periodEl!, this.gapsEl!);

        if (this.editing())
        {
            const edits = el("div", `${CLS}-edits`);

            edits.append(this.button("addOverride", "plus-lg", () => this.addOverride()), this.swapButton!);
            toolbar.append(edits);
        }

        toolbar.append(views);
    }

    /** A toolbar button, named by its label and marked with data-action for a test or a host's style. */
    private button(action: ToolbarAction, icon: string, onClick: () => void, iconOnly = false): HTMLButtonElement
    {
        const button = el("button", `btn btn-sm btn-outline-secondary`) as HTMLButtonElement;
        const text = this.labels[action];

        button.type = "button";
        button.dataset.action = action;

        if (icon)
        {
            const i = el("i", `bi bi-${icon}`);

            i.setAttribute("aria-hidden", "true");
            button.append(i);
        }

        if (iconOnly)
        {
            button.setAttribute("aria-label", text);
            button.title = text;
        }
        else
        {
            button.append(icon ? ` ${text}` : text);
        }

        button.addEventListener("click", onClick);

        return button;
    }

    /** The period's dates, the pressed view, the gap count and whether a swap can be asked. */
    private syncToolbar(): void
    {
        if (!this.toolbar) { return; }

        const [start, end] = this.span();

        this.periodEl!.textContent = this.period(start, end);

        for (const [view, button] of this.viewButtons)
        {
            button.setAttribute("aria-pressed", String(view === this.view));
            button.classList.toggle("active", view === this.view);
        }

        const gaps = this.final.filter((i) => i.kind === "gap").length;

        this.gapsEl!.hidden = gaps === 0;
        this.gapsEl!.replaceChildren();

        if (gaps > 0)
        {
            const icon = el("i", "bi bi-exclamation-triangle-fill");

            icon.setAttribute("aria-hidden", "true");
            this.gapsEl!.append(icon, ` ${this.gapWords(gaps)}`);
        }

        this.syncSwap();
    }

    private syncSwap(): void
    {
        if (!this.swapButton) { return; }

        this.swapButton.disabled = this.selected()?.person === undefined;
    }

    private period(start: number, end: number): string
    {
        const lastDay = end - 1;

        switch (this.view)
        {
            case "day":
                return new Intl.DateTimeFormat(this.opts.locale, { timeZone: this.zone,
                    weekday: "short", month: "short", day: "numeric", year: "numeric" }).format(start);
            case "week":
            {
                const fmt = new Intl.DateTimeFormat(this.opts.locale, { timeZone: this.zone,
                    month: "short", day: "numeric", year: "numeric" });

                return this.range(fmt.format(start), fmt.format(lastDay));
            }
            case "month":
                return new Intl.DateTimeFormat(this.opts.locale, { timeZone: this.zone,
                    month: "long", year: "numeric" }).format(start);
        }
    }

    private range(start: string, end: string): string
    {
        return this.labels.range.replace("{start}", start).replace("{end}", end);
    }

    private gapWords(n: number): string
    {
        return n === 1 ? this.labels.gapOne : this.labels.gapMany.replace("{n}", String(n));
    }

    /** C12. A new count of gaps is announced, unless the span just moved. */
    private announceGaps(): void
    {
        const gaps = this.final.filter((i) => i.kind === "gap").length;

        if (this.gapBaseline !== null && gaps !== this.gapBaseline)
        {
            this.liveEl.textContent = gaps === 0 ? this.labels.noGaps : this.gapWords(gaps);
            logDebug("gaps", this.gapBaseline, "->", gaps);
        }

        this.gapBaseline = gaps;
    }

    // ── Requests (C9 to C11) ────────────────────────────────────────────

    private selected(): OnCallItem | null
    {
        const bar = this.gantt?.getSelectedBar();

        return bar ? this.items.get(bar.id) ?? null : null;
    }

    /** C10. Over the selected bar's range, or with no range. */
    private addOverride(): void
    {
        const item = this.selected();

        this.requestOverride(item ? { start: new Date(item.start), end: new Date(item.end) } : {});
    }

    private requestOverride(range: OnCallOverrideRequest): void
    {
        logDebug("overrideRequest", range.start?.toISOString(), range.end?.toISOString());
        this.opts.onOverrideRequest?.(range);
        this.emit("overrideRequest", range);
    }

    private requestSwap(): void
    {
        const item = this.selected();

        if (item?.person === undefined) { return; }

        logDebug("swapRequest", item.kind, item.id);
        this.opts.onSwapRequest?.(this.copy(item));
        this.emit("swapRequest", this.copy(item));
    }

    private open(barId: string): void
    {
        const item = this.items.get(barId)!;

        logDebug("open", item.kind, item.id);
        this.opts.onOpen?.(this.copy(item));
        this.emit("open", this.copy(item));
    }

    private emit(channel: typeof CHANNELS[number], payload: unknown): void
    {
        for (const handler of this.handlers.get(channel)!) { handler(payload); }
    }

    private copy(item: OnCallItem): OnCallItem
    {
        return { ...item, start: new Date(item.start), end: new Date(item.end) };
    }

    // ── Render ──────────────────────────────────────────────────────────

    /** Builds the chart, or the summary, for the span shown. A view of its own snap needs a new chart. */
    private mount(): void
    {
        this.gantt?.destroy();
        this.gantt = null;
        this.now?.destroy();
        this.now = null;
        this.compute();

        if (this.layout() === "summary")
        {
            this.now = this.parts.createOnCallNow!(this.body.id, { label: this.opts.label, shifts: this.nowShifts(),
                timezone: this.opts.timezone, locale: this.opts.locale });
            return;
        }

        const [start, end] = this.span();

        this.gantt = this.parts.createGantt!(this.body.id, {
            label: this.opts.label ?? this.labels.title,
            rows: this.rows(),
            bars: this.bars(),
            start: new Date(start),
            end: new Date(end),
            scale: this.view === "day" ? "hour" : "day",
            fit: true,
            snap: SNAP[this.view],
            timezone: this.zone,
            weekStart: this.opts.weekStart,
            interactionMode: this.editing() ? "edit" : "view",
            linkable: false,
            locale: this.opts.locale,
            labels: { rows: this.labels.rows },
            renderBar: (bar, element) => this.fillBar(bar, element),
            describeBar: (bar) => this.card(bar.id),
            onSelect: () => this.syncSwap(),
            onOpen: (bar) => this.open(bar.id),
            onRangeSelect: (range) => this.requestOverride({ start: range.start, end: range.end }),
        });
        this.syncToolbar();
        this.announceGaps();
    }

    /** New shifts on the same span: the chart keeps its focus and selection, and takes the new bars. */
    private refresh(rows: boolean): void
    {
        this.compute();

        if (this.now) { this.now.setShifts(this.nowShifts()); }

        if (this.gantt)
        {
            // A bar on a row that is gone would make setRows throw, so the bars go first.
            if (rows) { this.gantt.setBars([]); this.gantt.setRows(this.rows()); }
            this.gantt.setBars(this.bars());
            this.syncToolbar();
            this.announceGaps();
        }
    }

    /** The final schedule over the span shown; in the summary layout, over every shift given. */
    private compute(): void
    {
        let [from, to] = this.span();

        if (this.layout() === "summary")
        {
            const all = [...this.layers.flatMap((l) => l.shifts), ...this.overrides];

            from = Math.min(...all.map((s) => s.start.getTime()));
            to = Math.max(...all.map((s) => s.end.getTime()));
        }

        this.final = from < to ? finalSchedule(this.layers, this.overrides, from, to) : [];
        logTrace("compute", this.final.length, "pieces");
    }

    private nowShifts(): OnCallNowShift[]
    {
        return this.final.filter((i) => i.person !== undefined)
            .map((i) => ({ person: i.person!, start: i.start, end: i.end }));
    }

    /** C4. A row per layer, then the overrides, then the final schedule. */
    private rows(): GanttRow[]
    {
        return [
            ...this.layers.map((l) => ({ id: `layer:${l.id}`, label: l.label })),
            { id: OVERRIDES_ROW, label: this.labels.overrides },
            { id: FINAL_ROW, label: this.labels.final },
        ];
    }

    /** C4, C5. Every shift clipped to the span, and each bar's item, for the events and the cards. */
    private bars(): GanttBar[]
    {
        const [from, to] = this.span();
        const bars: GanttBar[] = [];

        this.items = new Map();

        const add = (row: string, item: OnCallItem, tone: GanttBar["tone"]): void =>
        {
            const start = Math.max(from, item.start.getTime());
            const end = Math.min(to, item.end.getTime());

            if (start >= end) { return; }

            const id = `${item.kind}:${item.id}`;

            this.items.set(id, item);
            bars.push({ id, row, start: new Date(start), end: new Date(end), tone, draggable: false,
                label: item.person?.name ?? this.labels.nobody });
        };

        for (const layer of this.layers)
        {
            for (const s of layer.shifts)
            {
                add(`layer:${layer.id}`, { kind: "layer", id: s.id, layer: layer.id, person: s.person,
                    start: s.start, end: s.end }, "neutral");
            }
        }

        for (const s of this.overrides)
        {
            add(OVERRIDES_ROW, { kind: "override", id: s.id, person: s.person, start: s.start, end: s.end }, "info");
        }

        for (const item of this.final) { add(FINAL_ROW, item, item.kind === "gap" ? "danger" : "success"); }

        return bars;
    }

    /**
     * C5. The person's chip, or a gap's words. Gantt draws the bars again on
     * each change and gives no hook to remove a chip, so a chip here is never
     * destroyed: with no email, role or callback, PersonChip adds no listener,
     * and a chip that leaves the page leaves nothing behind.
     */
    private fillBar(bar: GanttBar, element: HTMLElement): void
    {
        const item = this.items.get(bar.id)!;

        if (item.person)
        {
            const chip = this.parts.createPersonChip!({ name: item.person.name, avatarUrl: item.person.avatarUrl,
                size: "sm" });

            element.append(chip.getElement());
            return;
        }

        const icon = el("i", "bi bi-exclamation-triangle-fill");
        const words = el("span", `${CLS}-nobody`);

        icon.setAttribute("aria-hidden", "true");
        words.textContent = this.labels.nobody;
        element.append(icon, words);
    }

    /** C8. The item's own start and end, in the viewer's zone and, when it differs, the schedule's. */
    private card(barId: string): HoverCardContent
    {
        const item = this.items.get(barId)!;
        const properties = [
            { key: this.labels.start, value: this.time.format(item.start) },
            { key: this.labels.end, value: this.time.format(item.end) },
            { key: this.labels.timeZone, value: this.zone },
        ];

        if (this.scheduleTime)
        {
            const times = this.range(this.scheduleTime.format(item.start), this.scheduleTime.format(item.end));

            properties.push({ key: this.labels.scheduleTime, value: `${times} (${this.opts.scheduleTimezone})` });
        }

        if (item.person?.email) { properties.push({ key: this.labels.email, value: item.person.email }); }

        return {
            title: item.person?.name ?? this.labels.nobody,
            subtitle: this.where(item),
            ...(item.kind === "gap" ? { badge: { text: this.labels.gap, variant: "danger" as const } } : {}),
            properties,
        };
    }

    private where(item: OnCallItem): string
    {
        switch (item.kind)
        {
            case "layer": return this.layers.find((l) => l.id === item.layer)!.label;
            case "override": return this.labels.override;
            case "final": case "gap": return this.labels.final;
        }
    }

    private formatter(zone: string): Intl.DateTimeFormat
    {
        return new Intl.DateTimeFormat(this.opts.locale, { timeZone: zone,
            weekday: "short", month: "short", day: "numeric", hour: "numeric", minute: "2-digit" });
    }
}

// ============================================================================
// FACTORY
// ============================================================================

function checkOptions(o: OnCallScheduleOptions): void
{
    checkLayers(o?.layers, "createOnCallSchedule");
    if (o.overrides !== undefined) { checkOverrides(o.overrides, "createOnCallSchedule"); }
    checkShiftIds(o.layers, o.overrides ?? [], "createOnCallSchedule");

    if (o.layout !== undefined && !(LAYOUTS as readonly string[]).includes(o.layout))
    {
        throw new Error(`${LOG_PREFIX} createOnCallSchedule: layout is "${String(o.layout)}"; `
            + `use one of ${LAYOUTS.join(", ")}.`);
    }

    if (o.view !== undefined) { checkView(o.view, "createOnCallSchedule"); }

    if (o.interactionMode !== undefined && !(MODES as readonly string[]).includes(o.interactionMode))
    {
        throw new Error(`${LOG_PREFIX} createOnCallSchedule: interactionMode is "${String(o.interactionMode)}"; `
            + `use one of ${MODES.join(", ")}.`);
    }

    if (o.date !== undefined && !isDate(o.date))
    {
        throw new Error(`${LOG_PREFIX} createOnCallSchedule: date is ${String(o.date)}; pass a valid Date.`);
    }

    checkZone(o.timezone, "timezone");
    checkZone(o.scheduleTimezone, "scheduleTimezone");

    if (o.weekStart !== undefined && !(Number.isInteger(o.weekStart) && o.weekStart >= 0 && o.weekStart <= 6))
    {
        throw new Error(`${LOG_PREFIX} createOnCallSchedule: weekStart is ${String(o.weekStart)}; `
            + "use 0 for Sunday to 6 for Saturday.");
    }
}

/**
 * Creates an OnCallSchedule in the element with the given id. The timeline
 * needs Gantt and PersonChip loaded, and the summary needs OnCallNow.
 *
 * @param containerId - The id of the element to render into.
 * @param options - The layers, the overrides, the view and the callbacks.
 * @returns The schedule's handle.
 */
export function createOnCallSchedule(containerId: string, options: OnCallScheduleOptions): OnCallScheduleHandle
{
    const container = document.getElementById(containerId);

    if (!container)
    {
        throw new Error(`${LOG_PREFIX} createOnCallSchedule: container "${containerId}" was not found. `
            + "Insert the element before creating the schedule.");
    }

    // C1, C14. The timeline is a Gantt of PersonChips; the summary is an OnCallNow.
    const parts: Parts = options?.layout === "summary"
        ? { createOnCallNow: window.createOnCallNow }
        : { createGantt: window.createGantt, createPersonChip: window.createPersonChip };
    const missing = Object.entries(parts).filter(([, f]) => typeof f !== "function").map(([name]) => name);

    if (missing.length > 0)
    {
        throw new Error(`${LOG_PREFIX} createOnCallSchedule: the ${options?.layout ?? "timeline"} layout needs `
            + `${missing.join(", ")}. Load ${options?.layout === "summary" ? "personchip.js and oncallnow.js"
                : "gesturerecognizer.js, hovercard.js, toast.js, personchip.js and gantt.js"} before creating it.`);
    }

    checkOptions(options);

    const impl = new OnCallScheduleImpl(container, options, parts);

    return {
        setLayers: (layers) => impl.setLayers(layers),
        setOverrides: (overrides) => impl.setOverrides(overrides),
        setView: (view) => impl.setView(view),
        setDate: (date) => impl.setDate(date),
        getRange: () => impl.getRange(),
        getFinal: () => impl.getFinal(),
        getElement: () => impl.getElement(),
        destroy: () => impl.destroy(),
        setData: (slot, value) => impl.setData(slot, value),
        on: (channel, handler) => impl.on(channel, handler),
        getState: () => impl.getState(),
        setState: (state) => impl.setState(state),
    };
}

// ============================================================================
// GLOBAL EXPORTS
// ============================================================================

window.createOnCallSchedule = createOnCallSchedule;
