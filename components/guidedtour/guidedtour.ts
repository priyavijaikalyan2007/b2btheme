/**
 * SPDX-FileCopyrightText: 2026 Priya Vijai Kalyan <priyavijai.kalyan2007@proton.me>
 * SPDX-License-Identifier: MIT
 */
/*
 * ----------------------------------------------------------------------------
 * ⚓ COMPONENT: GuidedTour
 * 📜 PURPOSE: Product walkthrough wrapping Driver.js with enterprise-themed
 *             popovers, step progression, localStorage persistence, and
 *             analytics hooks.
 * 🔗 RELATES: [[EnterpriseTheme]], [[GraphCanvasMx]]
 * ⚡ FLOW: [Consumer] -> [createGuidedTour(opts)] -> [Driver.js tour]
 * 🔒 SECURITY: Step text via textContent only. Driver.js loaded via CDN,
 *    styled via CSS overrides — source never modified.
 * ----------------------------------------------------------------------------
 */

// @entrypoint

// ============================================================================
// CONSTANTS
// ============================================================================

const LOG_PREFIX = "[GuidedTour]";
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

const STORAGE_PREFIX = "guidedtour-";

// ============================================================================
// INTERFACES
// ============================================================================

/** A single step in the guided tour. */
export interface TourStep
{
    /** CSS selector or HTMLElement to highlight. */
    readonly target: string | HTMLElement;
    /** Step title text. */
    readonly title: string;
    /** Step description text. */
    readonly description: string;
    /** Popover position: top, bottom, left, right. */
    readonly side?: string;
    /** Predicate: return false to skip this step. */
    readonly visible?: () => boolean;
    /** Called before showing this step. */
    readonly onBeforeStep?: () => void | Promise<void>;
    /** Called after leaving this step. */
    readonly onAfterStep?: () => void | Promise<void>;
}

/** Configuration for the GuidedTour component. */
export interface GuidedTourOptions
{
    /** Unique tour identifier (used for localStorage key). */
    readonly tourId: string;
    /** Array of tour steps. */
    readonly steps: TourStep[];
    /** Show "Step X of Y" counter. Default: true. */
    readonly showProgress?: boolean;
    /** Show "Skip Tour" button. Default: true. */
    readonly showSkip?: boolean;
    /** Backdrop overlay colour. Default: "rgba(0,0,0,0.5)". */
    readonly overlayColor?: string;
    /** Animate step transitions. Default: true. */
    readonly animate?: boolean;
    /** Called when tour starts. */
    readonly onTourStart?: () => void;
    /** Called when a step is viewed. */
    readonly onStepView?: (stepIndex: number) => void;
    /** Called when a step is skipped. */
    readonly onStepSkip?: (stepIndex: number) => void;
    /** Called when tour completes (last step done). */
    readonly onTourComplete?: () => void;
    /** Called when tour is dismissed (skip or escape). */
    readonly onTourDismiss?: (stepIndex: number) => void;
}

/** Public handle for controlling the GuidedTour. */
export interface GuidedTourHandle
{
    start(): void;
    next(): void;
    previous(): void;
    goToStep(index: number): void;
    dismiss(): void;
    isActive(): boolean;
    isCompleted(): boolean;
    resetProgress(): void;
    destroy(): void;
}

// ============================================================================
// DRIVER.JS PROBE
// ============================================================================

/**
 * Minimal type for the Driver.js API we consume.
 * We only reference the public surface needed for tour execution.
 */
interface DriverInstance
{
    highlight(step: Record<string, unknown>): void;
    drive(index?: number): void;
    moveNext(): void;
    movePrevious(): void;
    destroy(): void;
    isActive(): boolean;
    getActiveIndex(): number | undefined;
    getActiveElement(): HTMLElement | undefined;
}

/** Driver.js 1.x exposes a factory function, not a constructor. */
interface DriverFactory
{
    (config: Record<string, unknown>): DriverInstance;
}

interface DriverModule
{
    driver: DriverFactory;
}

// @dependency: Driver.js (CDN, window.driver)

/** Probes for Driver.js on the global window object.
 *  The IIFE CDN build exposes `window.driver.js.driver` (nested under a "js" key).
 *  We also check `window.driver.driver` for alternative bundling.
 */
function getDriverJs(): DriverFactory | null
{
    const mod = window["driver"];
    if (!mod) { return null; }

    if (typeof mod === "function")
    {
        return mod as unknown as DriverFactory;
    }

    if (typeof mod !== "object") { return null; }

    // CDN IIFE: window.driver.js.driver
    const jsNs = (mod as Record<string, unknown>)["js"];
    if (typeof jsNs === "object" && jsNs && "driver" in (jsNs as object))
    {
        const ctor = (jsNs as Record<string, unknown>)["driver"];
        if (typeof ctor === "function")
        {
            return ctor as unknown as DriverFactory;
        }
    }

    // Fallback: window.driver.driver
    if ("driver" in (mod as object))
    {
        const m = mod as unknown as DriverModule;
        if (typeof m.driver === "function")
        {
            return m.driver as unknown as DriverFactory;
        }
    }

    return null;
}

// ============================================================================
// GUIDED TOUR CLASS
// ============================================================================

/**
 * Manages a multi-step product walkthrough using Driver.js for highlighting.
 * Injects custom enterprise-themed popovers, handles step progression,
 * persistence via localStorage, and analytics lifecycle hooks.
 */
class GuidedTour implements GuidedTourHandle
{
    private readonly options: GuidedTourOptions;
    private readonly filteredSteps: TourStep[];
    private readonly storageKey: string;

    private driverInstance: DriverInstance | null = null;
    private active = false;
    private currentIndex = 0;
    private destroyed = false;

    private boundKeyDown: (e: KeyboardEvent) => void;

    constructor(
        options: GuidedTourOptions,
        DriverClass: DriverFactory
    )
    {
        this.options = options;
        this.storageKey = `${STORAGE_PREFIX}${options.tourId}-complete`;
        this.filteredSteps = this.filterVisibleSteps(options.steps);

        this.boundKeyDown = (e) => this.handleKeyDown(e);
        this.driverInstance = this.createDriverInstance(DriverClass);

        logInfo("Created tour:",
            options.tourId,
            `(${this.filteredSteps.length} steps)`
        );
    }

    // ====================================================================
    // PUBLIC API
    // ====================================================================

    start(): void
    {
        if (this.filteredSteps.length === 0)
        {
            logWarn("No visible steps to show");
            return;
        }

        this.active = true;
        this.currentIndex = 0;
        document.addEventListener("keydown", this.boundKeyDown, true);

        this.fireOnTourStart();
        this.driveToStep(0);
        logInfo("Tour started:", this.options.tourId);
    }

    next(): void
    {
        if (!this.active) { return; }
        this.fireOnAfterStep(this.currentIndex);

        if (this.currentIndex < this.filteredSteps.length - 1)
        {
            this.currentIndex++;
            this.driveToStep(this.currentIndex);
        }
        else
        {
            this.completeTour();
        }
    }

    previous(): void
    {
        if (!this.active || this.currentIndex <= 0) { return; }
        this.fireOnAfterStep(this.currentIndex);
        this.currentIndex--;
        this.driveToStep(this.currentIndex);
    }

    goToStep(index: number): void
    {
        if (!this.active) { return; }
        if (index < 0 || index >= this.filteredSteps.length) { return; }
        this.fireOnAfterStep(this.currentIndex);
        this.currentIndex = index;
        this.driveToStep(index);
    }

    dismiss(): void
    {
        if (!this.active) { return; }

        this.fireOnTourDismiss(this.currentIndex);
        this.stopTour();
        logInfo("Tour dismissed:", this.options.tourId);
    }

    isActive(): boolean
    {
        return this.active;
    }

    isCompleted(): boolean
    {
        try
        {
            return localStorage.getItem(this.storageKey) === "true";
        }
        catch
        {
            return false;
        }
    }

    resetProgress(): void
    {
        try
        {
            localStorage.removeItem(this.storageKey);
        }
        catch
        {
            logWarn("Could not clear localStorage");
        }
    }

    destroy(): void
    {
        if (this.destroyed) { return; }
        this.destroyed = true;

        this.teardownDriver();
        logInfo("Destroyed:", this.options.tourId);
    }

    // ====================================================================
    // PRIVATE: DRIVER.JS SETUP
    // ====================================================================

    private createDriverInstance(
        DriverClass: DriverFactory
    ): DriverInstance
    {
        const self = this;

        return DriverClass({
            showProgress: false,
            showButtons: [],
            overlayColor: this.options.overlayColor ?? "rgba(0,0,0,0.5)",
            animate: this.options.animate !== false,
            allowClose: false,
            stagePadding: 8,
            stageRadius: 0,
            popoverClass: "guidedtour-popover",
            onDestroyStarted: () => { self.dismiss(); }
        });
    }

    private filterVisibleSteps(steps: TourStep[]): TourStep[]
    {
        return steps.filter(s =>
        {
            if (!s.visible) { return true; }
            return s.visible();
        });
    }

    // ====================================================================
    // PRIVATE: DRIVE STEPS
    // ====================================================================

    /** Highlights the target element and injects a custom popover for the given step. */
    private driveToStep(index: number): void
    {
        const step = this.filteredSteps[index];
        if (!step || !this.driverInstance) { return; }

        this.fireOnBeforeStep(index);
        this.fireOnStepView(index);
        logDebug("Driving to step:", index, step.title);

        const target = typeof step.target === "string"
            ? step.target : step.target;

        const self = this;

        this.driverInstance.highlight({
            element: target,
            popover: {
                title: "",
                description: "",
                side: step.side ?? "bottom",
                align: "center",
                onPopoverRender: () =>
                {
                    // Defer one frame — Driver.js may fire callback
                    // before the popover element is in the DOM
                    requestAnimationFrame(() =>
                    {
                        self.injectCustomPopover(step, index);
                    });
                }
            }
        });
    }

    /** Replaces Driver.js default popover content with enterprise-themed custom popover. */
    private injectCustomPopover(step: TourStep, index: number): void
    {
        const popover = document.querySelector(
            ".driver-popover"
        ) as HTMLElement;
        if (!popover) { return; }

        popover.innerHTML = "";
        popover.classList.add("guidedtour-popover");

        popover.appendChild(this.buildPopoverHeader(step));
        popover.appendChild(this.buildPopoverBody(step));
        popover.appendChild(this.buildPopoverFooter(index));
    }

    // ====================================================================
    // PRIVATE: POPOVER DOM
    // ====================================================================

    private buildPopoverHeader(step: TourStep): HTMLElement
    {
        const header = document.createElement("div");
        header.className = "guidedtour-header";

        const title = document.createElement("span");
        title.className = "guidedtour-title";
        title.textContent = step.title;
        header.appendChild(title);

        return header;
    }

    private buildPopoverBody(step: TourStep): HTMLElement
    {
        const body = document.createElement("div");
        body.className = "guidedtour-body";
        body.textContent = step.description;
        return body;
    }

    /** Builds the popover footer with progress label and navigation buttons. */
    private buildPopoverFooter(index: number): HTMLElement
    {
        const footer = document.createElement("div");
        footer.className = "guidedtour-footer";

        const total = this.filteredSteps.length;
        const showProgress = this.options.showProgress !== false;

        if (showProgress)
        {
            footer.appendChild(this.buildProgressLabel(index, total));
        }

        footer.appendChild(this.buildNavButtons(index, total));
        return footer;
    }

    /** Assembles the Previous / Next / Skip / Done button group. */
    private buildNavButtons(index: number, total: number): HTMLElement
    {
        const buttons = document.createElement("div");
        buttons.className = "guidedtour-buttons";

        const isFirst = index === 0;
        const isLast = index === total - 1;

        if (this.options.showSkip !== false && !isLast)
        {
            buttons.appendChild(this.buildSkipBtn());
        }

        if (!isFirst)
        {
            buttons.appendChild(this.buildPrevBtn());
        }

        buttons.appendChild(
            isLast ? this.buildDoneBtn() : this.buildNextBtn()
        );

        return buttons;
    }

    private buildProgressLabel(
        index: number, total: number
    ): HTMLElement
    {
        const label = document.createElement("span");
        label.className = "guidedtour-progress";
        label.textContent = `Step ${index + 1} of ${total}`;
        return label;
    }

    private buildPrevBtn(): HTMLElement
    {
        const btn = document.createElement("button");
        btn.className = "btn btn-sm btn-outline-secondary guidedtour-btn";
        btn.type = "button";
        btn.textContent = "Previous";
        btn.addEventListener("click", () => this.previous());
        return btn;
    }

    private buildNextBtn(): HTMLElement
    {
        const btn = document.createElement("button");
        btn.className = "btn btn-sm btn-primary guidedtour-btn";
        btn.type = "button";
        btn.textContent = "Next";
        btn.addEventListener("click", () => this.next());
        return btn;
    }

    private buildDoneBtn(): HTMLElement
    {
        const btn = document.createElement("button");
        btn.className = "btn btn-sm btn-primary guidedtour-btn";
        btn.type = "button";
        btn.textContent = "Done";
        btn.addEventListener("click", () => this.next());
        return btn;
    }

    private buildSkipBtn(): HTMLElement
    {
        const btn = document.createElement("button");
        btn.className =
            "btn btn-sm btn-link text-muted guidedtour-btn guidedtour-skip";
        btn.type = "button";
        btn.textContent = "Skip Tour";
        btn.addEventListener("click", () => this.dismiss());
        return btn;
    }

    // ====================================================================
    // PRIVATE: TOUR LIFECYCLE
    // ====================================================================

    private completeTour(): void
    {
        this.markComplete();
        this.fireOnTourComplete();
        this.stopTour();
        logInfo("Tour completed:", this.options.tourId);
    }

    /**
     * Deactivate the tour and release the Driver.js instance.
     *
     * The half of `stopTour` that `destroy()` wants. It touches no
     * global and cannot fail.
     */
    private teardownDriver(): void
    {
        this.active = false;
        document.removeEventListener("keydown", this.boundKeyDown, true);

        if (this.driverInstance)
        {
            this.driverInstance.destroy();
            this.driverInstance = null;
        }
    }

    /**
     * Stop the tour and re-arm it so it can be started again.
     *
     * (CRITICAL) `destroy()` USED TO COME THROUGH HERE AND COULD
     * THROW. `stopTour` tears the instance down and then builds a
     * fresh one, which is right for `dismiss()` and `completeTour()`
     * — the tour stays restartable. `destroy()` called it too, so
     * tearing a tour down CONSTRUCTED A DRIVER.JS INSTANCE AND THEN
     * DESTROYED IT, and worse, the rebuild reads `getDriverJs()` and
     * throws when the bundle is gone. MEASURED: with the global
     * removed, `destroy()` raised "GuidedTour needs Driver.js" —
     * a teardown that fails on exactly the path where it matters,
     * a page unload or an SPA route change that dropped the script.
     * `destroy()` calls `teardownDriver()` now.
     *
     * The throw itself stays. FALLBACK-5: `getDriverJs` probes two
     * export shapes of ONE library, which is normalisation, and
     * returning null here and carrying on was the fallback that made
     * the tour silently do nothing.
     */
    private stopTour(): void
    {
        this.teardownDriver();

        const DriverClass = getDriverJs();
        if (!DriverClass)
        {
            logError("Cannot start the tour, because Driver.js is not "
                + "loaded.");

            throw new Error(
                "GuidedTour needs Driver.js. Load the driver.js bundle "
                + "before guidedtour.js.");
        }

        this.driverInstance = this.createDriverInstance(DriverClass);
    }

    private markComplete(): void
    {
        try
        {
            localStorage.setItem(this.storageKey, "true");
        }
        catch
        {
            logWarn("Could not write localStorage");
        }
    }

    // ====================================================================
    // PRIVATE: ANALYTICS HOOKS
    // ====================================================================

    private fireOnTourStart(): void
    {
        if (this.options.onTourStart)
        {
            this.options.onTourStart();
        }
    }

    private fireOnStepView(index: number): void
    {
        if (this.options.onStepView)
        {
            this.options.onStepView(index);
        }
    }

    private fireOnTourComplete(): void
    {
        if (this.options.onTourComplete)
        {
            this.options.onTourComplete();
        }
    }

    private fireOnTourDismiss(index: number): void
    {
        if (this.options.onTourDismiss)
        {
            this.options.onTourDismiss(index);
        }
    }

    private fireOnBeforeStep(index: number): void
    {
        const step = this.filteredSteps[index];
        if (step?.onBeforeStep) { step.onBeforeStep(); }
    }

    private fireOnAfterStep(index: number): void
    {
        const step = this.filteredSteps[index];
        if (step?.onAfterStep) { step.onAfterStep(); }
    }

    // ====================================================================
    // PRIVATE: KEYBOARD
    // ====================================================================

    private handleKeyDown(e: KeyboardEvent): void
    {
        // Chrome autofill sends a keydown with no key (#283).
        if (typeof e.key !== "string") { return; }
        logTrace("keydown handler:", { key: e.key.length > 1 ? e.key : "(char)", ctrl: e.ctrlKey });
        if (!this.active) { return; }

        if (e.key === "ArrowRight" || e.key === "ArrowDown")
        {
            e.preventDefault();
            this.next();
        }
        else if (e.key === "ArrowLeft" || e.key === "ArrowUp")
        {
            e.preventDefault();
            this.previous();
        }
        else if (e.key === "Escape")
        {
            e.preventDefault();
            this.dismiss();
        }
    }
}

// ============================================================================
// FACTORY FUNCTION
// ============================================================================

// @entrypoint

/**
 * Creates a GuidedTour wrapping Driver.js.
 * Returns null if Driver.js is not loaded on the page.
 */
export function createGuidedTour(
    options: GuidedTourOptions
): GuidedTourHandle | null
{
    // ERR-2. AGENTS.md: a missing option throws, it does not
    // get a silent default. Absent means undefined, so an empty
    // array and a zero are present and pass.
    if (options.tourId === undefined)
    {
        throw new Error(
            `${LOG_PREFIX} options.tourId is required. `
            + "Pass it when creating the GuidedTour.");
    }

    if (options.steps === undefined)
    {
        throw new Error(
            `${LOG_PREFIX} options.steps is required. `
            + "Pass it when creating the GuidedTour.");
    }

    if (!options.tourId)
    {
        logError("tourId is required");
        return null;
    }

    if (!options.steps || options.steps.length === 0)
    {
        logError("steps are required");
        return null;
    }

    const DriverClass = getDriverJs();
    if (!DriverClass)
    {
        logError("Driver.js not found on window.driver.",
            "Load Driver.js via CDN before using GuidedTour."
        );
        return null;
    }

    const inst = new GuidedTour(options, DriverClass);

    return {
        start: () => inst.start(),
        next: () => inst.next(),
        previous: () => inst.previous(),
        goToStep: (i) => inst.goToStep(i),
        dismiss: () => inst.dismiss(),
        isActive: () => inst.isActive(),
        isCompleted: () => inst.isCompleted(),
        resetProgress: () => inst.resetProgress(),
        destroy: () => inst.destroy()
    };
}

// ============================================================================
// GLOBAL EXPORTS
// ============================================================================

window.createGuidedTour =
    createGuidedTour;
