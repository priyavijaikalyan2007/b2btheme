/**
 * SPDX-FileCopyrightText: 2026 Priya Vijai Kalyan <priyavijai.kalyan2007@proton.me>
 * SPDX-FileCopyrightText: 2026 Outcrop Inc
 * SPDX-License-Identifier: MIT
 * Created: 2026-12-17
 */
/*
 * ----------------------------------------------------------------------------
 * ⚓ COMPONENT: Gantt
 * 📜 PURPOSE: Bars on a shared time axis, in rows that form a tree of groups,
 *    with progress, milestones, links and a line for now. In edit mode a
 *    person moves a bar, changes an end, links two bars or chooses a range,
 *    and the host decides each (specs/gantt.prd.md, MASTER_COMPONENT_LIST.md
 *    22.2.1).
 * 🔗 RELATES: [[Timeline]], [[GestureRecognizer]], [[HoverCard]], [[Toast]]
 * ⚡ FLOW: [rows, bars, links] -> [span, scale, zone] -> [header, lanes, bars]
 *          -> [links drawn]; [drag or key] -> [onChange] -> [host updateBar]
 * 🔒 SECURITY: No innerHTML. Text is set as text. renderBar content is the host's.
 * ----------------------------------------------------------------------------
 */

import type { HoverCardContent, HoverCardHandle, HoverCardInput } from "../hovercard/hovercard";

// @entrypoint

// ============================================================================
// CONSTANTS
// ============================================================================

/** Log prefix for all console messages from this component. */
const LOG_PREFIX = "[Gantt]";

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

const CLS = "gantt";

const SCALES = ["hour", "day", "week", "month", "quarter"] as const;
const TONES = ["danger", "warning", "info", "success", "neutral"] as const;
const LINK_TYPES = ["finishToStart", "startToStart"] as const;
const MODES = ["view", "comment", "edit"] as const;
const CHANNELS = ["select", "open", "change", "rangeSelect", "link"] as const;

const MS_PER_MINUTE = 60_000;
const MS_PER_HOUR = 3_600_000;
const MS_PER_DAY = 86_400_000;
const MINUTES_PER_DAY = 1440;

/** G8. The width of one column of each scale, in pixels, and the column's average length. */
const COLUMN_PX: Record<GanttScale, number> = { hour: 48, day: 36, week: 96, month: 120, quarter: 160 };
const UNIT_MS: Record<GanttScale, number> = {
    hour: MS_PER_HOUR, day: MS_PER_DAY, week: 7 * MS_PER_DAY,
    month: 30.436875 * MS_PER_DAY, quarter: 91.310625 * MS_PER_DAY,
};

/** G8. The header's upper tier for each scale. */
const UPPER: Record<GanttScale, Unit> = { hour: "day", day: "month", week: "month", month: "year", quarter: "year" };

/** G15. The default snap, in minutes. */
const DEFAULT_SNAP = MINUTES_PER_DAY;
const HOUR_SNAP = 15;

const DEFAULT_LABEL_WIDTH = 200;
const DEFAULT_WEEK_START = 1;

/** G11. A Ctrl + wheel turn this long, in pixels, is one zoom step. */
const WHEEL_STEP_PX = 100;
/** A wheel line in pixels, for a browser that reports lines, as Firefox does. The same as Timeline. */
const WHEEL_LINE_PX = 16;
/** G11. A pinch this far in or out is one zoom step. */
const PINCH_STEP = 1.5;

/** G22. The line for now moves once a minute. */
const NOW_TICK_MS = MS_PER_MINUTE;

/** G6. How far an arrow runs out of a bar before it turns, in pixels. */
const LINK_STUB = 8;

/** Makes each instance's arrow marker id unique on the page. */
let nextId = 0;

const DEFAULT_LABELS: Required<GanttLabels> = {
    rows: "Name", toolbar: "Chart view", zoomIn: "Zoom in", zoomOut: "Zoom out", resetZoom: "Reset zoom",
    today: "Today", quarter: "Q{n}", milestone: "Milestone", start: "Start", end: "End", timeZone: "Time zone",
    progress: "Progress", done: "{n}% done", barName: "{label}, {start} to {end}",
    milestoneName: "{label}, milestone, {start}", changed: "{label}: {start} to {end}", moved: "{label} moved",
    undo: "Undo", linkStart: "Linking from {label}. Move to a bar and press Enter, or Escape to stop.",
    linkStop: "Linking stopped.", linked: "Link asked: {from} to {to}", range: "{row}: {start} to {end}",
};

// ============================================================================
// INTERFACES
// ============================================================================

/** G8. The column of the axis. */
export type GanttScale = typeof SCALES[number];

/** G3. A bar's color. */
export type GanttTone = typeof TONES[number];

/** G6. Where an arrow leaves a bar: its end, or its start. */
export type GanttLinkType = typeof LINK_TYPES[number];

/** G12. What a person can do; comment is the same as view, since Gantt has no comments. */
export type GanttInteractionMode = typeof MODES[number];

/** The units of the axis and its header. */
type Unit = GanttScale | "year";

/** G2. A row. A row with child rows is a group. */
export interface GanttRow
{
    /** Names the row in a bar's row, a parentId and toggleRow. */
    id: string;
    /** The text in the label column. */
    label: string;
    /** The group this row is in. */
    parentId?: string;
    /** Starts a group collapsed. Without it, a row keeps its state across setRows; a new row is expanded. */
    collapsed?: boolean;
}

/** G3. A bar. A bar whose end equals its start is a milestone. */
export interface GanttBar
{
    /** Names the bar in links, updateBar and the events. */
    id: string;
    /** The row the bar is on. It must not be a group. */
    row: string;
    /** When the bar starts. */
    start: Date;
    /** When the bar ends. It equals start for a milestone. */
    end: Date;
    /** The text on the bar, and its name for a screen reader. Default the row's label. */
    label?: string;
    /** From 0 to 1, filled from the start. */
    progress?: number;
    /** The color: "danger", "warning", "info", "success" or "neutral". Default "neutral". */
    tone?: GanttTone;
    /** False keeps the bar where it is, even in edit mode. Default true. */
    draggable?: boolean;
}

/** G6. An arrow from one bar to another. */
export interface GanttLink
{
    /** Names the link. */
    id: string;
    /** The bar the arrow leaves. */
    from: string;
    /** The bar the arrow reaches. */
    to: string;
    /** "finishToStart", the default, or "startToStart". */
    type?: GanttLinkType;
}

/** The words shown and read, so a host can translate them. */
export interface GanttLabels
{
    /** The label column's heading. Default "Name". */
    rows?: string;
    /** The toolbar's name for a screen reader. Default "Chart view". */
    toolbar?: string;
    zoomIn?: string;
    zoomOut?: string;
    resetZoom?: string;
    today?: string;
    /** A quarter in the header, with {n}. Default "Q{n}". */
    quarter?: string;
    milestone?: string;
    start?: string;
    end?: string;
    timeZone?: string;
    progress?: string;
    /** A bar's progress, with {n}. Default "{n}% done". */
    done?: string;
    /** A bar's name, with {label}, {start} and {end}. */
    barName?: string;
    /** A milestone's name, with {label} and {start}. */
    milestoneName?: string;
    /** Announced when the host accepts a change, with {label}, {start} and {end}. */
    changed?: string;
    /** The toast after a pointer move, with {label}. Default "{label} moved". */
    moved?: string;
    /** The toast's button. Default "Undo". */
    undo?: string;
    /** Announced when a keyboard link starts, with {label}. */
    linkStart?: string;
    /** Announced when a keyboard link stops. */
    linkStop?: string;
    /** Announced when a link is asked for, with {from} and {to}. */
    linked?: string;
    /** Announced when a range is chosen, with {row}, {start} and {end}. */
    range?: string;
}

/** G16. A move or a new end the person asked for. */
export interface GanttChange
{
    bar: string;
    start: Date;
    end: Date;
}

/** G18. A link the person asked for. */
export interface GanttLinkRequest
{
    from: string;
    to: string;
    type: GanttLinkType;
}

/** G14. A range the person chose on one row. */
export interface GanttRange
{
    row: string;
    start: Date;
    end: Date;
}

export interface GanttOptions
{
    /** The chart's name for a screen reader. Default "Gantt chart". */
    label?: string;
    /** The rows, in order, each under its parent. A row with child rows is a group. */
    rows: GanttRow[];
    /** The bars. Each names its row, which must not be a group. */
    bars?: GanttBar[];
    /** The arrows between bars. */
    links?: GanttLink[];
    /** The axis's first moment. Without start and end, the axis covers the bars, with a unit more each side. */
    start?: Date;
    /** The axis's last moment. */
    end?: Date;
    /** The column: "hour", "day", "week", "month" or "quarter". Default "day". */
    scale?: GanttScale;
    /** Stretches the whole axis to the chart's width; the host then moves the span with setRange. Default false. */
    fit?: boolean;
    /** The IANA time zone of the header, the snap and the hover card. Default the viewer's. */
    timezone?: string;
    /** The first day of a week, 0 for Sunday to 6 for Saturday. Default 1, Monday. */
    weekStart?: number;
    /** Minutes a move snaps to, 1 to 1440, from local midnight. Default 1440, and 15 on the hour scale. */
    snap?: number;
    /** The label column's width in pixels. Default 200. */
    labelWidth?: number;
    /** "view", "comment" or "edit". Only edit lets a person change or link bars, or choose a range. Default "view". */
    interactionMode?: GanttInteractionMode;
    /** False keeps a person from linking bars in edit mode: no link handles and no L key. Default true. */
    linkable?: boolean;
    /** The locale for the dates. Default the browser's. */
    locale?: string;
    /** The words shown and read, so a host can translate them. Default English. */
    labels?: GanttLabels;
    /** More classes for the root element. */
    cssClass?: string;
    /** Fills a bar with the host's own content in place of its label. The content must not take focus. */
    renderBar?: (bar: GanttBar, element: HTMLElement) => void;
    /** Returns the hover card for a bar, in place of the default one. */
    describeBar?: (bar: GanttBar) => HoverCardInput;
    /** A bar was selected. */
    onSelect?: (bar: GanttBar) => void;
    /** A bar was opened, by a double click, a double tap or Enter. */
    onOpen?: (bar: GanttBar) => void;
    /** Asks the host to move a bar or change an end. The host accepts by calling updateBar. */
    onChange?: (change: GanttChange) => void | Promise<unknown>;
    /** Asks the host to link two bars, in edit mode. The host adds the link with setLinks. */
    onLink?: (link: GanttLinkRequest) => void;
    /** A range was chosen on a row, in edit mode, by a drag on the row's background. */
    onRangeSelect?: (range: GanttRange) => void;
}

export interface GanttHandle
{
    /** Replaces the rows. A row without collapsed keeps its state. */
    setRows(rows: GanttRow[]): void;
    /** Replaces the bars. A link to a bar that is gone is dropped. */
    setBars(bars: GanttBar[]): void;
    /** Replaces the links. */
    setLinks(links: GanttLink[]): void;
    /** Changes one bar, such as the host's answer to onChange. */
    updateBar(id: string, partial: Partial<Omit<GanttBar, "id">>): void;
    /** Sets the axis's span. */
    setRange(start: Date, end: Date): void;
    /** Sets the column, and makes it the scale Reset zoom returns to. */
    setScale(scale: GanttScale): void;
    /** The column shown now. */
    getScale(): GanttScale;
    /** Expands or collapses a group; without expanded, it toggles. */
    toggleRow(id: string, expanded?: boolean): void;
    /** Selects a bar, or none, without calling onSelect. */
    selectBar(id: string | null): void;
    getSelectedBar(): GanttBar | null;
    /** Scrolls the axis so the date is in the middle. With fit, the whole axis shows, so it does nothing. */
    scrollToDate(date: Date): void;
    getElement(): HTMLElement;
    /** Removes the chart, its cards and its listeners. Safe to call twice. */
    destroy(): void;

    /** The surface contract: replaces "rows", "bars" or "links". */
    setData(slot: string, value: unknown): void;
    /** Subscribes to "select", "open", "change", "rangeSelect" or "link". Returns the unsubscribe. */
    on(channel: string, handler: (payload: unknown) => void): () => void;
    /** The selected bar, the scale and the collapsed rows. */
    getState(): Record<string, unknown>;
    /** Restores getState's record, with no callback. */
    setState(state: Record<string, unknown>): void;
}

// GestureRecognizer is its own component, so its types come from the window
// global rather than an import, which the build would strip. The same as Timeline.
type GestureFactory = NonNullable<Window["createGestureRecognizer"]>;
type GestureRecognizerHandle = ReturnType<GestureFactory>;
type GestureOptions = Parameters<GestureFactory>[1];
type DragGesture = Parameters<NonNullable<GestureOptions["onDragStart"]>>[0];
type TwoFingerGesture = Parameters<NonNullable<GestureOptions["onTwoFingerStart"]>>[0];

/** The four factories Gantt is built from, read from window once the factory has checked them. */
interface Parts
{
    createGestureRecognizer: GestureFactory;
    createHoverCard: NonNullable<Window["createHoverCard"]>;
    attachHoverCard: NonNullable<Window["attachHoverCard"]>;
    showToast: NonNullable<Window["showToast"]>;
}

/** A row as shown, with its depth. */
interface Line
{
    row: GanttRow;
    level: number;
    group: boolean;
}

/** The drag in progress. */
type Drag =
    | { kind: "move" | "start" | "end"; bar: GanttBar; el: HTMLElement; msPerPx: number }
    | { kind: "link"; bar: GanttBar; type: GanttLinkType; path: SVGPathElement; x: number; y: number }
    | { kind: "range"; row: string; band: HTMLElement; lane: HTMLElement; at: number; msPerPx: number }
    | { kind: "pan"; left: number; top: number };

// ============================================================================
// THE TIME ZONE
// ============================================================================

/**
 * G10. The units of the axis in one time zone. A wall time becomes a moment
 * in two passes, as SlaTimer's business clock does, so a change of clocks
 * lands on the right side.
 */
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

    /** The first moment of the unit that holds t. */
    startOf(unit: Unit, t: number): number
    {
        const p = this.parts(t);

        switch (unit)
        {
            case "hour": return this.moment(Date.UTC(p.year, p.month - 1, p.day, p.hour));
            case "day": return this.moment(Date.UTC(p.year, p.month - 1, p.day));
            case "week": return this.moment(Date.UTC(p.year, p.month - 1, p.day - this.daysIntoWeek(p)));
            case "month": return this.moment(Date.UTC(p.year, p.month - 1, 1));
            case "quarter": return this.moment(Date.UTC(p.year, Math.floor((p.month - 1) / 3) * 3, 1));
            case "year": return this.moment(Date.UTC(p.year, 0, 1));
        }
    }

    /** The first moment of the unit after the one that holds t. */
    next(unit: Unit, t: number): number
    {
        const p = this.parts(t);

        switch (unit)
        {
            case "hour": return this.startOf("hour", t) + MS_PER_HOUR;
            case "day": return this.moment(Date.UTC(p.year, p.month - 1, p.day + 1));
            case "week": return this.moment(Date.UTC(p.year, p.month - 1, p.day - this.daysIntoWeek(p) + 7));
            case "month": return this.moment(Date.UTC(p.year, p.month, 1));
            case "quarter": return this.moment(Date.UTC(p.year, Math.floor((p.month - 1) / 3) * 3 + 3, 1));
            case "year": return this.moment(Date.UTC(p.year + 1, 0, 1));
        }
    }

    /** The first moment of each unit that starts before b, from the one that holds a. */
    units(unit: Unit, a: number, b: number): number[]
    {
        const out: number[] = [];

        for (let t = this.startOf(unit, a); t < b; t = this.next(unit, t)) { out.push(t); }

        return out;
    }

    /** G15. The nearest multiple of the snap after local midnight; a snap of a day falls on midnight. */
    snap(t: number, minutes: number): number
    {
        const day = this.startOf("day", t);

        if (minutes >= MINUTES_PER_DAY)
        {
            const next = this.next("day", t);

            return t - day < next - t ? day : next;
        }

        const step = minutes * MS_PER_MINUTE;

        return day + Math.round((t - day) / step) * step;
    }

    /** The quarter that holds t, from 1 to 4. */
    quarter(t: number): number
    {
        return Math.floor((this.parts(t).month - 1) / 3) + 1;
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
// HELPERS
// ============================================================================

function el<K extends keyof HTMLElementTagNameMap>(tag: K, className: string): HTMLElementTagNameMap[K]
{
    const node = document.createElement(tag);

    node.className = className;

    return node;
}

function isDate(value: unknown): value is Date
{
    return value instanceof Date && !Number.isNaN(value.getTime());
}

function fill(template: string, values: Record<string, string>): string
{
    return template.replace(/\{(\w+)\}/g, (whole, key: string) => values[key] ?? whole);
}

function checkId(value: unknown, where: string): void
{
    if (typeof value !== "string" || value === "")
    {
        throw new Error(`${LOG_PREFIX} ${where}.id is required.`);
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

function checkRows(rows: unknown, where: string): void
{
    if (!Array.isArray(rows)) { throw new Error(`${LOG_PREFIX} ${where}: rows must be a list.`); }

    rows.forEach((r: GanttRow, i) =>
    {
        checkId(r?.id, `${where}: rows[${i}]`);

        if (typeof r.label !== "string" || r.label.trim() === "")
        {
            throw new Error(`${LOG_PREFIX} ${where}: rows[${i}].label is required.`);
        }
    });
    checkUnique(rows.map((r: GanttRow) => r.id), "rows", where);

    const byId = new Map((rows as GanttRow[]).map((r) => [r.id, r]));

    for (const row of rows as GanttRow[])
    {
        if (row.parentId !== undefined && !byId.has(row.parentId))
        {
            throw new Error(`${LOG_PREFIX} ${where}: row "${row.id}" has the parentId "${row.parentId}", `
                + "which names no row.");
        }
    }

    for (const row of rows as GanttRow[])
    {
        const path = new Set<string>([row.id]);

        for (let up = row.parentId; up !== undefined; up = byId.get(up)!.parentId)
        {
            if (path.has(up))
            {
                throw new Error(`${LOG_PREFIX} ${where}: the parents of row "${row.id}" form a loop.`);
            }
            path.add(up);
        }
    }
}

function checkBar(b: GanttBar, rows: Map<string, GanttRow>, groups: Set<string>, where: string): void
{
    checkId(b?.id, where);

    if (!rows.has(b.row)) { throw new Error(`${LOG_PREFIX} ${where}.row is "${String(b.row)}", which names no row.`); }

    if (groups.has(b.row))
    {
        throw new Error(`${LOG_PREFIX} ${where}.row is "${b.row}", a group. A group shows the summary of its rows.`);
    }

    for (const key of ["start", "end"] as const)
    {
        if (!isDate(b[key]))
        {
            throw new Error(`${LOG_PREFIX} ${where}.${key} is ${String(b[key])}; pass a valid Date.`);
        }
    }

    if (b.end.getTime() < b.start.getTime())
    {
        throw new Error(`${LOG_PREFIX} ${where} ends before it starts.`);
    }

    if (b.progress !== undefined && !(typeof b.progress === "number" && b.progress >= 0 && b.progress <= 1))
    {
        throw new Error(`${LOG_PREFIX} ${where}.progress is ${String(b.progress)}; pass 0 to 1.`);
    }

    if (b.tone !== undefined && !(TONES as readonly string[]).includes(b.tone))
    {
        throw new Error(`${LOG_PREFIX} ${where}.tone is "${String(b.tone)}"; use one of ${TONES.join(", ")}.`);
    }
}

function checkLinks(links: unknown, bars: Map<string, GanttBar>, where: string): void
{
    if (!Array.isArray(links)) { throw new Error(`${LOG_PREFIX} ${where}: links must be a list.`); }

    links.forEach((l: GanttLink, i) =>
    {
        checkId(l?.id, `${where}: links[${i}]`);

        for (const end of ["from", "to"] as const)
        {
            if (!bars.has(l[end]))
            {
                throw new Error(`${LOG_PREFIX} ${where}: links[${i}].${end} is "${String(l[end])}", `
                    + "which names no bar.");
            }
        }

        if (l.from === l.to) { throw new Error(`${LOG_PREFIX} ${where}: links[${i}] links a bar to itself.`); }

        if (l.type !== undefined && !(LINK_TYPES as readonly string[]).includes(l.type))
        {
            throw new Error(`${LOG_PREFIX} ${where}: links[${i}].type is "${String(l.type)}"; `
                + `use one of ${LINK_TYPES.join(", ")}.`);
        }
    });
    checkUnique(links.map((l: GanttLink) => l.id), "links", where);
}

/** The rows that have child rows. */
function groupsOf(rows: GanttRow[]): Set<string>
{
    return new Set(rows.filter((r) => r.parentId !== undefined).map((r) => r.parentId!));
}

function checkScale(scale: unknown, where: string): void
{
    if (!(SCALES as readonly unknown[]).includes(scale))
    {
        throw new Error(`${LOG_PREFIX} ${where}: scale is "${String(scale)}"; use one of ${SCALES.join(", ")}.`);
    }
}

function checkSpan(start: Date | undefined, end: Date | undefined, where: string): void
{
    if (start === undefined && end === undefined) { return; }

    if (!isDate(start) || !isDate(end))
    {
        throw new Error(`${LOG_PREFIX} ${where}: start and end go together; pass both as valid Dates.`);
    }

    if (end.getTime() <= start.getTime()) { throw new Error(`${LOG_PREFIX} ${where}: end must be after start.`); }
}

// ============================================================================
// GANTT
// ============================================================================

class GanttImpl implements GanttHandle
{
    private readonly labels: Required<GanttLabels>;
    private readonly clock: ZoneClock;
    private readonly zone: string;
    private readonly root: HTMLElement;
    private readonly toolbar: HTMLElement | null;
    private readonly scroller: HTMLElement;
    private readonly grid: HTMLElement;
    private readonly axisEl: HTMLElement;
    private readonly body: HTMLElement;
    private readonly overlay: HTMLElement;
    private readonly linesEl: HTMLElement;
    private readonly nowEl: HTMLElement;
    private readonly svg: SVGSVGElement;
    private readonly live: HTMLElement;
    private readonly marker: string;
    private readonly card: HoverCardHandle;
    private readonly gestures: GestureRecognizerHandle;
    private readonly resizer: ResizeObserver;
    private readonly nowTimer: number;
    private readonly dateFmt: Intl.DateTimeFormat;
    private readonly timeFmt: Intl.DateTimeFormat;

    private rows: GanttRow[] = [];
    private bars: GanttBar[] = [];
    private links: GanttLink[] = [];
    private rowById = new Map<string, GanttRow>();
    private barById = new Map<string, GanttBar>();
    private groups = new Set<string>();
    private collapsed = new Set<string>();
    private lines: Line[] = [];
    private start: Date | undefined;
    private end: Date | undefined;
    private baseScale: GanttScale;
    private scale: GanttScale;
    private span = { a: 0, b: 1 };
    private selected: string | null = null;
    private focusKey: string | null = null;
    private linkFrom: string | null = null;
    private readonly preview = new Map<string, { start: number; end: number }>();
    private readonly busy = new Set<string>();
    private detachCards: Array<() => void> = [];
    private drag: Drag | null = null;
    private suppressClick = false;
    /** What the pointer went down on: a drag starts there, even after the pointer has left a small handle. */
    private pressed: HTMLElement | null = null;
    private wheelPx = 0;
    private pinchAt = 1;
    private twoFinger: { left: number; top: number; x: number; y: number } | null = null;
    private destroyed = false;
    private readonly handlers: Record<typeof CHANNELS[number], Set<(payload: unknown) => void>> = {
        select: new Set(), open: new Set(), change: new Set(), rangeSelect: new Set(), link: new Set(),
    };

    constructor(
        private readonly container: HTMLElement,
        private readonly opts: GanttOptions,
        private readonly parts: Parts)
    {
        this.labels = { ...DEFAULT_LABELS, ...opts.labels };
        this.zone = opts.timezone ?? Intl.DateTimeFormat().resolvedOptions().timeZone;
        this.clock = new ZoneClock(this.zone, opts.weekStart ?? DEFAULT_WEEK_START);
        this.baseScale = opts.scale ?? "day";
        this.scale = this.baseScale;
        this.start = opts.start;
        this.end = opts.end;
        this.marker = `${CLS}-arrow-${++nextId}`;
        this.dateFmt = new Intl.DateTimeFormat(opts.locale, { timeZone: this.zone, dateStyle: "medium" });
        this.timeFmt = new Intl.DateTimeFormat(opts.locale, {
            timeZone: this.zone, dateStyle: "medium", timeStyle: "short",
        });

        this.root = el("div", `${CLS}${opts.fit ? ` ${CLS}-fit` : ""}${opts.cssClass ? ` ${opts.cssClass}` : ""}`);
        this.root.dataset.mode = this.mode();
        this.toolbar = opts.fit ? null : this.buildToolbar();
        this.scroller = el("div", `${CLS}-scroller`);
        this.scroller.setAttribute("data-dui-region", "gantt:scroller");
        this.grid = el("div", `${CLS}-grid`);
        this.grid.setAttribute("role", "treegrid");
        this.grid.setAttribute("aria-label", opts.label ?? "Gantt chart");
        this.grid.style.setProperty("--gantt-label-width", `${opts.labelWidth ?? DEFAULT_LABEL_WIDTH}px`);

        const head = el("div", `${CLS}-head`);
        const corner = el("div", `${CLS}-corner`);

        head.setAttribute("role", "row");
        corner.setAttribute("role", "columnheader");
        corner.textContent = this.labels.rows;
        this.axisEl = el("div", `${CLS}-axis`);
        this.axisEl.setAttribute("role", "columnheader");
        head.append(corner, this.axisEl);

        this.body = el("div", `${CLS}-body`);
        this.body.setAttribute("role", "rowgroup");
        this.overlay = el("div", `${CLS}-overlay`);
        this.overlay.setAttribute("aria-hidden", "true");
        this.linesEl = el("div", `${CLS}-lines`);
        this.nowEl = el("div", `${CLS}-now`);
        this.svg = document.createElementNS("http://www.w3.org/2000/svg", "svg");
        this.svg.classList.add(`${CLS}-links`);
        this.overlay.append(this.linesEl, this.nowEl, this.svg);
        this.body.append(this.overlay);

        const rowHead = el("div", `${CLS}-headgroup`);

        rowHead.setAttribute("role", "rowgroup");
        rowHead.append(head);
        this.grid.append(rowHead, this.body);
        this.scroller.append(this.grid);

        this.live = el("div", "visually-hidden");
        this.live.setAttribute("aria-live", "polite");

        if (this.toolbar) { this.root.append(this.toolbar); }
        this.root.append(this.scroller, this.live);
        this.container.append(this.root);

        this.card = parts.createHoverCard();
        this.gestures = parts.createGestureRecognizer(this.scroller, {
            accept: (e) => this.accepts(e),
            onPress: (g) => { this.pressed = g.event.target as HTMLElement; },
            onDragStart: (g) => this.onDragStart(g),
            onDragMove: (g) => this.onDragMove(g),
            onDragEnd: (g) => this.onDragEnd(g),
            onDragCancel: () => this.onDragCancel(),
            onDoubleTap: (g) => this.onDoubleTap(g.event.target),
            onTwoFingerStart: (g) => this.onTwoFingerStart(g),
            onTwoFingerMove: (g) => this.onTwoFingerMove(g),
            onTwoFingerEnd: () => { this.twoFinger = null; },
            onTwoFingerCancel: () => this.onTwoFingerCancel(),
        });
        this.scroller.addEventListener("click", this.onClick);
        this.scroller.addEventListener("pointerdown", this.onPointerDown, true);
        this.scroller.addEventListener("wheel", this.onWheel, { passive: false });
        this.scroller.addEventListener("gesturestart", this.onSafariGesture);
        this.scroller.addEventListener("gesturechange", this.onSafariGesture);
        this.grid.addEventListener("keydown", this.onKeyDown);
        this.grid.addEventListener("focusin", this.onFocusIn);
        this.resizer = new ResizeObserver(() => this.drawLinks());
        this.resizer.observe(this.scroller);
        this.nowTimer = window.setInterval(() => this.placeNow(), NOW_TICK_MS);

        this.load(opts.rows, opts.bars ?? [], opts.links ?? []);
        this.render();
        logInfo("created", { rows: this.rows.length, bars: this.bars.length, scale: this.scale, zone: this.zone });
    }

    // ── Public ──────────────────────────────────────────────────────────

    setRows(rows: GanttRow[]): void
    {
        checkRows(rows, "setRows");

        const groups = groupsOf(rows);
        const byId = new Map(rows.map((r) => [r.id, r]));

        this.bars.forEach((b, i) => checkBar(b, byId, groups, `setRows: bars[${i}]`));
        this.load(rows, this.bars, this.links);
        this.render();
    }

    setBars(bars: GanttBar[]): void
    {
        this.load(this.rows, bars, this.links.filter((l) => bars.some((b) => b.id === l.from)
            && bars.some((b) => b.id === l.to)));
        this.render();
    }

    setLinks(links: GanttLink[]): void
    {
        checkLinks(links, this.barById, "setLinks");
        this.links = links.map((l) => ({ ...l }));
        this.render();
    }

    updateBar(id: string, partial: Partial<Omit<GanttBar, "id">>): void
    {
        const bar = this.barById.get(id);

        if (!bar) { throw new Error(`${LOG_PREFIX} updateBar("${id}"): no bar has that id.`); }

        const next = { ...bar, ...partial, id };

        checkBar(next, this.rowById, this.groups, `updateBar("${id}")`);
        this.bars = this.bars.map((b) => (b.id === id ? next : b));
        this.barById.set(id, next);
        logTrace("updateBar", id, partial);
        this.render();
    }

    setRange(start: Date, end: Date): void
    {
        if (!isDate(start) || !isDate(end))
        {
            throw new Error(`${LOG_PREFIX} setRange: pass a start and an end as valid Dates.`);
        }
        checkSpan(start, end, "setRange");
        this.start = start;
        this.end = end;
        this.render();
    }

    setScale(scale: GanttScale): void
    {
        checkScale(scale, "setScale");
        this.baseScale = scale;
        this.zoomTo(scale, null);
    }

    getScale(): GanttScale
    {
        return this.scale;
    }

    toggleRow(id: string, expanded?: boolean): void
    {
        if (!this.rowById.has(id)) { throw new Error(`${LOG_PREFIX} toggleRow("${id}"): no row has that id.`); }
        if (!this.groups.has(id)) { return; }

        const open = expanded ?? this.collapsed.has(id);

        if (open === !this.collapsed.has(id)) { return; }

        if (open) { this.collapsed.delete(id); } else { this.collapsed.add(id); }
        logDebug("toggle", id, open);
        this.render();
    }

    selectBar(id: string | null): void
    {
        if (id !== null && !this.barById.has(id))
        {
            throw new Error(`${LOG_PREFIX} selectBar("${id}"): no bar has that id.`);
        }
        this.selected = id;
        this.render();
    }

    getSelectedBar(): GanttBar | null
    {
        return this.selected === null ? null : { ...this.barById.get(this.selected)! };
    }

    scrollToDate(date: Date): void
    {
        if (!isDate(date)) { throw new Error(`${LOG_PREFIX} scrollToDate: pass a valid Date.`); }
        if (this.opts.fit) { return; }

        this.scroller.scrollLeft = this.xOf(date.getTime()) - this.laneViewWidth() / 2;
    }

    getElement(): HTMLElement
    {
        return this.root;
    }

    /** G11. Today scrolls smoothly, and at once under prefers-reduced-motion. */
    private scrollToToday(): void
    {
        const still = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

        this.scroller.scrollTo({
            left: this.xOf(Date.now()) - this.laneViewWidth() / 2, behavior: still ? "auto" : "smooth",
        });
    }

    destroy(): void
    {
        if (this.destroyed) { return; }

        this.destroyed = true;
        window.clearInterval(this.nowTimer);
        this.resizer.disconnect();
        this.gestures.destroy();
        for (const detach of this.detachCards) { detach(); }
        this.card.destroy();
        this.root.remove();
        logDebug("destroyed");
    }

    setData(slot: string, value: unknown): void
    {
        if (slot === "rows") { this.setRows(value as GanttRow[]); }
        else if (slot === "bars") { this.setBars(value as GanttBar[]); }
        else if (slot === "links") { this.setLinks(value as GanttLink[]); }
        else { throw new Error(`${LOG_PREFIX} setData("${slot}"): the slots are "rows", "bars" and "links".`); }
    }

    on(channel: string, handler: (payload: unknown) => void): () => void
    {
        if (!(CHANNELS as readonly string[]).includes(channel))
        {
            const names = CHANNELS.map((c) => `"${c}"`).join(", ");

            throw new Error(`${LOG_PREFIX} on("${channel}"): the channels are ${names}.`);
        }

        const set = this.handlers[channel as typeof CHANNELS[number]];

        set.add(handler);

        return () => { set.delete(handler); };
    }

    getState(): Record<string, unknown>
    {
        return { selectedBarId: this.selected, scale: this.scale, collapsedRows: [...this.collapsed] };
    }

    setState(state: Record<string, unknown>): void
    {
        if (typeof state.selectedBarId === "string" && this.barById.has(state.selectedBarId))
        {
            this.selected = state.selectedBarId;
        }
        else if (state.selectedBarId === null) { this.selected = null; }

        if ((SCALES as readonly unknown[]).includes(state.scale)) { this.scale = state.scale as GanttScale; }

        if (Array.isArray(state.collapsedRows))
        {
            this.collapsed = new Set(state.collapsedRows.filter((id): id is string =>
                typeof id === "string" && this.groups.has(id)));
        }

        this.render();
    }

    // ── Model ───────────────────────────────────────────────────────────

    /** Takes checked rows and checks the bars and links against them. */
    private load(rows: GanttRow[], bars: GanttBar[], links: GanttLink[]): void
    {
        const rowById = new Map(rows.map((r) => [r.id, r]));
        const groups = groupsOf(rows);

        if (!Array.isArray(bars)) { throw new Error(`${LOG_PREFIX} bars must be a list.`); }
        bars.forEach((b, i) => checkBar(b, rowById, groups, `bars[${i}]`));
        checkUnique(bars.map((b) => b.id), "bars", "bars");

        const barById = new Map(bars.map((b) => [b.id, { ...b }]));

        checkLinks(links, barById, "links");

        const kept = new Set([...this.collapsed].filter((id) => groups.has(id)));

        for (const row of rows)
        {
            if (row.collapsed === true) { kept.add(row.id); }
            if (row.collapsed === false) { kept.delete(row.id); }
        }

        this.rows = rows.map((r) => ({ ...r }));
        this.rowById = new Map(this.rows.map((r) => [r.id, r]));
        this.groups = groups;
        this.collapsed = new Set([...kept].filter((id) => groups.has(id)));
        this.bars = [...barById.values()];
        this.barById = barById;
        this.links = links.map((l) => ({ ...l }));

        if (this.selected !== null && !barById.has(this.selected)) { this.selected = null; }
        if (this.linkFrom !== null && !barById.has(this.linkFrom)) { this.linkFrom = null; }
    }

    /** G2. The rows as shown: in order, each under its parent, none under a collapsed group. */
    private visibleLines(): Line[]
    {
        const children = new Map<string | undefined, GanttRow[]>();

        for (const row of this.rows)
        {
            const list = children.get(row.parentId) ?? [];

            list.push(row);
            children.set(row.parentId, list);
        }

        const out: Line[] = [];
        const walk = (parent: string | undefined, level: number): void =>
        {
            for (const row of children.get(parent) ?? [])
            {
                const group = this.groups.has(row.id);

                out.push({ row, level, group });
                if (group && !this.collapsed.has(row.id)) { walk(row.id, level + 1); }
            }
        };

        walk(undefined, 1);

        return out;
    }

    /** G2. The span of every bar beneath a group. */
    private summaryOf(group: string): { start: number; end: number } | null
    {
        let start = Infinity;
        let end = -Infinity;

        for (const bar of this.bars)
        {
            if (!this.isUnder(bar.row, group)) { continue; }
            start = Math.min(start, bar.start.getTime());
            end = Math.max(end, bar.end.getTime());
        }

        return start === Infinity ? null : { start, end };
    }

    private isUnder(row: string, group: string): boolean
    {
        for (let up = this.rowById.get(row)?.parentId; up !== undefined; up = this.rowById.get(up)?.parentId)
        {
            if (up === group) { return true; }
        }

        return false;
    }

    /** The visible row a bar shows on: its own, or its nearest collapsed group's. */
    private shownRow(row: string): string
    {
        let shown = row;

        for (let up = this.rowById.get(row)?.parentId; up !== undefined; up = this.rowById.get(up)?.parentId)
        {
            if (this.collapsed.has(up)) { shown = up; }
        }

        return shown;
    }

    /** G7. The axis span: the host's, or the bars' with a unit more each side, or today's unit. */
    private computeSpan(): { a: number; b: number }
    {
        if (this.start && this.end) { return { a: this.start.getTime(), b: this.end.getTime() }; }

        const unit = this.scale;
        let first = Date.now();
        let last = first;

        if (this.bars.length > 0)
        {
            first = Math.min(...this.bars.map((b) => b.start.getTime()));
            last = Math.max(...this.bars.map((b) => b.end.getTime()));
        }

        // A bar that ends on a unit's first moment ends in the unit before it.
        const lastEdge = this.clock.startOf(unit, last) === last ? last : this.clock.next(unit, last);
        const a = this.clock.startOf(unit, this.clock.startOf(unit, first) - 1);
        const b = this.clock.next(unit, lastEdge);

        return { a, b };
    }

    private mode(): GanttInteractionMode
    {
        return this.opts.interactionMode ?? "view";
    }

    private editing(): boolean
    {
        return this.mode() === "edit";
    }

    private linking(): boolean
    {
        return this.editing() && this.opts.linkable !== false;
    }

    private snapMinutes(): number
    {
        return this.opts.snap ?? (this.scale === "hour" ? HOUR_SNAP : DEFAULT_SNAP);
    }

    // ── Geometry ────────────────────────────────────────────────────────

    /** The share of the axis at moment t, from 0 to 1. */
    private share(t: number): number
    {
        return (t - this.span.a) / (this.span.b - this.span.a);
    }

    /** The axis's width in pixels: fixed per scale, or the lane's with fit. */
    private axisWidth(): number
    {
        return this.opts.fit ? this.overlay.getBoundingClientRect().width
            : Math.round((this.span.b - this.span.a) * COLUMN_PX[this.scale] / UNIT_MS[this.scale]);
    }

    /** The x of moment t inside the axis, in pixels. */
    private xOf(t: number): number
    {
        return this.share(t) * this.axisWidth();
    }

    /** The width of the axis the scroller shows, beside the label column. */
    private laneViewWidth(): number
    {
        return this.scroller.clientWidth - (this.opts.labelWidth ?? DEFAULT_LABEL_WIDTH);
    }

    private msPerPx(): number
    {
        return (this.span.b - this.span.a) / Math.max(1, this.overlay.getBoundingClientRect().width);
    }

    private timeAtClientX(x: number): number
    {
        const rect = this.overlay.getBoundingClientRect();

        return this.span.a + (x - rect.left) * this.msPerPx();
    }

    private shown(bar: GanttBar): { start: number; end: number }
    {
        return this.preview.get(bar.id) ?? { start: bar.start.getTime(), end: bar.end.getTime() };
    }

    private place(node: HTMLElement, start: number, end: number): void
    {
        node.style.left = `${this.share(start) * 100}%`;
        node.style.width = `${(this.share(end) - this.share(start)) * 100}%`;
    }

    // ── Rendering ───────────────────────────────────────────────────────

    private render(): void
    {
        if (this.destroyed) { return; }

        const focused = this.grid.contains(document.activeElement);

        this.span = this.computeSpan();
        this.lines = this.visibleLines();
        this.root.dataset.scale = this.scale;
        this.grid.style.setProperty("--gantt-axis-width", this.opts.fit ? "auto" : `${this.axisWidth()}px`);
        this.renderAxis();
        this.renderRows();
        this.placeNow();
        this.updateToolbar();
        this.drawLinks();
        this.applyFocus(focused);
        logTrace("render", { rows: this.lines.length, scale: this.scale });
    }

    /** G8. The two tiers of the header, and a line at each column. */
    private renderAxis(): void
    {
        const { a, b } = this.span;
        const upper = el("div", `${CLS}-tier ${CLS}-tier-upper`);
        const lower = el("div", `${CLS}-tier ${CLS}-tier-lower`);
        const upperUnit = UPPER[this.scale];
        const upperFmt = new Intl.DateTimeFormat(this.opts.locale, upperUnit === "day"
            ? { timeZone: this.zone, weekday: "short", month: "short", day: "numeric" }
            : upperUnit === "month" ? { timeZone: this.zone, month: "long", year: "numeric" }
                : { timeZone: this.zone, year: "numeric" });

        for (const t of this.clock.units(upperUnit, a, b))
        {
            upper.append(this.tick(Math.max(a, t), Math.min(b, this.clock.next(upperUnit, t)), upperFmt.format(t)));
        }

        const lines: HTMLElement[] = [];

        for (const t of this.clock.units(this.scale, a, b))
        {
            lower.append(this.tick(Math.max(a, t), Math.min(b, this.clock.next(this.scale, t)), this.lowerText(t)));

            if (t > a)
            {
                const line = el("div", `${CLS}-line`);

                line.style.left = `${this.share(t) * 100}%`;
                lines.push(line);
            }
        }

        this.axisEl.replaceChildren(upper, lower);
        this.linesEl.replaceChildren(...lines);
    }

    private tick(start: number, end: number, text: string): HTMLElement
    {
        const tick = el("div", `${CLS}-tick`);

        this.place(tick, start, end);
        tick.textContent = text;

        return tick;
    }

    private lowerText(t: number): string
    {
        const parts: Record<Exclude<GanttScale, "quarter">, Intl.DateTimeFormatOptions> = {
            hour: { hour: "numeric" }, day: { day: "numeric" }, week: { month: "short", day: "numeric" },
            month: { month: "short" },
        };

        if (this.scale === "quarter") { return fill(this.labels.quarter, { n: String(this.clock.quarter(t)) }); }

        return new Intl.DateTimeFormat(this.opts.locale, { timeZone: this.zone, ...parts[this.scale] }).format(t);
    }

    private renderRows(): void
    {
        for (const detach of this.detachCards) { detach(); }
        this.detachCards = [];

        const rows = this.lines.map((line) => this.renderRow(line));

        this.body.replaceChildren(...rows, this.overlay);
    }

    private renderRow(line: Line): HTMLElement
    {
        const { row, level, group } = line;
        const node = el("div", `${CLS}-row${group ? ` ${CLS}-group` : ""}`);
        const label = el("div", `${CLS}-label`);
        const lane = el("div", `${CLS}-lane`);

        node.setAttribute("role", "row");
        node.setAttribute("aria-level", String(level));
        node.dataset.row = row.id;
        label.setAttribute("role", "rowheader");
        label.dataset.focus = `row:${row.id}`;
        label.tabIndex = -1;
        label.style.setProperty("--gantt-level", String(level - 1));
        lane.setAttribute("role", "gridcell");
        lane.dataset.lane = row.id;

        if (group)
        {
            const open = !this.collapsed.has(row.id);
            const toggle = el("span", `${CLS}-toggle bi ${open ? "bi-chevron-down" : "bi-chevron-right"}`);

            toggle.setAttribute("aria-hidden", "true");
            node.setAttribute("aria-expanded", String(open));
            label.append(toggle);

            const summary = this.summaryOf(row.id);

            if (summary)
            {
                const bar = el("div", `${CLS}-summary`);

                this.place(bar, summary.start, summary.end);
                lane.append(bar);
            }
        }

        const text = el("span", `${CLS}-label-text`);

        text.textContent = row.label;
        label.append(text);

        for (const bar of this.barsOn(row.id)) { lane.append(this.renderBar(bar)); }

        node.append(label, lane);

        return node;
    }

    private barsOn(row: string): GanttBar[]
    {
        return this.bars.filter((b) => b.row === row).sort((x, y) => x.start.getTime() - y.start.getTime());
    }

    /** G3 to G5. One bar, its progress, its label or the host's content, its handles and its card. */
    private renderBar(bar: GanttBar): HTMLElement
    {
        const { start, end } = this.shown(bar);
        const milestone = start === end;
        const node = el("div", `${CLS}-bar ${CLS}-tone-${bar.tone ?? "neutral"}`);
        const content = el("div", `${CLS}-bar-content`);
        const movable = this.editing() && bar.draggable !== false;

        node.classList.toggle(`${CLS}-milestone`, milestone);
        node.dataset.bar = bar.id;
        node.dataset.focus = `bar:${bar.id}`;
        node.tabIndex = -1;
        node.setAttribute("role", "button");
        node.setAttribute("aria-label", this.nameOf(bar, start, end));
        if (this.selected === bar.id) { node.setAttribute("aria-current", "true"); }
        if (this.busy.has(bar.id)) { node.setAttribute("aria-busy", "true"); }
        if (this.linkFrom === bar.id) { node.classList.add(`${CLS}-linking`); }
        if (movable) { node.classList.add(`${CLS}-movable`); }
        this.place(node, start, end);

        if (bar.progress !== undefined && !milestone)
        {
            const progress = el("div", `${CLS}-progress`);

            progress.style.width = `${bar.progress * 100}%`;
            node.append(progress);
        }

        if (this.opts.renderBar)
        {
            this.opts.renderBar({ ...bar }, content);
        }
        else
        {
            const text = el("span", `${CLS}-bar-label`);

            text.textContent = bar.label ?? this.rowById.get(bar.row)!.label;
            content.append(text);
        }

        node.append(content);

        if (movable && !milestone)
        {
            for (const edge of ["start", "end"] as const)
            {
                const handle = el("div", `${CLS}-edge ${CLS}-edge-${edge}`);

                handle.dataset.edge = edge;
                node.append(handle);
            }
        }

        if (this.linking())
        {
            for (const from of ["start", "end"] as const)
            {
                const handle = el("div", `${CLS}-link-handle ${CLS}-link-${from}`);

                handle.dataset.linkFrom = from;
                node.append(handle);
            }
        }

        this.detachCards.push(this.parts.attachHoverCard(node, () => this.cardFor(bar.id), { shared: this.card }));

        return node;
    }

    private nameOf(bar: GanttBar, start: number, end: number): string
    {
        const label = bar.label ?? this.rowById.get(bar.row)!.label;
        const name = start === end
            ? fill(this.labels.milestoneName, { label, start: this.format(start) })
            : fill(this.labels.barName, { label, start: this.format(start), end: this.format(end) });

        return bar.progress === undefined || start === end ? name
            : `${name}, ${fill(this.labels.done, { n: String(Math.round(bar.progress * 100)) })}`;
    }

    /** Dates alone when moves snap to days, and dates with times otherwise. */
    private format(t: number): string
    {
        return (this.snapMinutes() >= MINUTES_PER_DAY ? this.dateFmt : this.timeFmt).format(t);
    }

    /** G5. The host's card, or the label, the start, the end, the zone and the progress. */
    private cardFor(id: string): HoverCardInput | null
    {
        const bar = this.barById.get(id);

        if (!bar || this.drag) { return null; }
        if (this.opts.describeBar) { return this.opts.describeBar({ ...bar }); }

        const { start, end } = this.shown(bar);
        const properties = [{ key: this.labels.start, value: this.format(start) }];

        if (end !== start) { properties.push({ key: this.labels.end, value: this.format(end) }); }
        properties.push({ key: this.labels.timeZone, value: this.zone });

        if (bar.progress !== undefined)
        {
            properties.push({ key: this.labels.progress, value: `${Math.round(bar.progress * 100)}%` });
        }

        const content: HoverCardContent = {
            title: bar.label ?? this.rowById.get(bar.row)!.label,
            ...(start === end ? { subtitle: this.labels.milestone } : {}),
            properties,
        };

        return content;
    }

    /** G22. The line for now, hidden outside the axis. */
    private placeNow(): void
    {
        const share = this.share(Date.now());

        this.nowEl.hidden = share < 0 || share > 1;
        this.nowEl.style.left = `${share * 100}%`;
        this.updateToolbar();
    }

    /** G6. The arrows, drawn in pixels from the lane's width and each row's place. */
    private drawLinks(): void
    {
        if (this.destroyed) { return; }

        const width = this.opts.fit ? this.overlay.getBoundingClientRect().width : this.axisWidth();
        const rowOf = new Map<string, HTMLElement>();

        for (const node of this.body.querySelectorAll<HTMLElement>(`.${CLS}-row`))
        {
            rowOf.set(node.dataset.row!, node);
        }

        const defs = document.createElementNS("http://www.w3.org/2000/svg", "defs");
        const marker = document.createElementNS("http://www.w3.org/2000/svg", "marker");
        const tip = document.createElementNS("http://www.w3.org/2000/svg", "path");

        marker.setAttribute("id", this.marker);
        marker.setAttribute("viewBox", "0 0 8 8");
        marker.setAttribute("refX", "8");
        marker.setAttribute("refY", "4");
        marker.setAttribute("markerWidth", "8");
        marker.setAttribute("markerHeight", "8");
        marker.setAttribute("orient", "auto");
        tip.setAttribute("d", "M0,0 L8,4 L0,8 z");
        marker.append(tip);
        defs.append(marker);

        const paths = this.links.map((link) =>
        {
            const from = this.barById.get(link.from)!;
            const to = this.barById.get(link.to)!;
            const fromRow = rowOf.get(this.shownRow(from.row));
            const toRow = rowOf.get(this.shownRow(to.row));
            const path = document.createElementNS("http://www.w3.org/2000/svg", "path");
            const type = link.type ?? "finishToStart";

            path.dataset.link = link.id;
            path.setAttribute("marker-end", `url(#${this.marker})`);

            if (!fromRow || !toRow) { return path; }

            const y1 = fromRow.offsetTop + fromRow.offsetHeight / 2;
            const y2 = toRow.offsetTop + toRow.offsetHeight / 2;
            const x1 = this.share(type === "finishToStart" ? this.shown(from).end : this.shown(from).start) * width;
            const x2 = this.share(this.shown(to).start) * width;

            path.setAttribute("d", this.elbow(x1, y1, x2, y2, type));

            return path;
        });

        this.svg.replaceChildren(defs, ...paths);
    }

    private elbow(x1: number, y1: number, x2: number, y2: number, type: GanttLinkType): string
    {
        if (type === "startToStart")
        {
            const out = Math.min(x1, x2) - LINK_STUB;

            return `M${x1},${y1} H${out} V${y2} H${x2}`;
        }

        if (x2 >= x1 + 2 * LINK_STUB) { return `M${x1},${y1} H${x1 + LINK_STUB} V${y2} H${x2}`; }

        const mid = (y1 + y2) / 2;

        return `M${x1},${y1} H${x1 + LINK_STUB} V${mid} H${x2 - LINK_STUB} V${y2} H${x2}`;
    }

    // ── Toolbar and zoom (G11) ──────────────────────────────────────────

    private buildToolbar(): HTMLElement
    {
        const bar = el("div", `${CLS}-toolbar`);
        const buttons: Array<[string, string, string, () => void]> = [
            ["zoomOut", "bi-zoom-out", this.labels.zoomOut, () => this.step(1, null)],
            ["zoomIn", "bi-zoom-in", this.labels.zoomIn, () => this.step(-1, null)],
            ["resetZoom", "bi-arrow-counterclockwise", this.labels.resetZoom, () => this.zoomTo(this.baseScale, null)],
        ];

        bar.setAttribute("role", "toolbar");
        bar.setAttribute("aria-label", this.labels.toolbar);

        for (const [name, icon, label, act] of buttons)
        {
            const button = el("button", `btn btn-sm btn-outline-secondary ${CLS}-tool`);
            const glyph = el("i", `bi ${icon}`);

            button.type = "button";
            button.dataset.tool = name;
            button.setAttribute("aria-label", label);
            button.title = label;
            glyph.setAttribute("aria-hidden", "true");
            button.append(glyph);
            button.addEventListener("click", act);
            bar.append(button);
        }

        const today = el("button", `btn btn-sm btn-outline-secondary ${CLS}-tool`);

        today.type = "button";
        today.dataset.tool = "today";
        today.textContent = this.labels.today;
        today.addEventListener("click", () => this.scrollToToday());
        bar.append(today);

        return bar;
    }

    private updateToolbar(): void
    {
        if (!this.toolbar) { return; }

        const set = (name: string, disabled: boolean): void =>
        {
            this.toolbar!.querySelector<HTMLButtonElement>(`[data-tool="${name}"]`)!.disabled = disabled;
        };
        const at = SCALES.indexOf(this.scale);
        const now = this.share(Date.now());

        set("zoomIn", at === 0);
        set("zoomOut", at === SCALES.length - 1);
        set("resetZoom", this.scale === this.baseScale);
        set("today", now < 0 || now > 1);
    }

    /** One step finer (-1) or coarser (+1), around a client x or the middle. */
    private step(by: -1 | 1, clientX: number | null): void
    {
        const at = SCALES.indexOf(this.scale) + by;

        if (at < 0 || at >= SCALES.length) { return; }
        this.zoomTo(SCALES[at], clientX);
    }

    /** G11. Changes the scale, and keeps the time under the client x, or the middle, where it was. */
    private zoomTo(scale: GanttScale, clientX: number | null): void
    {
        if (this.opts.fit || scale === this.scale)
        {
            this.scale = scale;
            this.render();
            return;
        }

        const rect = this.overlay.getBoundingClientRect();
        const viewLeft = this.scroller.getBoundingClientRect().left + (this.opts.labelWidth ?? DEFAULT_LABEL_WIDTH);
        const x = clientX ?? viewLeft + this.laneViewWidth() / 2;
        const t = this.timeAtClientX(x);
        const offset = x - rect.left - this.scroller.scrollLeft;

        logDebug("zoom", this.scale, "to", scale);
        this.scale = scale;
        this.render();
        this.scroller.scrollLeft = this.xOf(t) - offset;
    }

    private readonly onWheel = (e: WheelEvent): void =>
    {
        if (!e.ctrlKey || this.opts.fit) { return; }

        e.preventDefault();

        const unit = e.deltaMode === WheelEvent.DOM_DELTA_LINE ? WHEEL_LINE_PX : 1;

        this.wheelPx += e.deltaY * unit;

        if (Math.abs(this.wheelPx) < WHEEL_STEP_PX) { return; }

        const by = this.wheelPx > 0 ? 1 : -1;

        this.wheelPx = 0;
        this.step(by, e.clientX);
    };

    /** Safari on macOS sends a trackpad pinch as gesture events (TOUCH_EXPERIENCE.md section 9, item 14). */
    private readonly onSafariGesture = (e: Event): void =>
    {
        e.preventDefault();
        if (this.opts.fit) { return; }

        const scale = (e as Event & { scale?: number }).scale ?? 1;

        if (e.type === "gesturestart") { this.pinchAt = 1; return; }
        this.pinchTo(scale, (e as Event & { clientX?: number }).clientX ?? null);
    };

    /** G13. Two fingers pan, and a pinch zooms. */
    private onTwoFingerStart(g: TwoFingerGesture): void
    {
        this.drag = null;
        this.pinchAt = 1;
        this.twoFinger = { left: this.scroller.scrollLeft, top: this.scroller.scrollTop, x: g.centerX, y: g.centerY };
    }

    private onTwoFingerMove(g: TwoFingerGesture): void
    {
        const base = this.twoFinger;

        if (!base) { return; }

        this.scroller.scrollLeft = base.left - (g.centerX - base.x);
        this.scroller.scrollTop = base.top - (g.centerY - base.y);

        if (this.opts.fit) { return; }

        const scale = this.scale;

        this.pinchTo(g.scale, g.centerX);

        // A zoom step moved the scroll, so the pan starts again from here.
        if (scale !== this.scale)
        {
            this.twoFinger = {
                left: this.scroller.scrollLeft, top: this.scroller.scrollTop, x: g.centerX, y: g.centerY,
            };
        }
    }

    /** A cancel puts the scroll back; a zoom step already taken stays. */
    private onTwoFingerCancel(): void
    {
        const base = this.twoFinger;

        this.twoFinger = null;
        if (!base) { return; }

        this.scroller.scrollLeft = base.left;
        this.scroller.scrollTop = base.top;
    }

    /** A pinch out by a step zooms in, and a pinch in by a step zooms out. */
    private pinchTo(scale: number, clientX: number | null): void
    {
        if (scale >= this.pinchAt * PINCH_STEP)
        {
            this.pinchAt = scale;
            this.step(-1, clientX);
        }
        else if (scale <= this.pinchAt / PINCH_STEP)
        {
            this.pinchAt = scale;
            this.step(1, clientX);
        }
    }

    // ── Pointer (G13, G14, G16, G18) ────────────────────────────────────

    private accepts(e: PointerEvent): boolean
    {
        const target = e.target as HTMLElement;

        if (!target.closest(`.${CLS}-lane, .${CLS}-axis`)) { return false; }

        return e.pointerType === "touch" || e.button === 0;
    }

    private readonly onPointerDown = (): void =>
    {
        this.suppressClick = false;
    };

    private onDragStart(g: DragGesture): void
    {
        // The recognizer reports the press before any drag of that pointer.
        const target = this.pressed!;
        const barEl = target.closest<HTMLElement>(`.${CLS}-bar`);
        const bar = barEl ? this.barById.get(barEl.dataset.bar!) : undefined;
        const touch = g.pointerType === "touch";

        this.card.hide();

        if (bar && barEl && this.editing())
        {
            const linkFrom = target.closest<HTMLElement>("[data-link-from]")?.dataset.linkFrom;

            if (linkFrom)
            {
                this.startLinkDrag(bar, barEl, linkFrom === "end" ? "finishToStart" : "startToStart");
                return;
            }

            if (bar.draggable !== false && !this.busy.has(bar.id))
            {
                const edge = target.closest<HTMLElement>("[data-edge]")?.dataset.edge as "start" | "end" | undefined;

                this.drag = { kind: edge ?? "move", bar, el: barEl, msPerPx: this.msPerPx() };
                barEl.classList.add(`${CLS}-dragging`);
                return;
            }
        }

        if (touch)
        {
            this.drag = { kind: "pan", left: this.scroller.scrollLeft, top: this.scroller.scrollTop };
            return;
        }

        const lane = target.closest<HTMLElement>(`.${CLS}-lane`);

        if (!bar && lane && !this.groups.has(lane.dataset.lane!))
        {
            const band = el("div", `${CLS}-band`);

            lane.append(band);
            this.drag = { kind: "range", row: lane.dataset.lane!, band, lane, at: this.timeAtClientX(g.startX),
                msPerPx: this.msPerPx() };
        }
    }

    private onDragMove(g: DragGesture): void
    {
        const drag = this.drag;

        if (!drag) { return; }

        if (drag.kind === "pan")
        {
            this.scroller.scrollLeft = drag.left - (g.x - g.startX);
            this.scroller.scrollTop = drag.top - (g.y - g.startY);
            return;
        }

        if (drag.kind === "link")
        {
            const rect = this.overlay.getBoundingClientRect();

            drag.path.setAttribute("d", `M${drag.x},${drag.y} L${g.x - rect.left},${g.y - rect.top}`);
            return;
        }

        if (drag.kind === "range")
        {
            const [start, end] = this.rangeAt(drag, g.x);

            this.place(drag.band, start, end);
            return;
        }

        const { start, end } = this.dragged(drag.bar, drag.kind, (g.x - g.startX) * drag.msPerPx);

        this.preview.set(drag.bar.id, { start, end });
        this.place(drag.el, start, end);
        logTrace("drag", drag.kind, start, end);
    }

    private onDragEnd(g: DragGesture): void
    {
        const drag = this.drag;

        this.drag = null;
        if (!drag) { return; }
        if (g.pointerType !== "touch") { this.suppressClick = true; }

        if (drag.kind === "pan") { return; }

        if (drag.kind === "link")
        {
            drag.path.remove();

            const over = document.elementFromPoint(g.x, g.y)?.closest<HTMLElement>(`.${CLS}-bar`);

            if (over && over.dataset.bar !== drag.bar.id) { this.askLink(drag.bar.id, over.dataset.bar!, drag.type); }
            return;
        }

        if (drag.kind === "range")
        {
            const [start, end] = this.rangeAt(drag, g.x);

            drag.band.remove();
            if (end > start) { this.chooseRange(drag.row, start, end); }
            return;
        }

        drag.el.classList.remove(`${CLS}-dragging`);

        const { start, end } = this.dragged(drag.bar, drag.kind, (g.x - g.startX) * drag.msPerPx);

        this.preview.delete(drag.bar.id);
        this.propose(drag.bar.id, start, end, true);
    }

    /** A cancel puts back what the drag changed (TOUCH_EXPERIENCE.md section 9, item 5). */
    private onDragCancel(): void
    {
        const drag = this.drag;

        this.drag = null;
        if (!drag) { return; }

        if (drag.kind === "pan")
        {
            this.scroller.scrollLeft = drag.left;
            this.scroller.scrollTop = drag.top;
        }
        else if (drag.kind === "link") { drag.path.remove(); }
        else if (drag.kind === "range") { drag.band.remove(); }
        else
        {
            this.preview.delete(drag.bar.id);
            this.render();
        }

        logDebug("drag cancelled", drag.kind);
    }

    /** G15. Where a drag of dt milliseconds puts a bar, snapped, with its start never after its end. */
    private dragged(bar: GanttBar, kind: "move" | "start" | "end", dt: number): { start: number; end: number }
    {
        const snap = this.snapMinutes();
        const start = bar.start.getTime();
        const end = bar.end.getTime();

        if (kind === "move")
        {
            const moved = this.clock.snap(start + dt, snap);

            return { start: moved, end: moved + (end - start) };
        }

        if (kind === "start") { return { start: Math.min(end, this.clock.snap(start + dt, snap)), end }; }

        return { start, end: Math.max(start, this.clock.snap(end + dt, snap)) };
    }

    private rangeAt(drag: Extract<Drag, { kind: "range" }>, x: number): [number, number]
    {
        const snap = this.snapMinutes();
        const a = this.clock.snap(drag.at, snap);
        const b = this.clock.snap(this.timeAtClientX(x), snap);

        return a <= b ? [a, b] : [b, a];
    }

    private startLinkDrag(bar: GanttBar, barEl: HTMLElement, type: GanttLinkType): void
    {
        const path = document.createElementNS("http://www.w3.org/2000/svg", "path");
        const rect = this.overlay.getBoundingClientRect();
        const box = barEl.getBoundingClientRect();
        const x = (type === "finishToStart" ? box.right : box.left) - rect.left;
        const y = box.top + box.height / 2 - rect.top;

        path.classList.add(`${CLS}-link-draft`);
        path.setAttribute("d", `M${x},${y} L${x},${y}`);
        this.svg.append(path);
        this.drag = { kind: "link", bar, type, path, x, y };
    }

    private readonly onClick = (e: MouseEvent): void =>
    {
        if (this.suppressClick)
        {
            this.suppressClick = false;
            return;
        }

        const target = e.target as HTMLElement;
        const barEl = target.closest<HTMLElement>(`.${CLS}-bar`);

        if (barEl)
        {
            if (this.linkFrom !== null) { this.finishKeyLink(barEl.dataset.bar!); return; }
            this.choose(barEl.dataset.bar!);
            return;
        }

        const label = target.closest<HTMLElement>(`.${CLS}-label`);

        if (label) { this.toggleRow(label.parentElement!.dataset.row!); }
    };

    private onDoubleTap(target: EventTarget | null): void
    {
        const barEl = (target as HTMLElement | null)?.closest?.<HTMLElement>(`.${CLS}-bar`);

        if (barEl) { this.open(barEl.dataset.bar!); }
    }

    // ── Asking the host (G14, G16 to G19) ───────────────────────────────

    /** G19. A press selects a bar and tells the host. */
    private choose(id: string): void
    {
        const bar = this.barById.get(id);

        if (!bar) { return; }

        this.selected = id;
        this.focusKey = `bar:${id}`;
        this.render();
        logDebug("select", id);
        this.opts.onSelect?.({ ...bar });
        for (const handler of this.handlers.select) { handler({ ...bar }); }
    }

    private open(id: string): void
    {
        const bar = this.barById.get(id);

        if (!bar) { return; }

        logDebug("open", id);
        this.opts.onOpen?.({ ...bar });
        for (const handler of this.handlers.open) { handler({ ...bar }); }
    }

    /**
     * G16. Asks the host for a new start and end. The bar shows them while the
     * host decides, and what Gantt holds afterwards. G17. A pointer change the
     * host accepted gets a toast with Undo.
     */
    private propose(id: string, start: number, end: number, fromPointer: boolean): void
    {
        const bar = this.barById.get(id)!;
        const before = { start: bar.start, end: bar.end };

        if (start === before.start.getTime() && end === before.end.getTime())
        {
            this.render();
            return;
        }

        const change: GanttChange = { bar: id, start: new Date(start), end: new Date(end) };

        logDebug("change", change);
        this.preview.set(id, { start, end });
        this.render();

        const result = this.opts.onChange?.(change);

        for (const handler of this.handlers.change) { handler({ ...change }); }

        const settle = (): void =>
        {
            this.preview.delete(id);
            this.busy.delete(id);
            if (this.destroyed) { return; }
            this.render();

            const now = this.barById.get(id);

            if (!now || now.start.getTime() !== start || now.end.getTime() !== end) { return; }

            const label = now.label ?? this.rowById.get(now.row)!.label;

            this.announce(fill(this.labels.changed, { label, start: this.format(start), end: this.format(end) }));

            if (!fromPointer) { return; }

            this.parts.showToast({
                message: fill(this.labels.moved, { label }),
                actionLabel: this.labels.undo,
                onAction: () =>
                {
                    if (this.destroyed || !this.barById.has(id)) { return; }
                    this.propose(id, before.start.getTime(), before.end.getTime(), false);
                },
            });
        };

        if (result instanceof Promise)
        {
            this.busy.add(id);
            this.render();
            result.then(settle, (err: unknown) =>
            {
                logWarn("onChange rejected", id, err);
                settle();
            });
            return;
        }

        settle();
    }

    /** G18. Asks the host for a link. */
    private askLink(from: string, to: string, type: GanttLinkType): void
    {
        const request: GanttLinkRequest = { from, to, type };
        const name = (id: string): string =>
        {
            const bar = this.barById.get(id)!;

            return bar.label ?? this.rowById.get(bar.row)!.label;
        };

        logDebug("link", request);
        this.announce(fill(this.labels.linked, { from: name(from), to: name(to) }));
        this.opts.onLink?.(request);
        for (const handler of this.handlers.link) { handler({ ...request }); }
    }

    /** G14. In edit mode the host gets the range; otherwise the chart zooms to it. */
    private chooseRange(row: string, start: number, end: number): void
    {
        if (this.editing())
        {
            const range: GanttRange = { row, start: new Date(start), end: new Date(end) };

            logDebug("range", range);
            this.announce(fill(this.labels.range, {
                row: this.rowById.get(row)!.label, start: this.format(start), end: this.format(end),
            }));
            this.opts.onRangeSelect?.(range);
            for (const handler of this.handlers.rangeSelect) { handler({ ...range }); }
            return;
        }

        if (this.opts.fit) { return; }

        const view = this.laneViewWidth();
        const scale = SCALES.find((s) => (end - start) * COLUMN_PX[s] / UNIT_MS[s] <= view) ?? "quarter";

        logDebug("zoom to range", scale);
        this.scale = scale;
        this.render();
        this.scroller.scrollLeft = this.xOf(start);
    }

    private announce(text: string): void
    {
        this.live.textContent = text;
    }

    // ── Keyboard (G20) ──────────────────────────────────────────────────

    private readonly onFocusIn = (e: FocusEvent): void =>
    {
        const key = (e.target as HTMLElement).dataset?.focus;

        if (key) { this.setRoving(key); }
    };

    private readonly onKeyDown = (e: KeyboardEvent): void =>
    {
        if (typeof e.key !== "string") { return; }

        const key = (e.target as HTMLElement).dataset?.focus;

        if (!key || e.ctrlKey || e.metaKey) { return; }

        const [kind, id] = [key.slice(0, key.indexOf(":")), key.slice(key.indexOf(":") + 1)];
        const handled = kind === "bar" ? this.barKey(e, id) : this.rowKey(e, id);

        if (handled || this.viewKey(e)) { e.preventDefault(); }
    };

    /** The zoom and Today keys of KEYBOARD.md section 6. */
    private viewKey(e: KeyboardEvent): boolean
    {
        if (this.opts.fit || e.altKey) { return false; }

        switch (e.key)
        {
            case "+": case "=": this.step(-1, null); return true;
            case "-": this.step(1, null); return true;
            case "0": this.zoomTo(this.baseScale, null); return true;
            case "t": case "T": this.scrollToToday(); return true;
            default: return false;
        }
    }

    private rowKey(e: KeyboardEvent, id: string): boolean
    {
        const group = this.groups.has(id);
        const bars = this.barsOn(id);

        switch (e.key)
        {
            case "ArrowUp": case "ArrowDown": this.moveRow(id, e.key === "ArrowUp" ? -1 : 1, null); return true;
            case "ArrowRight":
                if (group && this.collapsed.has(id)) { this.toggleRow(id, true); }
                else if (bars.length > 0) { this.focus(`bar:${bars[0].id}`); }
                return true;
            case "ArrowLeft":
            {
                const parent = this.rowById.get(id)!.parentId;

                if (group && !this.collapsed.has(id)) { this.toggleRow(id, false); }
                else if (parent !== undefined) { this.focus(`row:${parent}`); }
                return true;
            }
            case "Home": case "End":
                if (bars.length > 0) { this.focus(`bar:${bars[e.key === "Home" ? 0 : bars.length - 1].id}`); }
                return true;
            case "Enter": case " ":
                if (group) { this.toggleRow(id); }
                return true;
            case "Escape": return this.stopKeyLink();
            default: return false;
        }
    }

    private barKey(e: KeyboardEvent, id: string): boolean
    {
        const bar = this.barById.get(id)!;
        const bars = this.barsOn(bar.row);
        const at = bars.findIndex((b) => b.id === id);

        if (e.altKey && (e.key === "ArrowLeft" || e.key === "ArrowRight"))
        {
            this.nudge(bar, e.key === "ArrowLeft" ? -1 : 1, e.shiftKey);
            return true;
        }

        switch (e.key)
        {
            case "ArrowUp": case "ArrowDown":
                this.moveRow(bar.row, e.key === "ArrowUp" ? -1 : 1, bar.start.getTime());
                return true;
            case "ArrowLeft":
                this.focus(at > 0 ? `bar:${bars[at - 1].id}` : `row:${bar.row}`);
                return true;
            case "ArrowRight":
                if (at < bars.length - 1) { this.focus(`bar:${bars[at + 1].id}`); }
                return true;
            case "Home": this.focus(`bar:${bars[0].id}`); return true;
            case "End": this.focus(`bar:${bars[bars.length - 1].id}`); return true;
            case "Enter":
                if (this.linkFrom !== null) { this.finishKeyLink(id); } else { this.open(id); }
                return true;
            case " ": this.choose(id); return true;
            case "l": case "L":
                if (!this.linking()) { return false; }
                this.linkFrom = id;
                this.announce(fill(this.labels.linkStart, { label: bar.label ?? this.rowById.get(bar.row)!.label }));
                this.render();
                return true;
            case "Escape": return this.stopKeyLink();
            default: return false;
        }
    }

    /** G20. Alt + arrow moves a bar by one snap; with Shift it moves the end. */
    private nudge(bar: GanttBar, by: -1 | 1, endOnly: boolean): void
    {
        if (!this.editing() || bar.draggable === false || this.busy.has(bar.id)) { return; }

        const step = by * this.snapMinutes() * MS_PER_MINUTE;
        const { start, end } = this.dragged(bar, endOnly ? "end" : "move", step);

        this.propose(bar.id, start, end, false);
    }

    private finishKeyLink(to: string): void
    {
        const from = this.linkFrom!;

        this.linkFrom = null;
        this.render();
        if (from !== to) { this.askLink(from, to, "finishToStart"); }
    }

    private stopKeyLink(): boolean
    {
        if (this.linkFrom === null) { return false; }

        this.linkFrom = null;
        this.announce(this.labels.linkStop);
        this.render();

        return true;
    }

    /** Up or Down to the next visible row: to its bar nearest in time, or its label. */
    private moveRow(row: string, by: -1 | 1, time: number | null): void
    {
        const at = this.lines.findIndex((l) => l.row.id === this.shownRow(row));
        const line = this.lines[at + by];

        if (!line) { return; }

        const bars = this.barsOn(line.row.id);

        if (time === null || bars.length === 0) { this.focus(`row:${line.row.id}`); return; }

        const nearest = bars.reduce((best, b) =>
            (Math.abs(b.start.getTime() - time) < Math.abs(best.start.getTime() - time) ? b : best));

        this.focus(`bar:${nearest.id}`);
    }

    private focus(key: string): void
    {
        this.setRoving(key);
        this.grid.querySelector<HTMLElement>(`[data-focus="${CSS.escape(key)}"]`)?.focus();
    }

    private setRoving(key: string): void
    {
        this.focusKey = key;

        for (const node of this.grid.querySelectorAll<HTMLElement>("[data-focus]"))
        {
            node.tabIndex = node.dataset.focus === key ? 0 : -1;
        }
    }

    /** After a render the roving stop is the same bar or row, or the first row, and keeps the focus it had. */
    private applyFocus(focused: boolean): void
    {
        const exists = (key: string | null): key is string =>
            key !== null && this.grid.querySelector(`[data-focus="${CSS.escape(key)}"]`) !== null;
        let key = exists(this.focusKey) ? this.focusKey : null;

        if (key === null && this.focusKey?.startsWith("bar:"))
        {
            const bar = this.barById.get(this.focusKey.slice(4));

            if (bar && exists(`row:${this.shownRow(bar.row)}`)) { key = `row:${this.shownRow(bar.row)}`; }
        }

        key ??= this.lines.length > 0 ? `row:${this.lines[0].row.id}` : null;
        if (key === null) { return; }

        this.setRoving(key);
        if (focused) { this.grid.querySelector<HTMLElement>(`[data-focus="${CSS.escape(key)}"]`)?.focus(); }
    }
}

// ============================================================================
// FACTORY
// ============================================================================

/**
 * Creates a Gantt chart in the element with the given id. GestureRecognizer,
 * HoverCard and Toast must be loaded.
 *
 * @param containerId - The id of the element to render into.
 * @param options - The rows, bars, links, axis and callbacks.
 * @returns The chart's handle.
 */
export function createGantt(containerId: string, options: GanttOptions): GanttHandle
{
    const container = document.getElementById(containerId);

    if (!container)
    {
        throw new Error(`${LOG_PREFIX} createGantt: container "${containerId}" was not found. `
            + "Insert the element before creating the chart.");
    }

    // G23. The pointer is GestureRecognizer's, the cards HoverCard's, and the Undo toast Toast's.
    const parts = {
        createGestureRecognizer: window.createGestureRecognizer,
        createHoverCard: window.createHoverCard,
        attachHoverCard: window.attachHoverCard,
        showToast: window.showToast,
    };
    const missing = Object.entries(parts).filter(([, f]) => typeof f !== "function").map(([name]) => name);

    if (missing.length > 0)
    {
        throw new Error(`${LOG_PREFIX} createGantt: the chart needs ${missing.join(", ")}. Load `
            + "gesturerecognizer.js, hovercard.js and toast.js before creating it.");
    }

    checkRows(options?.rows, "createGantt");
    checkSpan(options.start, options.end, "createGantt");
    if (options.scale !== undefined) { checkScale(options.scale, "createGantt"); }

    if (options.interactionMode !== undefined && !(MODES as readonly string[]).includes(options.interactionMode))
    {
        throw new Error(`${LOG_PREFIX} createGantt: interactionMode is "${String(options.interactionMode)}"; `
            + `use one of ${MODES.join(", ")}.`);
    }

    if (options.timezone !== undefined)
    {
        try { new Intl.DateTimeFormat("en-US", { timeZone: options.timezone }); }
        catch
        {
            throw new Error(`${LOG_PREFIX} createGantt: timezone "${String(options.timezone)}" is not a zone `
                + "this browser knows. Pass an IANA zone, such as \"Europe/London\".");
        }
    }

    if (options.weekStart !== undefined && !(Number.isInteger(options.weekStart) && options.weekStart >= 0
        && options.weekStart <= 6))
    {
        throw new Error(`${LOG_PREFIX} createGantt: weekStart is ${String(options.weekStart)}; pass 0 to 6.`);
    }

    if (options.snap !== undefined && !(typeof options.snap === "number" && options.snap >= 1
        && options.snap <= MINUTES_PER_DAY))
    {
        throw new Error(`${LOG_PREFIX} createGantt: snap is ${String(options.snap)}; pass 1 to 1440 minutes.`);
    }

    if (options.labelWidth !== undefined && !(typeof options.labelWidth === "number"
        && Number.isFinite(options.labelWidth) && options.labelWidth > 0))
    {
        throw new Error(`${LOG_PREFIX} createGantt: labelWidth is ${String(options.labelWidth)}; `
            + "pass pixels, more than 0.");
    }

    const impl = new GanttImpl(container, options, parts as Parts);

    return {
        setRows: (rows) => impl.setRows(rows),
        setBars: (bars) => impl.setBars(bars),
        setLinks: (links) => impl.setLinks(links),
        updateBar: (id, partial) => impl.updateBar(id, partial),
        setRange: (start, end) => impl.setRange(start, end),
        setScale: (scale) => impl.setScale(scale),
        getScale: () => impl.getScale(),
        toggleRow: (id, expanded) => impl.toggleRow(id, expanded),
        selectBar: (id) => impl.selectBar(id),
        getSelectedBar: () => impl.getSelectedBar(),
        scrollToDate: (date) => impl.scrollToDate(date),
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

window.createGantt = createGantt;
