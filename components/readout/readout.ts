/**
 * SPDX-FileCopyrightText: 2026 Priya Vijai Kalyan <priyavijai.kalyan2007@proton.me>
 * SPDX-FileCopyrightText: 2026 Outcrop Inc
 * SPDX-License-Identifier: MIT
 * Created: 2026-12-16
 */
/*
 * ----------------------------------------------------------------------------
 * ⚓ COMPONENT: Readout
 * 📜 PURPOSE: A compact display of one live value with its label, unit,
 *    source, target and suggested value, and whether it is stale, estimated
 *    or invalid, or in an alert (specs/readout.prd.md,
 *    MASTER_COMPONENT_LIST.md 31.2.7).
 * 🔗 RELATES: [[ReadoutList]], [[MetricCard]], [[Gauge]]
 * ⚡ FLOW: [host] -> [update(partial)] -> [render] -> [alert change: live region]
 * 🔒 SECURITY: No innerHTML. Text is set as text.
 * ----------------------------------------------------------------------------
 */

// @entrypoint

// ============================================================================
// CONSTANTS
// ============================================================================

/** Log prefix for all console messages from this component. */
const LOG_PREFIX = "[Readout]";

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

const CLS = "readout";

const QUALITIES = ["good", "stale", "estimated", "invalid"] as const;
const ALERTS = ["none", "warning", "critical"] as const;
const LAYOUTS = ["vertical", "horizontal"] as const;

/** The most decimals Intl.NumberFormat accepts. */
const MAX_DECIMALS = 20;

/** Decimals for a number when the host gives none. */
const DEFAULT_MAX_DECIMALS = 2;

const QUALITY_ICONS: Record<ReadoutQuality, string> = {
    good: "", stale: "clock-history", estimated: "question-circle", invalid: "x-octagon",
};
const ALERT_ICONS: Record<ReadoutAlert, string> = {
    none: "", warning: "exclamation-triangle-fill", critical: "exclamation-octagon-fill",
};

const DEFAULT_LABELS: Required<ReadoutLabels> = {
    target: "Target", suggested: "Suggested", stale: "Stale", estimated: "Estimated", invalid: "Invalid",
    warning: "Warning", critical: "Critical", noValue: "No value",
};

/** A quality or an alert that shows as a word. */
type TagKey = Exclude<ReadoutQuality | ReadoutAlert, "good" | "none">;

/** Gives each instance's label its own id. */
let instanceCount = 0;

// ============================================================================
// INTERFACES
// ============================================================================

/** How far a value can be trusted. */
export type ReadoutQuality = typeof QUALITIES[number];

/** The alert the host has decided from its own thresholds. */
export type ReadoutAlert = typeof ALERTS[number];

/** The words shown and read for each part, so a host can translate them. */
export interface ReadoutLabels
{
    /** Before the target value. Default "Target". */
    target?: string;
    /** Before the suggested value. Default "Suggested". */
    suggested?: string;
    stale?: string;
    estimated?: string;
    invalid?: string;
    warning?: string;
    critical?: string;
    /** Read for a null value, which shows a dash. Default "No value". */
    noValue?: string;
}

/** One reading: everything about the value that can change while it is shown. */
export interface ReadoutReading
{
    /** A number, formatted for the locale, a string shown as given, or null for none. */
    value?: number | string | null;
    /** The unit, such as "%" or "ms". */
    unit?: string;
    /** Where the value comes from, such as "Sensor 4". */
    source?: string;
    /** The value the host aims for, shown beside the value. */
    target?: number | string;
    /** A value the system suggests. */
    suggested?: number | string;
    /** How far the value can be trusted. Default "good". */
    quality?: ReadoutQuality;
    /** The alert the host has decided from its own thresholds. Default "none". */
    alert?: ReadoutAlert;
}

/** Options for createReadout (specs/readout.prd.md section 3). */
export interface ReadoutOptions extends ReadoutReading
{
    /** What the value is, such as "CPU". */
    label: string;

    /** The label above a large value, or everything in one row. Default "vertical". */
    layout?: "vertical" | "horizontal";

    /** Decimals for a number, from 0 to 20. Default: up to 2. */
    decimals?: number;

    /** The locale for numbers, such as "de-DE". Default: the browser's. */
    locale?: string;

    /** The words for each part. */
    labels?: ReadoutLabels;

    /** Announces a change into warning or critical. Default true; a ReadoutList turns it off and announces itself. */
    announceAlerts?: boolean;

    /** More CSS classes for the root element. */
    cssClass?: string;
}

/** The handle createReadout returns. */
export interface ReadoutHandle
{
    /** Changes any part of the reading, without a rebuild. */
    update(partial: ReadoutReading): void;
    /** The whole reading, as last set. */
    getReading(): ReadoutReading;
    getElement(): HTMLElement;
    destroy(): void;
}

// ============================================================================
// HELPERS
// ============================================================================

function span(cls: string): HTMLElement
{
    const el = document.createElement("span");
    el.className = cls;

    return el;
}

function icon(name: string): HTMLElement
{
    const el = document.createElement("i");
    el.className = `bi bi-${name} ${CLS}-tag-icon`;
    el.setAttribute("aria-hidden", "true");

    return el;
}

/** Throws unless each part of a reading that is present has a valid value. */
function checkReading(r: ReadoutReading, where: string): void
{
    if (r.quality !== undefined && !(QUALITIES as readonly string[]).includes(r.quality))
    {
        throw new Error(`${LOG_PREFIX} ${where}: quality is "${String(r.quality)}"; `
            + `use one of ${QUALITIES.join(", ")}.`);
    }

    if (r.alert !== undefined && !(ALERTS as readonly string[]).includes(r.alert))
    {
        throw new Error(`${LOG_PREFIX} ${where}: alert is "${String(r.alert)}"; use one of ${ALERTS.join(", ")}.`);
    }

    if (typeof r.value === "number" && !Number.isFinite(r.value))
    {
        throw new Error(`${LOG_PREFIX} ${where}: value is ${String(r.value)}; pass a finite number, a string, `
            + "or null for no value.");
    }
}

// ============================================================================
// IMPLEMENTATION
// ============================================================================

class ReadoutImpl implements ReadoutHandle
{
    private readonly opts: ReadoutOptions;
    private readonly labels: Required<ReadoutLabels>;
    private readonly format: Intl.NumberFormat;
    private readonly reading: ReadoutReading;

    private readonly root: HTMLElement;
    private readonly valueEl: HTMLElement;
    private readonly unitEl: HTMLElement;
    private readonly targetEl: HTMLElement;
    private readonly suggestedEl: HTMLElement;
    private readonly sourceEl: HTMLElement;
    private readonly statusEl: HTMLElement;
    private readonly liveEl: HTMLElement | null;

    private destroyed = false;

    constructor(container: HTMLElement, opts: ReadoutOptions)
    {
        this.opts = opts;
        this.labels = { ...DEFAULT_LABELS, ...opts.labels };
        this.format = new Intl.NumberFormat(opts.locale, opts.decimals === undefined
            ? { maximumFractionDigits: DEFAULT_MAX_DECIMALS }
            : { minimumFractionDigits: opts.decimals, maximumFractionDigits: opts.decimals });
        this.reading = {
            value: opts.value ?? null, unit: opts.unit, source: opts.source, target: opts.target,
            suggested: opts.suggested, quality: opts.quality ?? "good", alert: opts.alert ?? "none",
        };

        const labelId = `${CLS}-${++instanceCount}-label`;

        this.root = document.createElement("div");
        this.root.className = `${CLS} ${CLS}-${opts.layout ?? "vertical"}`;
        if (opts.cssClass) { this.root.classList.add(...opts.cssClass.split(/\s+/).filter(Boolean)); }
        this.root.setAttribute("role", "group");
        this.root.setAttribute("aria-labelledby", labelId);

        const labelEl = span(`${CLS}-label`);
        labelEl.id = labelId;
        labelEl.textContent = opts.label;

        this.valueEl = span(`${CLS}-value`);
        this.unitEl = span(`${CLS}-unit`);
        this.targetEl = span(`${CLS}-target`);
        this.suggestedEl = span(`${CLS}-suggested`);
        this.sourceEl = span(`${CLS}-source`);
        this.statusEl = span(`${CLS}-status`);

        this.root.append(labelEl, this.valueEl, this.unitEl, this.targetEl, this.suggestedEl, this.sourceEl,
            this.statusEl);

        // D5. A value is never announced; a change into an alert is.
        this.liveEl = opts.announceAlerts === false ? null : span("visually-hidden");
        if (this.liveEl)
        {
            this.liveEl.setAttribute("role", "status");
            this.liveEl.setAttribute("aria-live", "polite");
            this.root.appendChild(this.liveEl);
        }

        container.appendChild(this.root);
        this.render();
    }

    // ── Public ──────────────────────────────────────────────────────────

    update(partial: ReadoutReading): void
    {
        if (this.destroyed) { return; }

        checkReading(partial, "update");

        const before = this.reading.alert;

        Object.assign(this.reading, partial);
        if (partial.value === undefined && "value" in partial) { this.reading.value = null; }
        logTrace("update", partial);
        this.render();

        if (this.reading.alert !== before) { this.alertChanged(before ?? "none"); }
    }

    getReading(): ReadoutReading
    {
        return { ...this.reading };
    }

    getElement(): HTMLElement
    {
        return this.root;
    }

    destroy(): void
    {
        if (this.destroyed) { return; }

        this.destroyed = true;
        this.root.remove();
        logDebug("destroyed");
    }

    // ── Rendering ───────────────────────────────────────────────────────

    private text(value: number | string): string
    {
        return typeof value === "number" ? this.format.format(value) : value;
    }

    private render(): void
    {
        const r = this.reading;
        const unit = r.unit ?? "";
        const withUnit = (v: number | string): string => (unit ? `${this.text(v)} ${unit}` : this.text(v));

        for (const q of QUALITIES) { this.root.classList.toggle(`${CLS}-${q}`, r.quality === q); }
        for (const a of ALERTS) { this.root.classList.toggle(`${CLS}-alert-${a}`, r.alert === a); }

        this.renderValue();
        this.setPart(this.unitEl, unit);
        this.setPart(this.targetEl, r.target === undefined ? "" : `${this.labels.target} ${withUnit(r.target)}`);
        this.setPart(this.suggestedEl,
            r.suggested === undefined ? "" : `${this.labels.suggested} ${withUnit(r.suggested)}`);
        this.setPart(this.sourceEl, r.source ?? "");
        this.renderStatus();
    }

    /** D2, D3. A null value is a dash read as "No value"; an estimate has a tilde a screen reader skips. */
    private renderValue(): void
    {
        const value = this.reading.value;

        this.valueEl.replaceChildren();

        if (value === null || value === undefined)
        {
            const dash = span(`${CLS}-dash`);
            dash.textContent = "—";
            dash.setAttribute("aria-hidden", "true");

            const words = span("visually-hidden");
            words.textContent = this.labels.noValue;

            this.valueEl.append(dash, words);
            return;
        }

        if (this.reading.quality === "estimated")
        {
            const tilde = span(`${CLS}-tilde`);
            tilde.textContent = "~";
            tilde.setAttribute("aria-hidden", "true");
            this.valueEl.appendChild(tilde);
        }

        this.valueEl.append(this.text(value));
    }

    /** D3, D4. The quality and the alert are words, with an icon, never color alone. */
    private renderStatus(): void
    {
        const { quality = "good", alert = "none" } = this.reading;

        this.statusEl.replaceChildren();

        if (quality !== "good") { this.statusEl.appendChild(this.tag("quality", QUALITY_ICONS[quality], quality)); }
        if (alert !== "none") { this.statusEl.appendChild(this.tag("alert", ALERT_ICONS[alert], alert)); }

        this.statusEl.hidden = this.statusEl.childElementCount === 0;
    }

    private tag(kind: string, iconName: string, key: TagKey): HTMLElement
    {
        const el = span(`${CLS}-tag ${CLS}-tag-${kind} ${CLS}-tag-${key}`);
        el.append(icon(iconName), this.labels[key]);

        return el;
    }

    private setPart(el: HTMLElement, text: string): void
    {
        el.textContent = text;
        el.hidden = text === "";
    }

    private alertChanged(from: ReadoutAlert): void
    {
        const to = this.reading.alert ?? "none";

        logDebug("alert", from, "->", to);

        if (this.liveEl && to !== "none") { this.liveEl.textContent = `${this.opts.label}: ${this.labels[to]}`; }
    }
}

// ============================================================================
// FACTORY
// ============================================================================

function checkOptions(o: ReadoutOptions): void
{
    if (typeof o.label !== "string" || o.label.trim() === "")
    {
        throw new Error(`${LOG_PREFIX} createReadout: options.label is required. Name the value, such as "CPU".`);
    }

    if (o.layout !== undefined && !(LAYOUTS as readonly string[]).includes(o.layout))
    {
        throw new Error(`${LOG_PREFIX} createReadout: layout is "${String(o.layout)}"; `
            + `use one of ${LAYOUTS.join(", ")}.`);
    }

    if (o.decimals !== undefined && !(Number.isInteger(o.decimals) && o.decimals >= 0 && o.decimals <= MAX_DECIMALS))
    {
        throw new Error(`${LOG_PREFIX} createReadout: decimals is ${String(o.decimals)}; pass a whole number from 0 `
            + `to ${MAX_DECIMALS}.`);
    }

    checkReading(o, "createReadout");
}

/**
 * Creates a Readout in the element with the given id.
 *
 * @param containerId - The id of the element to render into.
 * @param options - The label and the reading.
 * @returns The readout's handle.
 */
export function createReadout(containerId: string, options: ReadoutOptions): ReadoutHandle
{
    const container = document.getElementById(containerId);

    if (!container)
    {
        throw new Error(`${LOG_PREFIX} createReadout: container "${containerId}" was not found. `
            + "Insert the element before creating the readout.");
    }

    checkOptions(options);

    const impl = new ReadoutImpl(container, options);

    return {
        update: (partial) => impl.update(partial),
        getReading: () => impl.getReading(),
        getElement: () => impl.getElement(),
        destroy: () => impl.destroy(),
    };
}

// ============================================================================
// GLOBAL EXPORTS
// ============================================================================

window.createReadout = createReadout;
