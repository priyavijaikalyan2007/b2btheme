/**
 * SPDX-FileCopyrightText: 2026 Priya Vijai Kalyan <priyavijai.kalyan2007@proton.me>
 * SPDX-FileCopyrightText: 2026 Outcrop Inc
 * SPDX-License-Identifier: MIT
 * Created: 2026-12-16
 */
/*
 * ----------------------------------------------------------------------------
 * ⚓ COMPONENT: ProgressButton
 * 📜 PURPOSE: A button that starts a long action and shows its progress in
 *    itself, as a bar along its bottom edge or a ring around it, then shows
 *    the end for a few seconds (specs/progressbutton.prd.md,
 *    MASTER_COMPONENT_LIST.md 31.2.3).
 * 🔗 RELATES: [[ProgressModal]], [[FileUpload]], [[SplitButton]]
 * ⚡ FLOW: [press] -> [running] -> [onRun({ setProgress, signal })]
 *          [promise settles | succeed() | fail()] -> [done | failed]
 *          -> [resetAfter] -> [idle]
 * 🔒 SECURITY: No innerHTML. Labels and reasons are set as text; icon
 *    classes go through classList.
 * ----------------------------------------------------------------------------
 */

// @entrypoint

// ============================================================================
// CONSTANTS
// ============================================================================

/** Log prefix for all console messages from this component. */
const LOG_PREFIX = "[ProgressButton]";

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

const CLS = "progressbutton";

const VARIANTS = [
    "primary", "secondary", "success", "danger", "warning", "info", "light", "dark",
    "outline-primary", "outline-secondary", "outline-success", "outline-danger",
    "outline-warning", "outline-info", "outline-light", "outline-dark",
] as const;

const STATUSES = ["idle", "running", "done", "failed"] as const;

/** Milliseconds before done or failed go back to idle. */
const DEFAULT_RESET_AFTER = 3000;

/** Class prefixes taken as given, as ContextMenu takes them (docs/ICON_PACKS.md). */
const ICON_CLASS_PREFIXES = ["bi-", "fluent-ui-", "fluent-emoji-", "aws-", "azure-", "gcp-", "outcrop-"];

const DONE_ICON = "check-lg";
const FAILED_ICON = "x-lg";

const SVG_NS = "http://www.w3.org/2000/svg";

/** The ring's circle, in the SVG's own 36 by 36 units. */
const RING_RADIUS = 16;

// ============================================================================
// INTERFACES
// ============================================================================

/** The four states of the button. */
export type ProgressButtonStatus = typeof STATUSES[number];

/** What onRun receives for one run. */
export interface ProgressButtonRun
{
    /** A percentage from 0 to 100, or null for open-ended. Ignored once the run has ended. */
    setProgress(progress: number | null): void;
    /** Aborted when the person presses Cancel. */
    signal: AbortSignal;
}

/** Bootstrap's button colors. */
export type ProgressButtonVariant = typeof VARIANTS[number];

/** The words shown and announced for each state. */
export interface ProgressButtonLabels
{
    /** Shown while running, such as "Exporting". Default: the label. */
    running?: string;
    /** Shown when done, such as "Exported". Default "Done". */
    done?: string;
    /** Shown when failed, such as "Export failed". Default "Failed". */
    failed?: string;
    /** The Cancel button's text. Default "Cancel". */
    cancel?: string;
}

/** Options for createProgressButton (specs/progressbutton.prd.md section 3). */
export interface ProgressButtonOptions
{
    /** The action's name, such as "Export". */
    label: string;

    /** A Bootstrap Icons name, such as "download", or icon classes. Required for the circular type. */
    icon?: string;

    /** A bar along the bottom edge, or a ring around an icon button. Default "linear". */
    type?: "linear" | "circular";

    /** Bootstrap's button color. Default "primary". */
    variant?: ProgressButtonVariant;

    /** Bootstrap size. Default "default". */
    size?: "sm" | "default" | "lg";

    /** The button cannot be pressed. */
    disabled?: boolean;

    /** Shows a Cancel button while running. */
    cancellable?: boolean;

    /** Milliseconds before done or failed go back to idle. Default 3000. 0 keeps them until the next press. */
    resetAfter?: number;

    /** The words for each state. */
    labels?: ProgressButtonLabels;

    /** The state: idle, running, done or failed. Set it to report a run. Default "idle". */
    status?: ProgressButtonStatus;

    /** While running, a percentage from 0 to 100, or null for open-ended. Default null. */
    progress?: number | null;

    /** The reason for a failure, shown below the button while failed. */
    message?: string;

    /** More CSS classes for the root element. */
    cssClass?: string;

    /** Fires on a press. Return a promise, and the button shows done or failed when it settles. */
    onRun?: (run: ProgressButtonRun) => Promise<void> | void;

    /** Fires when the person presses Cancel. */
    onCancel?: () => void;

    /** Fires on every change of state. */
    onStatusChange?: (status: ProgressButtonStatus) => void;
}

/** The handle createProgressButton returns. */
export interface ProgressButtonHandle
{
    getStatus(): ProgressButtonStatus;
    /** Begins a run that no press began. Does nothing while running. */
    start(): void;
    /** A percentage from 0 to 100, or null for open-ended. Ignored while not running. */
    setProgress(progress: number | null): void;
    /** Ends the run as done. Ignored while not running. */
    succeed(): void;
    /** Ends the run as failed, with the reason shown below the button. Ignored while not running. */
    fail(reason?: string): void;
    /** Goes back to idle at once. */
    reset(): void;
    enable(): void;
    disable(): void;
    focus(): void;
    getElement(): HTMLElement;
    destroy(): void;

    /** The surface contract: ProgressButton has no data slots, so this throws. */
    setData(slot: string, value: unknown): void;
    /** Subscribes to "run" or "cancel", each with an empty record. Returns the unsubscribe. */
    on(channel: string, handler: (payload: unknown) => void): () => void;
    /** { status, progress, message }. */
    getState(): Record<string, unknown>;
    /** Applies state.status first, then state.progress and state.message, when present. */
    setState(state: Record<string, unknown>): void;
}

// ============================================================================
// HELPERS
// ============================================================================

/** Invokes a host callback, and logs what it throws. */
function safeCallback<T extends unknown[]>(fn: ((...a: T) => void) | undefined, ...args: T): void
{
    if (!fn) { return; }

    try
    {
        fn(...args);
    }
    catch (err)
    {
        logError("callback error:", err);
    }
}

/** A bare Bootstrap Icons name gets "bi bi-"; a class string is used as given, as in ContextMenu. */
function iconClasses(icon: string): string[]
{
    const trimmed = icon.trim();
    const isClass = /\s/.test(trimmed) || ICON_CLASS_PREFIXES.some((p) => trimmed.startsWith(p));

    return isClass ? trimmed.split(/\s+/) : ["bi", `bi-${trimmed}`];
}

/** Throws unless the value is a percentage from 0 to 100, or null. */
function checkProgress(progress: unknown, where: string): asserts progress is number | null
{
    if (progress === null) { return; }

    if (typeof progress !== "number" || !Number.isFinite(progress) || progress < 0 || progress > 100)
    {
        throw new Error(`${LOG_PREFIX} ${where}: progress is ${String(progress)}; pass a percentage from 0 to 100, `
            + "or null for open-ended.");
    }
}

function isStatus(value: unknown): value is ProgressButtonStatus
{
    return (STATUSES as readonly unknown[]).includes(value);
}

function isThenable(value: unknown): value is PromiseLike<unknown>
{
    return typeof (value as PromiseLike<unknown> | null)?.then === "function";
}

function messageOf(err: unknown): string
{
    return err instanceof Error ? err.message : String(err);
}

// ============================================================================
// IMPLEMENTATION
// ============================================================================

class ProgressButtonImpl implements ProgressButtonHandle
{
    private readonly opts: ProgressButtonOptions;
    private readonly circular: boolean;
    private readonly resetAfter: number;
    private readonly handlers = new Map<string, Set<(payload: unknown) => void>>();

    private readonly root: HTMLElement;
    private readonly button: HTMLButtonElement;
    private readonly iconEl: HTMLElement | null;
    private readonly labelEl: HTMLElement;
    private readonly meter: Element;
    private readonly cancelBtn: HTMLButtonElement | null;
    private readonly messageEl: HTMLElement;
    private readonly liveEl: HTMLElement;

    private status: ProgressButtonStatus = "idle";
    private progress: number | null = null;
    private message = "";
    private disabled: boolean;
    private abort: AbortController | null = null;
    /** Counts runs, so a callback or promise from an earlier run is ignored. */
    private runId = 0;
    private resetTimer: ReturnType<typeof setTimeout> | null = null;
    private destroyed = false;

    constructor(container: HTMLElement, opts: ProgressButtonOptions)
    {
        this.opts = opts;
        this.circular = opts.type === "circular";
        this.resetAfter = opts.resetAfter ?? DEFAULT_RESET_AFTER;
        this.disabled = opts.disabled === true;

        this.root = document.createElement("div");
        this.root.className = `${CLS} ${CLS}-${this.circular ? "circular" : "linear"}`;
        // The ring is outside the button, so it takes the variant's color from a tone class.
        this.root.classList.add(`${CLS}-tone-${(opts.variant ?? "primary").replace("outline-", "")}`);
        if (opts.size === "sm" || opts.size === "lg") { this.root.classList.add(`${CLS}-${opts.size}`); }
        if (opts.cssClass) { this.root.classList.add(...opts.cssClass.split(/\s+/).filter(Boolean)); }

        const frame = document.createElement("div");
        frame.className = `${CLS}-frame`;

        this.button = document.createElement("button");
        this.button.type = "button";
        this.button.className = `${CLS}-btn btn btn-${opts.variant ?? "primary"}`;
        if (opts.size === "sm" || opts.size === "lg") { this.button.classList.add(`btn-${opts.size}`); }
        this.button.addEventListener("click", () => this.press());

        this.iconEl = opts.icon ? document.createElement("i") : null;
        if (this.iconEl)
        {
            this.iconEl.setAttribute("aria-hidden", "true");
            this.button.appendChild(this.iconEl);
        }

        this.labelEl = document.createElement("span");
        this.labelEl.className = `${CLS}-label`;

        // P10. A button's content is not read as separate elements, so the progressbar sits beside it.
        // The bar is drawn inside the button, in its text color, and a hidden twin carries the role.
        if (this.circular)
        {
            this.meter = this.buildRing();
            this.labelEl.setAttribute("aria-hidden", "true");
            frame.append(this.meter, this.button);
        }
        else
        {
            this.meter = document.createElement("div");
            this.meter.className = "visually-hidden";
            this.button.append(this.labelEl, this.buildBar());
            frame.append(this.button, this.meter);
        }

        const row = document.createElement("div");
        row.className = `${CLS}-row`;
        row.appendChild(frame);

        this.cancelBtn = opts.cancellable ? this.buildCancel() : null;
        if (this.cancelBtn) { row.appendChild(this.cancelBtn); }

        this.root.appendChild(row);
        if (this.circular) { this.root.appendChild(this.labelEl); }

        this.messageEl = document.createElement("div");
        this.messageEl.className = `${CLS}-message`;

        // P9. One polite region announces the start, the end and a failure.
        this.liveEl = document.createElement("div");
        this.liveEl.className = "visually-hidden";
        this.liveEl.setAttribute("role", "status");
        this.liveEl.setAttribute("aria-live", "polite");

        this.root.append(this.messageEl, this.liveEl);
        container.appendChild(this.root);

        this.applyInitial(opts);
        this.render();
    }

    // ── Public ──────────────────────────────────────────────────────────

    getStatus(): ProgressButtonStatus
    {
        return this.status;
    }

    start(): void
    {
        if (this.status === "running" || this.destroyed) { return; }

        this.beginRun();
    }

    setProgress(progress: number | null): void
    {
        checkProgress(progress, "setProgress");

        if (this.status !== "running")
        {
            logDebug("progress ignored while", this.status);
            return;
        }

        this.progress = progress;
        logTrace("progress", progress);
        this.renderMeter();
    }

    succeed(): void
    {
        if (this.status !== "running")
        {
            logDebug("succeed ignored while", this.status);
            return;
        }

        this.endRun("done");
    }

    fail(reason?: string): void
    {
        if (this.status !== "running")
        {
            logDebug("fail ignored while", this.status);
            return;
        }

        if (reason !== undefined) { this.message = reason; }

        logWarn("failed:", this.message);
        this.endRun("failed");
    }

    reset(): void
    {
        if (this.destroyed) { return; }

        this.abort = null;
        this.runId++;
        this.changeStatus("idle", "");
    }

    enable(): void
    {
        this.disabled = false;
        this.render();
    }

    disable(): void
    {
        this.disabled = true;
        this.render();
    }

    focus(): void
    {
        this.button.focus();
    }

    getElement(): HTMLElement
    {
        return this.root;
    }

    destroy(): void
    {
        if (this.destroyed) { return; }

        this.destroyed = true;
        this.runId++;
        this.clearResetTimer();
        this.abort = null;
        this.handlers.clear();
        this.root.remove();
        logDebug("destroyed");
    }

    // ── Surface contract (P11) ──────────────────────────────────────────

    setData(slot: string, _value: unknown): void
    {
        throw new Error(`${LOG_PREFIX} setData("${slot}"): ProgressButton has no data slots. `
            + "Use setState() with status, progress and message.");
    }

    on(channel: string, handler: (payload: unknown) => void): () => void
    {
        if (channel !== "run" && channel !== "cancel")
        {
            throw new Error(`${LOG_PREFIX} on("${channel}"): the channels are "run" and "cancel".`);
        }

        const set = this.handlers.get(channel) ?? new Set();

        set.add(handler);
        this.handlers.set(channel, set);

        return () => { set.delete(handler); };
    }

    getState(): Record<string, unknown>
    {
        return { status: this.status, progress: this.progress, message: this.message };
    }

    setState(state: Record<string, unknown>): void
    {
        if ("status" in state)
        {
            if (!isStatus(state.status))
            {
                throw new Error(`${LOG_PREFIX} setState: status is ${JSON.stringify(state.status)}; `
                    + `use one of ${STATUSES.join(", ")}.`);
            }

            this.applyStatus(state.status, typeof state.message === "string" ? state.message : undefined);
        }

        if ("progress" in state) { this.setProgress(state.progress as number | null); }

        if (typeof state.message === "string") { this.setMessage(state.message); }
    }

    // ── Runs ────────────────────────────────────────────────────────────

    /** P3, P6. A press while running, or while disabled, does nothing. */
    private press(): void
    {
        if (this.destroyed || this.disabled || this.status === "running") { return; }

        const run = this.beginRun();

        this.emit("run");

        if (!this.opts.onRun) { return; }

        const id = this.runId;
        let result: unknown;

        try
        {
            result = this.opts.onRun(run);
        }
        catch (err)
        {
            logError("onRun threw:", err);
            this.settle(id, err, true);
            return;
        }

        if (isThenable(result))
        {
            result.then(() => this.settle(id, undefined, false), (err: unknown) => this.settle(id, err, true));
        }
    }

    /** Enters running with open-ended progress, and returns the run's view for onRun. */
    private beginRun(): ProgressButtonRun
    {
        this.runId++;
        this.abort = new AbortController();
        this.progress = null;
        this.changeStatus("running", "");

        const id = this.runId;

        return {
            setProgress: (progress) =>
            {
                checkProgress(progress, "run.setProgress");
                if (id === this.runId) { this.setProgress(progress); }
            },
            signal: this.abort.signal,
        };
    }

    /** P3, P5. The promise of an earlier or cancelled run changes nothing. */
    private settle(id: number, err: unknown, failed: boolean): void
    {
        if (id !== this.runId || this.status !== "running") { return; }

        if (failed) { this.fail(messageOf(err)); }
        else { this.succeed(); }
    }

    private endRun(status: "done" | "failed"): void
    {
        this.abort = null;
        this.runId++;
        this.changeStatus(status, status === "failed" ? this.message : "");

        if (this.resetAfter > 0)
        {
            this.resetTimer = setTimeout(() =>
            {
                this.resetTimer = null;
                this.changeStatus("idle", "");
            }, this.resetAfter);
        }
    }

    /** P7. Cancel aborts the run and goes back to idle at once; the run's promise is then ignored. */
    private cancel(): void
    {
        if (this.status !== "running") { return; }

        logDebug("cancelled");
        this.abort?.abort();
        this.abort = null;
        this.runId++;
        safeCallback(this.opts.onCancel);
        this.emit("cancel");
        this.changeStatus("idle", "");
        this.button.focus();
    }

    /** setState's status: the agent's way to drive the same states as the handle. */
    private applyStatus(status: ProgressButtonStatus, message: string | undefined): void
    {
        if (status === "running") { this.start(); }
        else if (status === "done") { this.succeed(); }
        else if (status === "failed") { this.fail(message); }
        else { this.reset(); }
    }

    /** A message that arrives before failed is kept for it; a new run clears it. */
    private setMessage(message: string): void
    {
        if (message === this.message) { return; }

        this.message = message;
        if (this.status === "failed") { this.render(); }
    }

    /** The options' status, progress and message, for a button that mounts during a run. */
    private applyInitial(opts: ProgressButtonOptions): void
    {
        this.message = opts.message ?? "";

        if (opts.status === "running")
        {
            this.runId++;
            this.abort = new AbortController();
            this.status = "running";
            this.progress = opts.progress ?? null;
        }
        else if (opts.status === "done" || opts.status === "failed")
        {
            this.status = opts.status;
            if (this.resetAfter > 0)
            {
                this.resetTimer = setTimeout(() =>
                {
                    this.resetTimer = null;
                    this.changeStatus("idle", "");
                }, this.resetAfter);
            }
        }
    }

    private changeStatus(status: ProgressButtonStatus, message: string): void
    {
        this.clearResetTimer();

        const from = this.status;

        this.status = status;
        this.message = status === "failed" ? message : "";
        this.render();
        this.announce(status);

        if (from !== status)
        {
            logDebug("status", from, "->", status);
            safeCallback(this.opts.onStatusChange, status);
        }
    }

    private clearResetTimer(): void
    {
        if (this.resetTimer === null) { return; }

        clearTimeout(this.resetTimer);
        this.resetTimer = null;
    }

    private emit(channel: "run" | "cancel"): void
    {
        for (const handler of [...(this.handlers.get(channel) ?? [])])
        {
            try
            {
                handler({});
            }
            catch (err)
            {
                logError(`${channel} handler error:`, err);
            }
        }
    }

    // ── Announcements (P9) ──────────────────────────────────────────────

    private announce(status: ProgressButtonStatus): void
    {
        if (status === "idle")
        {
            this.liveEl.textContent = "";
            return;
        }

        const text = this.textFor(status);

        this.liveEl.textContent = status === "failed" && this.message ? `${text}: ${this.message}` : text;
    }

    private textFor(status: ProgressButtonStatus): string
    {
        const labels = this.opts.labels ?? {};

        if (status === "running") { return labels.running ?? this.opts.label; }
        if (status === "done") { return labels.done ?? "Done"; }
        if (status === "failed") { return labels.failed ?? "Failed"; }

        return this.opts.label;
    }

    // ── Rendering ───────────────────────────────────────────────────────

    private buildBar(): HTMLElement
    {
        const track = document.createElement("span");
        track.className = `${CLS}-bar`;
        track.setAttribute("aria-hidden", "true");

        const fill = document.createElement("span");
        fill.className = `${CLS}-bar-fill`;
        track.appendChild(fill);

        return track;
    }

    private buildRing(): SVGSVGElement
    {
        const svg = document.createElementNS(SVG_NS, "svg");
        svg.setAttribute("class", `${CLS}-ring`);
        svg.setAttribute("viewBox", "0 0 36 36");

        for (const part of ["track", "fill"])
        {
            const circle = document.createElementNS(SVG_NS, "circle");
            circle.setAttribute("class", `${CLS}-ring-${part}`);
            circle.setAttribute("cx", "18");
            circle.setAttribute("cy", "18");
            circle.setAttribute("r", String(RING_RADIUS));
            circle.setAttribute("pathLength", "100");
            svg.appendChild(circle);
        }

        return svg;
    }

    private buildCancel(): HTMLButtonElement
    {
        const btn = document.createElement("button");
        btn.type = "button";
        btn.className = `${CLS}-cancel btn btn-link`;
        if (this.opts.size === "sm" || this.opts.size === "lg") { btn.classList.add(`btn-${this.opts.size}`); }
        btn.textContent = this.opts.labels?.cancel ?? "Cancel";
        btn.addEventListener("click", () => this.cancel());

        return btn;
    }

    private render(): void
    {
        const status = this.status;
        const running = status === "running";
        const text = this.textFor(status);

        for (const s of STATUSES) { this.root.classList.toggle(`${CLS}-${s}`, s === status); }

        this.labelEl.textContent = text;
        if (this.circular) { this.button.setAttribute("aria-label", text); }

        this.renderIcon();

        // P6. aria-disabled keeps the focus on the button while it runs.
        this.button.disabled = this.disabled && !running;
        if (running) { this.button.setAttribute("aria-disabled", "true"); }
        else { this.button.removeAttribute("aria-disabled"); }

        if (this.cancelBtn)
        {
            const hide = !running;

            if (hide && document.activeElement === this.cancelBtn) { this.button.focus(); }
            this.cancelBtn.hidden = hide;
        }

        this.messageEl.textContent = status === "failed" ? this.message : "";
        this.messageEl.hidden = this.messageEl.textContent === "";

        this.renderMeter();
    }

    private renderIcon(): void
    {
        if (!this.iconEl) { return; }

        const icon = this.status === "done" ? DONE_ICON : this.status === "failed" ? FAILED_ICON : this.opts.icon!;

        this.iconEl.className = "";
        this.iconEl.classList.add(...iconClasses(icon), `${CLS}-icon`);
    }

    /** P5, P10. A percentage fills the bar or ring; null moves it without end. */
    private renderMeter(): void
    {
        const running = this.status === "running";
        const openEnded = running && this.progress === null;

        this.root.classList.toggle(`${CLS}-open-ended`, openEnded);
        this.root.style.setProperty("--progressbutton-progress", String(running ? (this.progress ?? 0) / 100 : 0));

        if (!running)
        {
            this.meter.removeAttribute("role");
            this.meter.removeAttribute("aria-label");
            this.meter.removeAttribute("aria-valuenow");
            this.meter.removeAttribute("aria-valuemin");
            this.meter.removeAttribute("aria-valuemax");
            this.meter.setAttribute("aria-hidden", "true");
            return;
        }

        this.meter.removeAttribute("aria-hidden");
        this.meter.setAttribute("role", "progressbar");
        this.meter.setAttribute("aria-label", this.textFor("running"));
        this.meter.setAttribute("aria-valuemin", "0");
        this.meter.setAttribute("aria-valuemax", "100");

        if (this.progress === null) { this.meter.removeAttribute("aria-valuenow"); }
        else { this.meter.setAttribute("aria-valuenow", String(Math.round(this.progress))); }
    }
}

// ============================================================================
// FACTORY
// ============================================================================

function checkOptions(o: ProgressButtonOptions): void
{
    if (typeof o.label !== "string" || o.label.trim() === "")
    {
        throw new Error(`${LOG_PREFIX} createProgressButton: options.label is required. Name the action, `
            + "such as \"Export\".");
    }

    if (o.type === "circular" && !o.icon)
    {
        throw new Error(`${LOG_PREFIX} createProgressButton: the circular type needs an icon, such as "download".`);
    }

    if (o.variant !== undefined && !(VARIANTS as readonly string[]).includes(o.variant))
    {
        throw new Error(`${LOG_PREFIX} createProgressButton: variant is "${String(o.variant)}"; `
            + `use one of ${VARIANTS.join(", ")}.`);
    }

    if (o.resetAfter !== undefined && !(Number.isFinite(o.resetAfter) && o.resetAfter >= 0))
    {
        throw new Error(`${LOG_PREFIX} createProgressButton: resetAfter is ${String(o.resetAfter)}; `
            + "pass milliseconds, or 0 to keep the end until the next press.");
    }

    if (o.status !== undefined && !isStatus(o.status))
    {
        throw new Error(`${LOG_PREFIX} createProgressButton: status is "${String(o.status)}"; `
            + `use one of ${STATUSES.join(", ")}.`);
    }

    if (o.progress !== undefined) { checkProgress(o.progress, "createProgressButton"); }
}

/**
 * Creates a ProgressButton in the element with the given id.
 *
 * @param containerId - The id of the element to render into.
 * @param options - The label, the type and the callbacks.
 * @returns The button's handle.
 */
export function createProgressButton(containerId: string, options: ProgressButtonOptions): ProgressButtonHandle
{
    const container = document.getElementById(containerId);

    if (!container)
    {
        throw new Error(`${LOG_PREFIX} createProgressButton: container "${containerId}" was not found. `
            + "Insert the element before creating the button.");
    }

    checkOptions(options);

    const impl = new ProgressButtonImpl(container, options);

    return {
        getStatus: () => impl.getStatus(),
        start: () => impl.start(),
        setProgress: (progress) => impl.setProgress(progress),
        succeed: () => impl.succeed(),
        fail: (reason) => impl.fail(reason),
        reset: () => impl.reset(),
        enable: () => impl.enable(),
        disable: () => impl.disable(),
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

window.createProgressButton = createProgressButton;
