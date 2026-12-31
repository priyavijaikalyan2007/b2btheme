/**
 * SPDX-FileCopyrightText: 2026 Priya Vijai Kalyan <priyavijai.kalyan2007@proton.me>
 * SPDX-License-Identifier: MIT
 */
/*
 * ----------------------------------------------------------------------------
 * ⚓ COMPONENT: BusySpinner
 * 📜 PURPOSE: A spinner that asks people to wait a moment: inline in the
 *             flow, as an overlay on one region whose content it makes inert,
 *             or as a modal dialog over the page with an optional Cancel. A
 *             delay and a minimum duration keep it from flickering.
 * 🔗 RELATES: [[ProgressModal]], [[SkeletonLoader]], [[ProgressButton]]
 * ⚡ FLOW: [Consumer App] -> [createBusySpinner(c, options)] -> [show()/hide()/track()]
 *         [show()] -> [delay] -> [reveal] ... [hide()] -> [minDuration] -> [conceal]
 * ----------------------------------------------------------------------------
 */

// @entrypoint

// ============================================================================
// CONSTANTS
// ============================================================================

/** Log prefix for all console messages from this component. */
const LOG_PREFIX = "[BusySpinner]";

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

const MODES = ["inline", "region", "modal"] as const;
const SIZES = ["sm", "md", "lg"] as const;

const DEFAULT_LABEL = "Loading";
const DEFAULT_DELAY = 150;
const DEFAULT_MIN_DURATION = 400;

/** Instance counter for unique ids. */
let instanceCounter = 0;

// ============================================================================
// INTERFACES
// ============================================================================

/** Where the spinner shows. */
export type BusySpinnerMode = typeof MODES[number];

/** The ring's size. */
export type BusySpinnerSize = typeof SIZES[number];

/** Configuration options for the BusySpinner component. */
export interface BusySpinnerOptions
{
    /** Inline in the flow, an overlay on the container, or a modal dialog over the page. Default: "inline". */
    mode?: BusySpinnerMode;
    /** The text shown and announced. Default: "Loading". */
    label?: string;
    /** Keeps the label for screen readers only. Inline only. Default: false. */
    hideLabel?: boolean;
    /** The ring's size. Default: "md". */
    size?: BusySpinnerSize;
    /** Shows the spinner at once on creation, with no delay. Default: false. */
    busy?: boolean;
    /** Milliseconds before a show() appears, so a short wait shows nothing. Default: 150. */
    delay?: number;
    /** Milliseconds a shown spinner stays up at least, so it can be read. Default: 400. */
    minDuration?: number;
    /** Shows a Cancel button with this text. Region and modal only. */
    cancelLabel?: string;
    /** Additional CSS class(es) on the root. */
    cssClass?: string;
    /** Called for Cancel, and for Escape in a modal with Cancel. The host stops its work and calls hide(). */
    onCancel?: () => void;
}

/**
 * The BusySpinner surface a factory caller receives.
 *
 * PAT-1. `implements` below is what keeps this in step with the
 * class: remove a member there and the typecheck fails here.
 */
export interface BusySpinnerHandle
{
    /** Becomes busy. The spinner appears after the delay. A label replaces the current one. */
    show(label?: string): void;
    /** Stops being busy. A shown spinner goes once its minimum duration has passed. */
    hide(): void;
    /** Changes the label, and announces it while the spinner shows. */
    setLabel(text: string): void;
    /** True from show() to hide(), whether or not the spinner is visible yet. */
    isBusy(): boolean;
    /** Shows the spinner until the promise settles, and returns its result or rejection. */
    track<T>(promise: Promise<T>): Promise<T>;
    getElement(): HTMLElement | null;

    /** The surface contract: BusySpinner has no data slots, so this throws. */
    setData(slot: string, value: unknown): void;
    /** Subscribes to "cancel", with null. Returns the unsubscribe. */
    on(channel: string, handler: (payload: unknown) => void): () => void;
    /** { busy, label }. */
    getState(): Record<string, unknown>;
    /** Restores { busy, label }. */
    setState(state: Record<string, unknown>): void;
    /** Removes the spinner and its timers, and gives back what it changed on the region. Idempotent. */
    destroy(): void;
}

// ============================================================================
// DOM HELPERS
// ============================================================================

/** Create an element with an optional class name. */
function createElement<K extends keyof HTMLElementTagNameMap>(tag: K, className?: string): HTMLElementTagNameMap[K]
{
    const el = document.createElement(tag);
    if (className)
    {
        el.className = className;
    }
    return el;
}

/** Find the container from its id, or take the element given. */
function resolveContainer(container: string | HTMLElement): HTMLElement
{
    if (typeof container !== "string")
    {
        return container;
    }
    const found = document.getElementById(container);
    if (!found)
    {
        throw new Error(`${LOG_PREFIX} Container "${container}" was not found. `
            + "Insert the element before creating the spinner.");
    }
    return found;
}

// ============================================================================
// CHECKS
// ============================================================================

function checkOptions(o: BusySpinnerOptions): void
{
    if (o.mode !== undefined && !MODES.includes(o.mode))
    {
        throw new Error(`${LOG_PREFIX} mode "${String(o.mode)}": choose one of ${MODES.join(", ")}.`);
    }
    if (o.size !== undefined && !SIZES.includes(o.size))
    {
        throw new Error(`${LOG_PREFIX} size "${String(o.size)}": choose one of ${SIZES.join(", ")}.`);
    }
    for (const name of ["delay", "minDuration"] as const)
    {
        const value = o[name];
        if (value !== undefined && !(Number.isFinite(value) && value >= 0))
        {
            throw new Error(`${LOG_PREFIX} ${name} must be a number of milliseconds, 0 or more.`);
        }
    }
    const mode = o.mode ?? "inline";
    if (o.hideLabel && mode !== "inline")
    {
        throw new Error(`${LOG_PREFIX} hideLabel works only inline: an overlay always shows its label.`);
    }
    if (o.cancelLabel !== undefined && mode === "inline")
    {
        throw new Error(`${LOG_PREFIX} cancelLabel works in region and modal: an inline spinner blocks nothing.`);
    }
}

// ============================================================================
// COMPONENT CLASS
// ============================================================================

/**
 * ⚓ COMPONENT: BusySpinner
 *
 * Busy and visible are separate: show() makes it busy at once and visible
 * after the delay, and hide() makes it not busy at once and hidden after
 * the minimum duration. A show() during a pending hide keeps it up.
 *
 * @example
 * const busy = createBusySpinner("grid-host", { mode: "region", label: "Loading orders" });
 * busy.track(fetchOrders());
 */
export class BusySpinner implements BusySpinnerHandle
{
    private readonly options: BusySpinnerOptions;
    private readonly mode: BusySpinnerMode;
    private readonly container: HTMLElement;
    private rootEl: HTMLElement | null;
    private readonly statusEl: HTMLElement;
    private readonly cancelEl: HTMLButtonElement | null = null;
    private label: string;
    private busy = false;
    private visible = false;
    private shownAt = 0;
    private showTimer = 0;
    private hideTimer = 0;
    private addedHostClass = false;
    private readonly madeInert: Element[] = [];
    private readonly cancelHandlers = new Set<(payload: unknown) => void>();
    private readonly onCancelClick = (): void => { this.emitCancel(); };
    private readonly onDialogCancel = (e: Event): void => { this.handleDialogCancel(e); };

    constructor(container: HTMLElement, options: BusySpinnerOptions)
    {
        checkOptions(options);
        this.options = options;
        this.mode = options.mode ?? "inline";
        this.container = container;
        this.label = options.label ?? DEFAULT_LABEL;

        const root = this.buildRoot();
        const id = `busyspinner-${++instanceCounter}`;
        this.statusEl = createElement("span", options.hideLabel ? "busyspinner-label visually-hidden"
            : "busyspinner-label");
        this.statusEl.id = `${id}-label`;
        this.statusEl.setAttribute("role", "status");
        const ring = createElement("span", "busyspinner-ring");
        ring.setAttribute("aria-hidden", "true");
        root.append(ring, this.statusEl);
        if (options.cancelLabel !== undefined)
        {
            this.cancelEl = createElement("button", "btn btn-sm btn-outline-secondary busyspinner-cancel");
            this.cancelEl.type = "button";
            this.cancelEl.textContent = options.cancelLabel;
            this.cancelEl.addEventListener("click", this.onCancelClick);
            root.appendChild(this.cancelEl);
        }
        if (this.mode === "modal")
        {
            root.setAttribute("aria-labelledby", this.statusEl.id);
            root.tabIndex = -1;
            root.addEventListener("cancel", this.onDialogCancel);
        }
        if (this.mode === "region" && getComputedStyle(container).position === "static")
        {
            container.classList.add("busyspinner-host");
            this.addedHostClass = true;
        }
        this.rootEl = root;
        container.appendChild(root);
        if (options.busy)
        {
            this.busy = true;
            this.reveal();
        }
        logInfo("Created", this.mode, options.busy ? "busy" : "idle");
    }

    // ========================================================================
    // BUSY STATE
    // ========================================================================

    show(label?: string): void
    {
        this.assertLive("show");
        if (label !== undefined) { this.setLabel(label); }
        this.busy = true;
        if (this.hideTimer !== 0)
        {
            window.clearTimeout(this.hideTimer);
            this.hideTimer = 0;
            return;
        }
        if (this.visible || this.showTimer !== 0) { return; }
        this.showTimer = window.setTimeout(() =>
        {
            this.showTimer = 0;
            this.reveal();
        }, this.options.delay ?? DEFAULT_DELAY);
        logDebug("Show", this.label);
    }

    hide(): void
    {
        this.assertLive("hide");
        this.busy = false;
        if (this.showTimer !== 0)
        {
            window.clearTimeout(this.showTimer);
            this.showTimer = 0;
            return;
        }
        if (!this.visible || this.hideTimer !== 0) { return; }
        const remaining = (this.options.minDuration ?? DEFAULT_MIN_DURATION) - (Date.now() - this.shownAt);
        if (remaining <= 0)
        {
            this.conceal();
            return;
        }
        this.hideTimer = window.setTimeout(() =>
        {
            this.hideTimer = 0;
            this.conceal();
        }, remaining);
    }

    setLabel(text: string): void
    {
        this.label = text;
        if (this.visible) { this.statusEl.textContent = text; }
        logDebug("Label", text);
    }

    isBusy(): boolean
    {
        return this.busy;
    }

    track<T>(promise: Promise<T>): Promise<T>
    {
        this.show();
        return promise.then(
            (value) => { this.hide(); return value; },
            (err: unknown) => { this.hide(); throw err; });
    }

    getElement(): HTMLElement | null
    {
        return this.rootEl;
    }

    destroy(): void
    {
        if (!this.rootEl) { return; }
        window.clearTimeout(this.showTimer);
        window.clearTimeout(this.hideTimer);
        if (this.visible) { this.conceal(); }
        this.cancelEl?.removeEventListener("click", this.onCancelClick);
        this.rootEl.removeEventListener("cancel", this.onDialogCancel);
        if (this.addedHostClass) { this.container.classList.remove("busyspinner-host"); }
        this.cancelHandlers.clear();
        this.rootEl.remove();
        this.rootEl = null;
        this.busy = false;
        logDebug("Destroyed");
    }

    // ========================================================================
    // SURFACE CONTRACT
    // ========================================================================

    setData(slot: string, _value: unknown): void
    {
        throw new Error(`${LOG_PREFIX} setData("${slot}"): BusySpinner has no data slots. Use setState({ busy }).`);
    }

    on(channel: string, handler: (payload: unknown) => void): () => void
    {
        if (channel !== "cancel")
        {
            throw new Error(`${LOG_PREFIX} on("${channel}"): the only channel is "cancel".`);
        }
        this.cancelHandlers.add(handler);
        return () => { this.cancelHandlers.delete(handler); };
    }

    getState(): Record<string, unknown>
    {
        return { busy: this.busy, label: this.label };
    }

    setState(state: Record<string, unknown>): void
    {
        if (typeof state.label === "string") { this.setLabel(state.label); }
        if (state.busy === true) { this.show(); }
        if (state.busy === false) { this.hide(); }
    }

    // ========================================================================
    // BEHAVIOR
    // ========================================================================

    private assertLive(method: string): void
    {
        if (!this.rootEl)
        {
            throw new Error(`${LOG_PREFIX} ${method}(): the spinner was destroyed.`);
        }
    }

    /** Escape on the dialog: never closes it, and sends cancel when there is a Cancel button. */
    private handleDialogCancel(e: Event): void
    {
        e.preventDefault();
        logTrace("Dialog cancel (Escape)", { cancellable: this.cancelEl !== null });
        if (this.cancelEl) { this.emitCancel(); }
    }

    /** The option's callback first, then each channel handler, with null. */
    private emitCancel(): void
    {
        try
        {
            this.options.onCancel?.();
        }
        catch (err)
        {
            logError("onCancel threw:", err);
        }
        for (const handler of this.cancelHandlers)
        {
            try
            {
                handler(null);
            }
            catch (err)
            {
                logError("Channel \"cancel\" handler threw:", err);
            }
        }
        logDebug("Cancel");
    }

    private reveal(): void
    {
        const root = this.rootEl as HTMLElement;
        this.visible = true;
        this.shownAt = Date.now();
        this.statusEl.textContent = this.label;
        if (this.mode === "modal")
        {
            (root as HTMLDialogElement).showModal();
            (this.cancelEl ?? root).focus();
            return;
        }
        root.hidden = false;
        if (this.mode === "region")
        {
            this.container.setAttribute("aria-busy", "true");
            for (const child of Array.from(this.container.children))
            {
                if (child === root || child.hasAttribute("inert")) { continue; }
                child.setAttribute("inert", "");
                this.madeInert.push(child);
            }
        }
    }

    private conceal(): void
    {
        const root = this.rootEl as HTMLElement;
        this.visible = false;
        this.statusEl.textContent = "";
        if (this.mode === "modal")
        {
            (root as HTMLDialogElement).close();
            return;
        }
        root.hidden = true;
        if (this.mode === "region")
        {
            this.container.removeAttribute("aria-busy");
            for (const child of this.madeInert.splice(0)) { child.removeAttribute("inert"); }
        }
    }

    // ========================================================================
    // DOM CONSTRUCTION
    // ========================================================================

    private buildRoot(): HTMLElement
    {
        const o = this.options;
        const extra = `busyspinner-${o.size ?? "md"}${o.cssClass ? ` ${o.cssClass}` : ""}`;
        if (this.mode === "modal")
        {
            return createElement("dialog", `busyspinner busyspinner-dialog ${extra}`);
        }
        const root = createElement(this.mode === "inline" ? "span" : "div",
            `busyspinner busyspinner-${this.mode === "inline" ? "inline" : "overlay"} ${extra}`);
        root.hidden = true;
        return root;
    }
}

// ============================================================================
// FACTORY
// ============================================================================

export function createBusySpinner(container: string | HTMLElement, options: BusySpinnerOptions): BusySpinnerHandle
{
    return new BusySpinner(resolveContainer(container), options);
}

// ============================================================================
// GLOBAL EXPORTS
// ============================================================================

window.createBusySpinner = createBusySpinner;
