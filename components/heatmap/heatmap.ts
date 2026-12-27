/**
 * SPDX-FileCopyrightText: 2026 Priya Vijai Kalyan <priyavijai.kalyan2007@proton.me>
 * SPDX-FileCopyrightText: 2026 Outcrop Inc
 * SPDX-License-Identifier: MIT
 * Created: 2026-12-18
 */
/*
 * ----------------------------------------------------------------------------
 * ⚓ COMPONENT: Heatmap
 * 📜 PURPOSE: Values as colors in a grid: a matrix of rows by columns, or a
 *    calendar of days in weeks, with a continuous or stepped legend that can
 *    filter the cells (specs/heatmap.prd.md, MASTER_COMPONENT_LIST.md 31.4.5).
 * 🔗 RELATES: [[ChartPanel]], [[HoverCard]]
 * ⚡ FLOW: [cells] -> [grid slots, colors] -> [Chart.js matrix chart]
 *          [arrow keys] -> [focus ring, read-out, card] -> [Enter] -> [onSelect]
 *          [legend band] -> [filter] -> [onFilter]
 * 🔒 SECURITY: No innerHTML. Text is set as text.
 * ----------------------------------------------------------------------------
 */

// @dependency: window.Chart and window["chartjs-chart-matrix"], from /lib/, Chart.js first

import type { HoverCardContent, HoverCardHandle, HoverCardInput, createHoverCard } from "../hovercard/hovercard";

// @entrypoint

// ============================================================================
// CONSTANTS
// ============================================================================

/** Log prefix for all console messages from this component. */
const LOG_PREFIX = "[Heatmap]";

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

const CLS = "heatmap";

const FORMS = ["matrix", "calendar"] as const;
const SCALES = ["continuous", "stepped"] as const;
const TONES = ["primary", "info", "success", "warning", "danger"] as const;
const CHANNELS = ["select", "filter"] as const;

/** M4. Stepped with no steps has this many even bands. */
const DEFAULT_BANDS = 5;

/** M3. The calendar's default span: this many weeks, ending with the week that holds today. */
const DEFAULT_WEEKS = 53;

/** M5. The lightest color is this share of the tone over the page's background. */
const TINT = 0.12;

/** M6. A cell outside the filter keeps this share of its color. */
const DIMMED = 0.15;

/** The gap between two cells, in pixels. */
const GAP = 2;

/** The calendar's smallest cell, in pixels; a narrower width scrolls sideways. */
const MIN_CELL = 12;

const MS_PER_DAY = 86_400_000;

const DEFAULT_LABELS: Required<HeatmapLabels> = {
    noData: "No data", legend: "Legend", keys: "Use the arrow keys to move between the cells.",
    below: "below {max}", band: "{min} to under {max}", over: "{min} and over", week: "Week of {date}",
    day: "Day",
};

// ============================================================================
// INTERFACES
// ============================================================================

/** "matrix", rows by columns, or "calendar", days in weeks. */
export type HeatmapForm = typeof FORMS[number];

/** "continuous", a ramp, or "stepped", a few bands. */
export type HeatmapScale = typeof SCALES[number];

/** The theme color the values are drawn in. */
export type HeatmapTone = typeof TONES[number];

/** A row or a column of the matrix form. */
export interface HeatmapAxisItem
{
    id: string;
    label: string;
}

/** One value: row and column in the matrix form, and date in the calendar form. */
export interface HeatmapCell
{
    /** The row's id, in the matrix form. */
    row?: string;
    /** The column's id, in the matrix form. */
    column?: string;
    /** The day, in the calendar form. */
    date?: Date;
    /** The value, or null for no data. */
    value: number | null;
}

/** M6. A filter: from min, up to but not including max. A missing end is open. */
export interface HeatmapRange
{
    min?: number;
    max?: number;
}

/** The words shown and read, so a host can translate them. */
export interface HeatmapLabels
{
    /** A cell with no data. Default "No data". */
    noData?: string;
    /** The legend's name. Default "Legend". */
    legend?: string;
    /** The hint for a screen reader. Default "Use the arrow keys to move between the cells." */
    keys?: string;
    /** The first band, with {max}. Default "below {max}". */
    below?: string;
    /** A middle band, with {min} and {max}. Default "{min} to under {max}". */
    band?: string;
    /** The last band, with {min}. Default "{min} and over". */
    over?: string;
    /** A week's heading in the hidden table, with {date}. Default "Week of {date}". */
    week?: string;
    /** The hidden table's corner heading in the calendar form. Default "Day". */
    day?: string;
}

export interface HeatmapOptions
{
    /** The chart's name, shown to a screen reader. */
    label: string;
    /** "matrix", rows by columns, or "calendar", days in weeks. Default "matrix". */
    form?: HeatmapForm;
    /** The matrix form's rows, top to bottom. */
    rows?: HeatmapAxisItem[];
    /** The matrix form's columns, left to right. */
    columns?: HeatmapAxisItem[];
    /** The values: with row and column in the matrix form, and with date in the calendar form. */
    cells?: HeatmapCell[];
    /** The calendar's first day. Default the start of the 53 weeks that end with this week. */
    start?: Date;
    /** The calendar's last day. Default today. */
    end?: Date;
    /** The IANA time zone that counts the calendar's days. Default the viewer's. */
    timezone?: string;
    /** The first day of a week, 0 for Sunday to 6 for Saturday. Default 1, Monday. */
    weekStart?: number;
    /** "continuous" or "stepped". Default "continuous". */
    scale?: HeatmapScale;
    /** The stepped scale's band starts after the first, ascending. Default five even bands. */
    steps?: number[];
    /** The lowest value of the colors. Default the smallest value. */
    min?: number;
    /** The highest value of the colors. Default the largest value. */
    max?: number;
    /** "primary", "info", "success", "warning" or "danger". Default "primary". */
    tone?: HeatmapTone;
    /** The unit after each value, such as "pages". */
    unit?: string;
    /** The locale for the numbers and dates. Default the browser's. */
    locale?: string;
    /** The words shown and read, so a host can translate them. Default English. */
    labels?: HeatmapLabels;
    /** More classes for the root element. */
    cssClass?: string;
    /** Returns the text of a value, in place of the number and the unit. */
    format?: (value: number) => string;
    /** Returns the hover card for a cell, in place of the default one. */
    describeCell?: (cell: HeatmapCell) => HoverCardInput;
    /** A cell was selected. */
    onSelect?: (cell: HeatmapCell) => void;
    /** A person changed the filter from the legend. */
    onFilter?: (range: HeatmapRange | null) => void;
}

export interface HeatmapHandle
{
    /** Replaces the values. */
    setCells(cells: HeatmapCell[]): void;
    /** Filters the cells by a range, or clears the filter with null, without the filter event. */
    setFilter(range: HeatmapRange | null): void;
    getFilter(): HeatmapRange | null;
    getElement(): HTMLElement;
    /** Removes the heatmap and its chart. Safe to call twice. */
    destroy(): void;

    /** The surface contract: the one slot is "cells". */
    setData(slot: string, value: unknown): void;
    /** Subscribes to "select", with the cell, or "filter", with the range or null. Returns the unsubscribe. */
    on(channel: string, handler: (payload: unknown) => void): () => void;
    /** The filter. */
    getState(): Record<string, unknown>;
    /** Restores the filter, without the filter event. */
    setState(state: Record<string, unknown>): void;
}

/** The part of a Chart.js chart Heatmap uses. */
interface ChartLike
{
    destroy(): void;
    getDatasetMeta(index: number): { data: Array<{ x: number; y: number; width: number; height: number }> };
}

type ChartCtor = new (canvas: HTMLCanvasElement, config: Record<string, unknown>) => ChartLike;

/** The parts the heatmap is built from, read from window once the factory has checked them. */
interface Parts
{
    Chart: ChartCtor;
    createHoverCard: typeof createHoverCard;
}

/** One place in the grid: its column and row, and its cell, with value null when it has no data. */
interface Slot
{
    x: number;
    y: number;
    cell: HeatmapCell;
}

type Rgb = [number, number, number];

// ============================================================================
// THE ZONE'S CALENDAR (M3)
// ============================================================================

/** Days in one IANA zone, as Gantt counts them: a day is a date, numbered from 1970. */
class DayClock
{
    private readonly fmt: Intl.DateTimeFormat;

    constructor(zone: string)
    {
        this.fmt = new Intl.DateTimeFormat("en-US", { timeZone: zone, year: "numeric", month: "numeric",
            day: "numeric" });
    }

    /** The day that holds t, as days since 1 January 1970 on the zone's calendar. */
    dayOf(t: number): number
    {
        const p = { year: 0, month: 0, day: 0 };

        for (const part of this.fmt.formatToParts(t))
        {
            if (part.type in p) { p[part.type as keyof typeof p] = Number(part.value); }
        }

        return Math.round(Date.UTC(p.year, p.month - 1, p.day) / MS_PER_DAY);
    }
}

/** The day of the week of a day number, 0 for Sunday. */
function weekday(day: number): number
{
    return (new Date(day * MS_PER_DAY).getUTCDay());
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

function fill(template: string, values: Record<string, string>): string
{
    return template.replace(/\{(\w+)\}/g, (whole, key: string) => values[key] ?? whole);
}

/** "13, 110, 253", as Bootstrap's *-rgb tokens hold a color. */
function token(name: string): Rgb
{
    const raw = getComputedStyle(document.documentElement).getPropertyValue(name);

    return raw.split(",").map((n) => Number(n.trim())) as Rgb;
}

function mix(from: Rgb, to: Rgb, share: number): Rgb
{
    return from.map((c, i) => Math.round(c + (to[i] - c) * share)) as Rgb;
}

function rgb(c: Rgb, alpha = 1): string
{
    return alpha === 1 ? `rgb(${c.join(", ")})` : `rgba(${c.join(", ")}, ${alpha})`;
}

function inRange(value: number, range: HeatmapRange): boolean
{
    return (range.min === undefined || value >= range.min) && (range.max === undefined || value < range.max);
}

function checkRange(range: unknown, where: string): asserts range is HeatmapRange | null
{
    if (range === null) { return; }

    const r = range as HeatmapRange;
    const ok = typeof r === "object"
        && (r.min === undefined || Number.isFinite(r.min)) && (r.max === undefined || Number.isFinite(r.max))
        && (r.min === undefined || r.max === undefined || r.min < r.max);

    if (!ok)
    {
        throw new Error(`${LOG_PREFIX} ${where}: the filter is ${JSON.stringify(range)}; pass { min, max } with `
            + "finite numbers, min below max, either one left out for an open end, or null.");
    }
}

// ============================================================================
// IMPLEMENTATION
// ============================================================================

class HeatmapImpl implements HeatmapHandle
{
    private readonly opts: HeatmapOptions;
    private readonly labels: Required<HeatmapLabels>;
    private readonly parts: Parts;
    private readonly form: HeatmapForm;
    private readonly clock: DayClock;
    private readonly number: Intl.NumberFormat;
    private readonly dateFmt: Intl.DateTimeFormat;
    private readonly monthFmt: Intl.DateTimeFormat;
    private readonly weekdayFmt: Intl.DateTimeFormat;
    private readonly handlers = new Map<string, Set<(p: unknown) => void>>(CHANNELS.map((c) => [c, new Set()]));
    private readonly root: HTMLElement;
    private readonly area: HTMLElement;
    private readonly canvasWrap: HTMLElement;
    private readonly ring: HTMLElement;
    private readonly legendEl: HTMLElement;
    private readonly tableEl: HTMLTableElement;
    private readonly liveEl: HTMLElement;
    private readonly card: HoverCardHandle;
    private readonly themeObserver: MutationObserver;
    private cells: HeatmapCell[];
    private slots: Slot[] = [];
    private slotAt = new Map<string, number>();
    private xLabels: string[] = [];
    private yLabels: string[] = [];
    /** The calendar: the first day of the first week shown, and the span's first and last day. */
    private firstWeekDay = 0;
    private filter: HeatmapRange | null = null;
    private focused = 0;
    private chart: ChartLike | null = null;
    private destroyed = false;

    constructor(container: HTMLElement, opts: HeatmapOptions, parts: Parts)
    {
        this.opts = opts;
        this.parts = parts;
        this.labels = { ...DEFAULT_LABELS, ...opts.labels };
        this.form = opts.form ?? "matrix";
        this.clock = new DayClock(opts.timezone ?? Intl.DateTimeFormat().resolvedOptions().timeZone);
        this.number = new Intl.NumberFormat(opts.locale, { maximumFractionDigits: 2 });
        this.dateFmt = new Intl.DateTimeFormat(opts.locale, { timeZone: "UTC", weekday: "short", month: "short",
            day: "numeric", year: "numeric" });
        this.monthFmt = new Intl.DateTimeFormat(opts.locale, { timeZone: "UTC", month: "short" });
        this.weekdayFmt = new Intl.DateTimeFormat(opts.locale, { timeZone: "UTC", weekday: "short" });
        this.cells = [...(opts.cells ?? [])];
        this.card = parts.createHoverCard({ placement: "top" });

        this.root = el("figure", `${CLS} ${CLS}-${this.form}${opts.cssClass ? ` ${opts.cssClass}` : ""}`);
        this.root.setAttribute("aria-label", opts.label);

        // M11. One tab stop over an aria-hidden canvas; the hidden table holds the values.
        this.area = el("div", `${CLS}-area`);
        this.area.tabIndex = 0;
        this.area.setAttribute("role", "application");
        this.area.setAttribute("aria-label", opts.label);
        this.area.setAttribute("aria-roledescription", "heatmap");
        // The calendar scrolls sideways on a narrow width.
        this.area.setAttribute("data-dui-region", "heatmap:area");

        const hint = el("span", "visually-hidden");

        hint.id = `${container.id}-heatmap-keys`;
        hint.textContent = this.labels.keys;
        this.area.setAttribute("aria-describedby", hint.id);
        this.canvasWrap = el("div", `${CLS}-canvas`);
        this.ring = el("div", `${CLS}-ring`);
        this.ring.hidden = true;
        this.area.append(this.canvasWrap, this.ring, hint);

        this.legendEl = el("div", `${CLS}-legend`);
        this.legendEl.setAttribute("role", "group");
        this.legendEl.setAttribute("aria-label", this.labels.legend);
        this.tableEl = el("table", `${CLS}-table visually-hidden`) as HTMLTableElement;
        this.liveEl = el("span", "visually-hidden");
        this.liveEl.setAttribute("aria-live", "polite");
        this.root.append(this.area, this.legendEl, this.tableEl, this.liveEl);
        container.appendChild(this.root);

        this.area.addEventListener("keydown", (e) => this.onKey(e));
        this.area.addEventListener("focus", () => this.showFocus());
        this.area.addEventListener("blur", () => { this.ring.hidden = true; this.card.hide(); });
        this.area.addEventListener("mouseleave", () => this.card.hide());

        // M5. A change between light and dark redraws the colors.
        this.themeObserver = new MutationObserver(() => this.draw());
        this.themeObserver.observe(document.documentElement, { attributes: true, attributeFilter: ["data-bs-theme"] });

        this.layout();
        this.draw();
        logDebug("created", this.form, this.slots.length, "cells");
    }

    // ── Public ──────────────────────────────────────────────────────────

    setCells(cells: HeatmapCell[]): void
    {
        checkCells(this.opts, cells, "setCells");
        logTrace("setCells", cells.length);
        this.cells = [...cells];
        this.layout();
        this.draw();
    }

    setFilter(range: HeatmapRange | null): void
    {
        checkRange(range, "setFilter");
        this.filter = range === null ? null : { ...range };
        this.draw();
    }

    getFilter(): HeatmapRange | null
    {
        return this.filter === null ? null : { ...this.filter };
    }

    getElement(): HTMLElement
    {
        return this.root;
    }

    destroy(): void
    {
        if (this.destroyed) { return; }

        this.destroyed = true;
        this.themeObserver.disconnect();
        this.chart?.destroy();
        this.chart = null;
        this.card.destroy();
        for (const set of this.handlers.values()) { set.clear(); }
        this.root.remove();
        logDebug("destroyed");
    }

    // ── Surface contract (M12) ──────────────────────────────────────────

    setData(slot: string, value: unknown): void
    {
        if (slot !== "cells") { throw new Error(`${LOG_PREFIX} setData("${slot}"): the one slot is "cells".`); }

        this.setCells(value as HeatmapCell[]);
    }

    on(channel: string, handler: (payload: unknown) => void): () => void
    {
        const set = this.handlers.get(channel);

        if (!set) { throw new Error(`${LOG_PREFIX} on("${channel}"): the channels are "select" and "filter".`); }

        set.add(handler);

        return () => { set.delete(handler); };
    }

    getState(): Record<string, unknown>
    {
        return { filter: this.getFilter() };
    }

    setState(state: Record<string, unknown>): void
    {
        if (state.filter !== undefined) { this.setFilter(state.filter as HeatmapRange | null); }
    }

    // ── The grid (M2, M3) ───────────────────────────────────────────────

    /** The slots, their labels, and the map from a place to its slot. */
    private layout(): void
    {
        if (this.form === "matrix") { this.layoutMatrix(); }
        else { this.layoutCalendar(); }

        this.slotAt = new Map(this.slots.map((s, i) => [`${s.x},${s.y}`, i]));
        this.focused = Math.min(this.focused, Math.max(0, this.slots.length - 1));
        this.buildTable();
    }

    private layoutMatrix(): void
    {
        const rows = this.opts.rows!;
        const columns = this.opts.columns!;
        const byPlace = new Map(this.cells.map((c) => [`${c.row}\n${c.column}`, c]));

        this.xLabels = columns.map((c) => c.label);
        this.yLabels = rows.map((r) => r.label);
        this.slots = rows.flatMap((r, y) => columns.map((c, x) => ({ x, y,
            cell: byPlace.get(`${r.id}\n${c.id}`) ?? { row: r.id, column: c.id, value: null } })));
    }

    /** M3. A column per week from weekStart, a row per day, and only the days in the span. */
    private layoutCalendar(): void
    {
        const weekStart = this.opts.weekStart ?? 1;
        const last = this.clock.dayOf((this.opts.end ?? new Date()).getTime());
        const lastWeek = last - ((weekday(last) - weekStart + 7) % 7);
        const firstDay = this.opts.start ? this.clock.dayOf(this.opts.start.getTime())
            : lastWeek - (DEFAULT_WEEKS - 1) * 7;
        const byDay = new Map(this.cells.map((c) => [this.clock.dayOf(c.date!.getTime()), c]));

        this.firstWeekDay = firstDay - ((weekday(firstDay) - weekStart + 7) % 7);
        this.slots = [];
        this.xLabels = [];

        for (let day = firstDay; day <= last; day++)
        {
            const x = Math.floor((day - this.firstWeekDay) / 7);
            const y = day - this.firstWeekDay - x * 7;

            this.slots.push({ x, y, cell: byDay.get(day) ?? { date: new Date(day * MS_PER_DAY), value: null } });
        }

        const weeks = Math.floor((last - this.firstWeekDay) / 7) + 1;

        const monthStart = (x: number): number | undefined => Array.from({ length: 7 },
            (_, i) => this.firstWeekDay + x * 7 + i).find((d) => new Date(d * MS_PER_DAY).getUTCDate() === 1);

        for (let x = 0; x < weeks; x++)
        {
            // A month labels the week its first day falls in. The first week shown names its month too, unless
            // a month starts in the next two weeks, where the two labels would crowd each other.
            const starts = monthStart(x);
            const first = x === 0 && monthStart(1) === undefined && monthStart(2) === undefined;

            this.xLabels.push(starts !== undefined || first
                ? this.monthFmt.format((starts ?? Math.max(firstDay, this.firstWeekDay)) * MS_PER_DAY) : "");
        }

        // Every other day is named, as a contribution graph does.
        this.yLabels = Array.from({ length: 7 }, (_, y) =>
            (y % 2 === 0 ? this.weekdayFmt.format((this.firstWeekDay + y) * MS_PER_DAY) : ""));
    }

    // ── Colors (M4, M5) ─────────────────────────────────────────────────

    private domain(): [number, number]
    {
        const values = this.cells.map((c) => c.value).filter((v): v is number => v !== null);
        const min = this.opts.min ?? (values.length ? Math.min(...values) : 0);
        const max = this.opts.max ?? (values.length ? Math.max(...values) : 0);

        return [min, max];
    }

    /** M4. The band starts after the first: the host's steps, or even ones across the domain. */
    private steps(): number[]
    {
        if (this.opts.steps) { return this.opts.steps; }

        const [min, max] = this.domain();

        return Array.from({ length: DEFAULT_BANDS - 1 }, (_, i) => min + ((i + 1) * (max - min)) / DEFAULT_BANDS);
    }

    private band(value: number): number
    {
        return this.steps().filter((s) => value >= s).length;
    }

    /** The share of the tone for a value: by its place in the domain, or by its band. */
    private share(value: number): number
    {
        if (this.opts.scale === "stepped") { return this.band(value) / this.steps().length; }

        const [min, max] = this.domain();

        return max === min ? 1 : Math.min(1, Math.max(0, (value - min) / (max - min)));
    }

    private colors(): { bg: Rgb; tone: Rgb }
    {
        return { bg: token("--bs-body-bg-rgb"), tone: token(`--bs-${this.opts.tone ?? "primary"}-rgb`) };
    }

    private colorOf(share: number, c: { bg: Rgb; tone: Rgb }, alpha = 1): string
    {
        return rgb(mix(c.bg, c.tone, TINT + (1 - TINT) * share), alpha);
    }

    // ── Draw ────────────────────────────────────────────────────────────

    /**
     * A new chart for each change. Chart.js keeps no state here worth
     * keeping, a year of cells draws at once, and a chart with no 2D context,
     * as in a hidden frame, throws on update but not on creation.
     */
    private draw(): void
    {
        if (this.destroyed) { return; }

        const c = this.colors();
        const border = getComputedStyle(document.documentElement).getPropertyValue("--bs-border-color").trim();
        const text = getComputedStyle(document.documentElement).getPropertyValue("--bs-secondary-color").trim();
        const fills = this.slots.map((s) =>
        {
            if (s.cell.value === null) { return "transparent"; }

            const shown = this.filter === null || inRange(s.cell.value, this.filter);

            return this.colorOf(this.share(s.cell.value), c, shown ? 1 : DIMMED);
        });

        this.chart?.destroy();
        this.canvasWrap.replaceChildren();

        const canvas = document.createElement("canvas");

        canvas.setAttribute("aria-hidden", "true");
        this.canvasWrap.append(canvas);

        if (this.form === "calendar") { this.canvasWrap.style.minWidth = `${(this.xLabels.length + 3) * MIN_CELL}px`; }

        this.chart = new this.parts.Chart(canvas, this.config(fills, border, text));
        this.buildLegend(c);
        this.placeRing();
        logTrace("draw", this.slots.length, "cells", this.filter);
    }

    private config(fills: string[], border: string, text: string): Record<string, unknown>
    {
        const columns = this.xLabels.length;
        const rows = this.yLabels.length;
        const square = this.form === "calendar";
        const size = (area: { width: number; height: number } | undefined, axis: "w" | "h"): number =>
        {
            if (!area) { return 0; }

            const w = area.width / columns - GAP;
            const h = area.height / rows - GAP;

            return square ? Math.min(w, h) : axis === "w" ? w : h;
        };
        // A linear axis of indexes, labeled by a callback. A category axis reads a number as the point's own
        // index in the data, not as an index into its labels, which piles every cell past the last label on it.
        // The axis runs from half a cell before the first index, so Chart.js would put its ticks on the halves;
        // one tick goes on each index instead.
        const axis = (labels: string[], reverse: boolean, skip: boolean): Record<string, unknown> => ({
            type: "linear", min: -0.5, max: labels.length - 0.5, reverse,
            grid: { display: false }, border: { display: false },
            afterBuildTicks: (scale: { ticks: Array<{ value: number }> }) =>
            {
                scale.ticks = labels.map((_, value) => ({ value }));
            },
            ticks: { color: text, autoSkip: skip, maxRotation: 0, callback: (value: number) => labels[value] ?? "" },
        });

        return {
            type: "matrix",
            data: { datasets: [{
                data: this.slots.map((s) => ({ x: s.x, y: s.y, v: s.cell.value })),
                backgroundColor: fills,
                borderColor: this.slots.map((s) => (s.cell.value === null ? border : "transparent")),
                borderWidth: 1,
                width: (ctx: { chart: { chartArea?: { width: number; height: number } } }) =>
                    size(ctx.chart.chartArea, "w"),
                height: (ctx: { chart: { chartArea?: { width: number; height: number } } }) =>
                    size(ctx.chart.chartArea, "h"),
            }] },
            options: {
                animation: false,
                responsive: true,
                maintainAspectRatio: square,
                ...(square ? { aspectRatio: (columns + 2) / (rows + 2) } : {}),
                plugins: { legend: { display: false }, tooltip: { enabled: false } },
                // A matrix's columns skip labels when crowded; the calendar's months are already apart.
                scales: { x: { ...axis(this.xLabels, false, !square), position: "top" },
                    y: axis(this.yLabels, true, false) },
                onHover: (_e: unknown, elements: Array<{ index: number }>) => this.hover(elements[0]?.index),
                onClick: (_e: unknown, elements: Array<{ index: number }>) =>
                {
                    if (elements[0] === undefined) { return; }

                    this.focused = elements[0].index;
                    this.showFocus();
                    this.select();
                },
            },
        };
    }

    // ── The legend and the filter (M6) ──────────────────────────────────

    private buildLegend(c: { bg: Rgb; tone: Rgb }): void
    {
        const [min, max] = this.domain();

        this.legendEl.replaceChildren();

        if (this.opts.scale !== "stepped")
        {
            const ramp = el("span", `${CLS}-ramp`);
            const low = el("span", `${CLS}-legend-value`);
            const high = el("span", `${CLS}-legend-value`);

            ramp.style.background = `linear-gradient(to right, ${this.colorOf(0, c)}, ${this.colorOf(1, c)})`;
            ramp.setAttribute("aria-hidden", "true");
            low.textContent = this.text(min);
            high.textContent = this.text(max);
            this.legendEl.append(low, ramp, high);
            return;
        }

        const steps = this.steps();

        for (let i = 0; i <= steps.length; i++)
        {
            const range: HeatmapRange = { ...(i > 0 ? { min: steps[i - 1] } : {}),
                ...(i < steps.length ? { max: steps[i] } : {}) };
            const button = el("button", `${CLS}-band btn btn-sm`) as HTMLButtonElement;
            const swatch = el("span", `${CLS}-swatch`);
            const words = el("span", "");
            const pressed = this.filter !== null && this.filter.min === range.min && this.filter.max === range.max;

            button.type = "button";
            button.dataset.band = String(i);
            button.setAttribute("aria-pressed", String(pressed));
            swatch.style.background = this.colorOf(i / steps.length, c);
            swatch.setAttribute("aria-hidden", "true");
            words.textContent = this.bandWords(range);
            button.append(swatch, words);
            button.addEventListener("click", () => this.personFilter(pressed ? null : range));
            this.legendEl.append(button);
        }
    }

    private bandWords(range: HeatmapRange): string
    {
        const min = range.min === undefined ? "" : this.number.format(range.min);
        const max = range.max === undefined ? "" : this.number.format(range.max);

        if (range.min === undefined) { return fill(this.labels.below, { max }); }
        if (range.max === undefined) { return fill(this.labels.over, { min }); }

        return fill(this.labels.band, { min, max });
    }

    private personFilter(range: HeatmapRange | null): void
    {
        this.setFilter(range);
        logDebug("filter", range);
        this.opts.onFilter?.(this.getFilter());
        for (const handler of this.handlers.get("filter")!) { handler(this.getFilter()); }
        this.legendEl.querySelector<HTMLElement>(`[aria-pressed="true"]`)?.focus();
    }

    // ── Keyboard, card and selection (M7, M9, M10) ──────────────────────

    private onKey(e: KeyboardEvent): void
    {
        if (typeof e.key !== "string") { return; }

        const s = this.slots[this.focused];

        if (!s) { return; }

        const to = (x: number, y: number): number | undefined => this.slotAt.get(`${x},${y}`);
        const row = this.slots.filter((o) => o.y === s.y).map((o) => o.x);
        let next: number | undefined;

        switch (e.key)
        {
            case "ArrowLeft": next = to(s.x - 1, s.y); break;
            case "ArrowRight": next = to(s.x + 1, s.y); break;
            case "ArrowUp": next = to(s.x, s.y - 1); break;
            case "ArrowDown": next = to(s.x, s.y + 1); break;
            case "Home": next = e.ctrlKey ? 0 : to(Math.min(...row), s.y); break;
            case "End": next = e.ctrlKey ? this.slots.length - 1 : to(Math.max(...row), s.y); break;
            case "Enter": case " ":
                e.preventDefault();
                this.select();
                return;
            default: return;
        }

        e.preventDefault();

        if (next !== undefined && next !== this.focused)
        {
            this.focused = next;
            this.showFocus();
        }
    }

    /** M9. The ring, the read-out and the card for the focused cell. */
    private showFocus(): void
    {
        const s = this.slots[this.focused];

        if (!s) { return; }

        this.liveEl.textContent = `${this.place(s.cell)}: ${this.valueText(s.cell.value)}`;
        this.placeRing();

        const anchor = this.rectOf(this.focused);

        if (anchor) { this.card.show(anchor, this.cardFor(s.cell)); }
    }

    private placeRing(): void
    {
        const box = this.boxOf(this.focused);

        this.ring.hidden = box === null || document.activeElement !== this.area;

        if (box)
        {
            this.ring.style.left = `${box.x}px`;
            this.ring.style.top = `${box.y}px`;
            this.ring.style.width = `${box.width}px`;
            this.ring.style.height = `${box.height}px`;

            // A calendar that scrolls sideways keeps the focused cell in view.
            const view = this.area;

            if (box.x < view.scrollLeft) { view.scrollLeft = box.x - GAP; }
            else if (box.x + box.width > view.scrollLeft + view.clientWidth)
            {
                view.scrollLeft = box.x + box.width - view.clientWidth + GAP;
            }
        }
    }

    /** A drawn cell's box inside the canvas, or null before Chart.js has laid it out. */
    private boxOf(index: number): { x: number; y: number; width: number; height: number } | null
    {
        const element = this.chart?.getDatasetMeta(0).data[index];

        return element && element.width > 0 ? { x: element.x, y: element.y, width: element.width,
            height: element.height } : null;
    }

    private rectOf(index: number): { x: number; y: number; width: number; height: number } | null
    {
        const box = this.boxOf(index);
        const canvas = this.canvasWrap.getBoundingClientRect();

        return box ? { ...box, x: canvas.left + box.x, y: canvas.top + box.y } : null;
    }

    private hover(index: number | undefined): void
    {
        const anchor = index === undefined ? null : this.rectOf(index);

        if (index === undefined || !anchor) { this.card.hide(); return; }

        this.card.show(anchor, this.cardFor(this.slots[index].cell));
    }

    private select(): void
    {
        const cell = this.copy(this.slots[this.focused].cell);

        logDebug("select", this.place(cell), cell.value);
        this.opts.onSelect?.(cell);
        for (const handler of this.handlers.get("select")!) { handler(this.copy(cell)); }
    }

    /** M7. The host's card, or the place and the value. */
    private cardFor(cell: HeatmapCell): HoverCardInput
    {
        if (this.opts.describeCell) { return this.opts.describeCell(this.copy(cell)); }

        const content: HoverCardContent = { title: this.valueText(cell.value), subtitle: this.place(cell) };

        return content;
    }

    /** "Tue, 14:00" in the matrix form, and "Tue, Mar 10, 2026" in the calendar form. */
    private place(cell: HeatmapCell): string
    {
        if (this.form === "calendar") { return this.dateFmt.format(this.dayStart(cell)); }

        const row = this.opts.rows!.find((r) => r.id === cell.row)!.label;
        const column = this.opts.columns!.find((c) => c.id === cell.column)!.label;

        return `${row}, ${column}`;
    }

    /** The cell's day as a UTC date, so the formatters show the zone's calendar day. */
    private dayStart(cell: HeatmapCell): number
    {
        return this.clock.dayOf(cell.date!.getTime()) * MS_PER_DAY;
    }

    /** M8. The host's text, or the number in the locale with the unit. */
    private valueText(value: number | null): string
    {
        if (value === null) { return this.labels.noData; }

        return this.text(value);
    }

    private text(value: number): string
    {
        if (this.opts.format) { return this.opts.format(value); }

        return this.opts.unit ? `${this.number.format(value)} ${this.opts.unit}` : this.number.format(value);
    }

    private copy(cell: HeatmapCell): HeatmapCell
    {
        return { ...cell, ...(cell.date ? { date: new Date(cell.date) } : {}) };
    }

    // ── The hidden table (M11) ──────────────────────────────────────────

    private buildTable(): void
    {
        const head = document.createElement("thead");
        const body = document.createElement("tbody");
        const headRow = document.createElement("tr");
        const corner = document.createElement("th");
        const columns = this.form === "matrix" ? this.opts.columns!.map((c) => c.label)
            : this.xLabels.map((_, x) => fill(this.labels.week, {
                date: this.dateFmt.format((this.firstWeekDay + x * 7) * MS_PER_DAY) }));
        const rows = this.form === "matrix" ? this.opts.rows!.map((r) => r.label)
            : Array.from({ length: 7 }, (_, y) => this.weekdayFmt.format((this.firstWeekDay + y) * MS_PER_DAY));

        corner.textContent = this.form === "matrix" ? "" : this.labels.day;
        headRow.append(corner);

        for (const label of columns)
        {
            const th = document.createElement("th");

            th.scope = "col";
            th.textContent = label;
            headRow.append(th);
        }

        head.append(headRow);

        rows.forEach((label, y) =>
        {
            const tr = document.createElement("tr");
            const th = document.createElement("th");

            th.scope = "row";
            th.textContent = label;
            tr.append(th);

            for (let x = 0; x < columns.length; x++)
            {
                const td = document.createElement("td");
                const index = this.slotAt.get(`${x},${y}`);

                td.textContent = index === undefined ? "" : this.valueText(this.slots[index].cell.value);
                tr.append(td);
            }

            body.append(tr);
        });

        const caption = document.createElement("caption");

        caption.textContent = this.opts.label;
        this.tableEl.replaceChildren(caption, head, body);
    }
}

// ============================================================================
// FACTORY
// ============================================================================

function checkAxis(items: unknown, what: "rows" | "columns"): asserts items is HeatmapAxisItem[]
{
    // An empty list is an empty grid, as before the host has data.
    if (!Array.isArray(items))
    {
        throw new Error(`${LOG_PREFIX} createHeatmap: the matrix form needs ${what}, a list of { id, label }.`);
    }

    const seen = new Set<string>();

    items.forEach((item: HeatmapAxisItem, i) =>
    {
        if (typeof item?.id !== "string" || item.id === "" || typeof item.label !== "string")
        {
            throw new Error(`${LOG_PREFIX} createHeatmap: ${what}[${i}] needs an id and a label.`);
        }

        if (seen.has(item.id))
        {
            throw new Error(`${LOG_PREFIX} createHeatmap: two ${what} have the id "${item.id}".`);
        }
        seen.add(item.id);
    });
}

function checkCells(o: HeatmapOptions, cells: unknown, where: string): asserts cells is HeatmapCell[]
{
    if (!Array.isArray(cells)) { throw new Error(`${LOG_PREFIX} ${where}: cells must be a list.`); }

    const calendar = o.form === "calendar";
    const rows = new Set((o.rows ?? []).map((r) => r.id));
    const columns = new Set((o.columns ?? []).map((c) => c.id));
    const clock = calendar ? new DayClock(o.timezone ?? Intl.DateTimeFormat().resolvedOptions().timeZone) : null;
    const seen = new Set<string>();

    cells.forEach((c: HeatmapCell, i) =>
    {
        const at = `${where}: cells[${i}]`;

        if (c?.value !== null && !Number.isFinite(c?.value))
        {
            throw new Error(`${LOG_PREFIX} ${at}.value is ${String(c?.value)}; `
                + "pass a finite number, or null for no data.");
        }

        let key: string;

        if (calendar)
        {
            if (!isDate(c.date) || c.row !== undefined || c.column !== undefined)
            {
                throw new Error(`${LOG_PREFIX} ${at}: a calendar cell has a valid date and no row or column.`);
            }

            key = String(clock!.dayOf(c.date.getTime()));
        }
        else
        {
            if (!rows.has(c.row as string) || !columns.has(c.column as string) || c.date !== undefined)
            {
                throw new Error(`${LOG_PREFIX} ${at}: a matrix cell names one of the rows and one of the columns, `
                    + `and has no date; it names row "${String(c.row)}" and column "${String(c.column)}".`);
            }

            key = `${c.row}\n${c.column}`;
        }

        if (seen.has(key)) { throw new Error(`${LOG_PREFIX} ${at} is a second value for one cell.`); }
        seen.add(key);
    });
}

function checkOptions(o: HeatmapOptions): void
{
    if (typeof o?.label !== "string" || o.label.trim() === "")
    {
        throw new Error(`${LOG_PREFIX} createHeatmap: label is required, such as "Pages by hour".`);
    }

    const oneOf = (value: unknown, list: readonly string[], name: string): void =>
    {
        if (value !== undefined && !list.includes(value as string))
        {
            throw new Error(`${LOG_PREFIX} createHeatmap: ${name} is "${String(value)}"; `
                + `use one of ${list.join(", ")}.`);
        }
    };

    oneOf(o.form, FORMS, "form");
    oneOf(o.scale, SCALES, "scale");
    oneOf(o.tone, TONES, "tone");

    if (o.form !== "calendar")
    {
        checkAxis(o.rows, "rows");
        checkAxis(o.columns, "columns");
    }

    if (o.timezone !== undefined)
    {
        try { new Intl.DateTimeFormat("en-US", { timeZone: o.timezone }); }
        catch { throw new Error(`${LOG_PREFIX} createHeatmap: timezone "${o.timezone}" is not a known IANA zone.`); }
    }

    checkCells(o, o.cells ?? [], "createHeatmap");

    for (const name of ["start", "end"] as const)
    {
        if (o[name] !== undefined && !isDate(o[name]))
        {
            throw new Error(`${LOG_PREFIX} createHeatmap: ${name} is ${String(o[name])}; pass a valid Date.`);
        }
    }

    if (o.start && o.end && o.end.getTime() < o.start.getTime())
    {
        throw new Error(`${LOG_PREFIX} createHeatmap: end is before start.`);
    }

    if (o.weekStart !== undefined && !(Number.isInteger(o.weekStart) && o.weekStart >= 0 && o.weekStart <= 6))
    {
        throw new Error(`${LOG_PREFIX} createHeatmap: weekStart is ${String(o.weekStart)}; use 0 for Sunday to 6.`);
    }

    for (const name of ["min", "max"] as const)
    {
        if (o[name] !== undefined && !Number.isFinite(o[name]))
        {
            throw new Error(`${LOG_PREFIX} createHeatmap: ${name} is ${String(o[name])}; pass a finite number.`);
        }
    }

    if (o.min !== undefined && o.max !== undefined && o.min >= o.max)
    {
        throw new Error(`${LOG_PREFIX} createHeatmap: min ${o.min} is not below max ${o.max}.`);
    }

    if (o.steps !== undefined && !(Array.isArray(o.steps) && o.steps.length > 0
        && o.steps.every((s, i) => Number.isFinite(s) && (i === 0 || s > o.steps![i - 1]))))
    {
        throw new Error(`${LOG_PREFIX} createHeatmap: steps must be finite numbers in ascending order.`);
    }
}

/**
 * Creates a Heatmap in the element with the given id. Chart.js, the
 * chartjs-chart-matrix plugin and HoverCard must be loaded.
 *
 * @param containerId - The id of the element to render into.
 * @param options - The form, the cells, the scale and the callbacks.
 * @returns The heatmap's handle.
 */
export function createHeatmap(containerId: string, options: HeatmapOptions): HeatmapHandle
{
    const container = document.getElementById(containerId);

    if (!container)
    {
        throw new Error(`${LOG_PREFIX} createHeatmap: container "${containerId}" was not found. `
            + "Insert the element before creating the heatmap.");
    }

    // M12. Chart.js draws, the plugin gives it the matrix type, and HoverCard shows the cards.
    const parts = { Chart: window.Chart, "chartjs-chart-matrix": window["chartjs-chart-matrix"],
        createHoverCard: window.createHoverCard };
    const missing = Object.entries(parts).filter(([, f]) => f === undefined).map(([name]) => name);

    if (missing.length > 0)
    {
        throw new Error(`${LOG_PREFIX} createHeatmap: the heatmap needs ${missing.join(", ")}. Load `
            + "/lib/chart.js, then /lib/chartjs-chart-matrix and hovercard.js, before creating it.");
    }

    checkOptions(options);

    const impl = new HeatmapImpl(container, options, parts as unknown as Parts);

    return {
        setCells: (cells) => impl.setCells(cells),
        setFilter: (range) => impl.setFilter(range),
        getFilter: () => impl.getFilter(),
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

window.createHeatmap = createHeatmap;
