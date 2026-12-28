/**
 * SPDX-FileCopyrightText: 2026 Priya Vijai Kalyan <priyavijai.kalyan2007@proton.me>
 * SPDX-License-Identifier: MIT
 */
/*
 * ----------------------------------------------------------------------------
 * COMPONENT: ChartPanel
 * PURPOSE: Theme-aware Chart.js wrapper. Bar, line, area, sparkline kinds.
 *    Reads `window.Chart` (ADR-028 / ADR-130 external-globals pattern);
 *    no Chart.js bundled inside. Re-themes on `data-bs-theme` toggle via
 *    MutationObserver. Includes loading/error/empty states and a screen-
 *    reader fallback table.
 * RELATES: [[EnterpriseTheme]], [[CustomComponents]], [[ADR-130]],
 *    [[CodeEditor (ADR-028 precedent)]], [[HoverCard]]
 * FLOW: [Consumer] -> [createChartPanel()] -> [DOM root + canvas + Chart.js]
 * ----------------------------------------------------------------------------
 */

import type { HoverCardHandle, createHoverCard } from "../hovercard/hovercard";
import type { SliderHandle, createSlider } from "../slider/slider";

// @entrypoint

// ============================================================================
// PUBLIC TYPES
// ============================================================================

export type ChartPanelKind = "bar" | "line" | "area" | "sparkline"
    | "pie" | "donut" | "polar" | "radar"
    | "scatter" | "bubble" | "waterfall" | "combo";

export type ChartPanelState = "ready" | "loading" | "error" | "empty";

export type ChartPanelIntent =
    | "primary" | "success" | "warning" | "danger" | "info" | "neutral";

export interface ChartPanelSeries
{
    id: string;
    label: string;
    /** y-values; one per category */
    data: number[];
    /** Maps to a --theme-* token. If omitted, the wrapper cycles a
     *  stable palette across seriesIndex. A pie, donut or polar chart colors each slice instead, and ignores it. */
    intent?: ChartPanelIntent;
    /** In a combo chart, draws this series as bars or as a line. Default: "bar". Other kinds ignore it. */
    type?: "bar" | "line";
    /** In a combo chart, "y2" puts this series on the second value axis, on the right. Default: "y". */
    axis?: "y" | "y2";
}

/** One item in a scatter or bubble chart, or one sample on a time axis. */
export interface ChartPanelPoint
{
    /** On a time axis, the time in milliseconds since 1970, as Date.getTime() gives. */
    x: number;
    y: number;
    /** The bubble's radius in pixels. Required in a bubble chart, ignored in a scatter chart. */
    r?: number;
}

/**
 * A series of a scatter or bubble chart, items placed by two or three measures, or of a chart with a time axis, samples
 * in time order. Either takes it in place of one value per category.
 */
export interface ChartPanelPointSeries
{
    id: string;
    label: string;
    points: ChartPanelPoint[];
    /** Maps to a --theme-* token. If omitted, the series takes the next color in the palette. */
    intent?: ChartPanelIntent;
}

/**
 * A time: milliseconds since 1970, an ISO 8601 string such as "2026-12-01T10:00:00Z", an SQL timestamp string such as
 * "2026-12-01 10:00:00", or a Date. A string with no zone is read in xAxis.dataTimeZone.
 */
export type ChartPanelTime = number | string | Date;

/** One sample of a series on a time axis. */
export interface ChartPanelTimePoint
{
    x: ChartPanelTime;
    y: number;
}

/** A series on a time axis: samples in time order, in place of one value per category. */
export interface ChartPanelTimeSeries
{
    id: string;
    label: string;
    points: ChartPanelTimePoint[];
    /** Maps to a --theme-* token. If omitted, the series takes the next color in the palette. */
    intent?: ChartPanelIntent;
}

/** What onSelect and the "select" event receive: the bar, point or slice a person chose. */
export interface ChartPanelSelection
{
    seriesId: string;
    seriesLabel: string;
    /** The item's place in its series. */
    index: number;
    /** The item's category, or null in a scatter or bubble chart and on a time axis. */
    category: string | null;
    /**
     * The item's value as given, or null in a scatter or bubble chart. In a waterfall, the change, or the running
     * total for a total. On a time axis, the point's y.
     */
    value: number | null;
    /**
     * The item in a scatter or bubble chart or on a time axis, or null in the other kinds. On a time axis, x is in
     * milliseconds, whatever form the host gave.
     */
    point: ChartPanelPoint | null;
}

/** A span of a time axis, in milliseconds since 1970: what a zoomed chart shows, or the range a person picked. */
export interface ChartPanelRange
{
    from: number;
    to: number;
}

/**
 * The axis a line or band sits on. "y" is the value axis, "y2" a combo chart's second value axis, and "x" the axis
 * of categories, or the x axis of a scatter or bubble chart. As with yAxis and xAxis, a horizontal bar chart keeps
 * these meanings.
 */
export type ChartPanelAxis = "x" | "y" | "y2";

/** A straight line across the chart at one value, such as a threshold, a target or a service level objective. */
export interface ChartPanelLine
{
    id: string;
    /**
     * Where the line sits: a number on a value axis or a scatter or bubble chart's x axis, a category on an axis of
     * categories, or a time on a time axis. A category the chart does not have is not drawn.
     */
    value: number | string | Date;
    /** Text shown at the end of the line. */
    label?: string;
    /** The axis the value is on. Default: "y". */
    axis?: ChartPanelAxis;
    /** The line's colour. Default: "neutral". */
    intent?: ChartPanelIntent;
}

/** A shaded range across the chart, such as the normal range of a value or the categories of an incident. */
export interface ChartPanelBand
{
    id: string;
    /** Where the range starts, as for ChartPanelLine value. */
    from: number | string | Date;
    /** Where the range ends, as for ChartPanelLine value. */
    to: number | string | Date;
    /** Text shown at the top left of the band. */
    label?: string;
    /** The axis the range is on. Default: "y". */
    axis?: ChartPanelAxis;
    /** The band's colour, drawn faint under the data. Default: "neutral". */
    intent?: ChartPanelIntent;
}

/** An event at one category, such as a deploy, an incident or a config change, with a card of its details. */
export interface ChartPanelMarker
{
    id: string;
    /**
     * The category the event is at, or on a time axis its time. A category the chart does not have, or a time outside
     * the data, is not drawn.
     */
    at: string | number | Date;
    /** The event's name, shown at the top of its line, as the title of its card, and in the read-out. */
    label: string;
    /** More about the event, shown in its card and in the screen-reader table. */
    description?: string;
    /** The line's colour. Default: "primary". */
    intent?: ChartPanelIntent;
}

export interface ChartPanelYAxis
{
    min?: number;
    max?: number;
    integer?: boolean;
    label?: string;
    format?: (v: number) => string;
    grid?: boolean;
}

export interface ChartPanelXAxis
{
    label?: string;
    grid?: boolean;
    rotate?: 0 | 45 | 90;
    /**
     * "time" places each point at its time, on a line, area, sparkline or bar chart whose series are
     * ChartPanelTimeSeries. Default: "category". Other kinds ignore it.
     */
    type?: "category" | "time";
    /**
     * On a time axis, the zone of the ticks, the tooltip, the read-out and the table: "local", the viewer's zone,
     * "UTC", or an IANA zone such as "Asia/Kolkata". Default: "local". Needs Luxon.
     */
    timeZone?: string;
    /** On a time axis, the zone a time string with no zone is read in, as for timeZone. Default: "UTC". Needs Luxon. */
    dataTimeZone?: string;
    /** On a time axis, breaks a line where two points are more than this many milliseconds apart. */
    maxGap?: number;
    /** On a time axis, writes a time for the tooltip, the read-out and the table. Default: a medium date and time. */
    format?: (time: number) => string;
}

export interface ChartPanelOptions
{
    container: HTMLElement;
    /**
     * Chart type. Required. "bar", "line", "area" and "sparkline" draw values across categories. "pie", "donut" and
     * "polar" draw each category as a slice. "radar" draws each category as a spoke. "scatter" and "bubble" place
     * points by two or three measures. "waterfall" draws a total and the changes that make it. "combo" draws bars and
     * lines together.
     */
    kind: ChartPanelKind;

    /** The x-axis labels, one per data point. Required. A scatter or bubble chart ignores them: pass []. */
    categories: string[];
    /**
     * The data series: each has an id, a label, one number per category, and an optional colour intent. A scatter
     * or bubble chart takes points in place of numbers. A waterfall takes one series.
     */
    series: Array<ChartPanelSeries | ChartPanelPointSeries | ChartPanelTimeSeries>;

    /** The y-axis: min, max, whole numbers only, a label, and grid lines. */
    yAxis?: ChartPanelYAxis;
    /** The x-axis: a label, grid lines, and label rotation (0, 45 or 90). */
    xAxis?: ChartPanelXAxis;

    /** Shows the legend. Default: shown when there is more than one series. */
    showLegend?: boolean;
    /** Prints each value on its bar or point, in a bar, line, area, scatter, bubble, waterfall or combo chart. */
    showValueLabels?: boolean;

    /**
     * Stacks the series of a bar or area chart. "stacked" adds them up. "percent" shows each as its share of the
     * category's total, and needs values of 0 or more. Other kinds ignore it.
     */
    stack?: "stacked" | "percent";
    /** Draws a bar chart's bars across, from the left. The yAxis options then describe the axis along the bottom. */
    horizontal?: boolean;
    /** The second value axis of a combo chart, on the right, for the series with axis "y2". */
    y2Axis?: ChartPanelYAxis;
    /** Text in the hole of a donut chart, such as the total. Other kinds ignore it. */
    centerLabel?: string;
    /**
     * The categories of a waterfall chart that show a running total, such as "Start" and "End". Each one's value
     * must be 0: the chart works out the total. Other kinds ignore it. Set when the chart is made: setData does not
     * change it. To change the totals, destroy the chart and make a new one.
     */
    totals?: string[];
    /**
     * Lines across the chart at a value, such as a threshold or a target, each with an optional label. Bar, line,
     * area, sparkline, scatter, bubble, waterfall and combo charts draw them. Needs the chartjs-plugin-annotation
     * script, loaded after Chart.js.
     */
    lines?: ChartPanelLine[];
    /**
     * Shaded ranges across the chart, such as a normal range, each with an optional label. The same kinds draw them
     * as draw lines, and they need the same script.
     */
    bands?: ChartPanelBand[];
    /**
     * Events at categories, such as deploys and incidents, each a solid line with its label and a card of its
     * details. Bar, line, area, sparkline, waterfall and combo charts draw them. They need the
     * chartjs-plugin-annotation script, as lines and bands do, and the HoverCard component.
     */
    markers?: ChartPanelMarker[];

    /**
     * Called when a person chooses a bar, point or slice, by a click, or by Enter or Space after the arrow keys.
     * With it, the chart takes the keyboard focus. The "select" event hears the same choice after it.
     */
    onSelect?: (selection: ChartPanelSelection) => void;
    /**
     * Called when a person chooses a marker, by a click on its line or label, or by Enter or Space after the arrow
     * keys. With it, the chart takes the keyboard focus. The "marker" event hears the same choice after it.
     */
    onMarker?: (marker: ChartPanelMarker) => void;
    /**
     * Lets a person choose a bar, point or slice for the "select" event, and a marker for the "marker" event, when
     * there is no onSelect or onMarker, as an agent's chart does. Default: false.
     */
    selectable?: boolean;
    /**
     * Lets a person zoom and pan a line, area or bar chart with a time axis. A drag pans, and Shift with a drag picks
     * a range, which the chart zooms to and sends as the "range" event. Buttons under the chart, and the +, - and 0
     * keys, zoom in, zoom out and show all times, and a button picks the times shown. An expanded chart also zooms
     * with Ctrl and the wheel, or a pinch. Needs the chartjs-plugin-zoom script, loaded after Chart.js. Default: false.
     * Other kinds ignore it.
     */
    zoomable?: boolean;
    /**
     * Called when a person picks a range, with Shift and a drag once the chart has zoomed to it, or with the button
     * that picks the times shown, so a dashboard can filter its other panels. The "range" event hears it after.
     */
    onRange?: (range: ChartPanelRange) => void;
    /**
     * Links the chart to every other chart on the page with the same name. Linked charts with a time axis share a
     * crosshair: the time under the pointer, or of the item the arrow keys are on, shows on each of them with the
     * nearest point of each series. Linked zoomable charts also share the span they show. Other charts ignore it.
     */
    linkGroup?: string;
    /** Line smoothing for line and area charts: "none" or "monotone". Default: "monotone". */
    smoothing?: "none" | "monotone";

    /** "ready", "loading", "error" (with errorText) or "empty" (with emptyText). Default: "ready". */
    state?: ChartPanelState;
    /** Message shown in the error state. */
    errorText?: string;
    /** Message shown in the empty state. Default: "No data". */
    emptyText?: string;

    /** REQUIRED. Chart is not decorative. */
    ariaLabel: string;
    /** Default true. Renders a visually-hidden <table> for SR users. */
    fallbackTable?: boolean;

    /**
     * CSS height of the chart, such as "240px" or "30vh". Default: 100% of
     * its container, at least 80px. Give one where the container has no
     * definite height, such as an A2UI surface.
     */
    height?: string;

    /**
     * Shows a button that opens the chart to fill the window, and closes it again. Escape closes it too.
     * Default: true. A sparkline never shows it (TOUCH_EXPERIENCE.md section 6.5).
     */
    expandable?: boolean;

    /** Extra CSS classes on the root element. */
    cssClass?: string;
    /** The root element's id. */
    id?: string;
}

export interface ChartPanelHandle
{
    setData(categories: string[], series: Array<ChartPanelSeries | ChartPanelPointSeries | ChartPanelTimeSeries>): void;
    /**
     * The slots: "series", drawn over the current categories, and "lines", "bands" and "markers", which replace
     * them in place. The agent surface sets the same slots.
     */
    setData(slot: string, value: unknown): void;
    setState(state: ChartPanelState, errorText?: string): void;
    /** The surface contract (additive): nothing to restore, so a record does nothing. */
    setState(state: Record<string, unknown>): void;
    /**
     * Subscribes to "select", the bar, point or slice a person chose, to "marker", the marker a person chose, or to
     * "range", the range a person picked on a zoomable chart. Returns the unsubscribe. A person can choose a bar only
     * with onSelect or selectable, and a marker only with onMarker or selectable.
     */
    on(channel: string, handler: (payload: unknown) => void): () => void;
    /** Nothing to restore: returns {}. */
    getState(): Record<string, unknown>;
    resize(): void;
    exportPNG(): Promise<Blob>;
    getRootElement(): HTMLElement | null;
    /** Opens the chart to fill the window. */
    expand(): void;
    /** Puts an expanded chart back in its place. */
    collapse(): void;
    /** True while the chart fills the window. */
    isExpanded(): boolean;
    /** The times a zoomable chart shows, or null on a chart that does not zoom or is not drawn. */
    getRange(): ChartPanelRange | null;
    /** Zooms a zoomable chart to show from and to, kept within its data. Sends no event. */
    setRange(from: ChartPanelTime, to: ChartPanelTime): void;
    /** Zooms a zoomable chart out to all its times. Sends no event. */
    resetZoom(): void;
    destroy(): void;
}

// ============================================================================
// MINIMAL CHART.JS SHAPE (we only call a tiny surface)
// ============================================================================

/** A drawn bar, point or slice. */
interface ChartElementLike
{
    x: number;
    y: number;
    tooltipPosition(useFinalPosition: boolean): { x: number; y: number };
}

interface ActiveElement
{
    datasetIndex: number;
    index: number;
}

interface ChartLike
{
    update: (mode?: string) => void;
    resize: () => void;
    destroy: () => void;
    canvas: HTMLCanvasElement;
    getDatasetMeta(index: number): { data: ChartElementLike[] };
    /** The data as Chart.js holds it: on a downsampled time axis, the drawn points only, each with its `i`. */
    data: { datasets: Array<{ data: unknown[] }> };
    setActiveElements(active: ActiveElement[]): void;
    isDatasetVisible(index: number): boolean;
    render(): void;
    tooltip?: { setActiveElements(active: ActiveElement[], at: { x: number; y: number }): void };
    /** The drawn scales, each with the span it shows. */
    scales?: Record<string, { min: number; max: number }>;
    /** chartjs-plugin-zoom adds these to a chart. */
    zoomScale?(id: string, range: { min: number; max: number }, mode: string): void;
    resetZoom?(mode: string): void;
    getInitialScaleBounds?(): Record<string, { min?: number; max?: number }>;
    /** True during a pan or a brush, and until the click that ends it, which the plugin swallows. */
    isZoomingOrPanning?(): boolean;
}

/** A drawn annotation, as chartjs-plugin-annotation hands it to a hook: its two ends, and the id it was given. */
interface AnnotationElementLike
{
    x: number;
    y: number;
    x2: number;
    y2: number;
    options: { id: string };
}

/** The part of the chartjs-plugin-annotation global ChartPanel calls. */
interface AnnotationPluginLike
{
    getAnnotations(chart: ChartLike): AnnotationElementLike[];
}

/** What the inline plugins read from the chart. */
interface PluginChart
{
    data: { datasets: Array<{ data: unknown[] }> };
    ctx: CanvasRenderingContext2D;
    chartArea: { left: number; right: number; top: number; bottom: number };
    getDatasetMeta(index: number): { data: ChartElementLike[] };
    isDatasetVisible(index: number): boolean;
}

interface ChartCtor
{
    new (canvas: HTMLCanvasElement, config: unknown): ChartLike;
}

// ============================================================================
// CONSTANTS
// ============================================================================

const LOG_PREFIX = "[ChartPanel]";
const RESIZE_DEBOUNCE_MS = 100;
const EXPAND_LABEL = "Expand the chart";
const COLLAPSE_LABEL = "Close the expanded chart";

/**
 * Above this many values (series times points), the chart draws without animating. With the CPU slowed 4 times,
 * the first animation of 5000 values blocked input for 500 to 660 ms on a line, area or sparkline. At 2000 it
 * blocked none (the benchmark on #347).
 */
const ANIMATE_MAX_VALUES = 2000;

/**
 * Above this many points, a line has no dots and no curve. With the CPU slowed 4 times, the dots and the curve
 * doubled the time to redraw 10,000 points, from 116 to 216 ms. At 2000 points they cost nothing measurable. At that
 * density on a chart of usual width, the dots merge into the line anyway.
 */
const DOTS_MAX_POINTS = 2000;

/**
 * Above this many values, the hidden table holds a summary of each series in place of every value. With the CPU
 * slowed 4 times, a full table of 10,000 values made the first frame 1.2 seconds slower, and a table of 1000 values
 * about 50 ms slower (the benchmark on #347).
 */
const TABLE_MAX_VALUES = 1000;

/**
 * The colour order for series with no intent, and for slices. Info is not in it: the theme has no info colour of its
 * own, so info draws in primary, and the first two series looked the same.
 */
const PALETTE_INTENTS: ChartPanelIntent[] =
    ["primary", "success", "warning", "danger", "neutral"];

/** Hard-coded fallbacks used when CSS vars are unavailable (jsdom, very
 *  early in page load, etc.). Mirrors the light defaults from
 *  src/scss/_dark-mode.scss. */
const FALLBACK_INTENT_HEX: Record<ChartPanelIntent, string> =
{
    primary: "#2563eb",
    success: "#15803d",
    warning: "#eab308",
    danger:  "#dc2626",
    info:    "#0284c7",
    neutral: "#6b7280",
};

const INTENT_TO_VAR: Record<ChartPanelIntent, string> =
{
    primary: "--theme-primary",
    success: "--theme-success",
    warning: "--theme-warning",
    danger:  "--theme-danger",
    info:    "--theme-primary", // No --theme-info; primary is closest
    neutral: "--theme-text-muted",
};

let instanceCounter = 0;

/** The charts in each link group on the page, by the group's name. */
const LINK_GROUPS = new Map<string, Set<ChartPanel>>();

/** True while a chart hands its span to its group, so the others do not hand it back. */
let relaying = false;

// ============================================================================
// LOGGING
// ============================================================================

const _lu = (typeof window.createLogUtility === "function")
    ? window.createLogUtility().getLogger("ChartPanel")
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

function logInfo(...a: unknown[]): void
{
    _lu ? _lu.info(...a)
        : console.log(new Date().toISOString(), "[INFO]", LOG_PREFIX, ...a);
}

function logDebug(...a: unknown[]): void
{
    _lu ? _lu.debug(...a)
        : _dbg() && console.debug(new Date().toISOString(), "[DEBUG]", LOG_PREFIX, ...a);
}

function logError(...a: unknown[]): void
{
    _lu ? _lu.error(...a)
        : console.error(new Date().toISOString(), "[ERROR]", LOG_PREFIX, ...a);
}

/** True when the page asks for trace output. Read on every call. LOG-6. */
function _trc(): boolean { return !!window.__ebt_trace_logging; }

/** Emits a trace log. High-frequency handlers only. */
function logTrace(...a: unknown[]): void
{
    _lu ? _lu.trace(...a)
        : _trc() && console.debug(new Date().toISOString(), "[TRACE]", LOG_PREFIX, ...a);
}

// LOG-4a DECLARES THE SHIM PREAMBLE IN EVERY COMPONENT, whether it calls
// every level or not, so a developer adding a log line never has to wire
// one up. `noUnusedLocals` is on (UNUSED-1), and this reference is what
// says that uniformity is deliberate rather than an oversight. Deleting a
// shim to silence the compiler is the wrong repair: `dynamicVerboseShims`
// holds the logDebug and logTrace population as a floor, and the preamble
// is the contract FRONTEND_LOGGING.md section 1.1 states.
void [logInfo, logError, logDebug, logTrace];

// ============================================================================
// DOM HELPERS
// ============================================================================

function createElement(
    tag: string, classes: string[], text?: string
): HTMLElement
{
    const el = document.createElement(tag);
    if (classes.length > 0)
    {
        el.classList.add(...classes);
    }
    if (text !== undefined)
    {
        el.textContent = text;
    }
    return el;
}

function setAttr(el: Element, name: string, value: string): void
{
    el.setAttribute(name, value);
}

// ============================================================================
// THEME RESOLUTION
// ============================================================================

function getChartCtor(): ChartCtor | null
{
    const v = window["Chart"];
    if (typeof v === "function")
    {
        return v as ChartCtor;
    }
    return null;
}

function resolveCssVar(name: string, fallback: string): string
{
    try
    {
        const v = getComputedStyle(document.documentElement)
            .getPropertyValue(name).trim();
        return v.length > 0 ? v : fallback;
    }
    catch
    {
        return fallback;
    }
}

function resolveIntentColour(intent: ChartPanelIntent): string
{
    return resolveCssVar(INTENT_TO_VAR[intent], FALLBACK_INTENT_HEX[intent]);
}

interface ThemeColours
{
    text: string;
    textMuted: string;
    border: string;
    grid: string;
    surfaceRaised: string;
}

/** True when the user asked the system for reduced motion. */
function prefersReducedMotion(): boolean
{
    return window.matchMedia("(prefers-reduced-motion: reduce)").matches;
}

function readThemeColours(): ThemeColours
{
    return {
        text:           resolveCssVar("--theme-text-primary",   "#0f172a"),
        textMuted:      resolveCssVar("--theme-text-muted",     "#6b7280"),
        border:         resolveCssVar("--theme-border-color",   "#cbd5e1"),
        grid:           resolveCssVar("--theme-border-subtle",  "#e2e8f0"),
        surfaceRaised:  resolveCssVar("--theme-surface-raised-bg", "#ffffff"),
    };
}

// ============================================================================
// CONFIG BUILDERS (broken up for readability + 30-line rule)
// ============================================================================

type AnySeries = ChartPanelSeries | ChartPanelPointSeries;

/** The options without the series: what the checks and the time helpers read, before the times are read in. */
type GivenOptions = Omit<ChartPanelOptions, "series">;

/** The options as ChartPanel holds them: on a time axis, each point's time read into milliseconds (Z2). */
type HeldOptions = GivenOptions & { series: AnySeries[] };

/** The kinds that draw each category as a slice, colored one by one. */
const SLICE_KINDS: ReadonlySet<ChartPanelKind> = new Set<ChartPanelKind>(["pie", "donut", "polar"]);

/** The kinds that place points by measures, from series with points in place of data. */
const POINT_KINDS: ReadonlySet<ChartPanelKind> = new Set<ChartPanelKind>(["scatter", "bubble"]);

/** The kinds whose values showValueLabels prints. */
const VALUE_LABEL_KINDS: ReadonlySet<ChartPanelKind> = new Set<ChartPanelKind>(
    ["bar", "line", "area", "scatter", "bubble", "waterfall", "combo"]);

/** The Chart.js chart type that draws each kind. */
const CHART_TYPE: Record<ChartPanelKind, string> =
{
    bar: "bar", line: "line", area: "line", sparkline: "line",
    pie: "pie", donut: "doughnut", polar: "polarArea", radar: "radar",
    scatter: "scatter", bubble: "bubble", waterfall: "bar", combo: "bar",
};

/** The kinds with straight axes, which draw lines and bands. */
const REFERENCE_KINDS: ReadonlySet<ChartPanelKind> = new Set<ChartPanelKind>(
    ["bar", "line", "area", "sparkline", "scatter", "bubble", "waterfall", "combo"]);

/** The forms a time takes, as the errors name them (Z1). */
const TIME_FORMS = "milliseconds since 1970, an ISO 8601 or SQL timestamp string, or a Date";

/** The kinds that take a time axis (T2). */
const TIME_KINDS: ReadonlySet<ChartPanelKind> = new Set<ChartPanelKind>(["line", "area", "sparkline", "bar"]);

/** The kinds that zoom and pan a time axis. A sparkline is too small to (V2). */
const ZOOM_KINDS: ReadonlySet<ChartPanelKind> = new Set<ChartPanelKind>(["line", "area", "bar"]);

/** How much a zoom button or key changes the span in view. */
const ZOOM_FACTOR = 2;

/** How many steps the range slider has over all the times, for a key or a press on its track. */
const SLIDER_STEPS = 100;

/** A part a chart needs that the page has not loaded. */
type MissingPart = "adapter" | "plugin" | "hovercard" | "zoom" | "slider";

/** The kinds with an axis of categories, which draw markers. */
const MARKER_KINDS: ReadonlySet<ChartPanelKind> = new Set<ChartPanelKind>(
    ["bar", "line", "area", "sparkline", "waterfall", "combo"]);

/** How far, in pixels, a pointer can be from a marker's line and still be on it. The line is 2 pixels wide. */
const MARKER_HIT_TOLERANCE = 8;

/** The three looks of a waterfall bar. */
const WATERFALL_INTENTS: Record<"up" | "down" | "total", ChartPanelIntent> =
    { up: "success", down: "danger", total: "neutral" };

function isPointSeries(s: AnySeries): s is ChartPanelPointSeries
{
    return Array.isArray((s as ChartPanelPointSeries).points);
}

/** The number of values or points in a series. */
function seriesLength(s: AnySeries): number
{
    return isPointSeries(s) ? s.points.length : s.data.length;
}

/** True when a person can zoom and pan the chart: a zoomable line, area or bar chart with a time axis (V2). */
function zooms(opts: GivenOptions): boolean
{
    return opts.zoomable === true && ZOOM_KINDS.has(opts.kind) && timeAxis(opts);
}

/** True when the chart is in a link group: one with a time axis and a group name. */
function links(opts: GivenOptions): boolean
{
    return timeAxis(opts) && typeof opts.linkGroup === "string" && opts.linkGroup.length > 0;
}

/** True on a kind that takes a time axis, asked for one (T1, T2). */
function timeAxis(opts: GivenOptions): boolean
{
    return TIME_KINDS.has(opts.kind) && opts.xAxis?.type === "time";
}

/** True when the series take points: a scatter or bubble chart, or a time axis. */
function takesPoints(opts: GivenOptions): boolean
{
    return POINT_KINDS.has(opts.kind) || timeAxis(opts);
}

/** A time as the tooltip, the read-out and the table write it, in xAxis.timeZone (T6, Z3). */
function timeText(opts: GivenOptions, time: number): string
{
    return opts.xAxis?.format ? opts.xAxis.format(time) : timeFormatter(opts.xAxis?.timeZone).format(time);
}

/** One formatter for each zone, made once: a table of a thousand times would otherwise make a thousand. */
const TIME_FORMATTERS = new Map<string, Intl.DateTimeFormat>();

/** A medium date and time in the viewer's zone, or in a chosen zone with its name, which says it is not theirs. */
function timeFormatter(zone: string | undefined): Intl.DateTimeFormat
{
    const key = zone ?? "local";
    let made = TIME_FORMATTERS.get(key);
    if (!made)
    {
        made = key === "local" ? new Intl.DateTimeFormat(undefined, { dateStyle: "medium", timeStyle: "medium" })
            : new Intl.DateTimeFormat(undefined, { dateStyle: "medium", timeStyle: "long", timeZone: key });
        TIME_FORMATTERS.set(key, made);
    }
    return made;
}

/** The part of Luxon ChartPanel calls. */
interface LuxonLike
{
    DateTime: {
        fromISO(text: string, opts: { zone: string }): { isValid: boolean; toMillis(): number };
        fromSQL(text: string, opts: { zone: string }): { isValid: boolean; toMillis(): number };
    };
    Info: { isValidIANAZone(zone: string): boolean };
}

/** Luxon, or a literate error naming what needed it (Z4). */
function luxonFor(what: string): LuxonLike
{
    const luxon = window.luxon as LuxonLike | undefined;
    if (!luxon)
    {
        throw new Error(`${LOG_PREFIX} ${what} needs Luxon, which is not loaded. `
            + "Add /lib/luxon and /lib/chartjs-adapter-luxon after Chart.js and before chartpanel.js.");
    }
    return luxon;
}

/**
 * A time in milliseconds, or NaN when it is not one (Z1, Z2). A string with a zone is exact, and one without is read in
 * xAxis.dataTimeZone, UTC by default. `what` names the time for the error when Luxon is missing.
 */
function timeOf(opts: GivenOptions, v: ChartPanelTime, what: string): number
{
    if (typeof v === "number") { return v; }
    if (v instanceof Date) { return v.getTime(); }
    if (typeof v !== "string") { return Number.NaN; }
    const { DateTime } = luxonFor(what);
    const zone = { zone: opts.xAxis?.dataTimeZone ?? "UTC" };
    const iso = DateTime.fromISO(v, zone);
    const read = iso.isValid ? iso : DateTime.fromSQL(v, zone);
    return read.isValid ? read.toMillis() : Number.NaN;
}

/** A point as Chart.js takes it on a time axis, with `i` its place in the host's series (T7). */
interface TimeDatum
{
    x: number;
    y: number;
    i: number;
}

/** The place of the point nearest a time, among points in order of time. */
function nearestIndex(points: TimeDatum[], time: number): number
{
    let lo = 0;
    let hi = points.length - 1;
    while (lo < hi)
    {
        const mid = (lo + hi) >> 1;
        if (points[mid].x < time) { lo = mid + 1; }
        else { hi = mid; }
    }
    return lo > 0 && time - points[lo - 1].x <= points[lo].x - time ? lo - 1 : lo;
}

/** The number of values in all the series together. */
function countValues(series: AnySeries[]): number
{
    let n = 0;
    for (const s of series) { n += seriesLength(s); }
    return n;
}

function pickIntentForIndex(s: AnySeries, idx: number): ChartPanelIntent
{
    return s.intent ?? PALETTE_INTENTS[idx % PALETTE_INTENTS.length];
}

/** A theme colour, written #rgb, #rrggbb or rgb(), at an opacity. */
function withAlpha(colour: string, alpha: number): string
{
    const hex = /^#([0-9a-f]{3}|[0-9a-f]{6})$/i.exec(colour);
    if (hex)
    {
        const h = hex[1].length === 3 ? hex[1].split("").map(c => c + c).join("") : hex[1];
        const n = parseInt(h, 16);
        return `rgba(${(n >> 16) & 255}, ${(n >> 8) & 255}, ${n & 255}, ${alpha})`;
    }
    const rgb = /^rgba?\(\s*([\d.]+)[\s,]+([\d.]+)[\s,]+([\d.]+)/i.exec(colour);
    if (rgb)
    {
        return `rgba(${rgb[1]}, ${rgb[2]}, ${rgb[3]}, ${alpha})`;
    }
    throw new Error(`${LOG_PREFIX} cannot shade the colour "${colour}". `
        + "A theme colour must be #rgb, #rrggbb or rgb().");
}

/** Each value of a percent stack as its share of its category's total, from 0 to 100. */
function percentShares(series: ChartPanelSeries[]): number[][]
{
    const length = Math.max(0, ...series.map(s => s.data.length));
    const totals: number[] = [];
    for (let i = 0; i < length; i += 1)
    {
        totals.push(series.reduce((sum, s) => sum + (Number.isFinite(s.data[i]) ? s.data[i] : 0), 0));
    }
    return series.map(s => s.data.map((v, i) => (totals[i] === 0 ? 0 : (v / totals[i]) * 100)));
}

interface WaterfallStep
{
    /** The bar, from its low end to its high end. */
    bar: [number, number];
    look: "up" | "down" | "total";
    /** The running total after this step. */
    running: number;
}

/** The floating bars of a waterfall: a change starts where the last one ended, and a total starts at 0. */
function waterfallSteps(opts: HeldOptions): WaterfallStep[]
{
    const series = opts.series[0] as ChartPanelSeries;
    const totals = new Set(opts.totals ?? []);
    let running = 0;
    return series.data.map((v, i) =>
    {
        if (totals.has(opts.categories[i]))
        {
            return { bar: [0, running], look: "total", running };
        }
        const start = running;
        running += v;
        return { bar: [start, running], look: v < 0 ? "down" : "up", running };
    });
}

function buildDataset(
    s: AnySeries, idx: number, kind: ChartPanelKind,
    smoothing: "none" | "monotone", data: unknown[], stacked: boolean
): Record<string, unknown>
{
    const intent = pickIntentForIndex(s, idx);
    const colour = resolveIntentColour(intent);
    const isLineLike = kind === "line" || kind === "area"
        || kind === "sparkline";
    const dense = seriesLength(s) > DOTS_MAX_POINTS;
    return {
        label: s.label,
        data,
        backgroundColor: colour,
        borderColor: colour,
        borderWidth: isLineLike ? 2 : 0,
        fill: kind === "area" && (stacked ? (idx === 0 ? "origin" : "-1") : true),
        tension: (smoothing === "monotone" && !dense) ? 0.35 : 0,
        pointRadius: (kind === "sparkline" || dense) ? 0 : 2,
        pointHoverRadius: kind === "sparkline" ? 0 : 4,
    };
}

/** A combo series: bars, or a line drawn over them, on the first or the second value axis. */
function buildComboDataset(
    s: ChartPanelSeries, idx: number, smoothing: "none" | "monotone"
): Record<string, unknown>
{
    const line = s.type === "line";
    const base = buildDataset(s, idx, line ? "line" : "bar", smoothing, s.data, false);
    // A lower order draws later, so the lines sit on the bars.
    return { ...base, type: line ? "line" : "bar", fill: false, yAxisID: s.axis === "y2" ? "y2" : "y",
        order: line ? 1 : 2 };
}

/** A pie, donut or polar series: one slice for each category, each in the next colour of the palette. */
function buildSliceDataset(s: ChartPanelSeries, theme: ThemeColours): Record<string, unknown>
{
    return {
        label: s.label,
        data: s.data,
        backgroundColor: s.data.map((_, i) => resolveIntentColour(PALETTE_INTENTS[i % PALETTE_INTENTS.length])),
        borderColor: theme.surfaceRaised,
        borderWidth: 2,
    };
}

function buildRadarDataset(s: ChartPanelSeries, idx: number): Record<string, unknown>
{
    const colour = resolveIntentColour(pickIntentForIndex(s, idx));
    return {
        label: s.label, data: s.data, fill: true,
        borderColor: colour, backgroundColor: withAlpha(colour, 0.2), borderWidth: 2,
        pointBackgroundColor: colour, pointRadius: 2, pointHoverRadius: 4,
    };
}

function buildPointDataset(s: ChartPanelPointSeries, idx: number, kind: ChartPanelKind): Record<string, unknown>
{
    const colour = resolveIntentColour(pickIntentForIndex(s, idx));
    const bubble = kind === "bubble";
    return {
        label: s.label,
        data: s.points.map(p => (bubble ? { x: p.x, y: p.y, r: p.r } : { x: p.x, y: p.y })),
        borderColor: colour,
        backgroundColor: bubble ? withAlpha(colour, 0.6) : colour,
        borderWidth: bubble ? 1 : 0,
        pointRadius: bubble ? undefined : 3,
    };
}

function buildWaterfallDataset(opts: HeldOptions): Record<string, unknown>
{
    const steps = waterfallSteps(opts);
    const colours = steps.map(st => resolveIntentColour(WATERFALL_INTENTS[st.look]));
    return {
        label: opts.series[0].label,
        data: steps.map(st => st.bar),
        backgroundColor: colours,
        borderColor: colours,
        borderWidth: 0,
    };
}

/**
 * A series on a time axis: its points as `{ x, y, i }`, in order, which Chart.js reads as they are and can downsample
 * (T7). A line breaks where two points are more than xAxis.maxGap apart (T5).
 */
function buildTimeDataset(
    s: ChartPanelPointSeries, idx: number, opts: HeldOptions, smoothing: "none" | "monotone"
): Record<string, unknown>
{
    const data: TimeDatum[] = s.points.map((p, i) => ({ x: p.x, y: p.y, i }));
    const base = buildDataset(s, idx, opts.kind, smoothing, data, false);
    return { ...base, spanGaps: opts.xAxis?.maxGap, fill: opts.kind === "area" };
}

function buildDatasets(opts: HeldOptions, theme: ThemeColours): Record<string, unknown>[]
{
    const kind = opts.kind;
    const smoothing = opts.smoothing ?? "monotone";
    if (timeAxis(opts))
    {
        return (opts.series as ChartPanelPointSeries[]).map((s, i) => buildTimeDataset(s, i, opts, smoothing));
    }
    if (POINT_KINDS.has(kind))
    {
        return (opts.series as ChartPanelPointSeries[]).map((s, i) => buildPointDataset(s, i, kind));
    }
    const series = opts.series as ChartPanelSeries[];
    if (kind === "waterfall") { return [buildWaterfallDataset(opts)]; }
    if (kind === "combo") { return series.map((s, i) => buildComboDataset(s, i, smoothing)); }
    if (kind === "radar") { return series.map((s, i) => buildRadarDataset(s, i)); }
    if (SLICE_KINDS.has(kind)) { return series.map(s => buildSliceDataset(s, theme)); }
    const stack = stackOf(opts);
    const shares = stack === "percent" ? percentShares(series) : null;
    return series.map((s, i) => buildDataset(s, i, kind, smoothing, shares ? shares[i] : s.data, stack !== null));
}

/** The stack a bar or area chart asked for, or null: other kinds ignore the option. */
function stackOf(opts: HeldOptions): "stacked" | "percent" | null
{
    return (opts.kind === "bar" || opts.kind === "area") && opts.stack ? opts.stack : null;
}

function axisTitle(label: string | undefined, theme: ThemeColours): Record<string, unknown>
{
    return { display: label !== undefined && label !== "", text: label ?? "", color: theme.textMuted };
}

/** An axis of values, from a yAxis or y2Axis option. A percent stack runs from 0 to 100 unless it says otherwise. */
function valueScale(
    axis: ChartPanelYAxis | undefined, theme: ThemeColours, percent: boolean
): Record<string, unknown>
{
    const fmt = axis?.format;
    return {
        min: axis?.min ?? (percent ? 0 : undefined),
        max: axis?.max ?? (percent ? 100 : undefined),
        grid: { display: axis?.grid ?? true, color: theme.grid },
        title: axisTitle(axis?.label, theme),
        ticks: {
            color: theme.textMuted,
            stepSize: axis?.integer ? 1 : undefined,
            callback: fmt ? (v: unknown) => fmt(Number(v)) : (percent ? (v: unknown) => `${v}%` : undefined),
        },
    };
}

/** The axis of categories, or the x axis of a scatter or bubble chart, from the xAxis option. */
function categoryScale(axis: ChartPanelXAxis | undefined, theme: ThemeColours): Record<string, unknown>
{
    return {
        grid: { display: axis?.grid ?? false, color: theme.grid },
        title: axisTitle(axis?.label, theme),
        ticks: { color: theme.textMuted, maxRotation: axis?.rotate ?? 0, minRotation: axis?.rotate ?? 0 },
    };
}

/** The one round axis of a radar or polar chart. */
function radialScale(axis: ChartPanelYAxis | undefined, theme: ThemeColours): Record<string, unknown>
{
    const fmt = axis?.format;
    return {
        min: axis?.min,
        max: axis?.max,
        grid: { display: axis?.grid ?? true, color: theme.grid },
        angleLines: { color: theme.grid },
        pointLabels: { color: theme.text },
        ticks: {
            color: theme.textMuted,
            backdropColor: "transparent",
            stepSize: axis?.integer ? 1 : undefined,
            callback: fmt ? (v: unknown) => fmt(Number(v)) : undefined,
        },
    };
}

/**
 * A time axis: Chart.js chooses the unit through the date adapter (T6). Bars sit inside its ends. Chart.js pads the
 * ends by half the spacing of the ticks it makes, so bars take their ticks from the data, and the padding is half the
 * spacing of the bars.
 */
function timeScale(opts: HeldOptions, theme: ThemeColours): Record<string, unknown>
{
    const base = categoryScale(opts.xAxis, theme);
    // The Luxon adapter places and writes the ticks in this zone (Z3). The viewer's zone needs no option.
    const zone = opts.xAxis?.timeZone;
    const shown = { ...base, type: "time", ...(zone && zone !== "local" ? { adapters: { date: { zone } } } : {}) };
    if (opts.kind !== "bar") { return shown; }
    return { ...shown, offset: true, ticks: { ...(base.ticks as object), source: "data" },
        time: { minUnit: barUnit(opts) } };
}

/** Chart.js's time units, smallest first, with their length in milliseconds. */
const TIME_UNITS: Array<[string, number]> = [["millisecond", 1], ["second", 1000], ["minute", 60_000],
    ["hour", 3_600_000], ["day", 86_400_000], ["week", 604_800_000], ["month", 2_628_000_000],
    ["quarter", 7_884_000_000], ["year", 31_536_000_000]];

/**
 * The unit a bar's label is written in: the largest no longer than the smallest gap between two bars. Ticks taken from
 * the data are written in the unit Chart.js would choose for ticks it makes, which on a wide chart is the hour, so
 * bars a day apart would each read "5 AM".
 */
function barUnit(opts: HeldOptions): string
{
    const gap = smallestGap(opts);
    // One bar, or bars all at one time, has no gap. Every unit reads it, and the smallest is the honest one.
    const fits = gap === null ? [] : TIME_UNITS.filter(([, ms]) => ms <= gap);
    return fits.length === 0 ? "millisecond" : fits[fits.length - 1][0];
}

/** The smallest time between two points of a series on a time axis, or null when no two points are apart. */
function smallestGap(opts: HeldOptions): number | null
{
    let gap = Infinity;
    for (const s of opts.series as ChartPanelPointSeries[])
    {
        for (let k = 1; k < s.points.length; k++)
        {
            const g = s.points[k].x - s.points[k - 1].x;
            if (g > 0 && g < gap) { gap = g; }
        }
    }
    return gap === Infinity ? null : gap;
}

function buildScales(
    opts: HeldOptions, theme: ThemeColours
): Record<string, Record<string, unknown>>
{
    const kind = opts.kind;
    if (timeAxis(opts))
    {
        const hidden = kind === "sparkline" ? { display: false } : {};
        return { x: { ...timeScale(opts, theme), ...hidden },
            y: { ...valueScale(opts.yAxis, theme, false), ...hidden } };
    }
    if (kind === "pie" || kind === "donut") { return {}; }
    if (kind === "radar" || kind === "polar") { return { r: radialScale(opts.yAxis, theme) }; }
    if (kind === "sparkline")
    {
        return { x: { ...categoryScale(opts.xAxis, theme), display: false },
            y: { ...valueScale(opts.yAxis, theme, false), display: false } };
    }
    if (POINT_KINDS.has(kind))
    {
        return { x: { ...categoryScale(opts.xAxis, theme), type: "linear", position: "bottom" },
            y: valueScale(opts.yAxis, theme, false) };
    }
    const stack = stackOf(opts);
    const category = { ...categoryScale(opts.xAxis, theme), stacked: stack !== null && kind === "bar" };
    const value = { ...valueScale(opts.yAxis, theme, stack === "percent"), stacked: stack !== null };
    if (kind === "bar" && opts.horizontal) { return { x: value, y: category }; }
    if (kind !== "combo") { return { x: category, y: value }; }
    return {
        x: category,
        y: value,
        y2: { ...valueScale(opts.y2Axis, theme, false), position: "right",
            grid: { display: opts.y2Axis?.grid ?? true, color: theme.grid, drawOnChartArea: false } },
    };
}

// ============================================================================
// LINES AND BANDS
// ============================================================================

/** The Chart.js scale an axis is drawn as. A horizontal bar chart lays its values along x, its categories along y. */
function scaleIdOf(opts: HeldOptions, axis: ChartPanelAxis): string
{
    if (axis === "y2") { return "y2"; }
    const across = opts.kind === "bar" && opts.horizontal === true;
    if (axis === "y") { return across ? "x" : "y"; }
    return across ? "y" : "x";
}

/** True when a position is on the chart: a number or a time always is, and a category only when the chart has it. */
function onChart(opts: HeldOptions, axis: ChartPanelAxis, value: number | string | Date): boolean
{
    if (axis === "x" && timeAxis(opts)) { return true; }
    return typeof value === "number" || (typeof value === "string" && opts.categories.includes(value));
}

/** True when the chart is asked for any line, band or marker, on a kind that draws it, drawn or not. */
function wantsReferences(opts: HeldOptions): boolean
{
    const lines = REFERENCE_KINDS.has(opts.kind) && ((opts.lines?.length ?? 0) + (opts.bands?.length ?? 0)) > 0;
    return lines || wantsMarkers(opts);
}

/** True when the chart is asked for any marker, on a kind that draws them, drawn or not. */
function wantsMarkers(opts: HeldOptions): boolean
{
    return MARKER_KINDS.has(opts.kind) && (opts.markers?.length ?? 0) > 0;
}

/** The markers the chart draws, in the order of their categories: none at a category the chart does not have. */
function drawnMarkers(opts: HeldOptions): ChartPanelMarker[]
{
    if (!MARKER_KINDS.has(opts.kind)) { return []; }
    const range = timeRange(opts);
    const shown = (m: ChartPanelMarker): boolean => (timeAxis(opts)
        ? range !== null && placeOf(opts, m) >= range[0] && placeOf(opts, m) <= range[1]
        : placeOf(opts, m) >= 0);
    return (opts.markers ?? []).filter(shown).sort((a, b) => placeOf(opts, a) - placeOf(opts, b));
}

/** Where a marker sits along the axis: its category's place, or on a time axis its time (T9). */
function placeOf(opts: GivenOptions, m: ChartPanelMarker): number
{
    if (timeAxis(opts)) { return timeOf(opts, m.at, `markers "${m.id}"`); }
    return typeof m.at === "string" ? opts.categories.indexOf(m.at) : -1;
}

/** A marker's `at` as the card, the read-out and the table write it. */
function atText(opts: HeldOptions, m: ChartPanelMarker): string
{
    return timeAxis(opts) ? timeText(opts, placeOf(opts, m)) : String(m.at);
}

/** The first and the last time of the data on a time axis, or null with no points or no time axis. */
function timeRange(opts: HeldOptions): [number, number] | null
{
    if (!timeAxis(opts)) { return null; }
    const xs = (opts.series as ChartPanelPointSeries[]).filter(s => s.points.length > 0)
        .flatMap(s => [s.points[0].x, s.points[s.points.length - 1].x]);
    return xs.length === 0 ? null : [Math.min(...xs), Math.max(...xs)];
}

/** The lines the chart draws: none on a kind with no straight axis, and none at a category it does not have. */
function drawnLines(opts: HeldOptions): ChartPanelLine[]
{
    if (!REFERENCE_KINDS.has(opts.kind)) { return []; }
    return (opts.lines ?? []).filter(l => onChart(opts, l.axis ?? "y", l.value));
}

/** The bands the chart draws, by the same rule as the lines, at both ends. */
function drawnBands(opts: HeldOptions): ChartPanelBand[]
{
    if (!REFERENCE_KINDS.has(opts.kind)) { return []; }
    return (opts.bands ?? []).filter(b => onChart(opts, b.axis ?? "y", b.from) && onChart(opts, b.axis ?? "y", b.to));
}

/**
 * The plugin's options: the annotations, and the point mode, so every line, band and marker under the pointer hears
 * it. The plugin's default mode hands each move to the nearest one only, so a band could take a marker's hover.
 */
function annotationOptions(opts: HeldOptions, theme: ThemeColours, hooks?: MarkerHooks): Record<string, unknown>
{
    return { interaction: { mode: "point", intersect: true }, annotations: buildAnnotations(opts, theme, hooks) };
}

/**
 * The plugin's annotations for the lines, bands and markers. A category becomes its index, so the plugin never adds
 * a name to the axis. A band over categories reaches the outer edges of its first and last, so it covers their bars
 * whole. A marker is a solid line across the axis of categories, with hooks for its card and its click.
 */
function buildAnnotations(
    opts: HeldOptions, theme: ThemeColours, hooks?: MarkerHooks
): Record<string, Record<string, unknown>>
{
    // A time on the time axis becomes milliseconds, and a category its index.
    const at = (v: number | string | Date, axis: ChartPanelAxis): number => (axis === "x" && timeAxis(opts)
        ? timeOf(opts, v, "a line or band") : typeof v === "number" ? v : opts.categories.indexOf(v as string));
    const out: Record<string, Record<string, unknown>> = {};
    for (const b of drawnBands(opts))
    {
        const axis = b.axis ?? "y";
        const id = scaleIdOf(opts, axis);
        const along = id === "x" ? "x" : "y";
        const span = [at(b.from, axis), at(b.to, axis)].sort((p, q) => p - q);
        const edge = typeof b.from === "string" && !(axis === "x" && timeAxis(opts)) ? 0.5 : 0;
        out[`band-${b.id}`] = {
            type: "box",
            drawTime: "beforeDatasetsDraw",
            [`${along}ScaleID`]: id,
            [`${along}Min`]: span[0] - edge,
            [`${along}Max`]: span[1] + edge,
            backgroundColor: withAlpha(resolveIntentColour(b.intent ?? "neutral"), 0.12),
            borderWidth: 0,
            label: { display: !!b.label, content: b.label ?? "", position: { x: "start", y: "start" },
                color: theme.textMuted, font: { size: 11 } },
        };
    }
    for (const l of drawnLines(opts))
    {
        const colour = resolveIntentColour(l.intent ?? "neutral");
        out[`line-${l.id}`] = {
            type: "line",
            drawTime: "afterDatasetsDraw",
            scaleID: scaleIdOf(opts, l.axis ?? "y"),
            value: at(l.value, l.axis ?? "y"),
            borderColor: colour,
            borderWidth: 2,
            borderDash: [6, 4],
            label: { display: !!l.label, content: l.label ?? "", position: "end", backgroundColor: theme.surfaceRaised,
                borderColor: colour, borderWidth: 1, color: theme.text, font: { size: 11 } },
        };
    }
    for (const m of drawnMarkers(opts))
    {
        const colour = resolveIntentColour(m.intent ?? "primary");
        out[`marker-${m.id}`] = {
            type: "line",
            drawTime: "afterDatasetsDraw",
            scaleID: scaleIdOf(opts, "x"),
            value: placeOf(opts, m),
            borderColor: colour,
            borderWidth: 2,
            hitTolerance: MARKER_HIT_TOLERANCE,
            // Only a marker inside the data is drawn, so it never needs the axis stretched (T9).
            adjustScaleRange: false,
            label: { display: true, content: m.label, position: "start", backgroundColor: theme.surfaceRaised,
                borderColor: colour, borderWidth: 1, color: theme.text, font: { size: 11 } },
            ...markerHooks(m.id, hooks),
        };
    }
    return out;
}

/** The plugin's hooks for one marker. None returns true, which would make the plugin redraw the chart. */
function markerHooks(id: string, hooks?: MarkerHooks): Record<string, unknown>
{
    if (!hooks) { return {}; }
    return {
        enter: (ctx: { element: AnnotationElementLike }): void => { hooks.enter(id, ctx.element); },
        leave: (): void => { hooks.leave(); },
        click: (_ctx: unknown, event: { native: unknown }): void => { hooks.click(id, event.native); },
    };
}

/** A line's or band's position as the table reads it: a category as named, a value in its axis's format. */
function positionText(opts: HeldOptions, axis: ChartPanelAxis, v: number | string | Date): string
{
    if (axis === "x" && timeAxis(opts)) { return timeText(opts, timeOf(opts, v, "a line or band")); }
    if (typeof v !== "number") { return String(v); }
    const fmt = axis === "y2" ? opts.y2Axis?.format : axis === "y" ? opts.yAxis?.format : undefined;
    return fmt ? fmt(v) : String(v);
}

/** The words for item `index` of series `dataset`: what the tooltip, a value label and the read-out say. */
function valueText(opts: HeldOptions, dataset: number, index: number): string
{
    const s = opts.series[dataset];
    const second = !isPointSeries(s) && s.axis === "y2" && opts.kind === "combo";
    const fmt = second ? opts.y2Axis?.format : opts.yAxis?.format;
    const show = (v: number): string => (fmt ? fmt(v) : String(v));
    if (isPointSeries(s))
    {
        const p = s.points[index];
        if (timeAxis(opts)) { return show(p.y); }
        return `x ${p.x}, y ${p.y}` + (opts.kind === "bubble" ? `, r ${p.r}` : "");
    }
    if (opts.kind === "waterfall")
    {
        const step = waterfallSteps(opts)[index];
        if (step.look === "total") { return `total ${show(step.running)}`; }
        const v = s.data[index];
        return `${v < 0 ? "" : "+"}${show(v)}, total ${show(step.running)}`;
    }
    if (stackOf(opts) === "percent")
    {
        const share = percentShares(opts.series as ChartPanelSeries[])[dataset][index];
        return `${Math.round(share * 10) / 10}% (${show(s.data[index])})`;
    }
    return show(s.data[index]);
}

/** Prints each value above its bar or point, after the datasets draw. */
function valueLabelsPlugin(opts: HeldOptions): Record<string, unknown>
{
    return {
        id: "chartpanelValueLabels",
        afterDatasetsDraw(chart: PluginChart): void
        {
            const ctx = chart.ctx;
            const across = opts.kind === "bar" && opts.horizontal === true;
            ctx.save();
            ctx.fillStyle = readThemeColours().text;
            // eslint-disable-next-line baseline-js/use-baseline -- In all four browsers for years (#347)
            ctx.font = `12px ${resolveCssVar("--bs-body-font-family", "sans-serif")}`;
            ctx.textAlign = across ? "left" : "center";
            ctx.textBaseline = across ? "middle" : "bottom";
            opts.series.forEach((_, d) =>
            {
                const meta = chart.getDatasetMeta(d);
                if (!chart.isDatasetVisible(d) || meta.data.length > DOTS_MAX_POINTS) { return; }
                meta.data.forEach((el, i) =>
                {
                    const p = el.tooltipPosition(true);
                    // On a downsampled time axis, element i is a drawn point that carries its place in the series (T8).
                    const h = timeAxis(opts) ? (chart.data.datasets[d].data[i] as TimeDatum).i : i;
                    const full = valueText(opts, d, h);
                    // A waterfall bar shows its change. The running total is in the tooltip.
                    const text = opts.kind === "waterfall" ? full.split(",")[0] : full;
                    ctx.fillText(text, across ? p.x + 4 : p.x, across ? p.y : p.y - 4);
                });
            });
            ctx.restore();
        },
    };
}

/** Writes the centerLabel in the hole of a donut, after the chart draws. */
function centerLabelPlugin(opts: HeldOptions): Record<string, unknown>
{
    return {
        id: "chartpanelCenterLabel",
        afterDraw(chart: PluginChart): void
        {
            const area = chart.chartArea;
            const ctx = chart.ctx;
            ctx.save();
            ctx.fillStyle = readThemeColours().text;
            // eslint-disable-next-line baseline-js/use-baseline -- In all four browsers for years (#347)
            ctx.font = `600 16px ${resolveCssVar("--bs-body-font-family", "sans-serif")}`;
            ctx.textAlign = "center";
            ctx.textBaseline = "middle";
            ctx.fillText(opts.centerLabel ?? "", (area.left + area.right) / 2, (area.top + area.bottom) / 2);
            ctx.restore();
        },
    };
}

/** The part of a Chart.js tooltip item the callbacks read. */
interface TooltipItem
{
    datasetIndex: number;
    dataIndex: number;
    dataset: { label?: string };
    raw: unknown;
}

/**
 * chartjs-plugin-zoom's options for a zoomable chart (V3 to V5). A mouse drag pans, and Shift with a drag picks a
 * range. An embedded chart leaves the wheel, a pinch and a finger's drag to the page, and an expanded one takes them.
 */
function zoomOptions(opts: HeldOptions, hooks: ZoomHooks, expanded: boolean): Record<string, unknown>
{
    const primary = resolveIntentColour("primary");
    return {
        limits: { x: { min: "original", max: "original", minRange: smallestGap(opts) ?? undefined } },
        pan: {
            enabled: true,
            mode: "x",
            onPanStart: (c: { event: { pointerType?: string } }): boolean =>
                expanded || c.event.pointerType !== "touch",
            onPan: (): void => hooks.moved(false),
            onPanComplete: (): void => hooks.moved(false),
        },
        zoom: {
            mode: "x",
            wheel: { enabled: expanded, modifierKey: "ctrl" },
            pinch: { enabled: expanded },
            drag: { enabled: true, modifierKey: "shift", borderWidth: 1, borderColor: primary,
                backgroundColor: withAlpha(primary, 0.15) },
            // ChartPanel's own zooms, from the buttons, keys and handle, pass "api", and it handles them itself.
            onZoom: (c: { trigger: string }): void =>
            {
                if (c.trigger !== "api") { hooks.moved(c.trigger === "drag"); }
            },
        },
    };
}

function buildPlugins(
    opts: HeldOptions, theme: ThemeColours, pointer?: ChartPanelPointer, expanded = false
): Record<string, unknown>
{
    const hooks = pointer?.marker;
    const slices = SLICE_KINDS.has(opts.kind);
    const wantLegend = opts.showLegend ?? (opts.kind !== "waterfall" && (slices || opts.series.length > 1));
    const isSpark = opts.kind === "sparkline";
    return {
        annotation: annotationOptions(opts, theme, hooks),
        ...(zooms(opts) && pointer ? { zoom: zoomOptions(opts, pointer.zoom, expanded) } : {}),
        // Above DOTS_MAX_POINTS points in view, a line on a time axis keeps each peak and trough (T7).
        decimation: { enabled: timeAxis(opts), algorithm: "min-max", threshold: DOTS_MAX_POINTS },
        legend: {
            display: !isSpark && wantLegend,
            labels: { color: theme.text },
        },
        tooltip: {
            enabled: true,  // helpful even on sparkline
            backgroundColor: theme.surfaceRaised,
            borderColor:     theme.border,
            borderWidth: 1,
            titleColor: theme.text,
            bodyColor:  theme.text,
            callbacks: {
                label: (item: TooltipItem): string => `${item.dataset.label ?? ""}: `
                    + valueText(opts, item.datasetIndex, timeAxis(opts) ? (item.raw as TimeDatum).i : item.dataIndex),
                // On a time axis, the title is the point's time, written as the read-out and the table write it.
                ...(timeAxis(opts) ? { title: (items: TooltipItem[]): string =>
                    (items.length > 0 ? timeText(opts, (items[0].raw as TimeDatum).x) : "") } : {}),
            },
        },
    };
}

/** What a chart does with a pointer, when the chart takes a choice. */
interface ChartPanelPointer
{
    onClick: (event: { native: unknown }, elements: Array<{ datasetIndex: number; index: number }>) => void;
    onHover: (event: unknown, elements: Array<{ datasetIndex: number; index: number }>) => void;
    marker: MarkerHooks;
    zoom: ZoomHooks;
    link: LinkHooks;
}

/** What a linked chart does when the pointer moves over it, and what it draws. */
interface LinkHooks
{
    /** The time under the pointer, or null when the pointer leaves the plot. */
    pointed: (time: number | null) => void;
    /** The time the crosshair is at, or null when there is none. */
    crosshair: () => number | null;
}

/** A drawn x scale, as the link plugin reads it. */
interface LinkScale
{
    getValueForPixel(pixel: number): number;
    getPixelForValue(value: number): number;
}

/** The event Chart.js hands a plugin, and whether it fell on the plot. */
interface LinkEventArgs
{
    event: { type: string; x: number | null };
    inChartArea: boolean;
}

/**
 * Shares the time under the pointer with the chart's link group, and draws the group's crosshair. Chart.js hands a
 * plugin at most one pointer event in each frame, so the group redraws at most once a frame.
 */
function linkPlugin(hooks: LinkHooks): Record<string, unknown>
{
    return {
        id: "chartpanelLink",
        afterEvent: (chart: { scales: { x: LinkScale } }, args: LinkEventArgs): void =>
        {
            const { type, x } = args.event;
            if (type === "mouseout" || !args.inChartArea || x === null)
            {
                hooks.pointed(null);
                return;
            }
            if (type === "mousemove" || type === "touchstart" || type === "touchmove")
            {
                hooks.pointed(chart.scales.x.getValueForPixel(x));
            }
        },
        afterDatasetsDraw: (chart: Pick<PluginChart, "ctx" | "chartArea"> & { scales: { x: LinkScale } }): void =>
        {
            const time = hooks.crosshair();
            if (time === null) { return; }
            const area = chart.chartArea;
            const x = Math.round(chart.scales.x.getPixelForValue(time)) + 0.5;
            if (x < area.left || x > area.right) { return; }
            const ctx = chart.ctx;
            ctx.save();
            ctx.strokeStyle = readThemeColours().textMuted;
            ctx.lineWidth = 1;
            ctx.setLineDash([4, 4]);
            ctx.beginPath();
            ctx.moveTo(x, area.top);
            ctx.lineTo(x, area.bottom);
            ctx.stroke();
            ctx.restore();
        },
    };
}

/** What a zoomable chart does when a person pans or zooms it. */
interface ZoomHooks
{
    /** `brushed` is true for a range picked with Shift and a drag. */
    moved: (brushed: boolean) => void;
    /** The canvas's touch-action: an embedded chart's, or an expanded one's (V4). */
    touchAction: () => string;
    /** After each update: the range slider takes the span the chart shows. */
    updated: () => void;
}

/**
 * chartjs-plugin-zoom writes touch-action: pan-y on the canvas, on each update, which stops a pinch from zooming the
 * page. This runs after it, on each update, and writes the chart's own (V4). It also moves the range slider to the
 * span shown: Chart.js sizes its scales on the first update it can draw, which can come after the chart is made.
 */
function touchActionPlugin(hooks: ZoomHooks): Record<string, unknown>
{
    return {
        id: "chartpanelTouchAction",
        afterUpdate: (chart: { canvas: HTMLCanvasElement }): void =>
        {
            chart.canvas.style.touchAction = hooks.touchAction();
            hooks.updated();
        },
    };
}

/** What a chart does when the pointer comes onto a marker, leaves it, or clicks it. */
interface MarkerHooks
{
    enter: (id: string, element: AnnotationElementLike) => void;
    leave: () => void;
    /** `native` is the browser's event, which Chart.js's own click handler hears after this. */
    click: (id: string, native: unknown) => void;
}

function buildChartConfig(
    opts: HeldOptions, theme: ThemeColours, animate: boolean, pointer?: ChartPanelPointer, expanded = false
): unknown
{
    const plugins: Record<string, unknown>[] = [];
    if (opts.showValueLabels && VALUE_LABEL_KINDS.has(opts.kind)) { plugins.push(valueLabelsPlugin(opts)); }
    if (opts.kind === "donut" && opts.centerLabel) { plugins.push(centerLabelPlugin(opts)); }
    if (zooms(opts) && pointer) { plugins.push(touchActionPlugin(pointer.zoom)); }
    if (links(opts) && pointer) { plugins.push(linkPlugin(pointer.link)); }
    const labels = takesPoints(opts) ? [] : opts.categories;
    const time = timeAxis(opts);
    return {
        type: CHART_TYPE[opts.kind],
        data: { labels, datasets: buildDatasets(opts, theme) },
        plugins,
        options: {
            responsive: true,
            maintainAspectRatio: false,
            animation: animate ? undefined : false,
            indexAxis: (opts.kind === "bar" && opts.horizontal && !time) ? "y" : "x",
            // A time axis hands Chart.js its points ready, in order, which its downsampling needs (T7).
            parsing: time ? false : undefined,
            normalized: time ? true : undefined,
            cutout: opts.kind === "donut" ? "60%" : undefined,
            scales: buildScales(opts, theme),
            plugins: buildPlugins(opts, theme, pointer, expanded),
            onClick: pointer?.onClick,
            onHover: pointer?.onHover,
        },
    };
}

// ============================================================================
// SCREEN-READER TABLE
// ============================================================================

const SUMMARY_COLUMNS = ["Points", "Lowest", "Highest", "Mean", "First", "Last"];

/** A header row of column headers. */
function headerRow(labels: string[]): HTMLTableRowElement
{
    const tr = document.createElement("tr");
    for (const label of labels)
    {
        const th = document.createElement("th");
        th.scope = "col";
        th.textContent = label;
        tr.appendChild(th);
    }
    return tr;
}

/** A body row: the series label as a row header, then one cell for each text. */
function seriesRow(label: string, cells: string[]): HTMLTableRowElement
{
    const tr = document.createElement("tr");
    const th = document.createElement("th");
    th.scope = "row";
    th.textContent = label;
    tr.appendChild(th);
    for (const text of cells)
    {
        const td = document.createElement("td");
        td.textContent = text;
        tr.appendChild(td);
    }
    return tr;
}

/** The SUMMARY_COLUMNS cells for a series. A value that is not a finite number, such as a gap, is not counted. */
function summarise(data: number[]): string[]
{
    const values = data.filter(v => Number.isFinite(v));
    if (values.length === 0) { return ["0", "", "", "", "", ""]; }
    let low = values[0];
    let high = values[0];
    let sum = 0;
    for (const v of values)
    {
        if (v < low) { low = v; }
        if (v > high) { high = v; }
        sum += v;
    }
    const mean = Math.round((sum / values.length) * 100) / 100;
    return [String(values.length), String(low), String(high), String(mean),
        String(values[0]), String(values[values.length - 1])];
}

// ============================================================================
// PUBLIC CLASS
// ============================================================================

// @entrypoint
// ⚓ ChartPanel
// @dependency: window.Chart (Chart.js >=4.4 <5; loaded by host app per ADR-130)
// @dependency: window["chartjs-plugin-annotation"] and window.createHoverCard, only for lines, bands or markers
// @dependency: window.ChartZoom and window.createSlider, only for a zoomable chart
export class ChartPanel implements ChartPanelHandle
{
    private readonly instanceId: string;
    private opts: HeldOptions;

    private rootEl: HTMLElement | null = null;
    private canvasEl: HTMLCanvasElement | null = null;
    private overlayEl: HTMLElement | null = null;
    private tableEl: HTMLTableElement | null = null;
    /** The hidden table of lines and bands, while the chart draws any. */
    private refsEl: HTMLTableElement | null = null;
    private expandBtn: HTMLButtonElement | null = null;
    private expanded = false;
    private readonly boundKeydown = (e: KeyboardEvent): void => this.handleKeydown(e);
    private wrapEl: HTMLElement | null = null;
    private liveEl: HTMLElement | null = null;
    /** The bar, point or slice the arrow keys are on. */
    private cursor: ActiveElement = { datasetIndex: 0, index: 0 };
    /** The place in drawnMarkers of the marker the arrow keys are on, or null while they are on the items. */
    private markerCursor: number | null = null;
    private readonly selectHandlers = new Set<(payload: unknown) => void>();
    private readonly markerHandlers = new Set<(payload: unknown) => void>();
    private readonly rangeHandlers = new Set<(payload: unknown) => void>();
    /** The span a zoomable chart shows, or null while it shows all its times. A rebuild and a new theme keep it. */
    private view: ChartPanelRange | null = null;
    /** The time a linked chart draws its crosshair at, or null when it draws none. */
    private crosshair: number | null = null;
    /** The zoom in, zoom out, show-all and pick buttons under a zoomable chart. */
    private zoomButtons: Record<"in" | "out" | "all" | "pick", HTMLButtonElement> | null = null;
    /** The element that holds the range slider, in the zoom bar. */
    private sliderEl: HTMLElement | null = null;
    /** The range slider of all the chart's times, made when the chart first draws. */
    private slider: SliderHandle | null = null;
    /** The card of a marker's details, made when the chart first draws a marker. */
    private card: HoverCardHandle | null = null;
    /** True while the pointer is on a marker's line or label. */
    private markerHovered = false;
    /** The browser event of the last click a marker took, so Chart.js's own click handler skips it. */
    private markerClick: unknown = null;
    private readonly pointer: ChartPanelPointer =
    {
        onClick: (e, elements) =>
        {
            if (e.native === this.markerClick) { return; }
            if (!this.selectable() || elements.length === 0) { return; }
            this.markerCursor = null;
            this.cursor = { datasetIndex: elements[0].datasetIndex, index: elements[0].index };
            this.select();
        },
        // The marker hooks run first, in the plugin's beforeEvent, so markerHovered is already up to date.
        onHover: (_e, elements) =>
        {
            if (!this.canvasEl) { return; }
            const onItem = this.selectable() && elements.length > 0;
            this.canvasEl.style.cursor = onItem || (this.markerHovered && this.markersChoosable()) ? "pointer" : "";
        },
        marker:
        {
            enter: (id, element) =>
            {
                this.markerHovered = true;
                const m = drawnMarkers(this.opts).find(x => x.id === id);
                if (m) { this.showCard(m, element); }
            },
            leave: () =>
            {
                this.markerHovered = false;
                this.card?.hide();
            },
            click: (id, native) =>
            {
                // The click that ends a pan or a brush over a marker is the end of that gesture, not a choice.
                if (!this.markersChoosable() || this.chart?.isZoomingOrPanning?.()) { return; }
                this.markerClick = native;
                this.markerCursor = drawnMarkers(this.opts).findIndex(x => x.id === id);
                this.chooseMarker();
            },
        },
        zoom: {
            moved: brushed => this.viewMoved(brushed),
            // An embedded chart leaves a vertical drag and a pinch to the page, and an expanded one takes every finger.
            touchAction: () => (this.expanded ? "none" : "pan-y pinch-zoom"),
            updated: () => this.syncSlider(),
        },
        link: {
            pointed: time => this.showGroupTime(time),
            crosshair: () => this.crosshair,
        },
    };

    private chart: ChartLike | null = null;
    private themeObserver: MutationObserver | null = null;
    private resizeObserver: ResizeObserver | null = null;
    private resizeTimer: ReturnType<typeof setTimeout> | null = null;
    private destroyed = false;

    constructor(options: ChartPanelOptions)
    {
        instanceCounter += 1;
        this.instanceId = `chartpanel-${instanceCounter}`;
        const given: ChartPanelOptions =
        {
            state: "ready",
            fallbackTable: true,
            emptyText: "No data",
            ...options,
        };
        checkZones(given);
        checkData(given.kind, given.categories, given.series, given);
        this.opts = { ...given, series: readTimes(given, given.series) };
        checkReferences(this.opts, "lines", this.opts.lines ?? []);
        checkReferences(this.opts, "bands", this.opts.bands ?? []);
        checkMarkers(this.opts, this.opts.markers ?? []);
        this.build();
        this.joinGroup();
        this.opts.container.appendChild(this.rootEl as HTMLElement);
        logInfo("Initialised:", this.instanceId,
            "kind:", this.opts.kind);
        logDebug("Series:", this.opts.series.map(s => s.id));
    }

    // ------------------------------------------------------------------------
    // PUBLIC API
    // ------------------------------------------------------------------------

    public getRootElement(): HTMLElement | null
    {
        return this.rootEl;
    }

    public setData(categories: string[] | string, series: unknown): void
    {
        if (!Array.isArray(categories))
        {
            if (categories === "lines" || categories === "bands")
            {
                checkReferences(this.opts, categories, series);
                this.applyReferences(categories, series);
                return;
            }
            if (categories === "markers")
            {
                checkMarkers(this.opts, series);
                this.applyReferences(categories, series);
                return;
            }
            if (categories !== "series")
            {
                throw new Error(`${LOG_PREFIX} setData("${categories}"): `
                    + "the slots are \"series\", \"lines\", \"bands\" and \"markers\".");
            }
            this.setData(this.opts.categories, series);
            return;
        }
        checkData(this.opts.kind, categories, series, this.opts);
        this.applyData(categories, readTimes(this.opts, series));
    }

    private applyData(categories: string[], series: AnySeries[]): void
    {
        const sameShape = this.sameShape(series);
        this.opts.categories = categories;
        this.opts.series = series;
        this.clampCursor();
        this.refreshFallbackTable();
        if (!this.chart || !sameShape)
        {
            this.rebuildChart(true);
            this.keepCursorShown();
            return;
        }
        // Same series IDs: in-place update without animation.
        this.chart.canvas; // touch to silence noUnused
        const cfg = buildChartConfig(this.opts, readThemeColours(),
            false) as { data: { labels: string[];
                datasets: Array<Record<string, unknown>> } };
        // Mutate the chart's existing config in place (Chart.js reads it
        // by reference) so that update("none") picks up the new values.
        const existing = (this.chart as unknown as
            { config: { data: { labels: string[];
                datasets: Array<Record<string, unknown>> } } }).config;
        existing.data.labels = cfg.data.labels;
        existing.data.datasets = cfg.data.datasets;
        // New categories can bring a line, band or marker onto the chart, or take one off it.
        this.redrawReferences();
        this.chart.update("none");
        // A zoomed chart keeps its span, within the new times.
        this.restoreView();
        this.keepCursorShown();
    }

    /** Replaces the lines, the bands or the markers, in place and with no animation. */
    private applyReferences(
        slot: "lines" | "bands" | "markers", list: Array<ChartPanelLine | ChartPanelBand | ChartPanelMarker>
    ): void
    {
        if (slot === "lines") { this.opts.lines = list as ChartPanelLine[]; }
        else if (slot === "bands") { this.opts.bands = list as ChartPanelBand[]; }
        else { this.opts.markers = list as ChartPanelMarker[]; }
        this.clampCursor();
        this.refreshReferenceTable();
        // A chart in another state draws them when it is ready again.
        if (this.opts.state !== "ready") { return; }
        // A chart that has none yet may now need the plugin or HoverCard, and rebuilding is what checks for them.
        if (!this.chart || this.missingPart() !== null)
        {
            this.rebuildChart(false);
            this.keepCursorShown();
            return;
        }
        this.ensureCard();
        this.redrawReferences();
        this.chart.update("none");
        this.keepCursorShown();
    }

    /** Makes the card of a marker's details when the chart first has a marker. Callers have checked for HoverCard. */
    private ensureCard(): void
    {
        if (!wantsMarkers(this.opts)) { return; }
        this.card ??= (window.createHoverCard as typeof createHoverCard)({ placement: "top" });
    }

    /** Puts the current lines, bands and markers into the chart's options, for its next update. */
    private redrawReferences(): void
    {
        const options = (this.chart as unknown as { config: { options: { plugins: Record<string, unknown> } } })
            .config.options;
        options.plugins.annotation = annotationOptions(this.opts, readThemeColours(), this.pointer.marker);
    }

    /** New data drops the highlight, so a chart with the focus shows it again, on the item the cursor kept. */
    private keepCursorShown(): void
    {
        if (this.wrapEl !== null && document.activeElement === this.wrapEl) { this.showCursor(); }
    }

    /**
     * Switches the lifecycle state ("ready", "loading", "error", "empty"), as before. Handed a record instead (the
     * surface contract), there is nothing to restore and it does nothing.
     */
    public setState(state: ChartPanelState | Record<string, unknown>, errorText?: string): void
    {
        if (typeof state !== "string") { return; }
        this.opts.state = state;
        if (state === "error")
        {
            this.opts.errorText = errorText;
        }
        this.refreshState();
    }

    /**
     * Subscribes to "select" or "marker"; returns the unsubscribe. A listener does not make a chart take choices: an
     * agent's host listens to every channel, so onSelect, onMarker or selectable says whether a person can choose.
     */
    public on(channel: string, handler: (payload: unknown) => void): () => void
    {
        if (channel !== "select" && channel !== "marker" && channel !== "range")
        {
            throw new Error(`${LOG_PREFIX} on("${channel}"): the channels are "select", "marker" and "range".`);
        }
        const handlers = channel === "select" ? this.selectHandlers
            : channel === "marker" ? this.markerHandlers : this.rangeHandlers;
        handlers.add(handler);
        return () => { handlers.delete(handler); };
    }

    /** Nothing to restore: a choice is an event, not state. */
    public getState(): Record<string, unknown>
    {
        return {};
    }

    public resize(): void
    {
        if (this.chart)
        {
            this.chart.resize();
        }
    }

    public expand(): void
    {
        if (!this.expandBtn)
        {
            throw new Error(`${LOG_PREFIX} expand() needs an expandable chart. A sparkline, `
                + "a chart made with expandable: false, and a destroyed chart do not expand.");
        }
        this.setExpanded(true);
    }

    public collapse(): void
    {
        this.setExpanded(false);
    }

    public isExpanded(): boolean
    {
        return this.expanded;
    }

    public getRange(): ChartPanelRange | null
    {
        const x = zooms(this.opts) ? this.chart?.scales?.x : undefined;
        return x ? { from: x.min, to: x.max } : null;
    }

    public setRange(from: ChartPanelTime, to: ChartPanelTime): void
    {
        this.requireZoom("setRange()");
        const a = timeOf(this.opts, from, "setRange()");
        const b = timeOf(this.opts, to, "setRange()");
        if (!(a < b))
        {
            throw new Error(`${LOG_PREFIX} setRange(): from must be a time before to. Give ${TIME_FORMS}.`);
        }
        this.showSpan(a, b);
    }

    public resetZoom(): void
    {
        this.requireZoom("resetZoom()");
        this.showAll();
    }

    /** Throws for a call that needs a zoomable chart, on one that does not zoom. */
    private requireZoom(what: string): void
    {
        if (zooms(this.opts)) { return; }
        throw new Error(`${LOG_PREFIX} ${what} needs a zoomable chart: zoomable: true, on a line, area or bar chart `
            + "with xAxis.type \"time\".");
    }

    public exportPNG(): Promise<Blob>
    {
        return new Promise((resolve, reject) =>
        {
            if (!this.canvasEl)
            {
                reject(new Error(
                    "ChartPanel: cannot export PNG before chart is rendered"
                ));
                return;
            }
            this.canvasEl.toBlob(b =>
            {
                if (b)
                {
                    resolve(b);
                }
                else
                {
                    reject(new Error("ChartPanel: PNG export returned null"));
                }
            }, "image/png");
        });
    }

    public destroy(): void
    {
        if (this.destroyed)
        {
            return;
        }
        this.destroyed = true;
        this.selectHandlers.clear();
        this.markerHandlers.clear();
        this.rangeHandlers.clear();
        this.leaveGroup();
        document.removeEventListener("keydown", this.boundKeydown, true);
        this.tearDownObservers();
        this.destroyChartOnly();
        this.card?.destroy();
        this.card = null;
        this.slider?.destroy();
        this.slider = null;
        this.sliderEl = null;
        if (this.rootEl && this.rootEl.parentNode)
        {
            this.rootEl.remove();
        }
        this.rootEl = null;
        this.canvasEl = null;
        this.overlayEl = null;
        this.tableEl = null;
        this.wrapEl = null;
        this.liveEl = null;
        this.expandBtn = null;
        this.zoomButtons = null;
        this.expanded = false;
        logDebug("Destroyed:", this.instanceId);
    }

    private tearDownObservers(): void
    {
        if (this.themeObserver)
        {
            this.themeObserver.disconnect();
            this.themeObserver = null;
        }
        if (this.resizeObserver)
        {
            this.resizeObserver.disconnect();
            this.resizeObserver = null;
        }
        if (this.resizeTimer)
        {
            clearTimeout(this.resizeTimer);
            this.resizeTimer = null;
        }
    }

    // ------------------------------------------------------------------------
    // PRIVATE -- BUILD
    // ------------------------------------------------------------------------

    private build(): void
    {
        this.buildRoot();
        this.buildCanvas();
        this.buildZoomBar();
        this.buildFallbackTable();
        this.buildExpandButton();
        this.installObservers();
        this.refreshState();
    }

    private buildRoot(): void
    {
        const root = createElement("div", ["chartpanel"]);
        if (this.opts.cssClass)
        {
            root.classList.add(...this.opts.cssClass.split(" ")
                .filter(s => s.length > 0));
        }
        if (this.opts.id)
        {
            root.id = this.opts.id;
        }
        if (this.opts.height !== undefined)
        {
            root.style.height = this.opts.height;
        }
        // The image is the canvas wrap, not the root. An image's children are presentational, so the expand button
        // and the screen-reader table sit beside it, in a figure with the same label.
        setAttr(root, "aria-label", this.opts.ariaLabel);
        setAttr(root, "role", "figure");
        this.rootEl = root;
    }

    private buildCanvas(): void
    {
        const wrap = createElement("div", ["chartpanel-canvas-wrap"]);
        // A donut's center label is drawn on the canvas, so the label says it too.
        const centre = this.opts.kind === "donut" && this.opts.centerLabel ? `. ${this.opts.centerLabel}` : "";
        setAttr(wrap, "aria-label", this.opts.ariaLabel + centre);
        const canvas = document.createElement("canvas");
        canvas.classList.add("chartpanel-canvas");
        wrap.appendChild(canvas);
        wrap.addEventListener("keydown", e => this.handleChartKey(e));
        wrap.addEventListener("focus", () => this.showCursor());
        wrap.addEventListener("blur", () => this.hideCursor());
        const live = createElement("div", ["chartpanel-sr-live"]);
        setAttr(live, "aria-live", "polite");
        (this.rootEl as HTMLElement).appendChild(wrap);
        (this.rootEl as HTMLElement).appendChild(live);
        this.canvasEl = canvas;
        this.wrapEl = wrap;
        this.liveEl = live;
        this.applyInteractivity();
    }

    /** True when a person can choose a bar, point or slice: the chart has an onSelect, or is made selectable. */
    private selectable(): boolean
    {
        return this.opts.onSelect !== undefined || this.opts.selectable === true;
    }

    /** True when a person can choose a marker: the chart has an onMarker, or is made selectable. */
    private markersChoosable(): boolean
    {
        return this.opts.onMarker !== undefined || this.opts.selectable === true;
    }

    /** True when the chart takes a choice of either sort, or zooms, and so the keyboard focus. */
    private interactive(): boolean
    {
        return this.selectable() || this.markersChoosable() || zooms(this.opts);
    }

    /**
     * A chart that takes a choice is an application a person moves through with the arrow keys. One that does not
     * stays an image, out of the tab order. Markers alone do not make it take one.
     */
    private applyInteractivity(): void
    {
        const wrap = this.wrapEl;
        if (!wrap) { return; }
        if (this.interactive())
        {
            wrap.tabIndex = 0;
            setAttr(wrap, "role", "application");
            setAttr(wrap, "aria-roledescription", "chart");
            return;
        }
        wrap.removeAttribute("tabindex");
        wrap.removeAttribute("aria-roledescription");
        setAttr(wrap, "role", "img");
    }

    /**
     * The arrow keys move along the items of a series (Left, Right, Home, End) and between series (Up, Down). Down
     * past the last series reaches the row of markers. Enter or Space chooses the item or the marker.
     */
    private handleChartKey(e: KeyboardEvent): void
    {
        // Chrome autofill sends a keydown with no key (#283).
        if (typeof e.key !== "string") { return; }
        if (!this.interactive() || this.opts.series.length === 0) { return; }
        if (zooms(this.opts) && this.zoomByKey(e.key))
        {
            e.preventDefault();
            return;
        }
        if (e.key === "Enter" || e.key === " ")
        {
            e.preventDefault();
            if (this.markerCursor !== null) { this.chooseMarker(); }
            else if (this.selectable()) { this.select(); }
            return;
        }
        const moved = this.markerCursor === null ? this.moveOverItems(e.key) : this.moveOverMarkers(e.key);
        if (!moved) { return; }
        e.preventDefault();
        this.followCursor();
        this.showCursor();
    }

    /** The zoom keys, as Timeline's (KEYBOARD.md): + zooms in, - zooms out, 0 shows all. False for another key. */
    private zoomByKey(key: string): boolean
    {
        if (key === "+") { this.zoomBy(ZOOM_FACTOR); }
        else if (key === "-") { this.zoomBy(1 / ZOOM_FACTOR); }
        else if (key === "0") { this.showAll(); }
        else { return false; }
        return true;
    }

    /** Pans a zoomed chart just far enough to show the item or the marker the arrow keys moved to (V7). */
    private followCursor(): void
    {
        const x = zooms(this.opts) && this.view !== null ? this.chart?.scales?.x : undefined;
        if (!x) { return; }
        const d = this.cursor.datasetIndex;
        const at = this.markerCursor !== null ? placeOf(this.opts, drawnMarkers(this.opts)[this.markerCursor])
            : this.placeOfItem(d, this.cursor.index);
        if (!Number.isFinite(at)) { return; }
        const shift = at < x.min ? at - x.min : at > x.max ? at - x.max : 0;
        if (shift !== 0) { this.showSpan(x.min + shift, x.max + shift, false); }
    }

    /** Moves the cursor over the items for a key, or down into the markers. False for a key it does not take. */
    private moveOverItems(key: string): boolean
    {
        const { datasetIndex: d, index: i } = this.cursor;
        const lastSeries = this.opts.series.length - 1;
        const markers = drawnMarkers(this.opts);
        if (key === "ArrowDown" && d === lastSeries && markers.length > 0)
        {
            const at = this.placeOfItem(d, i);
            const after = markers.findIndex(m => placeOf(this.opts, m) >= at);
            this.markerCursor = after < 0 ? markers.length - 1 : after;
            return true;
        }
        const last = this.drawnCount(d) - 1;
        const moves: Record<string, ActiveElement> =
        {
            ArrowRight: { datasetIndex: d, index: Math.min(i + 1, last) },
            ArrowLeft: { datasetIndex: d, index: Math.max(i - 1, 0) },
            Home: { datasetIndex: d, index: 0 },
            End: { datasetIndex: d, index: last },
            ArrowDown: { datasetIndex: Math.min(d + 1, lastSeries), index: i },
            ArrowUp: { datasetIndex: Math.max(d - 1, 0), index: i },
        };
        const next = moves[key];
        if (!next) { return false; }
        this.cursor = next;
        this.clampCursor();
        return true;
    }

    /** Moves the cursor along the markers for a key, or up to the last series. False for a key it does not take. */
    private moveOverMarkers(key: string): boolean
    {
        const markers = drawnMarkers(this.opts);
        const m = this.markerCursor as number;
        if (key === "ArrowUp")
        {
            const d = this.opts.series.length - 1;
            this.cursor = { datasetIndex: d, index: this.itemAtPlace(d, placeOf(this.opts, markers[m])) };
            this.markerCursor = null;
            this.card?.hide();
            this.clampCursor();
            return true;
        }
        const moves: Record<string, number> =
        {
            ArrowRight: Math.min(m + 1, markers.length - 1),
            ArrowLeft: Math.max(m - 1, 0),
            Home: 0,
            End: markers.length - 1,
        };
        if (!(key in moves)) { return false; }
        this.markerCursor = moves[key];
        return true;
    }

    /** Keeps the cursor on an item or a marker that exists, after a key or new data. */
    private clampCursor(): void
    {
        const count = this.opts.series.length;
        const d = Math.min(this.cursor.datasetIndex, Math.max(count - 1, 0));
        const length = count === 0 ? 0 : this.drawnCount(d);
        this.cursor = { datasetIndex: d, index: Math.min(this.cursor.index, Math.max(length - 1, 0)) };
        if (this.markerCursor === null) { return; }
        const markers = drawnMarkers(this.opts).length;
        this.markerCursor = markers === 0 ? null : Math.min(this.markerCursor, markers - 1);
        if (this.markerCursor === null) { this.card?.hide(); }
    }

    /** Highlights the item under the cursor as a hover does, with its tooltip, and reads it out. */
    private showCursor(): void
    {
        if (!this.interactive() || !this.chart || this.opts.series.length === 0) { return; }
        if (this.markerCursor !== null)
        {
            const m = drawnMarkers(this.opts)[this.markerCursor];
            this.showMarkerCursor(this.chart, m);
            this.showGroupTime(placeOf(this.opts, m));
            return;
        }
        const { datasetIndex: d, index: i } = this.cursor;
        if (this.drawnCount(d) === 0) { return; }
        const el = this.chart.getDatasetMeta(d).data[i];
        this.chart.setActiveElements([this.cursor]);
        // The final position, on the slice or at the bar's end, not where an animation starts.
        if (el) { this.chart.tooltip?.setActiveElements([this.cursor], el.tooltipPosition(true)); }
        // A redraw, not an update: an update re-reads every value, which costs on a chart of thousands.
        this.chart.render();
        if (this.liveEl) { this.liveEl.textContent = this.describe(d, i); }
        // The other charts of a link group show the item's time.
        if (links(this.opts)) { this.showGroupTime((this.chart.data.datasets[d].data[i] as TimeDatum).x); }
        logTrace("cursor", d, i);
    }

    /** Drops the highlight of an item, shows the marker's card, and reads the marker out. */
    private showMarkerCursor(chart: ChartLike, m: ChartPanelMarker): void
    {
        chart.setActiveElements([]);
        chart.tooltip?.setActiveElements([], { x: 0, y: 0 });
        chart.render();
        const plugin = window["chartjs-plugin-annotation"] as AnnotationPluginLike;
        const element = plugin.getAnnotations(chart).find(a => a.options.id === `marker-${m.id}`);
        if (element) { this.showCard(m, element); }
        if (this.liveEl) { this.liveEl.textContent = `Marker: ${m.label}, ${atText(this.opts, m)}`; }
        logTrace("marker cursor", m.id);
    }

    /** Shows a marker's card above its line, or beside it when the line lies across. */
    private showCard(m: ChartPanelMarker, element: AnnotationElementLike): void
    {
        if (!this.card || !this.canvasEl) { return; }
        const canvas = this.canvasEl.getBoundingClientRect();
        const anchor = {
            x: canvas.left + Math.min(element.x, element.x2),
            y: canvas.top + Math.min(element.y, element.y2),
            width: Math.max(Math.abs(element.x2 - element.x), 1),
            height: Math.max(Math.abs(element.y2 - element.y), 1),
        };
        this.card.show(anchor, { title: m.label, subtitle: atText(this.opts, m), description: m.description });
    }

    private hideCursor(): void
    {
        this.card?.hide();
        this.showGroupTime(null);
        if (!this.chart) { return; }
        this.chart.setActiveElements([]);
        this.chart.tooltip?.setActiveElements([], { x: 0, y: 0 });
        this.chart.render();
    }

    /** The read-out for drawn item `i`: its series, its category or its time, and its value. */
    private describe(d: number, i: number): string
    {
        const s = this.opts.series[d];
        const h = this.hostIndex(d, i);
        const place = !isPointSeries(s) ? `${s.label}, ${this.opts.categories[i] ?? ""}`
            : timeAxis(this.opts) ? `${s.label}, ${timeText(this.opts, s.points[h].x)}` : s.label;
        return `${place}: ${valueText(this.opts, d, h)}`;
    }

    /**
     * The points of series `d` as Chart.js holds them on a time axis: on a downsampled line, only the drawn ones,
     * each with its place in the host's series (T8). Before Chart.js has the data, every point.
     */
    private drawnPoints(d: number): TimeDatum[]
    {
        if (this.chart) { return this.chart.data.datasets[d].data as TimeDatum[]; }
        return (this.opts.series[d] as ChartPanelPointSeries).points.map((p, i) => ({ x: p.x, y: p.y, i }));
    }

    /** The number of items of series `d` the cursor can be on: on a time axis, the drawn points. */
    private drawnCount(d: number): number
    {
        return timeAxis(this.opts) ? this.drawnPoints(d).length : seriesLength(this.opts.series[d]);
    }

    /** The host's place in series `d` for drawn item `i`. They differ only on a downsampled time axis. */
    private hostIndex(d: number, i: number): number
    {
        return timeAxis(this.opts) ? this.drawnPoints(d)[i].i : i;
    }

    /**
     * Where drawn item `i` of series `d` is along the axis: its category's place, or its time. A time series with no
     * points has no place, and is before every marker.
     */
    private placeOfItem(d: number, i: number): number
    {
        if (!timeAxis(this.opts)) { return i; }
        const point = this.drawnPoints(d)[i];
        return point === undefined ? -Infinity : point.x;
    }

    /** The drawn item of series `d` at or after a place along the axis, or the last one. */
    private itemAtPlace(d: number, place: number): number
    {
        if (!timeAxis(this.opts)) { return place; }
        const points = this.drawnPoints(d);
        const at = points.findIndex(p => p.x >= place);
        return at < 0 ? points.length - 1 : at;
    }

    /** Hands the item under the cursor to onSelect first, then to each listener. */
    private select(): void
    {
        const { datasetIndex: d, index: i } = this.cursor;
        const s = this.opts.series[d];
        if (!s || i >= this.drawnCount(d)) { return; }
        const h = this.hostIndex(d, i);
        const make = (): ChartPanelSelection => selectionOf(this.opts, d, h);
        logDebug("select", s.id, i);
        this.opts.onSelect?.(make());
        for (const handler of this.selectHandlers) { handler(make()); }
    }

    /** Hands the marker under the cursor to onMarker first, then to each listener, when markers can be chosen. */
    private chooseMarker(): void
    {
        if (!this.markersChoosable() || this.markerCursor === null) { return; }
        const m = drawnMarkers(this.opts)[this.markerCursor];
        if (!m) { return; }
        logDebug("marker", m.id);
        this.opts.onMarker?.({ ...m });
        for (const handler of this.markerHandlers) { handler({ ...m }); }
    }

    private buildFallbackTable(): void
    {
        if (this.opts.fallbackTable === false)
        {
            return;
        }
        const table = document.createElement("table");
        table.classList.add("chartpanel-sr-table");
        (this.rootEl as HTMLElement).appendChild(table);
        this.tableEl = table;
        this.refreshFallbackTable();
    }

    private buildExpandButton(): void
    {
        if (this.opts.expandable === false || this.opts.kind === "sparkline")
        {
            return;
        }
        const btn = document.createElement("button");
        btn.type = "button";
        btn.className = "chartpanel-expand";
        const icon = createElement("i", ["bi", "bi-arrows-fullscreen"]);
        setAttr(icon, "aria-hidden", "true");
        btn.appendChild(icon);
        setAttr(btn, "aria-label", EXPAND_LABEL);
        setAttr(btn, "title", EXPAND_LABEL);
        setAttr(btn, "aria-expanded", "false");
        btn.addEventListener("click", () => this.setExpanded(!this.expanded));
        (this.rootEl as HTMLElement).appendChild(btn);
        this.expandBtn = btn;
    }

    /**
     * The zoom buttons sit in a row under a zoomable chart, so a person with one finger or a mouse alone can zoom
     * (TOUCH_EXPERIENCE.md section 8). A button that would do nothing says so with aria-disabled, and keeps the focus.
     */
    private buildZoomBar(): void
    {
        if (!zooms(this.opts)) { return; }
        const bar = createElement("div", ["chartpanel-zoombar"]);
        setAttr(bar, "role", "group");
        setAttr(bar, "aria-label", "Zoom");
        this.sliderEl = createElement("div", ["chartpanel-zoom-slider"]);
        bar.appendChild(this.sliderEl);
        const button = (label: string, icon: string, act: () => void): HTMLButtonElement =>
        {
            const btn = createElement("button", ["chartpanel-zoom-btn"]) as HTMLButtonElement;
            btn.type = "button";
            const i = createElement("i", ["bi", icon]);
            setAttr(i, "aria-hidden", "true");
            btn.appendChild(i);
            setAttr(btn, "aria-label", label);
            setAttr(btn, "title", label);
            btn.addEventListener("click", () =>
            {
                if (btn.getAttribute("aria-disabled") !== "true") { act(); }
            });
            bar.appendChild(btn);
            return btn;
        };
        this.zoomButtons = {
            in: button("Zoom in", "bi-zoom-in", () => this.zoomBy(ZOOM_FACTOR)),
            out: button("Zoom out", "bi-zoom-out", () => this.zoomBy(1 / ZOOM_FACTOR)),
            all: button("Show all times", "bi-arrow-counterclockwise", () => this.showAll()),
            // The tap alternative to a brush (TOUCH_EXPERIENCE.md rule 4): zoom to the span, then pick it.
            pick: button("Pick the times shown", "bi-funnel", () => this.pickShown()),
        };
        const root = this.rootEl as HTMLElement;
        root.classList.add("chartpanel--zoomable");
        root.appendChild(bar);
        this.refreshZoomButtons(Infinity);
    }

    /** Sends the span in view as a picked range, as a brush does: the zoomed span, or all the data's times (V5). */
    private pickShown(): void
    {
        const span = timeRange(this.opts);
        const view = this.view ?? (span === null ? null : { from: span[0], to: span[1] });
        if (view === null) { return; }
        this.sendRange(view);
    }

    /** Hands a picked range to onRange first, then to each "range" listener, each with its own copy. */
    private sendRange(view: ChartPanelRange): void
    {
        logDebug("range", view.from, view.to);
        this.opts.onRange?.({ ...view });
        for (const handler of this.rangeHandlers) { handler({ ...view }); }
    }

    /** Zooms around the middle of the view: a factor above 1 zooms in, below 1 zooms out. */
    private zoomBy(factor: number): void
    {
        const x = this.chart?.scales?.x;
        if (!x) { return; }
        const middle = (x.min + x.max) / 2;
        const half = (x.max - x.min) / factor / 2;
        this.showSpan(middle - half, middle + half);
    }

    /**
     * Shows from and to, kept within the chart's times and no narrower than the smallest gap between two points.
     * Before the chart is drawn, it keeps the span for the first drawing.
     */
    private showSpan(from: number, to: number, announce = true): void
    {
        const chart = this.chart;
        if (!chart?.zoomScale)
        {
            this.view = { from, to };
            return;
        }
        const all = this.allTimes(chart);
        const span = Math.min(Math.max(to - from, smallestGap(this.opts) ?? 0), all.max - all.min);
        const start = Math.min(Math.max(from, all.min), all.max - span);
        chart.zoomScale("x", { min: start, max: start + span }, "none");
        this.viewMoved(false, announce);
    }

    /** Shows all the chart's times. */
    private showAll(announce = true): void
    {
        this.view = null;
        if (!this.chart?.resetZoom) { return; }
        this.chart.resetZoom("none");
        this.viewMoved(false, announce);
    }

    /** The span the chart shows when it is not zoomed: its times, and any line, band or marker beyond them. */
    private allTimes(chart: ChartLike): { min: number; max: number }
    {
        const x = (chart.scales as Record<string, { min: number; max: number }>).x;
        const first = chart.getInitialScaleBounds?.().x;
        return { min: first?.min ?? x.min, max: first?.max ?? x.max };
    }

    /**
     * After any pan or zoom: keeps the span for a rebuild, updates the buttons, and reads the span out when asked.
     * A brush that changed the span sends it to onRange, then to each "range" listener.
     */
    private viewMoved(brushed: boolean, announce = brushed): void
    {
        const chart = this.chart;
        const x = chart?.scales?.x;
        if (!chart || !x) { return; }
        const all = this.allTimes(chart);
        const before = this.view;
        this.view = x.min <= all.min && x.max >= all.max ? null : { from: x.min, to: x.max };
        this.refreshZoomButtons(x.max - x.min);
        this.syncSlider();
        this.relayView();
        if (announce && this.liveEl)
        {
            this.liveEl.textContent = this.view === null ? "Showing all times"
                : `Showing ${timeText(this.opts, x.min)} to ${timeText(this.opts, x.max)}`;
        }
        const view = this.view;
        if (!brushed || view === null || (before?.from === view.from && before.to === view.to)) { return; }
        this.sendRange(view);
    }

    /** Zoom in does nothing at the narrowest span, and zoom out and show all do nothing at all times. */
    private refreshZoomButtons(span: number): void
    {
        const b = this.zoomButtons;
        if (!b) { return; }
        const narrowest = span <= (smallestGap(this.opts) ?? 0);
        setAttr(b.in, "aria-disabled", String(narrowest));
        setAttr(b.out, "aria-disabled", String(this.view === null));
        setAttr(b.all, "aria-disabled", String(this.view === null));
        setAttr(b.pick, "aria-disabled", String(timeRange(this.opts) === null));
    }

    /** Draws the kept span on a new chart, after a rebuild or a new theme, or the buttons for all times. */
    private restoreView(): void
    {
        if (!zooms(this.opts) || !this.chart) { return; }
        // A chart that joins a zoomed group shows the group's span. A chart drawn again is in step already, so it
        // hands nothing on.
        this.view ??= this.groupView();
        const outer = relaying;
        relaying = true;
        try
        {
            if (this.view === null)
            {
                this.refreshZoomButtons(Infinity);
                this.syncSlider();
                return;
            }
            this.showSpan(this.view.from, this.view.to, false);
        }
        finally
        {
            relaying = outer;
        }
    }

    // ------------------------------------------------------------------------
    // PRIVATE -- LINK GROUP
    // ------------------------------------------------------------------------

    private joinGroup(): void
    {
        if (!links(this.opts)) { return; }
        const name = this.opts.linkGroup as string;
        const group = LINK_GROUPS.get(name) ?? new Set<ChartPanel>();
        group.add(this);
        LINK_GROUPS.set(name, group);
    }

    private leaveGroup(): void
    {
        const name = this.opts.linkGroup;
        const group = name === undefined ? undefined : LINK_GROUPS.get(name);
        if (!group) { return; }
        group.delete(this);
        if (group.size === 0) { LINK_GROUPS.delete(name as string); }
    }

    /** The other charts in the group. */
    private peers(): ChartPanel[]
    {
        if (!links(this.opts)) { return []; }
        return [...(LINK_GROUPS.get(this.opts.linkGroup as string) ?? [])].filter(p => p !== this);
    }

    /** The span a zoomed chart of the group shows, or null when none is zoomed. */
    private groupView(): ChartPanelRange | null
    {
        const zoomed = this.peers().find(p => zooms(p.opts) && p.view !== null)?.view;
        return zoomed ? { ...zoomed } : null;
    }

    /** Hands the span shown to each zoomable chart of the group. They do not hand it back, read it out or send it. */
    private relayView(): void
    {
        if (relaying || !links(this.opts)) { return; }
        relaying = true;
        try
        {
            for (const peer of this.peers()) { peer.takeView(this.view); }
        }
        finally
        {
            relaying = false;
        }
    }

    /** Shows a span another chart of the group shows, within this chart's own times and smallest gap. */
    private takeView(view: ChartPanelRange | null): void
    {
        if (!zooms(this.opts)) { return; }
        if (view === null) { this.showAll(false); }
        else { this.showSpan(view.from, view.to, false); }
    }

    /** Shows a time, or none, on this chart and each chart of its group. */
    private showGroupTime(time: number | null): void
    {
        if (!links(this.opts)) { return; }
        for (const panel of LINK_GROUPS.get(this.opts.linkGroup as string) ?? [])
        {
            panel.showTime(time, panel === this);
        }
    }

    /**
     * Draws the crosshair at a time, or none. A chart the person is not on also highlights the nearest point of each
     * shown series, with its tooltip. A time outside the span the chart shows draws nothing.
     */
    private showTime(time: number | null, own: boolean): void
    {
        const chart = this.chart;
        const x = chart?.scales?.x;
        if (!chart || !x) { return; }
        this.crosshair = time !== null && time >= x.min && time <= x.max ? time : null;
        if (!own)
        {
            const active = this.crosshair === null ? [] : this.nearestItems(chart, this.crosshair);
            const first = active[0];
            const el = first ? chart.getDatasetMeta(first.datasetIndex).data[first.index] : undefined;
            chart.setActiveElements(active);
            chart.tooltip?.setActiveElements(active, el ? el.tooltipPosition(true) : { x: 0, y: 0 });
        }
        // A redraw, not an update, as for the arrow keys.
        chart.render();
    }

    /** The drawn point of each shown series nearest a time. */
    private nearestItems(chart: ChartLike, time: number): ActiveElement[]
    {
        const items: ActiveElement[] = [];
        chart.data.datasets.forEach((set, d) =>
        {
            const points = set.data as TimeDatum[];
            if (points.length === 0 || !chart.isDatasetVisible(d)) { return; }
            items.push({ datasetIndex: d, index: nearestIndex(points, time) });
        });
        return items;
    }

    /**
     * Makes the range slider when the chart first draws, as ensureCard makes the card, once Slider is known to be
     * loaded. A thumb moves the span as a pan does: it sends no range, and the thumbs read the times themselves.
     */
    private ensureSlider(): void
    {
        if (this.slider || !this.sliderEl) { return; }
        this.slider = (window.createSlider as typeof createSlider)(this.sliderEl, {
            mode: "range",
            showValue: false,
            labelLow: "Start of the times shown",
            labelHigh: "End of the times shown",
            formatValue: (v) => timeText(this.opts, v),
            onChange: (r) =>
            {
                const { low, high } = r as { low: number; high: number };
                this.showSpan(low, high, false);
            },
        });
    }

    /**
     * Keeps the slider's ends on all the chart's times, and its thumbs on the span shown, which the chart may have
     * widened to the smallest gap. A step of a hundredth of all the times moves a thumb by a key, and keeps the
     * thumbs within half a hundredth of the span.
     */
    private syncSlider(): void
    {
        const x = this.chart?.scales?.x;
        if (!this.slider || !this.chart || !x) { return; }
        const all = this.allTimes(this.chart);
        this.slider.setMin(all.min);
        this.slider.setMax(all.max);
        this.slider.setStep((all.max - all.min) / SLIDER_STEPS);
        this.slider.setRange(x.min, x.max);
    }

    /**
     * Escape closes an expanded chart, and nothing outside hears it. The listener is on the document, in the capture
     * phase, while the chart is expanded: a click on the canvas sends the focus to the body, and a FormDialog around
     * the chart listens for Escape too.
     */
    private handleKeydown(e: KeyboardEvent): void
    {
        // Chrome autofill sends a keydown with no key (#283).
        if (typeof e.key !== "string") { return; }
        if (e.key !== "Escape" || !this.expanded) { return; }
        e.preventDefault();
        e.stopPropagation();
        this.setExpanded(false);
    }

    /**
     * The expanded chart is the root, fixed over the window. The inline height a host gave would hold it at its
     * embedded size, so it is cleared while expanded. The container does not change size, so the observer does not
     * fire, and the chart is resized here.
     */
    private setExpanded(expanded: boolean): void
    {
        if (!this.rootEl || !this.expandBtn || expanded === this.expanded)
        {
            return;
        }
        this.expanded = expanded;
        this.rootEl.classList.toggle("chartpanel--expanded", expanded);
        if (expanded)
        {
            document.addEventListener("keydown", this.boundKeydown, true);
        }
        else
        {
            document.removeEventListener("keydown", this.boundKeydown, true);
        }
        this.rootEl.style.height = expanded ? "" : (this.opts.height ?? "");
        const label = expanded ? COLLAPSE_LABEL : EXPAND_LABEL;
        setAttr(this.expandBtn, "aria-label", label);
        setAttr(this.expandBtn, "title", label);
        setAttr(this.expandBtn, "aria-expanded", String(expanded));
        const icon = this.expandBtn.firstElementChild as HTMLElement;
        icon.className = expanded ? "bi bi-fullscreen-exit" : "bi bi-arrows-fullscreen";
        this.expandBtn.focus();
        this.refreshZoomOptions();
        this.resize();
        logDebug(expanded ? "Expanded:" : "Collapsed:", this.instanceId);
    }

    /** An expanded chart takes the wheel and a pinch, and an embedded one leaves them to the page (V4). */
    private refreshZoomOptions(): void
    {
        if (!zooms(this.opts) || !this.chart) { return; }
        const options = (this.chart as unknown as { config: { options: { plugins: Record<string, unknown> } } })
            .config.options;
        options.plugins.zoom = zoomOptions(this.opts, this.pointer.zoom, this.expanded);
        this.chart.update("none");
    }

    /**
     * The table lists every value, one row for each series. Above TABLE_MAX_VALUES it lists a summary of each series
     * instead, and its caption says so: a list that long costs seconds to lay out, and no one reads it out in full.
     */
    private refreshFallbackTable(): void
    {
        if (!this.tableEl) { return; }
        while (this.tableEl.firstChild)
        {
            this.tableEl.removeChild(this.tableEl.firstChild);
        }
        const total = countValues(this.opts.series);
        const body = (total > TABLE_MAX_VALUES) ? this.buildSummaryRows(total)
            : timeAxis(this.opts) ? this.buildTimeRows()
            : POINT_KINDS.has(this.opts.kind) ? this.buildPointRows()
                : this.opts.kind === "waterfall" ? this.buildWaterfallRows() : this.buildValueRows();
        this.tableEl.appendChild(body);
        this.refreshReferenceTable();
    }

    /**
     * A second hidden table, one row for each line, band and marker the chart draws: its label, its sort, where it
     * is, and a marker's description. It is there only while the chart draws one, and it stays when the main table
     * becomes a summary.
     */
    private refreshReferenceTable(): void
    {
        if (!this.tableEl) { return; }
        const rows: string[][] = [
            ...drawnLines(this.opts).map(l => [l.label ?? "", "Line",
                positionText(this.opts, l.axis ?? "y", l.value), ""]),
            ...drawnBands(this.opts).map(b => [b.label ?? "", "Band", positionText(this.opts, b.axis ?? "y", b.from)
                + " to " + positionText(this.opts, b.axis ?? "y", b.to), ""]),
            ...drawnMarkers(this.opts).map(m => [m.label, "Marker", atText(this.opts, m), m.description ?? ""]),
        ];
        if (rows.length === 0)
        {
            this.refsEl?.remove();
            this.refsEl = null;
            return;
        }
        if (!this.refsEl)
        {
            this.refsEl = document.createElement("table");
            this.refsEl.classList.add("chartpanel-sr-table", "chartpanel-sr-refs");
            this.tableEl.after(this.refsEl);
        }
        this.refsEl.replaceChildren();
        const caption = document.createElement("caption");
        caption.textContent = "Reference lines, bands and markers";
        const thead = document.createElement("thead");
        thead.appendChild(headerRow(["Label", "Sort", "Where", "Details"]));
        const tbody = document.createElement("tbody");
        for (const [label, ...cells] of rows) { tbody.appendChild(seriesRow(label, cells)); }
        this.refsEl.append(caption, thead, tbody);
    }

    private buildValueRows(): DocumentFragment
    {
        const frag = document.createDocumentFragment();
        const thead = document.createElement("thead");
        thead.appendChild(headerRow(["", ...this.opts.categories]));
        frag.appendChild(thead);
        const tbody = document.createElement("tbody");
        for (const s of this.opts.series as ChartPanelSeries[])
        {
            tbody.appendChild(seriesRow(s.label, s.data.map(v => String(v))));
        }
        frag.appendChild(tbody);
        return frag;
    }

    /** One row for each point: its series, then x and y, and r in a bubble chart. */
    private buildPointRows(): DocumentFragment
    {
        const bubble = this.opts.kind === "bubble";
        const frag = document.createDocumentFragment();
        const thead = document.createElement("thead");
        thead.appendChild(headerRow(bubble ? ["Series", "x", "y", "r"] : ["Series", "x", "y"]));
        frag.appendChild(thead);
        const tbody = document.createElement("tbody");
        for (const s of this.opts.series as ChartPanelPointSeries[])
        {
            for (const p of s.points)
            {
                const cells = [String(p.x), String(p.y)];
                tbody.appendChild(seriesRow(s.label, bubble ? [...cells, String(p.r)] : cells));
            }
        }
        frag.appendChild(tbody);
        return frag;
    }

    /** One row for each point of each series on a time axis: the series, the time and the value (T11). */
    private buildTimeRows(): DocumentFragment
    {
        const frag = document.createDocumentFragment();
        const thead = document.createElement("thead");
        thead.appendChild(headerRow(["Series", "Time", "Value"]));
        frag.appendChild(thead);
        const tbody = document.createElement("tbody");
        (this.opts.series as ChartPanelPointSeries[]).forEach((s, d) =>
        {
            s.points.forEach((p, i) =>
            {
                tbody.appendChild(seriesRow(s.label, [timeText(this.opts, p.x), valueText(this.opts, d, i)]));
            });
        });
        frag.appendChild(tbody);
        return frag;
    }

    /** The changes as given, with each total filled in, then the running total. */
    private buildWaterfallRows(): DocumentFragment
    {
        const steps = waterfallSteps(this.opts);
        const s = this.opts.series[0] as ChartPanelSeries;
        const frag = document.createDocumentFragment();
        const thead = document.createElement("thead");
        thead.appendChild(headerRow(["", ...this.opts.categories]));
        frag.appendChild(thead);
        const tbody = document.createElement("tbody");
        const shown = steps.map((st, i) => String(st.look === "total" ? st.running : s.data[i]));
        tbody.appendChild(seriesRow(s.label, shown));
        tbody.appendChild(seriesRow("Running total", steps.map(st => String(st.running))));
        frag.appendChild(tbody);
        return frag;
    }

    private buildSummaryRows(total: number): DocumentFragment
    {
        const frag = document.createDocumentFragment();
        const caption = document.createElement("caption");
        const what = POINT_KINDS.has(this.opts.kind) ? "the y values of each series" : "each series";
        caption.textContent = `A summary of ${what}. The chart has ${total} values, too many to list.`;
        frag.appendChild(caption);
        const thead = document.createElement("thead");
        thead.appendChild(headerRow(["Series", ...SUMMARY_COLUMNS]));
        frag.appendChild(thead);
        const tbody = document.createElement("tbody");
        for (const s of this.opts.series)
        {
            tbody.appendChild(seriesRow(s.label, summarise(isPointSeries(s) ? s.points.map(p => p.y) : s.data)));
        }
        frag.appendChild(tbody);
        return frag;
    }

    // ------------------------------------------------------------------------
    // PRIVATE -- OBSERVERS
    // ------------------------------------------------------------------------

    private installObservers(): void
    {
        // Theme: watch <html>[data-bs-theme] (themetoggle.ts:219 writer).
        if (typeof MutationObserver === "function")
        {
            this.themeObserver = new MutationObserver(() =>
            {
                // A theme flip is rare, so this is not high-frequency work
                // by the rule in scripts/trace-scan.mjs. It is traced for
                // consistency with the ResizeObserver below, because a
                // reader comparing the two would otherwise read the gap as
                // an oversight.
                logTrace("theme observer fired");
                this.handleThemeChange();
            });
            this.themeObserver.observe(document.documentElement, {
                attributes: true,
                attributeFilter: ["data-bs-theme"],
            });
        }
        if (typeof ResizeObserver === "function")
        {
            this.resizeObserver = new ResizeObserver(() =>
            {
                // No payload. Reading the entry's rect here would be a
                // forced reflow inside the callback that reports one.
                logTrace("resize observer fired");
                this.scheduleResize();
            });
            this.resizeObserver.observe(this.opts.container);
        }
    }

    private scheduleResize(): void
    {
        if (this.resizeTimer)
        {
            clearTimeout(this.resizeTimer);
        }
        this.resizeTimer = setTimeout(() =>
        {
            this.resizeTimer = null;
            if (this.chart) { this.chart.resize(); }
        }, RESIZE_DEBOUNCE_MS);
    }

    private handleThemeChange(): void
    {
        if (this.destroyed || !this.chart)
        {
            return;
        }
        // Rebuild config in place; same data, new colours.
        const theme = readThemeColours();
        const cfg = buildChartConfig(this.opts, theme, false, this.pointer, this.expanded) as {
            data: Record<string, unknown>;
            options: Record<string, unknown>;
        };
        const existing = (this.chart as unknown as {
            config: { data: Record<string, unknown>;
                options: Record<string, unknown> };
        }).config;
        existing.data = cfg.data;
        existing.options = cfg.options;
        this.chart.update("none");
        // New options drop the zoom, which the plugin keeps in the scale's options.
        this.restoreView();
    }

    // ------------------------------------------------------------------------
    // PRIVATE -- STATE
    // ------------------------------------------------------------------------

    private refreshState(): void
    {
        if (!this.rootEl) { return; }
        const state = this.opts.state as ChartPanelState;
        setAttr(this.rootEl, "data-state", state);
        if (state === "loading")
        {
            setAttr(this.rootEl, "aria-busy", "true");
        }
        else
        {
            this.rootEl.removeAttribute("aria-busy");
        }
        this.removeOverlay();
        if (state === "ready")
        {
            this.rebuildChart(true);
            return;
        }
        // Non-ready state: drop the chart and show the overlay instead.
        this.destroyChartOnly();
        this.appendOverlay(state);
    }

    private appendOverlay(state: ChartPanelState): void
    {
        if (state === "ready") { return; }
        if (state === "loading")
        {
            const sk = createElement("div", ["chartpanel-skeleton"]);
            setAttr(sk, "aria-hidden", "true");
            (this.rootEl as HTMLElement).appendChild(sk);
            this.overlayEl = sk;
            return;
        }
        if (state === "empty")
        {
            const e = createElement("div", ["chartpanel-empty"],
                this.opts.emptyText ?? "No data");
            (this.rootEl as HTMLElement).appendChild(e);
            this.overlayEl = e;
            return;
        }
        // error
        const wrap = createElement("div", ["chartpanel-error"]);
        const icon = createElement("span", ["chartpanel-error-icon"], "!");
        setAttr(icon, "aria-hidden", "true");
        const msg = createElement("span", ["chartpanel-error-text"],
            this.opts.errorText ?? "Failed to render chart");
        wrap.appendChild(icon);
        wrap.appendChild(msg);
        (this.rootEl as HTMLElement).appendChild(wrap);
        this.overlayEl = wrap;
    }

    private removeOverlay(): void
    {
        if (this.overlayEl)
        {
            this.overlayEl.remove();
            this.overlayEl = null;
        }
    }

    // ------------------------------------------------------------------------
    // PRIVATE -- CHART INSTANCE LIFECYCLE
    // ------------------------------------------------------------------------

    private rebuildChart(animate: boolean): void
    {
        this.destroyChartOnly();
        const Ctor = getChartCtor();
        if (!Ctor)
        {
            this.renderMissingDependencyError();
            return;
        }
        if (!this.canvasEl)
        {
            return;
        }
        const missing = this.missingPart();
        if (missing !== null)
        {
            this.renderMissingPartError(missing);
            return;
        }
        // A chart that no longer needs a missing part draws again, and its error goes (#359). A loading, empty or error
        // state keeps its overlay.
        if (this.overlayEl?.classList.contains("chartpanel-error-missing-dep")) { this.removeOverlay(); }
        this.ensureCard();
        if (zooms(this.opts)) { this.ensureSlider(); }
        try
        {
            const calm = prefersReducedMotion() || countValues(this.opts.series) > ANIMATE_MAX_VALUES;
            const cfg = buildChartConfig(this.opts, readThemeColours(), animate && !calm, this.pointer, this.expanded);
            const chart = new Ctor(this.canvasEl, cfg);
            // Chart.js only logs when it gets no drawing context from the canvas, and hands back a chart with no
            // canvas that throws on its next update. That is a failure to draw, so it shows as one.
            if (!chart.canvas)
            {
                throw new Error("Chart.js could not get a drawing context from the canvas.");
            }
            this.chart = chart;
            this.restoreView();
        }
        catch (e)
        {
            logError("Chart construction failed:", e);
            this.renderRuntimeError(e);
        }
    }

    private destroyChartOnly(): void
    {
        // The plugin's hover state goes with the chart, so no leave hook follows.
        this.markerHovered = false;
        this.card?.hide();
        if (this.chart)
        {
            try { this.chart.destroy(); }
            catch (e) { logError("Chart destroy failed:", e); }
            this.chart = null;
        }
    }

    /**
     * True when new series can replace the old in place: the same ids, each the same sort of series, drawn the same
     * way and on the same axis. Anything else rebuilds the chart.
     */
    private sameShape(series: AnySeries[]): boolean
    {
        if (series.length !== this.opts.series.length)
        {
            return false;
        }
        return series.every((s, i) =>
        {
            const old = this.opts.series[i];
            if (s.id !== old.id || isPointSeries(s) !== isPointSeries(old)) { return false; }
            if (isPointSeries(s) || isPointSeries(old)) { return true; }
            return s.type === old.type && s.axis === old.axis;
        });
    }

    // ------------------------------------------------------------------------
    // PRIVATE -- ERROR RENDERING (literate; per LITERATE_ERRORS.md)
    // ------------------------------------------------------------------------

    private renderMissingDependencyError(): void
    {
        if (!this.rootEl) { return; }
        this.removeOverlay();
        const wrap = createElement("div", ["chartpanel-error",
            "chartpanel-error-missing-dep"]);
        const title = createElement("strong", [],
            "Chart.js is not loaded.");
        const detail = createElement("div", ["chartpanel-error-detail"],
            "ChartPanel requires window.Chart (Chart.js >= 4.4, < 5). " +
            "Add the Chart.js UMD <script> before chartpanel.js. " +
            "See ADR-130 in agentknowledge/decisions.yaml.");
        wrap.appendChild(title);
        wrap.appendChild(detail);
        this.rootEl.appendChild(wrap);
        this.overlayEl = wrap;
        logError("window.Chart is missing — Chart.js not loaded.");
    }

    /** The part the chart's time axis, lines, bands or markers need and lacks, or null when none is missing. */
    private missingPart(): MissingPart | null
    {
        if (timeAxis(this.opts) && !dateAdapterLoaded()) { return "adapter"; }
        if (zooms(this.opts) && window.ChartZoom === undefined) { return "zoom"; }
        if (zooms(this.opts) && window.createSlider === undefined) { return "slider"; }
        if (wantsReferences(this.opts) && !annotationPluginLoaded()) { return "plugin"; }
        if (wantsMarkers(this.opts) && window.createHoverCard === undefined) { return "hovercard"; }
        return null;
    }

    private renderMissingPartError(part: MissingPart): void
    {
        if (!this.rootEl) { return; }
        this.removeOverlay();
        const wrap = createElement("div", ["chartpanel-error", "chartpanel-error-missing-dep"]);
        if (part === "adapter")
        {
            wrap.appendChild(createElement("strong", [], "The Chart.js date adapter is not loaded."));
            wrap.appendChild(createElement("div", ["chartpanel-error-detail"],
                "A chart with a time axis needs a date adapter for Chart.js. "
                + "Add /lib/luxon and /lib/chartjs-adapter-luxon after Chart.js and before chartpanel.js."));
            logError("No Chart.js date adapter is loaded, and the chart has a time axis.");
        }
        else if (part === "plugin")
        {
            wrap.appendChild(createElement("strong", [], "The chart annotation plugin is not loaded."));
            wrap.appendChild(createElement("div", ["chartpanel-error-detail"],
                "A chart with lines, bands or markers needs window[\"chartjs-plugin-annotation\"]. "
                + "Add /lib/chartjs-plugin-annotation after Chart.js and before chartpanel.js."));
            logError("window[\"chartjs-plugin-annotation\"] is missing, and the chart has lines, bands or markers.");
        }
        else if (part === "zoom")
        {
            wrap.appendChild(createElement("strong", [], "The chart zoom plugin is not loaded."));
            wrap.appendChild(createElement("div", ["chartpanel-error-detail"],
                "A zoomable chart needs window.ChartZoom. "
                + "Add /lib/chartjs-plugin-zoom after Chart.js and before chartpanel.js."));
            logError("window.ChartZoom is missing, and the chart is zoomable.");
        }
        else if (part === "slider")
        {
            wrap.appendChild(createElement("strong", [], "Slider is not loaded."));
            wrap.appendChild(createElement("div", ["chartpanel-error-detail"],
                "A zoomable chart shows a range slider of its times, and needs window.createSlider. "
                + "Add slider.js and slider.css before chartpanel.js."));
            logError("window.createSlider is missing, and the chart is zoomable.");
        }
        else
        {
            wrap.appendChild(createElement("strong", [], "HoverCard is not loaded."));
            wrap.appendChild(createElement("div", ["chartpanel-error-detail"],
                "A chart with markers shows their details in a HoverCard, and needs window.createHoverCard. "
                + "Add hovercard.js and hovercard.css before chartpanel.js."));
            logError("window.createHoverCard is missing, and the chart has markers.");
        }
        this.rootEl.appendChild(wrap);
        this.overlayEl = wrap;
    }

    private renderRuntimeError(e: unknown): void
    {
        if (!this.rootEl) { return; }
        this.removeOverlay();
        const msg = (e instanceof Error) ? e.message : String(e);
        const wrap = createElement("div", ["chartpanel-error"]);
        const title = createElement("strong", [],
            "ChartPanel failed to render.");
        const detail = createElement("div", ["chartpanel-error-detail"], msg);
        wrap.appendChild(title);
        wrap.appendChild(detail);
        this.rootEl.appendChild(wrap);
        this.overlayEl = wrap;
    }
}

// ============================================================================
// DATA CHECKS AND THE CHOICE
// ============================================================================

/**
 * Throws on data the kind cannot draw: points where it takes values, or values where it takes points, a pie,
 * donut, polar or waterfall chart with other than one series, a waterfall total that is not 0, a bubble with no
 * radius, and a negative value in a percent stack. An option that a kind does not read is not an error, and is
 * ignored.
 */
function checkData(
    kind: ChartPanelKind, categories: string[], series: unknown, opts: GivenOptions
): asserts series is AnySeries[]
{
    if (!Array.isArray(series))
    {
        throw new Error(`${LOG_PREFIX} series must be an array of series.`);
    }
    const points = takesPoints(opts);
    for (const s of series as AnySeries[])
    {
        if (points !== isPointSeries(s))
        {
            const what = timeAxis(opts) ? `${kind} chart with a time axis` : `${kind} chart`;
            throw new Error(`${LOG_PREFIX} series "${s.id}": a ${what} takes `
                + (points ? "points: [{ x, y }], in place of data."
                    : "data: one number per category, not points."));
        }
        const noRadius = (p: ChartPanelPoint): boolean => !(Number.isFinite(p.r) && (p.r as number) >= 0);
        if (isPointSeries(s) && kind === "bubble" && s.points.some(noRadius))
        {
            throw new Error(`${LOG_PREFIX} series "${s.id}": each point of a bubble chart needs r, `
                + "its radius, of 0 or more.");
        }
    }
    if (kind === "waterfall") { checkWaterfall(categories, series as ChartPanelSeries[], opts.totals ?? []); }
    if (SLICE_KINDS.has(kind) && series.length !== 1)
    {
        throw new Error(`${LOG_PREFIX} a ${kind} chart takes one series, and was given ${series.length}. `
            + "Each category is a slice of it.");
    }
    // A time axis ignores stack (T4), and its series have points, not data (#369).
    if ((kind === "bar" || kind === "area") && opts.stack === "percent" && !timeAxis(opts))
    {
        const negative = (series as ChartPanelSeries[]).find(s => s.data.some(v => v < 0));
        if (negative)
        {
            throw new Error(`${LOG_PREFIX} series "${negative.id}": a percent stack shows shares of a total, `
                + "so its values must be 0 or more.");
        }
    }
}

/**
 * The series with each time read into milliseconds, once, when the data is set (Z2). Throws on a time or a value
 * Chart.js cannot draw or downsample: one that is not a time or not finite, or out of order. Off a time axis, the
 * series as given.
 */
function readTimes(opts: GivenOptions, series: AnySeries[]): AnySeries[]
{
    if (!timeAxis(opts)) { return series; }
    return (series as unknown as ChartPanelTimeSeries[]).map(s =>
    {
        const points = s.points.map((p, i) =>
        {
            const x = timeOf(opts, p.x, `series "${s.id}" point ${i}`);
            if (!Number.isFinite(x))
            {
                const given = typeof p.x === "string" ? JSON.stringify(p.x) : String(p.x);
                throw new Error(`${LOG_PREFIX} series "${s.id}": point ${i}'s x, ${given}, is not a `
                    + `time. Give ${TIME_FORMS}.`);
            }
            if (!Number.isFinite(p.y))
            {
                throw new Error(`${LOG_PREFIX} series "${s.id}": point ${i}'s y, ${p.y}, must be a finite number.`);
            }
            return { x, y: p.y };
        });
        points.forEach((p, i) =>
        {
            if (i > 0 && p.x < points[i - 1].x)
            {
                throw new Error(`${LOG_PREFIX} series "${s.id}": on a time axis the points must be in time order. `
                    + `Point ${i} comes before point ${i - 1}.`);
            }
        });
        return { ...s, points };
    });
}

/** Throws on a time zone Luxon does not know, and on one given without Luxon (Z4). */
function checkZones(opts: GivenOptions): void
{
    if (!timeAxis(opts)) { return; }
    for (const name of ["timeZone", "dataTimeZone"] as const)
    {
        const zone = opts.xAxis?.[name];
        if (zone === undefined || zone === "local") { continue; }
        if (!luxonFor(`xAxis.${name}`).Info.isValidIANAZone(zone))
        {
            throw new Error(`${LOG_PREFIX} xAxis.${name} is "${zone}", which is not a time zone. Give "local", "UTC", `
                + "or an IANA zone such as \"Asia/Kolkata\".");
        }
    }
}

function checkWaterfall(categories: string[], series: ChartPanelSeries[], totals: string[]): void
{
    if (series.length !== 1)
    {
        throw new Error(`${LOG_PREFIX} a waterfall chart takes one series, and was given ${series.length}.`);
    }
    for (const name of totals)
    {
        const at = categories.indexOf(name);
        if (at < 0)
        {
            throw new Error(`${LOG_PREFIX} totals names "${name}", which is not one of the categories.`);
        }
        if (series[0].data[at] !== 0)
        {
            throw new Error(`${LOG_PREFIX} the total "${name}" has the value ${series[0].data[at]}. `
                + "Give each total the value 0: the chart works out the running total.");
        }
    }
}

/**
 * True when a date adapter has set Chart.js's `_adapters._date`. Chart.js's own throws "not implemented" from each
 * method until one does (T10). Called only once window.Chart is known to be there.
 */
function dateAdapterLoaded(): boolean
{
    const Chart = window.Chart as unknown as { _adapters: { _date: new (o: object) => { formats(): unknown } } };
    try
    {
        new Chart._adapters._date({}).formats();
        return true;
    }
    catch
    {
        return false;
    }
}

/** True when the chartjs-plugin-annotation script has loaded. It registers itself with Chart.js as it loads. */
function annotationPluginLoaded(): boolean
{
    return window["chartjs-plugin-annotation"] !== undefined;
}

/**
 * Throws on lines or bands a kind cannot draw: a position that is not a finite number on a value axis or a scatter
 * or bubble chart's x axis, a position that is not a category name on an axis of categories, "y2" on a kind other
 * than combo, and two with one id. A kind with no straight axis ignores them, as it ignores an option it does not
 * read.
 */
function checkReferences(
    opts: GivenOptions, slot: "lines" | "bands", list: unknown
): asserts list is Array<ChartPanelLine | ChartPanelBand>
{
    const kind = opts.kind;
    if (!Array.isArray(list))
    {
        throw new Error(`${LOG_PREFIX} ${slot} must be an array.`);
    }
    if (!REFERENCE_KINDS.has(kind)) { return; }
    const ids = new Set<string>();
    for (const item of list as Array<ChartPanelLine & ChartPanelBand>)
    {
        if (ids.has(item.id))
        {
            throw new Error(`${LOG_PREFIX} ${slot}: two have the id "${item.id}". Give each its own id.`);
        }
        ids.add(item.id);
        const axis = item.axis ?? "y";
        if (axis === "y2" && kind !== "combo")
        {
            throw new Error(`${LOG_PREFIX} ${slot} "${item.id}": only a combo chart has the axis "y2".`);
        }
        const time = axis === "x" && timeAxis(opts);
        const names = axis === "x" && !takesPoints(opts);
        const places = slot === "lines" ? [item.value] : [item.from, item.to];
        for (const v of places)
        {
            const fits = time ? Number.isFinite(timeOf(opts, v, `${slot} "${item.id}"`))
                : names ? typeof v === "string" : (typeof v === "number" && Number.isFinite(v));
            if (!fits)
            {
                throw new Error(`${LOG_PREFIX} ${slot} "${item.id}": on this axis a position is `
                    + (time ? `a time: ${TIME_FORMS}.` : names ? "a category name." : "a finite number."));
            }
        }
    }
}

/**
 * Throws on markers a kind cannot draw: a list that is not an array, two with one id, an `at` that is not a category
 * name, or on a time axis a finite time, and a label that is not a string. A kind with no axis of categories or time
 * ignores them, as it ignores an option it does not read.
 */
function checkMarkers(opts: GivenOptions, list: unknown): asserts list is ChartPanelMarker[]
{
    const kind = opts.kind;
    if (!Array.isArray(list))
    {
        throw new Error(`${LOG_PREFIX} markers must be an array.`);
    }
    if (!MARKER_KINDS.has(kind)) { return; }
    const ids = new Set<string>();
    for (const m of list as ChartPanelMarker[])
    {
        if (ids.has(m.id))
        {
            throw new Error(`${LOG_PREFIX} markers: two have the id "${m.id}". Give each its own id.`);
        }
        ids.add(m.id);
        const fits = timeAxis(opts) ? Number.isFinite(placeOf(opts, m)) : typeof m.at === "string";
        if (!fits)
        {
            throw new Error(`${LOG_PREFIX} markers "${m.id}": at is `
                + (timeAxis(opts) ? `a time: ${TIME_FORMS}.` : "a category name."));
        }
        if (typeof m.label !== "string")
        {
            throw new Error(`${LOG_PREFIX} markers "${m.id}": a marker needs a label, its name.`);
        }
    }
}

/** The choice of item `index` in series `dataset`, a fresh object each time. */
function selectionOf(opts: HeldOptions, dataset: number, index: number): ChartPanelSelection
{
    const s = opts.series[dataset];
    if (isPointSeries(s))
    {
        const p = s.points[index];
        return { seriesId: s.id, seriesLabel: s.label, index, category: null, value: timeAxis(opts) ? p.y : null,
            point: p.r === undefined ? { x: p.x, y: p.y } : { x: p.x, y: p.y, r: p.r } };
    }
    const step = opts.kind === "waterfall" ? waterfallSteps(opts)[index] : null;
    const value = step && step.look === "total" ? step.running : s.data[index];
    return { seriesId: s.id, seriesLabel: s.label, index, category: opts.categories[index] ?? null, value,
        point: null };
}

// ============================================================================
// CONVENIENCE FACTORY
// ============================================================================

// @entrypoint
// ⚓ createChartPanel
export function createChartPanel(
    options: ChartPanelOptions
): ChartPanelHandle
{
    // ERR-2. AGENTS.md: a missing option throws, it does not
    // get a silent default. This used to reach the field and
    // crash a frame later with a TypeError that names the line
    // rather than the thing the caller left out. Absent means
    // undefined, so an empty array or a zero is present.
    if (options.kind === undefined)
    {
        throw new Error(
            `${LOG_PREFIX} options.kind is required. `
            + "Pass it when creating the ChartPanel.");
    }

    if (options.ariaLabel === undefined)
    {
        throw new Error(
            `${LOG_PREFIX} options.ariaLabel is required. `
            + "Pass it when creating the ChartPanel.");
    }
    if (options.categories === undefined)
    {
        throw new Error(
            `${LOG_PREFIX} options.categories is required. `
            + "Pass it when creating the ChartPanel.");
    }

    if (options.series === undefined)
    {
        throw new Error(
            `${LOG_PREFIX} options.series is required. `
            + "Pass it when creating the ChartPanel.");
    }

    // ERR-1. A caller that named a container asked for that container.
    // `options.container.appendChild` on a null container used to throw
    // "Cannot read properties of null", which names the line that broke
    // rather than the thing the caller got wrong.
    if (!options.container)
    {
        throw new Error(
            `${LOG_PREFIX} options.container was not an element. `
            + "Pass the element to mount into, and check it for null before you do.");
    }

    return new ChartPanel(options);
}

// ============================================================================
// GLOBAL EXPORTS (for IIFE consumers)
// ============================================================================

window["createChartPanel"] =
    createChartPanel;
