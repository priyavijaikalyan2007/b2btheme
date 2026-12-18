/**
 * SPDX-FileCopyrightText: 2026 Priya Vijai Kalyan <priyavijai.kalyan2007@proton.me>
 * SPDX-FileCopyrightText: 2026 Outcrop Inc
 * SPDX-License-Identifier: MIT
 * Created: 2026-12-18
 */
/*
 * ----------------------------------------------------------------------------
 * ⚓ COMPONENT: OnCallNow
 * 📜 PURPOSE: Who is on call now and until when, and who is next and from
 *    when, for a side panel or a service page (specs/oncallschedule.prd.md
 *    C13, MASTER_COMPONENT_LIST.md 31.5.1).
 * 🔗 RELATES: [[PersonChip]], [[OnCallSchedule]]
 * ⚡ FLOW: [host shifts] -> [each minute: the shift now, the next] -> [chips]
 * 🔒 SECURITY: No innerHTML. Text is set as text; the chips are PersonChip's.
 * ----------------------------------------------------------------------------
 */

import type { PersonChipHandle, createPersonChip } from "../personchip/personchip";

// @entrypoint

// ============================================================================
// CONSTANTS
// ============================================================================

/** Log prefix for all console messages from this component. */
const LOG_PREFIX = "[OnCallNow]";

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

const CLS = "oncallnow";

/** C13. Now and next are picked again once a minute. */
const REFRESH_MS = 60_000;

const MS_PER_MINUTE = 60_000;
const MS_PER_HOUR = 3_600_000;
const MS_PER_DAY = 86_400_000;

const DEFAULT_LABELS: Required<OnCallNowLabels> = {
    title: "On call", now: "On call now", next: "Next", until: "until {time}", from: "from {time}",
    nobody: "No one on call", nowIs: "On call now: {name}", nowNobody: "No one is on call now",
};

// ============================================================================
// INTERFACES
// ============================================================================

/** A person on a schedule. */
export interface OnCallPerson
{
    /** Names the person, so two shifts of one person are known as one person's. */
    id: string;
    name: string;
    email?: string;
    avatarUrl?: string;
}

/** One stretch of time a person is on call. */
export interface OnCallNowShift
{
    person: OnCallPerson;
    start: Date;
    end: Date;
}

/** The words shown and read, so a host can translate them. */
export interface OnCallNowLabels
{
    /** The region's name when the host gives no label. Default "On call". */
    title?: string;
    now?: string;
    next?: string;
    /** The end of the shift now, with {time}. Default "until {time}". */
    until?: string;
    /** The start of the next shift, with {time}. Default "from {time}". */
    from?: string;
    /** Shown in place of a person when no shift covers now. Default "No one on call". */
    nobody?: string;
    /** Announced when the person on call changes, with {name}. Default "On call now: {name}". */
    nowIs?: string;
    /** Announced when no one is on call any more. Default "No one is on call now". */
    nowNobody?: string;
}

export interface OnCallNowOptions
{
    /** The schedule's name, shown as the heading, such as "Payments primary". */
    label?: string;
    /** The final schedule's shifts, such as the next few days of them. */
    shifts: OnCallNowShift[];
    /** The IANA time zone of the times. Default the viewer's. */
    timezone?: string;
    /** The locale for the times. Default the browser's. */
    locale?: string;
    /** The words shown and read, so a host can translate them. Default English. */
    labels?: OnCallNowLabels;
    /** More classes for the root element. */
    cssClass?: string;
}

export interface OnCallNowHandle
{
    /** Replaces the shifts. */
    setShifts(shifts: OnCallNowShift[]): void;
    getElement(): HTMLElement;
    /** Removes the panel and its chips, and stops the refresh. Safe to call twice. */
    destroy(): void;

    /** The surface contract: the one slot is "shifts". */
    setData(slot: string, value: unknown): void;
    /** OnCallNow sends no events, so the handler is never called. Returns an unsubscribe that does nothing. */
    on(channel: string, handler: (payload: unknown) => void): () => void;
    /** OnCallNow keeps no view state, so this is an empty record. */
    getState(): Record<string, unknown>;
    /** OnCallNow keeps no view state, so this does nothing. */
    setState(state: Record<string, unknown>): void;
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

function checkShifts(list: unknown, where: string): asserts list is OnCallNowShift[]
{
    if (!Array.isArray(list)) { throw new Error(`${LOG_PREFIX} ${where}: shifts must be a list.`); }

    list.forEach((s: OnCallNowShift, i) =>
    {
        const person = s?.person;

        if (typeof person?.id !== "string" || person.id === "" || typeof person.name !== "string"
            || person.name.trim() === "")
        {
            throw new Error(`${LOG_PREFIX} ${where}: shifts[${i}].person needs an id and a name, `
                + 'such as { id: "u1", name: "Sam Lee" }.');
        }

        if (!isDate(s.start) || !isDate(s.end))
        {
            throw new Error(`${LOG_PREFIX} ${where}: shifts[${i}] needs a valid start and end Date.`);
        }

        if (s.end.getTime() <= s.start.getTime())
        {
            throw new Error(`${LOG_PREFIX} ${where}: shifts[${i}] ends at or before its start.`);
        }
    });
}

function checkZone(zone: string | undefined): void
{
    if (zone === undefined) { return; }

    try
    {
        new Intl.DateTimeFormat("en-US", { timeZone: zone });
    }
    catch
    {
        throw new Error(`${LOG_PREFIX} createOnCallNow: timezone "${zone}" is not a known IANA zone.`);
    }
}

// ============================================================================
// IMPLEMENTATION
// ============================================================================

class OnCallNowImpl implements OnCallNowHandle
{
    private readonly labels: Required<OnCallNowLabels>;
    private readonly time: Intl.DateTimeFormat;
    private readonly relative: Intl.RelativeTimeFormat;
    private readonly root: HTMLElement;
    private readonly list: HTMLElement;
    private readonly liveEl: HTMLElement;
    private readonly interval: number;
    private shifts: OnCallNowShift[];
    private chips: PersonChipHandle[] = [];
    /** The person on call at the last render: an id, "" for no one, or null before the first. */
    private current: string | null = null;
    private destroyed = false;

    constructor(container: HTMLElement, opts: OnCallNowOptions,
        private readonly makeChip: typeof createPersonChip)
    {
        this.labels = { ...DEFAULT_LABELS, ...opts.labels };
        this.time = new Intl.DateTimeFormat(opts.locale, { timeZone: opts.timezone,
            weekday: "short", month: "short", day: "numeric", hour: "numeric", minute: "2-digit" });
        this.relative = new Intl.RelativeTimeFormat(opts.locale, { numeric: "auto" });
        this.shifts = this.sorted(opts.shifts);

        this.root = el("section", `${CLS}${opts.cssClass ? ` ${opts.cssClass}` : ""}`);
        this.root.setAttribute("role", "region");

        if (opts.label)
        {
            const heading = el("div", `${CLS}-title`);

            heading.id = `${container.id}-oncallnow-title`;
            heading.textContent = opts.label;
            this.root.setAttribute("aria-labelledby", heading.id);
            this.root.append(heading);
        }
        else
        {
            this.root.setAttribute("aria-label", this.labels.title);
        }

        this.list = el("dl", `${CLS}-list`);
        this.liveEl = el("span", "visually-hidden");
        this.liveEl.setAttribute("aria-live", "polite");
        this.root.append(this.list, this.liveEl);
        container.appendChild(this.root);

        this.render();
        this.interval = window.setInterval(() => this.render(), REFRESH_MS);
        logDebug("created", this.shifts.length, "shifts");
    }

    // ── Public ──────────────────────────────────────────────────────────

    setShifts(shifts: OnCallNowShift[]): void
    {
        checkShifts(shifts, "setShifts");
        logTrace("setShifts", shifts.length);
        this.shifts = this.sorted(shifts);
        this.render();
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
        this.clearChips();
        this.root.remove();
        logDebug("destroyed");
    }

    // ── Surface contract (C14) ──────────────────────────────────────────

    setData(slot: string, value: unknown): void
    {
        if (slot !== "shifts")
        {
            throw new Error(`${LOG_PREFIX} setData("${slot}"): the one slot is "shifts".`);
        }

        this.setShifts(value as OnCallNowShift[]);
    }

    /** OnCallNow sends no events (ADR-240), as CardLayout does; the handler is never called. */
    on(channel: string, _handler: (payload: unknown) => void): () => void
    {
        logWarn(`on("${channel}"): OnCallNow sends no events, so this handler will never be called.`);

        return () => undefined;
    }

    getState(): Record<string, unknown>
    {
        return {};
    }

    setState(_state: Record<string, unknown>): void
    {
        // No view state to restore.
    }

    // ── Render (C13) ────────────────────────────────────────────────────

    private sorted(shifts: OnCallNowShift[]): OnCallNowShift[]
    {
        return [...shifts].sort((a, b) => a.start.getTime() - b.start.getTime());
    }

    /** The shift that covers now, and the first shift that starts after now. */
    private render(): void
    {
        if (this.destroyed) { return; }

        const t = Date.now();
        const now = this.shifts.find((s) => s.start.getTime() <= t && t < s.end.getTime()) ?? null;
        const next = this.shifts.find((s) => s.start.getTime() > t && s !== now) ?? null;

        this.clearChips();
        this.list.replaceChildren();
        this.list.append(...this.nowItem(now, next, t));
        if (next)
        {
            const from = this.fill(this.labels.from, next.start, t);

            this.list.append(...this.item("next", this.labels.next, next.person, from));
        }

        this.announce(now);
        logTrace("render", now?.person.id ?? "nobody", next?.person.id ?? "none");
    }

    private nowItem(now: OnCallNowShift | null, next: OnCallNowShift | null, t: number): HTMLElement[]
    {
        if (now) { return this.item("now", this.labels.now, now.person, this.fill(this.labels.until, now.end, t)); }

        const term = el("dt", `${CLS}-term`);
        const value = el("dd", `${CLS}-value ${CLS}-gap`);
        const icon = el("span", `${CLS}-icon bi bi-exclamation-triangle-fill`);
        const word = el("span", `${CLS}-nobody`);

        term.textContent = this.labels.now;
        icon.setAttribute("aria-hidden", "true");
        word.textContent = this.labels.nobody;
        value.dataset.slot = "now";
        value.append(icon, word);
        if (next) { value.append(this.when(this.fill(this.labels.until, next.start, t))); }

        return [term, value];
    }

    private item(slot: "now" | "next", label: string, person: OnCallPerson, time: string): HTMLElement[]
    {
        const term = el("dt", `${CLS}-term`);
        const value = el("dd", `${CLS}-value`);
        // C5. No email or role, so the chip has no tooltip of its own.
        const chip = this.makeChip({ name: person.name, avatarUrl: person.avatarUrl, size: "sm" });

        this.chips.push(chip);
        term.textContent = label;
        value.dataset.slot = slot;
        value.dataset.person = person.id;
        value.append(chip.getElement(), this.when(time));

        return [term, value];
    }

    private when(text: string): HTMLElement
    {
        const node = el("span", `${CLS}-when`);

        node.textContent = text;

        return node;
    }

    /** "until Fri, Dec 18, 5:00 PM (in 3 hours)". */
    private fill(template: string, at: Date, t: number): string
    {
        return `${template.replace("{time}", this.time.format(at))} (${this.toGo(at.getTime() - t)})`;
    }

    private toGo(ms: number): string
    {
        const span = Math.abs(ms);
        const sign = ms < 0 ? -1 : 1;

        if (span < MS_PER_HOUR)
        {
            return this.relative.format(sign * Math.max(1, Math.round(span / MS_PER_MINUTE)), "minute");
        }
        if (span < 2 * MS_PER_DAY) { return this.relative.format(sign * Math.round(span / MS_PER_HOUR), "hour"); }

        return this.relative.format(sign * Math.round(span / MS_PER_DAY), "day");
    }

    /** A change of the person on call is announced; the first render and a refreshed time are not. */
    private announce(now: OnCallNowShift | null): void
    {
        const id = now?.person.id ?? "";

        if (this.current !== null && id !== this.current)
        {
            this.liveEl.textContent = now
                ? this.labels.nowIs.replace("{name}", now.person.name) : this.labels.nowNobody;
            logDebug("on call now", id || "nobody");
        }

        this.current = id;
    }

    private clearChips(): void
    {
        for (const chip of this.chips) { chip.destroy(); }
        this.chips = [];
    }
}

// ============================================================================
// FACTORY
// ============================================================================

/**
 * Creates an OnCallNow panel in the element with the given id. PersonChip
 * must be loaded.
 *
 * @param containerId - The id of the element to render into.
 * @param options - The shifts, the zone and the words.
 * @returns The panel's handle.
 */
export function createOnCallNow(containerId: string, options: OnCallNowOptions): OnCallNowHandle
{
    const container = document.getElementById(containerId);

    if (!container)
    {
        throw new Error(`${LOG_PREFIX} createOnCallNow: container "${containerId}" was not found. `
            + "Insert the element before creating the panel.");
    }

    // C14. Each person is a PersonChip.
    if (typeof window.createPersonChip !== "function")
    {
        throw new Error(`${LOG_PREFIX} createOnCallNow: the panel needs createPersonChip. Load personchip.js `
            + "before creating it.");
    }

    checkShifts(options?.shifts, "createOnCallNow");
    checkZone(options.timezone);

    const impl = new OnCallNowImpl(container, options, window.createPersonChip);

    return {
        setShifts: (shifts) => impl.setShifts(shifts),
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

window.createOnCallNow = createOnCallNow;
