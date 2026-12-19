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
 *    [[CodeEditor (ADR-028 precedent)]]
 * FLOW: [Consumer] -> [createChartPanel()] -> [DOM root + canvas + Chart.js]
 * ----------------------------------------------------------------------------
 */

// @entrypoint

// ============================================================================
// PUBLIC TYPES
// ============================================================================

export type ChartPanelKind = "bar" | "line" | "area" | "sparkline";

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
     *  stable palette across seriesIndex. */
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
}

export interface ChartPanelOptions
{
    container: HTMLElement;
    /** Chart type: "bar", "line", "area" or "sparkline". Required. */
    kind: ChartPanelKind;

    /** The x-axis labels, one per data point. Required. */
    categories: string[];
    /** The data series: each has an id, a label, one number per category, and an optional colour intent. */
    series: ChartPanelSeries[];

    /** The y-axis: min, max, whole numbers only, a label, and grid lines. */
    yAxis?: ChartPanelYAxis;
    /** The x-axis: a label, grid lines, and label rotation (0, 45 or 90). */
    xAxis?: ChartPanelXAxis;

    /** Shows the legend. Default: shown when there is more than one series. */
    showLegend?: boolean;
    /** Prints each value on its bar or point. */
    showValueLabels?: boolean;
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
    setData(categories: string[], series: ChartPanelSeries[]): void;
    setState(state: ChartPanelState, errorText?: string): void;
    resize(): void;
    exportPNG(): Promise<Blob>;
    getRootElement(): HTMLElement | null;
    /** Opens the chart to fill the window. */
    expand(): void;
    /** Puts an expanded chart back in its place. */
    collapse(): void;
    /** True while the chart fills the window. */
    isExpanded(): boolean;
    destroy(): void;
}

// ============================================================================
// MINIMAL CHART.JS SHAPE (we only call a tiny surface)
// ============================================================================

interface ChartLike
{
    update: (mode?: string) => void;
    resize: () => void;
    destroy: () => void;
    canvas: HTMLCanvasElement;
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

const PALETTE_INTENTS: ChartPanelIntent[] =
    ["primary", "info", "success", "warning", "danger", "neutral"];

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

function pickIntentForIndex(
    s: ChartPanelSeries, idx: number
): ChartPanelIntent
{
    if (s.intent)
    {
        return s.intent;
    }
    return PALETTE_INTENTS[idx % PALETTE_INTENTS.length];
}

/** The number of values in all the series together. */
function countValues(series: ChartPanelSeries[]): number
{
    let n = 0;
    for (const s of series) { n += s.data.length; }
    return n;
}

function buildDataset(
    s: ChartPanelSeries, idx: number, kind: ChartPanelKind,
    smoothing: "none" | "monotone"
): Record<string, unknown>
{
    const intent = pickIntentForIndex(s, idx);
    const colour = resolveIntentColour(intent);
    const isLineLike = kind === "line" || kind === "area"
        || kind === "sparkline";
    const dense = s.data.length > DOTS_MAX_POINTS;
    return {
        label: s.label,
        data: s.data,
        backgroundColor: colour,
        borderColor: colour,
        borderWidth: isLineLike ? 2 : 0,
        fill: kind === "area",
        tension: (smoothing === "monotone" && !dense) ? 0.35 : 0,
        pointRadius: (kind === "sparkline" || dense) ? 0 : 2,
        pointHoverRadius: kind === "sparkline" ? 0 : 4,
    };
}

function buildYTicks(
    opts: ChartPanelOptions, theme: ThemeColours
): Record<string, unknown>
{
    const fmt = opts.yAxis?.format;
    return {
        color: theme.textMuted,
        stepSize: opts.yAxis?.integer ? 1 : undefined,
        callback: fmt ? (v: unknown) => fmt(Number(v)) : undefined,
    };
}

function buildScales(
    opts: ChartPanelOptions, theme: ThemeColours
): Record<string, Record<string, unknown>>
{
    const isSpark = opts.kind === "sparkline";
    return {
        x: {
            display: !isSpark,
            grid: { display: opts.xAxis?.grid ?? false, color: theme.grid },
            ticks: {
                color: theme.textMuted,
                maxRotation: opts.xAxis?.rotate ?? 0,
                minRotation: opts.xAxis?.rotate ?? 0,
            },
        },
        y: {
            display: !isSpark,
            min: opts.yAxis?.min,
            max: opts.yAxis?.max,
            grid: { display: opts.yAxis?.grid ?? true, color: theme.grid },
            ticks: buildYTicks(opts, theme),
        },
    };
}

function buildPlugins(
    opts: ChartPanelOptions, theme: ThemeColours
): Record<string, unknown>
{
    const wantLegend = opts.showLegend ?? (opts.series.length > 1);
    const isSpark = opts.kind === "sparkline";
    return {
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
        },
    };
}

function buildChartConfig(
    opts: ChartPanelOptions, theme: ThemeColours, animate: boolean
): unknown
{
    const smoothing = opts.smoothing ?? "monotone";
    const datasets = opts.series.map((s, i) =>
        buildDataset(s, i, opts.kind, smoothing));
    const cjsType = (opts.kind === "bar") ? "bar" : "line";
    return {
        type: cjsType,
        data: { labels: opts.categories, datasets },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            animation: animate ? undefined : false,
            scales: buildScales(opts, theme),
            plugins: buildPlugins(opts, theme),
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
export class ChartPanel implements ChartPanelHandle
{
    private readonly instanceId: string;
    private opts: ChartPanelOptions;

    private rootEl: HTMLElement | null = null;
    private canvasEl: HTMLCanvasElement | null = null;
    private overlayEl: HTMLElement | null = null;
    private tableEl: HTMLTableElement | null = null;
    private expandBtn: HTMLButtonElement | null = null;
    private expanded = false;
    private readonly boundKeydown = (e: KeyboardEvent): void => this.handleKeydown(e);

    private chart: ChartLike | null = null;
    private themeObserver: MutationObserver | null = null;
    private resizeObserver: ResizeObserver | null = null;
    private resizeTimer: ReturnType<typeof setTimeout> | null = null;
    private destroyed = false;

    constructor(options: ChartPanelOptions)
    {
        instanceCounter += 1;
        this.instanceId = `chartpanel-${instanceCounter}`;
        this.opts =
        {
            state: "ready",
            fallbackTable: true,
            emptyText: "No data",
            ...options,
        };
        this.build();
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

    public setData(
        categories: string[], series: ChartPanelSeries[]
    ): void
    {
        const sameShape = this.sameSeriesIds(series);
        this.opts.categories = categories;
        this.opts.series = series;
        this.refreshFallbackTable();
        if (!this.chart || !sameShape)
        {
            this.rebuildChart(true);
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
        this.chart.update("none");
    }

    public setState(state: ChartPanelState, errorText?: string): void
    {
        this.opts.state = state;
        if (state === "error")
        {
            this.opts.errorText = errorText;
        }
        this.refreshState();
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
        document.removeEventListener("keydown", this.boundKeydown, true);
        this.tearDownObservers();
        this.destroyChartOnly();
        if (this.rootEl && this.rootEl.parentNode)
        {
            this.rootEl.remove();
        }
        this.rootEl = null;
        this.canvasEl = null;
        this.overlayEl = null;
        this.tableEl = null;
        this.expandBtn = null;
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
        setAttr(wrap, "role", "img");
        setAttr(wrap, "aria-label", this.opts.ariaLabel);
        const canvas = document.createElement("canvas");
        canvas.classList.add("chartpanel-canvas");
        wrap.appendChild(canvas);
        (this.rootEl as HTMLElement).appendChild(wrap);
        this.canvasEl = canvas;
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
        this.resize();
        logDebug(expanded ? "Expanded:" : "Collapsed:", this.instanceId);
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
        const body = (total > TABLE_MAX_VALUES) ? this.buildSummaryRows(total) : this.buildValueRows();
        this.tableEl.appendChild(body);
    }

    private buildValueRows(): DocumentFragment
    {
        const frag = document.createDocumentFragment();
        const thead = document.createElement("thead");
        thead.appendChild(headerRow(["", ...this.opts.categories]));
        frag.appendChild(thead);
        const tbody = document.createElement("tbody");
        for (const s of this.opts.series)
        {
            tbody.appendChild(seriesRow(s.label, s.data.map(v => String(v))));
        }
        frag.appendChild(tbody);
        return frag;
    }

    private buildSummaryRows(total: number): DocumentFragment
    {
        const frag = document.createDocumentFragment();
        const caption = document.createElement("caption");
        caption.textContent = `A summary of each series. The chart has ${total} values, too many to list.`;
        frag.appendChild(caption);
        const thead = document.createElement("thead");
        thead.appendChild(headerRow(["Series", ...SUMMARY_COLUMNS]));
        frag.appendChild(thead);
        const tbody = document.createElement("tbody");
        for (const s of this.opts.series)
        {
            tbody.appendChild(seriesRow(s.label, summarise(s.data)));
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
        const cfg = buildChartConfig(this.opts, theme, false) as {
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
        try
        {
            const calm = prefersReducedMotion() || countValues(this.opts.series) > ANIMATE_MAX_VALUES;
            const cfg = buildChartConfig(this.opts, readThemeColours(), animate && !calm);
            this.chart = new Ctor(this.canvasEl, cfg);
        }
        catch (e)
        {
            logError("Chart construction failed:", e);
            this.renderRuntimeError(e);
        }
    }

    private destroyChartOnly(): void
    {
        if (this.chart)
        {
            try { this.chart.destroy(); }
            catch (e) { logError("Chart destroy failed:", e); }
            this.chart = null;
        }
    }

    private sameSeriesIds(series: ChartPanelSeries[]): boolean
    {
        if (series.length !== this.opts.series.length)
        {
            return false;
        }
        for (let i = 0; i < series.length; i += 1)
        {
            if (series[i].id !== this.opts.series[i].id)
            {
                return false;
            }
        }
        return true;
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
