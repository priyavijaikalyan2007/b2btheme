/**
 * SPDX-FileCopyrightText: 2026 Priya Vijai Kalyan <priyavijai.kalyan2007@proton.me>
 * SPDX-FileCopyrightText: 2026 Outcrop Inc
 * SPDX-License-Identifier: MIT
 * Created: 2026-12-17
 */
/*
 * ----------------------------------------------------------------------------
 * ⚓ COMPONENT: SlaTimer
 * 📜 PURPOSE: One or more timers for one record, each counting down to a due
 *    time or up from a start, with its state against the target, optionally
 *    in business hours (specs/slatimer.prd.md, MASTER_COMPONENT_LIST.md 22.3.2).
 * 🔗 RELATES: [[Readout]], [[DurationPicker]], [[UptimeBar]]
 * ⚡ FLOW: [tick each second] -> [measure, in business time when set]
 *          -> [state] -> [text]; [state change] -> [onStateChange, announce]
 * 🔒 SECURITY: No innerHTML. Text is set as text.
 * ----------------------------------------------------------------------------
 */

// @entrypoint

// ============================================================================
// CONSTANTS
// ============================================================================

/** Log prefix for all console messages from this component. */
const LOG_PREFIX = "[SlaTimer]";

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

const CLS = "slatimer";

const SHOWS = ["remaining", "elapsed"] as const;
const LAYOUTS = ["inline", "stacked"] as const;

/** S10. The changes that call onStateChange and are announced. */
const ANNOUNCED: ReadonlySet<SlaState> = new Set<SlaState>(["warning", "breached", "met", "stopped"]);

/** S9. The tick, in milliseconds. */
const TICK_MS = 1000;

const MS_PER_SECOND = 1000;
const MS_PER_MINUTE = 60_000;
const MS_PER_HOUR = 3_600_000;
const MS_PER_DAY = 86_400_000;

/** S4. Without warnBefore, the warning starts when a quarter of the span is left. */
const DEFAULT_WARN_SHARE = 0.25;

const DEFAULT_DAYS = [1, 2, 3, 4, 5];
const DEFAULT_OPEN = "09:00";
const DEFAULT_CLOSE = "17:00";
const TIME_OF_DAY = /^([01]\d|2[0-3]):([0-5]\d)$/;
const ISO_DATE = /^\d{4}-\d{2}-\d{2}$/;

/** S8. The units a time is shown in, largest first; a time shows its two largest. */
const UNITS: ReadonlyArray<{ unit: "day" | "hour" | "minute" | "second"; ms: number }> = [
    { unit: "day", ms: MS_PER_DAY },
    { unit: "hour", ms: MS_PER_HOUR },
    { unit: "minute", ms: MS_PER_MINUTE },
    { unit: "second", ms: MS_PER_SECOND },
];

const ICONS: Record<SlaState, string> = {
    running: "stopwatch", within: "clock", warning: "exclamation-triangle-fill", breached: "x-octagon-fill",
    paused: "pause-circle", met: "check-circle-fill", stopped: "stop-circle",
};

/** Makes each timer's label id unique on the page. */
let nextId = 0;

const DEFAULT_LABELS: Required<SlaTimerLabels> = {
    left: "{time} left", overdue: "{time} overdue", outsideHours: "Outside hours",
    running: "Running", within: "Within target", warning: "Warning", breached: "Breached",
    paused: "Paused", met: "Met", stopped: "Stopped",
};

// ============================================================================
// INTERFACES
// ============================================================================

/** A timer's state against its target; running and stopped are for a timer without a due time. */
export type SlaState = "running" | "within" | "warning" | "breached" | "paused" | "met" | "stopped";

/** One timer. */
export interface SlaTimerItem
{
    /** Names the timer in update, getTimerState and the stateChange event. */
    id: string;
    /** The target's name, such as "First response". */
    label: string;
    /** When the clock started. */
    start: Date;
    /** When the target is due. Without it, the timer is a plain clock. */
    due?: Date;
    /** The time shown: "remaining", the default with a due time, or "elapsed", the default without. */
    show?: "remaining" | "elapsed";
    /** Minutes before the due time when the state becomes warning. Default a quarter of the time from start to due. */
    warnBefore?: number;
    /** The clock stops here, with the state paused, until the host clears it. */
    pausedAt?: Date;
    /** The timer ended here: met before the due time, breached after it, or stopped without one. */
    stoppedAt?: Date;
}

/** The working days and hours that a business-time clock counts. */
export interface SlaBusinessHours
{
    /** An IANA time zone, such as "Europe/London". */
    timeZone: string;
    /** The working days, 0 for Sunday to 6 for Saturday. Default Monday to Friday. */
    days?: number[];
    /** The opening time, "HH:MM". Default "09:00". */
    start?: string;
    /** The closing time, "HH:MM". Default "17:00". */
    end?: string;
    /** Dates such as "2026-12-25", in the time zone, that are not worked. */
    holidays?: string[];
}

/** The words shown and read, so a host can translate them. */
export interface SlaTimerLabels
{
    /** A countdown's text, with {time}. Default "{time} left". */
    left?: string;
    /** A breached countdown's text, with {time}. Default "{time} overdue". */
    overdue?: string;
    /** Shown while a business-time clock waits for the working hours. Default "Outside hours". */
    outsideHours?: string;
    running?: string;
    within?: string;
    warning?: string;
    breached?: string;
    paused?: string;
    met?: string;
    stopped?: string;
}

/** A timer's change of state. */
export interface SlaStateChange
{
    id: string;
    state: SlaState;
    previous: SlaState;
}

/** A timer's state now. */
export interface SlaTimerReading
{
    state: SlaState;
    /** The time shown, in milliseconds: the time left, negative when overdue, or the time passed. */
    ms: number;
    /** True while a business-time clock waits for the working hours. */
    outsideHours: boolean;
}

export interface SlaTimerOptions
{
    /** The group's name for a screen reader, such as "Service targets". */
    label?: string;
    /** The timers, one per target. */
    timers: SlaTimerItem[];
    /** "inline", the default, puts the timers in one row; "stacked" gives each its own row. */
    layout?: "inline" | "stacked";
    /** With these, every time is counted in business time. */
    businessHours?: SlaBusinessHours;
    /** The locale for the times. Default the browser's. */
    locale?: string;
    /** The words shown and read, so a host can translate them. Default English. */
    labels?: SlaTimerLabels;
    /** More classes for the root element. */
    cssClass?: string;
    /** Called when a timer becomes warning, breached, met or stopped, so the host can escalate. */
    onStateChange?: (change: SlaStateChange) => void;
}

export interface SlaTimerHandle
{
    /** Changes one timer. An unknown id throws. */
    update(id: string, partial: Partial<Omit<SlaTimerItem, "id">>): void;
    /** Replaces the timers. Their states are the new starting point, so none is a change. */
    setTimers(timers: SlaTimerItem[]): void;
    /** A timer's state, its time in milliseconds, and whether it waits for the working hours. */
    getTimerState(id: string): SlaTimerReading;
    getElement(): HTMLElement;
    /** Stops the tick and removes the component. Safe to call twice. */
    destroy(): void;

    /** The surface contract: SlaTimer has no data slots, so this throws. */
    setData(slot: string, value: unknown): void;
    /** Subscribes to "stateChange", with { id, state, previous }. Returns the unsubscribe. */
    on(channel: string, handler: (payload: unknown) => void): () => void;
    /** SlaTimer keeps no view state, so this is an empty record. */
    getState(): Record<string, unknown>;
    /** SlaTimer keeps no view state, so this does nothing. */
    setState(state: Record<string, unknown>): void;
}

/** The parts of one timer's row. */
interface Row
{
    timer: SlaTimerItem;
    el: HTMLElement;
    icon: HTMLElement;
    time: HTMLElement;
    long: HTMLElement;
    stateWord: HTMLElement;
    note: HTMLElement;
    state: SlaState;
}

// ============================================================================
// BUSINESS TIME (S7)
// ============================================================================

/**
 * Counts time inside the working hours of one time zone. A day's opening and
 * closing are turned into moments with that zone's offset on that day, so a
 * change to or from summer time is counted correctly.
 */
class BusinessClock
{
    private readonly fmt: Intl.DateTimeFormat;
    private readonly days: ReadonlySet<number>;
    private readonly holidays: ReadonlySet<string>;
    private readonly open: number;
    private readonly close: number;
    /** Each local day's first moment and working window, by the day's UTC midnight. */
    private readonly dayCache = new Map<number, { begins: number; window: [number, number] | null }>();

    constructor(hours: SlaBusinessHours)
    {
        this.fmt = new Intl.DateTimeFormat("en-US", {
            timeZone: hours.timeZone, hourCycle: "h23",
            year: "numeric", month: "numeric", day: "numeric", hour: "numeric", minute: "numeric", second: "numeric",
        });
        this.days = new Set(hours.days ?? DEFAULT_DAYS);
        this.holidays = new Set(hours.holidays ?? []);
        this.open = minutesOf(hours.start ?? DEFAULT_OPEN);
        this.close = minutesOf(hours.end ?? DEFAULT_CLOSE);
    }

    /** The business time from a to b, in milliseconds; zero when b is not after a. */
    between(a: number, b: number): number
    {
        let total = 0;

        for (let day = this.localDay(a); ; day += MS_PER_DAY)
        {
            const { begins, window } = this.day(day);

            if (begins >= b) { break; }
            if (window) { total += Math.max(0, Math.min(window[1], b) - Math.max(window[0], a)); }
        }

        return total;
    }

    /** True when t is outside every working window. */
    isOutside(t: number): boolean
    {
        const { window } = this.day(this.localDay(t));

        return !window || t < window[0] || t >= window[1];
    }

    /** The UTC midnight of t's date in the time zone, which names that local day. */
    private localDay(t: number): number
    {
        const p = this.parts(t);

        return Date.UTC(p.year, p.month - 1, p.day);
    }

    private day(day: number): { begins: number; window: [number, number] | null }
    {
        let info = this.dayCache.get(day);

        if (!info)
        {
            const date = new Date(day);
            const worked = this.days.has(date.getUTCDay()) && !this.holidays.has(date.toISOString().slice(0, 10));

            info = {
                begins: this.toMoment(day, 0),
                window: worked ? [this.toMoment(day, this.open), this.toMoment(day, this.close)] : null,
            };
            this.dayCache.set(day, info);
        }

        return info;
    }

    /** The moment of a local day's wall time, in minutes after midnight. */
    private toMoment(day: number, minutes: number): number
    {
        const wall = day + minutes * MS_PER_MINUTE;
        const first = wall - this.offset(wall);

        return wall - this.offset(first);
    }

    /** The zone's offset from UTC at moment t, in milliseconds. */
    private offset(t: number): number
    {
        const p = this.parts(t);
        const whole = Math.floor(t / MS_PER_SECOND) * MS_PER_SECOND;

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

function minutesOf(time: string): number
{
    const m = TIME_OF_DAY.exec(time)!;

    return Number(m[1]) * 60 + Number(m[2]);
}

function isDate(value: unknown): value is Date
{
    return value instanceof Date && !Number.isNaN(value.getTime());
}

function checkTimer(t: SlaTimerItem, where: string): void
{
    if (typeof t?.id !== "string" || t.id === "")
    {
        throw new Error(`${LOG_PREFIX} ${where}.id is required. Name the timer, such as "first-response".`);
    }

    if (typeof t.label !== "string" || t.label.trim() === "")
    {
        throw new Error(`${LOG_PREFIX} ${where}.label is required. Name the target, such as "First response".`);
    }

    for (const key of ["start", "due", "pausedAt", "stoppedAt"] as const)
    {
        if ((key === "start" || t[key] !== undefined) && !isDate(t[key]))
        {
            throw new Error(`${LOG_PREFIX} ${where}.${key} is ${String(t[key])}; pass a valid Date.`);
        }
    }

    if (t.due && t.due.getTime() < t.start.getTime())
    {
        throw new Error(`${LOG_PREFIX} ${where}.due is before its start; pass a due time after the start.`);
    }

    if (t.show !== undefined && !(SHOWS as readonly string[]).includes(t.show))
    {
        throw new Error(`${LOG_PREFIX} ${where}.show is "${String(t.show)}"; use one of ${SHOWS.join(", ")}.`);
    }

    if (t.show === "remaining" && !t.due)
    {
        throw new Error(`${LOG_PREFIX} ${where}.show is "remaining" without a due time; pass due, or show "elapsed".`);
    }

    if (t.warnBefore !== undefined && !(typeof t.warnBefore === "number" && Number.isFinite(t.warnBefore)
        && t.warnBefore >= 0))
    {
        throw new Error(`${LOG_PREFIX} ${where}.warnBefore is ${String(t.warnBefore)}; pass minutes, 0 or more.`);
    }
}

function checkTimers(timers: unknown, where: string): asserts timers is SlaTimerItem[]
{
    if (!Array.isArray(timers))
    {
        throw new Error(`${LOG_PREFIX} ${where}: timers is required. Pass an array of { id, label, start }.`);
    }

    const ids = new Set<string>();

    timers.forEach((t: SlaTimerItem, i) =>
    {
        checkTimer(t, `${where}: timers[${i}]`);

        if (ids.has(t.id))
        {
            throw new Error(`${LOG_PREFIX} ${where}: two timers have the id "${t.id}"; give each its own.`);
        }

        ids.add(t.id);
    });
}

function checkBusinessHours(h: SlaBusinessHours): void
{
    const where = `${LOG_PREFIX} createSlaTimer: businessHours`;

    if (typeof h?.timeZone !== "string" || h.timeZone === "")
    {
        throw new Error(`${where}.timeZone is required; pass an IANA time zone, such as "Europe/London".`);
    }

    try
    {
        new Intl.DateTimeFormat("en-US", { timeZone: h.timeZone });
    }
    catch
    {
        throw new Error(`${where}.timeZone is "${h.timeZone}"; pass an IANA time zone, such as "Europe/London".`);
    }

    const days = h.days ?? DEFAULT_DAYS;

    if (!Array.isArray(days) || days.length === 0 || days.some((d) => !Number.isInteger(d) || d < 0 || d > 6))
    {
        throw new Error(`${where}.days is ${JSON.stringify(h.days)}; pass at least one day, 0 for Sunday to 6.`);
    }

    for (const key of ["start", "end"] as const)
    {
        if (h[key] !== undefined && !(typeof h[key] === "string" && TIME_OF_DAY.test(h[key]!)))
        {
            throw new Error(`${where}.${key} is "${String(h[key])}"; pass a time such as "09:00".`);
        }
    }

    if (minutesOf(h.end ?? DEFAULT_CLOSE) <= minutesOf(h.start ?? DEFAULT_OPEN))
    {
        throw new Error(`${where}: the end is not after the start; pass hours such as 09:00 to 17:00.`);
    }

    if ((h.holidays ?? []).some((d) => typeof d !== "string" || !ISO_DATE.test(d)))
    {
        throw new Error(`${where}.holidays must be dates such as "2026-12-25".`);
    }
}

function span(cls: string): HTMLElement
{
    const el = document.createElement("span");

    el.className = cls;

    return el;
}

// ============================================================================
// IMPLEMENTATION
// ============================================================================

class SlaTimerImpl implements SlaTimerHandle
{
    private readonly opts: SlaTimerOptions;
    private readonly labels: Required<SlaTimerLabels>;
    private readonly business: BusinessClock | null;
    private readonly narrow: Map<string, Intl.NumberFormat>;
    private readonly wide: Map<string, Intl.NumberFormat>;
    private readonly handlers = new Set<(payload: unknown) => void>();
    private readonly root: HTMLElement;
    private readonly list: HTMLElement;
    private readonly liveEl: HTMLElement;
    private readonly interval: number;
    private readonly onVisible = (): void => { if (!document.hidden) { this.tick(); } };
    private rows = new Map<string, Row>();
    private destroyed = false;

    constructor(container: HTMLElement, opts: SlaTimerOptions)
    {
        this.opts = opts;
        this.labels = { ...DEFAULT_LABELS, ...opts.labels };
        this.business = opts.businessHours ? new BusinessClock(opts.businessHours) : null;
        this.narrow = new Map(UNITS.map(({ unit }) => [unit, new Intl.NumberFormat(opts.locale,
            { style: "unit", unit, unitDisplay: "narrow" })]));
        this.wide = new Map(UNITS.map(({ unit }) => [unit, new Intl.NumberFormat(opts.locale,
            { style: "unit", unit, unitDisplay: "long" })]));

        this.root = document.createElement("div");
        this.root.className = `${CLS} ${CLS}-${opts.layout ?? "inline"}${opts.cssClass ? ` ${opts.cssClass}` : ""}`;
        this.root.setAttribute("role", "group");
        if (opts.label) { this.root.setAttribute("aria-label", opts.label); }

        this.list = span(`${CLS}-list`);
        // S10. One polite region for every timer; a tick is never announced.
        this.liveEl = span("visually-hidden");
        this.liveEl.setAttribute("aria-live", "polite");
        this.root.append(this.list, this.liveEl);
        container.appendChild(this.root);

        this.build(opts.timers);
        this.interval = window.setInterval(() => this.tick(), TICK_MS);
        document.addEventListener("visibilitychange", this.onVisible);
        logDebug("created with", opts.timers.length, "timers");
    }

    // ── Public ──────────────────────────────────────────────────────────

    update(id: string, partial: Partial<Omit<SlaTimerItem, "id">>): void
    {
        const row = this.row(id, "update");
        const next = { ...row.timer, ...partial, id };

        checkTimer(next, `update("${id}")`);
        row.timer = next;
        row.el.querySelector(`.${CLS}-label`)!.textContent = next.label;
        logTrace("update", id, Object.keys(partial));
        this.render(row, Date.now(), true);
    }

    setTimers(timers: SlaTimerItem[]): void
    {
        checkTimers(timers, "setTimers");
        logTrace("setTimers", timers.length);
        this.build(timers);
    }

    getTimerState(id: string): SlaTimerReading
    {
        const row = this.row(id, "getTimerState");

        return this.measure(row.timer, Date.now());
    }

    getElement(): HTMLElement
    {
        return this.root;
    }

    destroy(): void
    {
        if (this.destroyed) { return; }

        this.destroyed = true;
        window.clearInterval(this.interval);
        document.removeEventListener("visibilitychange", this.onVisible);
        this.handlers.clear();
        this.rows.clear();
        this.root.remove();
        logDebug("destroyed");
    }

    // ── Surface contract (S13) ──────────────────────────────────────────

    setData(slot: string, _value: unknown): void
    {
        throw new Error(`${LOG_PREFIX} setData("${slot}"): SlaTimer has no data slots. Use setTimers().`);
    }

    on(channel: string, handler: (payload: unknown) => void): () => void
    {
        if (channel !== "stateChange")
        {
            throw new Error(`${LOG_PREFIX} on("${channel}"): the only channel is "stateChange".`);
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

    // ── Measuring (S3 to S7) ────────────────────────────────────────────

    /** The time from a to b, in business time when the component has business hours. */
    private span(a: number, b: number): number
    {
        if (b <= a) { return 0; }

        return this.business ? this.business.between(a, b) : b - a;
    }

    private measure(t: SlaTimerItem, now: number): SlaTimerReading
    {
        // S5, S6. A stop is final; a pause holds the clock until the host clears it.
        const end = (t.stoppedAt ?? t.pausedAt)?.getTime() ?? now;
        const start = t.start.getTime();
        const outsideHours = !t.stoppedAt && !t.pausedAt && this.business !== null && this.business.isOutside(end);

        if (!t.due)
        {
            const state: SlaState = t.stoppedAt ? "stopped" : t.pausedAt ? "paused" : "running";

            return { state, ms: this.span(start, end), outsideHours };
        }

        const due = t.due.getTime();
        // The due time decides a breach, so a gap outside the working hours never counts as one.
        const late = end >= due;
        const left = late ? -this.span(due, end) : this.span(end, due);
        const warnMs = t.warnBefore !== undefined
            ? t.warnBefore * MS_PER_MINUTE
            : this.span(start, due) * DEFAULT_WARN_SHARE;
        let state: SlaState;

        if (t.stoppedAt) { state = late ? "breached" : "met"; }
        else if (late) { state = "breached"; }
        else if (t.pausedAt) { state = "paused"; }
        else if (left <= warnMs) { state = "warning"; }
        else { state = "within"; }

        const show = t.show ?? "remaining";

        return { state, ms: show === "elapsed" ? this.span(start, end) : left, outsideHours };
    }

    // ── Rendering ───────────────────────────────────────────────────────

    private build(timers: SlaTimerItem[]): void
    {
        this.list.replaceChildren();
        this.rows = new Map();
        const now = Date.now();

        for (const timer of timers)
        {
            const row = this.buildRow(timer);

            this.rows.set(timer.id, row);
            this.list.appendChild(row.el);
            // S10. The state at the start is not a change.
            this.render(row, now, false);
        }
    }

    private buildRow(timer: SlaTimerItem): Row
    {
        const el = span(`${CLS}-item`);
        const icon = span(`${CLS}-icon`);
        const label = span(`${CLS}-label`);
        const time = span(`${CLS}-time`);
        const long = span("visually-hidden");
        const stateWord = span(`${CLS}-state`);
        const note = span(`${CLS}-note`);
        const labelId = `${CLS}-label-${++nextId}`;

        el.dataset.id = timer.id;
        el.setAttribute("role", "timer");
        el.setAttribute("aria-labelledby", labelId);
        icon.setAttribute("aria-hidden", "true");
        label.id = labelId;
        label.textContent = timer.label;
        // S8. The short time is for the eye; the long form is what a screen reader reads.
        time.setAttribute("aria-hidden", "true");
        el.append(icon, label, time, long, stateWord, note);

        return { timer, el, icon, time, long, stateWord, note, state: "running" };
    }

    private tick(): void
    {
        if (this.destroyed) { return; }

        const now = Date.now();

        for (const row of this.rows.values()) { this.render(row, now, true); }
    }

    /** S9. Writes only what changed; reports a change of state when `report` is true. */
    private render(row: Row, now: number, report: boolean): void
    {
        const reading = this.measure(row.timer, now);
        const short = this.text(row.timer, reading, "narrow");
        const previous = row.state;

        if (row.time.textContent !== short)
        {
            row.time.textContent = short;
            row.long.textContent = this.text(row.timer, reading, "long");
        }

        row.el.classList.toggle(`${CLS}-outside`, reading.outsideHours);
        row.note.textContent = reading.outsideHours ? this.labels.outsideHours : "";

        if (reading.state === previous && row.el.dataset.state) { return; }

        row.state = reading.state;
        row.el.dataset.state = reading.state;
        row.icon.className = `${CLS}-icon bi bi-${ICONS[reading.state]}`;
        // The default states need no word; every other state is named, so color is never the only sign.
        row.stateWord.textContent = reading.state === "within" || reading.state === "running"
            ? "" : this.labels[reading.state];

        if (report && reading.state !== previous && ANNOUNCED.has(reading.state))
        {
            this.report(row, reading, previous);
        }
    }

    private report(row: Row, reading: SlaTimerReading, previous: SlaState): void
    {
        const change: SlaStateChange = { id: row.timer.id, state: reading.state, previous };

        logDebug("state", change);
        this.liveEl.textContent = `${row.timer.label}: ${this.labels[reading.state]}, `
            + this.text(row.timer, reading, "long");
        this.opts.onStateChange?.(change);
        for (const handler of this.handlers) { handler(change); }
    }

    /** S8. "2h 14m left", "35m overdue", or the time alone for an elapsed clock. */
    private text(t: SlaTimerItem, reading: SlaTimerReading, width: "narrow" | "long"): string
    {
        const time = this.duration(Math.abs(reading.ms), width);

        if ((t.show ?? (t.due ? "remaining" : "elapsed")) === "elapsed") { return time; }

        return (reading.ms < 0 ? this.labels.overdue : this.labels.left).replace("{time}", time);
    }

    /** The two largest units, such as "3d 4h" or "3 days, 4 hours"; a zero second unit is left out. */
    private duration(ms: number, width: "narrow" | "long"): string
    {
        const formats = width === "narrow" ? this.narrow : this.wide;
        let rest = Math.floor(ms / MS_PER_SECOND) * MS_PER_SECOND;
        const first = UNITS.findIndex(({ ms: size }) => rest >= size);

        if (first === -1) { return formats.get("second")!.format(0); }

        const parts: string[] = [];

        for (const { unit, ms: size } of UNITS.slice(first, first + 2))
        {
            const n = Math.floor(rest / size);

            rest -= n * size;
            if (n > 0 || parts.length === 0) { parts.push(formats.get(unit)!.format(n)); }
        }

        return parts.join(width === "narrow" ? " " : ", ");
    }

    private row(id: string, where: string): Row
    {
        const row = this.rows.get(id);

        if (!row)
        {
            throw new Error(`${LOG_PREFIX} ${where}("${id}"): no timer has that id. `
                + `The ids are ${[...this.rows.keys()].join(", ") || "none"}.`);
        }

        return row;
    }
}

// ============================================================================
// FACTORY
// ============================================================================

function checkOptions(o: SlaTimerOptions): void
{
    checkTimers(o?.timers, "createSlaTimer");

    if (o.layout !== undefined && !(LAYOUTS as readonly string[]).includes(o.layout))
    {
        throw new Error(`${LOG_PREFIX} createSlaTimer: layout is "${String(o.layout)}"; `
            + `use one of ${LAYOUTS.join(", ")}.`);
    }

    if (o.businessHours !== undefined) { checkBusinessHours(o.businessHours); }
}

/**
 * Creates an SlaTimer in the element with the given id.
 *
 * @param containerId - The id of the element to render into.
 * @param options - The timers, the business hours and the callback.
 * @returns The timer's handle.
 */
export function createSlaTimer(containerId: string, options: SlaTimerOptions): SlaTimerHandle
{
    const container = document.getElementById(containerId);

    if (!container)
    {
        throw new Error(`${LOG_PREFIX} createSlaTimer: container "${containerId}" was not found. `
            + "Insert the element before creating the timer.");
    }

    checkOptions(options);

    const impl = new SlaTimerImpl(container, options);

    return {
        update: (id, partial) => impl.update(id, partial),
        setTimers: (timers) => impl.setTimers(timers),
        getTimerState: (id) => impl.getTimerState(id),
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

window.createSlaTimer = createSlaTimer;
