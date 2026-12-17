/**
 * SPDX-FileCopyrightText: 2026 Priya Vijai Kalyan <priyavijai.kalyan2007@proton.me>
 * SPDX-FileCopyrightText: 2026 Outcrop Inc
 * SPDX-License-Identifier: MIT
 * Created: 2026-12-16
 */
/*
 * ----------------------------------------------------------------------------
 * ⚓ COMPONENT: UptimeBar
 * 📜 PURPOSE: A row of thin segments, one per day or hour, each colored and
 *    patterned by the service's status, with the overall availability, and a
 *    hover card per segment (specs/uptimebar.prd.md,
 *    MASTER_COMPONENT_LIST.md 31.5.5).
 * 🔗 RELATES: [[StatusBadge]], [[HoverCard]], [[Readout]]
 * ⚡ FLOW: [segments] -> [join to fit the width] -> [render]
 *          [hover | focus | tap] -> [HoverCard]; [click | Enter] -> [onSelect]
 * 🔒 SECURITY: No innerHTML. Text is set as text; the card's content goes
 *    through HoverCard, which sets text.
 * ----------------------------------------------------------------------------
 */

import type { HoverCardContent, HoverCardHandle, attachHoverCard, createHoverCard } from "../hovercard/hovercard";

// @entrypoint

// ============================================================================
// CONSTANTS
// ============================================================================

/** Log prefix for all console messages from this component. */
const LOG_PREFIX = "[UptimeBar]";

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

const CLS = "uptimebar";

const STATUSES = ["operational", "degraded", "down", "maintenance", "unknown"] as const;
const PERIODS = ["day", "hour"] as const;

/** U9. The worst status wins when segments are joined; unknown says the least. */
const STATUS_RANK: Record<UptimeStatus, number> = { unknown: 0, operational: 1, maintenance: 2, degraded: 3, down: 4 };

/** U9. The narrowest a segment gets, in pixels, before neighbors are joined. */
const MIN_SEGMENT_PX = 3;

/** The gap between segments, in pixels; uptimebar.scss uses the same. */
const SEGMENT_GAP_PX = 2;

const DEFAULT_DECIMALS = 2;
const MAX_DECIMALS = 6;
const MS_PER_DAY = 86_400_000;

const DEFAULT_LABELS: Required<UptimeBarLabels> = {
    operational: "Operational", degraded: "Degraded", down: "Down", maintenance: "Maintenance",
    unknown: "No data", uptime: "uptime", incident: "incident", incidents: "incidents", today: "Today",
    daysAgo: "{n} days ago", availability: "Availability",
};

const BADGE_VARIANTS: Record<UptimeStatus, "success" | "warning" | "danger" | "info" | "secondary"> = {
    operational: "success", degraded: "warning", down: "danger", maintenance: "info", unknown: "secondary",
};

// ============================================================================
// INTERFACES
// ============================================================================

/** A period's status: StatusBadge's names, or unknown for no data. */
export type UptimeStatus = typeof STATUSES[number];

/** One period: a day or an hour. */
export interface UptimeSegment
{
    /** The start of the period. */
    start: Date;
    /** The status in the period. */
    status: UptimeStatus;
    /** The availability in the period, a percentage from 0 to 100. */
    availability?: number;
    /** Short titles of the incidents in the period. */
    incidents?: string[];
}

/** The words shown and read, so a host can translate them. */
export interface UptimeBarLabels
{
    operational?: string;
    degraded?: string;
    down?: string;
    maintenance?: string;
    /** The name of a period with no data. Default "No data". */
    unknown?: string;
    /** After the overall percentage. Default "uptime". */
    uptime?: string;
    incident?: string;
    incidents?: string;
    /** Under the last segment when it is today. Default "Today". */
    today?: string;
    /** Under the first segment, with {n} for the number of days. Default "{n} days ago". */
    daysAgo?: string;
    /** The hover card's availability row. Default "Availability". */
    availability?: string;
}

/** Options for createUptimeBar (specs/uptimebar.prd.md section 3). */
export interface UptimeBarOptions
{
    /** The service's name, such as "API". */
    label: string;

    /** The periods, oldest first. */
    segments: UptimeSegment[];

    /** A day or an hour per segment. Default "day". */
    period?: "day" | "hour";

    /** The overall availability, a percentage. Default: the mean of the segments that have one. */
    overall?: number;

    /** Decimals of a percentage, from 0 to 6. Default 2. */
    decimals?: number;

    /** The locale for dates and numbers, such as "de-DE". Default: the browser's. */
    locale?: string;

    /** The words for each status and part. */
    labels?: UptimeBarLabels;

    /** More CSS classes for the root element. */
    cssClass?: string;

    /** Fires when the person picks a segment; a joined segment covers several periods. */
    onSelect?: (segment: UptimeSegment) => void;
}

/** The handle createUptimeBar returns. */
export interface UptimeBarHandle
{
    /** Replaces the periods, and the overall percentage when given. */
    setSegments(segments: UptimeSegment[], overall?: number): void;
    /** The overall percentage shown, or null when no segment has an availability. */
    getOverall(): number | null;
    /** Focuses the current segment. */
    focus(): void;
    getElement(): HTMLElement;
    destroy(): void;

    /** The surface contract: UptimeBar has no data slots, so this throws. */
    setData(slot: string, value: unknown): void;
    /** Subscribes to "select", with the segment. Returns the unsubscribe. */
    on(channel: string, handler: (payload: unknown) => void): () => void;
    /** UptimeBar keeps no view state, so this is an empty record. */
    getState(): Record<string, unknown>;
    /** UptimeBar keeps no view state, so this does nothing. */
    setState(state: Record<string, unknown>): void;
}

/** HoverCard's two factories, read from window once the factory has checked them. */
interface HoverCardFactories
{
    create: typeof createHoverCard;
    attach: typeof attachHoverCard;
}

/** One segment as drawn: a period, or several joined (U9). */
interface Shown
{
    segment: UptimeSegment;
    /** The start of the last period, for a joined segment. */
    end: Date | null;
}

// ============================================================================
// HELPERS
// ============================================================================

function checkPercent(value: unknown, what: string): void
{
    if (value === undefined) { return; }

    if (typeof value !== "number" || !Number.isFinite(value) || value < 0 || value > 100)
    {
        throw new Error(`${LOG_PREFIX} ${what} is ${String(value)}; pass a percentage from 0 to 100.`);
    }
}

function checkSegments(segments: unknown, where: string): asserts segments is UptimeSegment[]
{
    if (!Array.isArray(segments))
    {
        throw new Error(`${LOG_PREFIX} ${where}: segments is required. Pass an array of { start, status }.`);
    }

    segments.forEach((s: UptimeSegment, i) =>
    {
        if (!(s?.start instanceof Date) || Number.isNaN(s.start.getTime()))
        {
            throw new Error(`${LOG_PREFIX} ${where}: segments[${i}].start is ${String(s?.start)}; `
                + "pass a valid Date, such as new Date(\"2026-03-12\").");
        }

        if (!(STATUSES as readonly string[]).includes(s.status))
        {
            throw new Error(`${LOG_PREFIX} ${where}: segments[${i}].status is "${String(s.status)}"; `
                + `use one of ${STATUSES.join(", ")}.`);
        }

        checkPercent(s.availability, `${where}: segments[${i}].availability`);
    });
}

/** U4. The mean availability of the segments that have one, leaving out unknown. */
function meanAvailability(segments: UptimeSegment[]): number | null
{
    const known = segments.filter((s) => s.status !== "unknown" && s.availability !== undefined);

    return known.length === 0 ? null : known.reduce((sum, s) => sum + s.availability!, 0) / known.length;
}

/** U9. Joins neighbors into groups of `size`: the worst status, the mean availability, every incident. */
function join(segments: UptimeSegment[], size: number): Shown[]
{
    if (size <= 1) { return segments.map((segment) => ({ segment, end: null })); }

    const shown: Shown[] = [];

    for (let i = 0; i < segments.length; i += size)
    {
        const part = segments.slice(i, i + size);
        const status = part.reduce<UptimeStatus>((worst, s) =>
            (STATUS_RANK[s.status] > STATUS_RANK[worst] ? s.status : worst), "unknown");
        const availability = meanAvailability(part);

        shown.push({
            segment: {
                start: part[0].start,
                status,
                ...(availability === null ? {} : { availability }),
                incidents: part.flatMap((s) => s.incidents ?? []),
            },
            end: part.length > 1 ? part[part.length - 1].start : null,
        });
    }

    return shown;
}

// ============================================================================
// IMPLEMENTATION
// ============================================================================

class UptimeBarImpl implements UptimeBarHandle
{
    private readonly opts: UptimeBarOptions;
    private readonly labels: Required<UptimeBarLabels>;
    private readonly percent: Intl.NumberFormat;
    private readonly dateFormat: Intl.DateTimeFormat;
    private readonly handlers = new Set<(payload: unknown) => void>();
    private readonly hoverCard: HoverCardHandle;
    private readonly attach: typeof attachHoverCard;
    private readonly resizeObserver: ResizeObserver;

    private readonly root: HTMLElement;
    private readonly overallEl: HTMLElement;
    private readonly track: HTMLElement;
    private readonly firstEl: HTMLElement;
    private readonly lastEl: HTMLElement;

    private segments: UptimeSegment[];
    private overall: number | null;
    private shown: Shown[] = [];
    private groupSize = 1;
    private current = 0;
    private detachers: Array<() => void> = [];
    private destroyed = false;

    constructor(container: HTMLElement, opts: UptimeBarOptions, card: HoverCardFactories)
    {
        this.opts = opts;
        this.labels = { ...DEFAULT_LABELS, ...opts.labels };
        const decimals = opts.decimals ?? DEFAULT_DECIMALS;
        this.percent = new Intl.NumberFormat(opts.locale, { minimumFractionDigits: decimals,
            maximumFractionDigits: decimals });
        this.dateFormat = new Intl.DateTimeFormat(opts.locale, opts.period === "hour"
            ? { dateStyle: "medium", timeStyle: "short" } : { dateStyle: "medium" });
        this.segments = [...opts.segments];
        this.overall = opts.overall ?? meanAvailability(this.segments);
        this.hoverCard = card.create({ placement: "top" });
        this.attach = card.attach;

        this.root = document.createElement("div");
        this.root.className = CLS;
        if (opts.cssClass) { this.root.classList.add(...opts.cssClass.split(/\s+/).filter(Boolean)); }
        this.root.setAttribute("role", "group");

        const head = document.createElement("div");
        head.className = `${CLS}-head`;
        const labelEl = document.createElement("span");
        labelEl.className = `${CLS}-label`;
        labelEl.textContent = opts.label;
        this.overallEl = document.createElement("span");
        this.overallEl.className = `${CLS}-overall`;
        head.append(labelEl, this.overallEl);

        this.track = document.createElement("div");
        this.track.className = `${CLS}-track`;
        this.track.addEventListener("keydown", (e) => this.onKeyDown(e));
        this.track.addEventListener("click", (e) => this.onClick(e));

        const foot = document.createElement("div");
        foot.className = `${CLS}-foot`;
        this.firstEl = document.createElement("span");
        this.lastEl = document.createElement("span");
        foot.append(this.firstEl, this.lastEl);

        this.root.append(head, this.track, foot);
        container.appendChild(this.root);

        // U9. Fewer, wider segments when the bar narrows.
        this.resizeObserver = new ResizeObserver(() => this.onResize());
        this.resizeObserver.observe(this.track);

        this.render();
    }

    // ── Public ──────────────────────────────────────────────────────────

    setSegments(segments: UptimeSegment[], overall?: number): void
    {
        if (this.destroyed) { return; }

        checkSegments(segments, "setSegments");
        checkPercent(overall, "setSegments: overall");
        this.segments = [...segments];
        this.overall = overall ?? meanAvailability(this.segments);
        this.render();
    }

    getOverall(): number | null
    {
        return this.overall;
    }

    focus(): void
    {
        this.segmentEl(this.current)?.focus();
    }

    getElement(): HTMLElement
    {
        return this.root;
    }

    destroy(): void
    {
        if (this.destroyed) { return; }

        this.destroyed = true;
        this.resizeObserver.disconnect();
        this.detachAll();
        this.hoverCard.destroy();
        this.handlers.clear();
        this.root.remove();
        logDebug("destroyed");
    }

    // ── Surface contract (U11) ──────────────────────────────────────────

    setData(slot: string, _value: unknown): void
    {
        throw new Error(`${LOG_PREFIX} setData("${slot}"): UptimeBar has no data slots. Use setSegments().`);
    }

    on(channel: string, handler: (payload: unknown) => void): () => void
    {
        if (channel !== "select")
        {
            throw new Error(`${LOG_PREFIX} on("${channel}"): the only channel is "select".`);
        }

        this.handlers.add(handler);

        return () => { this.handlers.delete(handler); };
    }

    getState(): Record<string, unknown>
    {
        return {};
    }

    setState(_state: Record<string, unknown>): void
    {
        // No view state to restore.
    }

    // ── Input ───────────────────────────────────────────────────────────

    /** U6. One tab stop; the arrows, Home and End move; Enter and Space select. */
    private onKeyDown(e: KeyboardEvent): void
    {
        if (typeof e.key !== "string") { return; }

        const last = this.shown.length - 1;
        const moves: Record<string, number> = {
            ArrowRight: this.current + 1, ArrowLeft: this.current - 1, Home: 0, End: last,
        };

        if (e.key in moves)
        {
            e.preventDefault();
            this.moveTo(Math.min(last, Math.max(0, moves[e.key])));
            return;
        }

        if (e.key === "Enter" || e.key === " ")
        {
            e.preventDefault();
            this.select(this.current);
        }
    }

    private onClick(e: MouseEvent): void
    {
        const el = (e.target as HTMLElement).closest<HTMLElement>(`.${CLS}-seg`);

        if (!el) { return; }

        const index = Number(el.dataset.index);

        this.moveTo(index);
        this.select(index);
    }

    private moveTo(index: number): void
    {
        logTrace("move", index);
        this.segmentEl(this.current)?.setAttribute("tabindex", "-1");
        this.current = index;

        const el = this.segmentEl(index);

        el?.setAttribute("tabindex", "0");
        el?.focus();
    }

    /** U8. A selection calls onSelect and sends "select" with the segment. */
    private select(index: number): void
    {
        const shown = this.shown[index];

        if (!shown) { return; }

        const segment = { ...shown.segment };

        logDebug("select", segment.start.toISOString());

        try
        {
            this.opts.onSelect?.(segment);
        }
        catch (err)
        {
            logError("onSelect error:", err);
        }

        for (const handler of [...this.handlers])
        {
            try
            {
                handler({ ...segment });
            }
            catch (err)
            {
                logError("select handler error:", err);
            }
        }
    }

    private onResize(): void
    {
        logTrace("resize", this.track.clientWidth);

        if (this.groupSizeFor(this.track.clientWidth) !== this.groupSize) { this.render(); }
    }

    // ── Rendering ───────────────────────────────────────────────────────

    /** U9. How many periods each drawn segment covers at this width. */
    private groupSizeFor(width: number): number
    {
        if (width <= 0 || this.segments.length === 0) { return 1; }

        const fit = Math.max(1, Math.floor((width + SEGMENT_GAP_PX) / (MIN_SEGMENT_PX + SEGMENT_GAP_PX)));

        return Math.ceil(this.segments.length / fit);
    }

    private render(): void
    {
        this.groupSize = this.groupSizeFor(this.track.clientWidth);
        this.shown = join(this.segments, this.groupSize);
        this.current = Math.min(this.current, Math.max(0, this.shown.length - 1));

        const overall = this.overall === null ? "" : `${this.percent.format(this.overall)}% ${this.labels.uptime}`;

        this.overallEl.textContent = overall;
        this.root.setAttribute("aria-label", overall ? `${this.opts.label}, ${overall}` : this.opts.label);

        this.detachAll();
        this.track.replaceChildren(...this.shown.map((shown, i) => this.buildSegment(shown, i)));
        this.renderEnds();
    }

    private buildSegment(shown: Shown, index: number): HTMLElement
    {
        const el = document.createElement("span");
        el.className = `${CLS}-seg ${CLS}-${shown.segment.status}`;
        el.dataset.index = String(index);
        el.setAttribute("role", "button");
        el.setAttribute("tabindex", index === this.current ? "0" : "-1");
        el.setAttribute("aria-label", this.describe(shown));

        // U7. One shared card for every segment, opened by hover, keyboard focus or a tap.
        this.detachers.push(this.attach(el, () => this.cardFor(shown),
            { shared: this.hoverCard, openOnTap: true }));

        return el;
    }

    /** U6. Such as "12 Mar 2026, Degraded, 99.20%, 1 incident". */
    private describe(shown: Shown): string
    {
        const s = shown.segment;
        const parts = [this.dateText(shown), this.labels[s.status]];

        if (s.availability !== undefined) { parts.push(`${this.percent.format(s.availability)}%`); }

        const count = s.incidents?.length ?? 0;

        if (count > 0) { parts.push(`${count} ${count === 1 ? this.labels.incident : this.labels.incidents}`); }

        return parts.join(", ");
    }

    private cardFor(shown: Shown): HoverCardContent
    {
        const s = shown.segment;
        const incidents = s.incidents ?? [];

        const availability = s.availability === undefined ? []
            : [{ key: this.labels.availability, value: `${this.percent.format(s.availability)}%` }];

        // The badge names the status; the card shows text on one line, so the incidents are joined with a dot.
        return {
            title: this.dateText(shown),
            badge: { text: this.labels[s.status], variant: BADGE_VARIANTS[s.status] },
            ...(availability.length > 0 ? { properties: availability } : {}),
            ...(incidents.length > 0 ? { description: incidents.join(" \u00B7 ") } : {}),
        };
    }

    private dateText(shown: Shown): string
    {
        const start = shown.segment.start;

        return shown.end === null ? this.dateFormat.format(start)
            : `${this.dateFormat.format(start)} \u2013 ${this.dateFormat.format(shown.end)}`;
    }

    /** U10. "90 days ago" and "Today" when the last day is today; the dates otherwise. */
    private renderEnds(): void
    {
        if (this.segments.length === 0)
        {
            this.firstEl.textContent = "";
            this.lastEl.textContent = "";
            return;
        }

        const first = this.segments[0].start;
        const last = this.segments[this.segments.length - 1].start;
        const lastIsToday = this.opts.period !== "hour" && last.toDateString() === new Date().toDateString();

        if (lastIsToday)
        {
            const days = Math.round((last.getTime() - first.getTime()) / MS_PER_DAY) + 1;

            this.firstEl.textContent = this.labels.daysAgo.replace("{n}", String(days));
            this.lastEl.textContent = this.labels.today;
            return;
        }

        this.firstEl.textContent = this.dateFormat.format(first);
        this.lastEl.textContent = this.dateFormat.format(last);
    }

    private segmentEl(index: number): HTMLElement | null
    {
        return this.track.querySelector<HTMLElement>(`.${CLS}-seg[data-index="${index}"]`);
    }

    private detachAll(): void
    {
        for (const detach of this.detachers) { detach(); }
        this.detachers = [];
    }
}

// ============================================================================
// FACTORY
// ============================================================================

function checkOptions(o: UptimeBarOptions): void
{
    if (typeof o.label !== "string" || o.label.trim() === "")
    {
        throw new Error(`${LOG_PREFIX} createUptimeBar: options.label is required. Name the service, such as "API".`);
    }

    checkSegments(o.segments, "createUptimeBar");
    checkPercent(o.overall, "createUptimeBar: overall");

    if (o.period !== undefined && !(PERIODS as readonly string[]).includes(o.period))
    {
        throw new Error(`${LOG_PREFIX} createUptimeBar: period is "${String(o.period)}"; `
            + `use one of ${PERIODS.join(", ")}.`);
    }

    if (o.decimals !== undefined && !(Number.isInteger(o.decimals) && o.decimals >= 0 && o.decimals <= MAX_DECIMALS))
    {
        throw new Error(`${LOG_PREFIX} createUptimeBar: decimals is ${String(o.decimals)}; pass a whole number `
            + `from 0 to ${MAX_DECIMALS}.`);
    }
}

/**
 * Creates an UptimeBar in the element with the given id. HoverCard must be loaded.
 *
 * @param containerId - The id of the element to render into.
 * @param options - The label, the segments and the callback.
 * @returns The bar's handle.
 */
export function createUptimeBar(containerId: string, options: UptimeBarOptions): UptimeBarHandle
{
    const container = document.getElementById(containerId);

    if (!container)
    {
        throw new Error(`${LOG_PREFIX} createUptimeBar: container "${containerId}" was not found. `
            + "Insert the element before creating the bar.");
    }

    // U7. The hover card is HoverCard's.
    const create = window.createHoverCard;
    const attach = window.attachHoverCard;

    if (typeof create !== "function" || typeof attach !== "function")
    {
        throw new Error(`${LOG_PREFIX} createUptimeBar: the hover card needs HoverCard. Load `
            + "components/hovercard/hovercard.js before creating the bar.");
    }

    checkOptions(options);

    const impl = new UptimeBarImpl(container, options, { create, attach });

    return {
        setSegments: (segments, overall) => impl.setSegments(segments, overall),
        getOverall: () => impl.getOverall(),
        focus: () => impl.focus(),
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

window.createUptimeBar = createUptimeBar;
