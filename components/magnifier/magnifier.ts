/**
 * SPDX-FileCopyrightText: 2026 Priya Vijai Kalyan <priyavijai.kalyan2007@proton.me>
 * SPDX-License-Identifier: MIT
 */
/*
 * ----------------------------------------------------------------------------
 * COMPONENT: Magnifier
 * PURPOSE: Cursor-following magnifying glass overlay that clones and scales
 *             the target element content within a circular lens.
 * RELATES: [[EnterpriseTheme]], [[MagnifierSpec]]
 * FLOW: [Consumer App] -> [createMagnifier()] -> [DOM Clone + Scale]
 * ----------------------------------------------------------------------------
 */

// @entrypoint

// ============================================================================
// S1: INTERFACES
// ============================================================================

/** Configuration options for the Magnifier component. */
export interface MagnifierOptions
{
    /** Element to magnify. String is treated as element ID. Default: document.body. */
    target?: HTMLElement | string;
    /** Magnification factor. Default: 2. */
    zoom?: number;
    /** Lens diameter in pixels. Default: 150. */
    diameter?: number;
    /** Lens border colour. Default: "#868e96" (gray-600). */
    borderColor?: string;
    /** Lens border width in pixels. Default: 2. */
    borderWidth?: number;
    /** Cursor offset for lens positioning. Default: { x: 20, y: 20 }. */
    offset?: { x: number; y: number };
    /** Show crosshair lines at the centre of the lens. Default: true. */
    showCrosshair?: boolean;
    /** Start in disabled state. Default: false. */
    disabled?: boolean;
    /** Called on each mouse move with cursor coordinates, and as a finger moves the lens. */
    onMove?: (x: number, y: number) => void;
}

// ============================================================================
// S2: CONSTANTS
// ============================================================================

/** Log prefix for all console messages from this component. */
const LOG_PREFIX = "[Magnifier]";

// GestureRecognizer is its own component (#182), so its types come from the
// window global rather than an import, which the build would strip.
type GestureFactory = NonNullable<Window["createGestureRecognizer"]>;
type GestureRecognizerHandle = ReturnType<GestureFactory>;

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

/** Base CSS class prefix. */
const CLS = "magnifier";

/** Default magnification factor. */
const DEFAULT_ZOOM = 2;

/** Default lens diameter in pixels. */
const DEFAULT_DIAMETER = 150;

/** Default lens border colour (gray-600 equivalent). */
const DEFAULT_BORDER_COLOR = "#868e96";

/** Default lens border width in pixels. */
const DEFAULT_BORDER_WIDTH = 2;

/** Default cursor offset for lens position. */
const DEFAULT_OFFSET = { x: 20, y: 20 };

/** The space between a finger and the lens above it, so the finger does not hide the lens. */
const TOUCH_LENS_GAP = 24;

/** Instance counter for unique IDs. */
let instanceCounter = 0;

// ============================================================================
// S3: DOM HELPERS
// ============================================================================

/** Create an element with optional class name. */
function createElement(tag: string, className?: string): HTMLElement
{
    const el = document.createElement(tag);

    if (className)
    {
        el.className = className;
    }

    return el;
}

/** Set multiple attributes on an element. */
function setAttr(el: HTMLElement, attrs: Record<string, string>): void
{
    for (const [key, value] of Object.entries(attrs))
    {
        el.setAttribute(key, value);
    }
}

// ============================================================================
// S4: MAGNIFIER CLASS
// ============================================================================

/** Cursor-following magnifying glass overlay component. */
/**
 * The Magnifier surface a factory caller receives.
 *
 * PAT-1. `implements` below is what keeps this in step with the
 * class: remove a member there and the typecheck fails here. Adding
 * one to the class does NOT add it here, which is the point — a new
 * method is API when somebody writes it into this interface.
 */
export interface MagnifierHandle
{
    getElement(): HTMLElement | null;
    enable(): void;
    disable(): void;
    setZoom(zoom: number): void;
    setDiameter(diameter: number): void;
    destroy(): void;
}

export class Magnifier implements MagnifierHandle
{
    // `containerId` LEFT ON 2026-10-21 (UNUSED-1): the constructor
    // resolves and keeps the element, so the id it came from had no
    // second reader.
    private options: MagnifierOptions;
    private targetEl: HTMLElement | null = null;
    private lensEl: HTMLElement | null = null;
    private innerEl: HTMLElement | null = null;
    private cloneEl: HTMLElement | null = null;
    private crosshairEl: HTMLElement | null = null;
    private enabled: boolean;
    private zoom: number;
    private diameter: number;

    private boundMouseMove: (e: PointerEvent) => void;
    private boundMouseEnter: (e: PointerEvent) => void;
    private boundMouseLeave: (e: PointerEvent) => void;
    /** Reads a long press on the target, which shows the lens for a finger. */
    private gestures: GestureRecognizerHandle | null = null;
    /** True while a finger holds the lens up. */
    private touchLens = false;
    /** While a finger holds the lens up, the finger moves the lens and not the page (section 9, item 9). */
    private readonly holdPage = (e: TouchEvent): void =>
    {
        if (this.touchLens) { e.preventDefault(); }
    };
    /** A long press would open the system menu too. While a finger presses the target, it opens none. */
    private readonly blockTouchMenu = (e: MouseEvent): void =>
    {
        if (this.touchPressing) { e.preventDefault(); }
    };
    /** True from a finger's press on the target to its lift. */
    private touchPressing = false;
    /**
     * The browser sends a click after a touch ends, even after a long press. After the lens it would act on the
     * target, such as selecting a shape, so the touch that showed the lens ends with none. A canceled touch sends
     * none, so touchcancel only removes this. The same as GestureRecognizer's lift drag.
     */
    private readonly endLensTouch = (e: TouchEvent): void =>
    {
        if (e.type === "touchend") { e.preventDefault(); }
        document.removeEventListener("touchend", this.endLensTouch);
        document.removeEventListener("touchcancel", this.endLensTouch);
    };

    constructor(containerId: string, options: MagnifierOptions = {})
    {
        requireGestureRecognizer();
        instanceCounter++;

        // ERR-1. The lens is appended to document.body, so this id is the
        // logical owner rather than a mount point. It was still accepted
        // without a check and then never read again, which made a typo
        // here completely invisible. A named owner has to exist.
        if (document.getElementById(containerId) === null)
        {
            throw new Error(
                `${LOG_PREFIX} Owner container "${containerId}" was not `
                + "found. Insert the element before creating the "
                + "magnifier. The lens itself mounts on document.body.");
        }

        this.options = options;
        this.zoom = options.zoom ?? DEFAULT_ZOOM;
        this.diameter = options.diameter ?? DEFAULT_DIAMETER;
        this.enabled = !(options.disabled === true);

        this.boundMouseMove = (e: PointerEvent) => this.handleMouseMove(e);
        this.boundMouseEnter = (e: PointerEvent) => this.handleMouseEnter(e);
        this.boundMouseLeave = (e: PointerEvent) => this.handleMouseLeave(e);

        this.targetEl = this.resolveTarget(options.target);
        this.lensEl = this.buildLens();

        document.body.appendChild(this.lensEl);

        if (this.targetEl && this.enabled)
        {
            this.attachListeners();
        }

        logInfo("Initialised, zoom:", this.zoom, "diameter:", this.diameter);
    }

    // ====================================================================
    // PUBLIC API
    // ====================================================================

    /** Returns the lens DOM element. */
    public getElement(): HTMLElement | null
    {
        return this.lensEl;
    }

    /** Enable magnification tracking. */
    public enable(): void
    {
        if (this.enabled)
        {
            return;
        }

        this.enabled = true;
        this.attachListeners();
        logInfo("Enabled");
    }

    /** Disable magnification tracking and hide the lens. */
    public disable(): void
    {
        if (!this.enabled)
        {
            return;
        }

        this.enabled = false;
        this.detachListeners();
        this.hideLens();
        logInfo("Disabled");
    }

    /** Update the magnification factor. */
    public setZoom(zoom: number): void
    {
        if (zoom <= 0)
        {
            logWarn("Zoom must be positive, ignoring:", zoom);
            return;
        }

        this.zoom = zoom;
        logDebug("Zoom updated to:", zoom);
    }

    /** Update the lens diameter. */
    public setDiameter(diameter: number): void
    {
        if (diameter <= 0)
        {
            logWarn("Diameter must be positive, ignoring:", diameter);
            return;
        }

        this.diameter = diameter;
        this.applyLensSize();
        this.applyCrosshairPosition();
        logDebug("Diameter updated to:", diameter);
    }

    /** Remove the lens from the DOM and detach all listeners. */
    public destroy(): void
    {
        this.detachListeners();
        this.removeLensFromDom();
        this.nullifyReferences();
        logInfo("Destroyed");
    }

    // ====================================================================
    // PRIVATE: TARGET RESOLUTION
    // ====================================================================

    /** Resolve the target element from a string ID, HTMLElement, or default to body. */
    private resolveTarget(target?: HTMLElement | string): HTMLElement | null
    {
        if (!target)
        {
            return document.body;
        }

        if (typeof target === "string")
        {
            const el = document.getElementById(target);

            if (!el)
            {
                logError("Target element not found:", target);
                return null;
            }

            return el;
        }

        return target;
    }

    // ====================================================================
    // PRIVATE: LENS DOM CONSTRUCTION
    // ====================================================================

    /** Build the complete lens element with inner container and optional crosshair. */
    private buildLens(): HTMLElement
    {
        const lens = this.createLensContainer();

        this.innerEl = createElement("div", `${CLS}-inner`);
        lens.appendChild(this.innerEl);

        if (this.options.showCrosshair !== false)
        {
            this.crosshairEl = this.buildCrosshair();
            lens.appendChild(this.crosshairEl);
        }

        return lens;
    }

    /** Create the circular lens container with styling. */
    private createLensContainer(): HTMLElement
    {
        const lens = createElement("div", `${CLS}-lens`);
        const borderColor = this.options.borderColor ?? DEFAULT_BORDER_COLOR;
        const borderWidth = this.options.borderWidth ?? DEFAULT_BORDER_WIDTH;

        setAttr(lens, {
            "aria-hidden": "true",
            id: `${CLS}-lens-${instanceCounter}`
        });

        lens.style.display = "none";
        lens.style.width = `${this.diameter}px`;
        lens.style.height = `${this.diameter}px`;
        lens.style.border = `${borderWidth}px solid ${borderColor}`;

        return lens;
    }

    /** Build the crosshair overlay with horizontal and vertical lines. */
    private buildCrosshair(): HTMLElement
    {
        const wrapper = createElement("div", `${CLS}-crosshair`);
        const hLine = createElement("div", `${CLS}-crosshair-h`);
        const vLine = createElement("div", `${CLS}-crosshair-v`);

        wrapper.appendChild(hLine);
        wrapper.appendChild(vLine);

        return wrapper;
    }

    // ====================================================================
    // PRIVATE: LENS SIZING
    // ====================================================================

    /** Apply the current diameter to the lens element. */
    private applyLensSize(): void
    {
        if (!this.lensEl)
        {
            return;
        }

        this.lensEl.style.width = `${this.diameter}px`;
        this.lensEl.style.height = `${this.diameter}px`;
    }

    /** Update crosshair positioning after a diameter change. */
    private applyCrosshairPosition(): void
    {
        // Crosshair uses CSS percentage positioning so no manual update needed.
        // This method exists as a hook for future customisation.
    }

    // ====================================================================
    // PRIVATE: LENS VISIBILITY
    // ====================================================================

    /** Show the lens and clone the target content into it. */
    private showLens(): void
    {
        if (!this.lensEl || !this.targetEl || !this.innerEl)
        {
            return;
        }

        this.removeExistingClone();
        this.cloneEl = this.targetEl.cloneNode(true) as HTMLElement;
        this.applyCloneStyles();
        this.innerEl.appendChild(this.cloneEl);
        this.lensEl.style.display = "block";
    }

    /** Apply initial styles to the cloned element for proper scaling. */
    private applyCloneStyles(): void
    {
        if (!this.cloneEl || !this.targetEl)
        {
            return;
        }

        const targetRect = this.targetEl.getBoundingClientRect();

        this.cloneEl.style.position = "absolute";
        this.cloneEl.style.width = `${targetRect.width}px`;
        this.cloneEl.style.height = `${targetRect.height}px`;
        this.cloneEl.style.pointerEvents = "none";
        this.cloneEl.style.transformOrigin = "0 0";
    }

    /** Hide the lens and remove the clone. */
    private hideLens(): void
    {
        if (!this.lensEl)
        {
            return;
        }

        this.lensEl.style.display = "none";
        this.removeExistingClone();
    }

    /** Remove any existing clone from the inner container. */
    private removeExistingClone(): void
    {
        if (this.cloneEl && this.innerEl)
        {
            this.innerEl.removeChild(this.cloneEl);
            this.cloneEl = null;
        }
    }

    // ====================================================================
    // PRIVATE: MOUSE EVENT HANDLERS
    // ====================================================================

    /**
     * A mouse or a pen entering the target shows the lens. A finger does not:
     * a tap would leave the lens up, so a long press shows it instead.
     */
    private handleMouseEnter(e: PointerEvent): void
    {
        if (!this.enabled || e.pointerType === "touch")
        {
            return;
        }

        this.showLens();
    }

    /** A mouse or a pen leaving the target hides the lens. */
    private handleMouseLeave(e: PointerEvent): void
    {
        if (e.pointerType === "touch")
        {
            return;
        }

        this.hideLens();
    }

    /** A mouse or a pen moving over the target moves the lens and the clone. */
    private handleMouseMove(e: PointerEvent): void
    {
        logTrace("pointermove handler:", { x: e.clientX, y: e.clientY });
        if (!this.enabled || e.pointerType === "touch" || !this.lensEl || !this.cloneEl || !this.targetEl)
        {
            return;
        }

        const offset = this.options.offset ?? DEFAULT_OFFSET;

        this.moveLens(e.clientX + offset.x, e.clientY + offset.y, e.clientX, e.clientY);
    }

    /**
     * A long press on the target shows the lens above the finger, and the
     * finger then moves it until the lift (TOUCH_EXPERIENCE.md section 3,
     * rule 4). Any other touch is left to the page, so it scrolls as usual.
     */
    private attachTouchLens(target: HTMLElement): void
    {
        this.gestures = window.createGestureRecognizer!(target, {
            accept: (e) => e.pointerType === "touch",
            onPress: () => { this.touchPressing = true; },
            onLongPress: (g) => this.showTouchLens(g.x, g.y),
            onDragStart: (g) => { if (this.touchLens) { this.moveTouchLens(g.x, g.y); } },
            onDragMove: (g) => { if (this.touchLens) { this.moveTouchLens(g.x, g.y); } },
            onRelease: () => this.hideTouchLens(),
        });
        target.addEventListener("contextmenu", this.blockTouchMenu);
    }

    private showTouchLens(x: number, y: number): void
    {
        if (!this.enabled) { return; }
        this.touchLens = true;
        document.addEventListener("touchmove", this.holdPage, { passive: false });
        document.addEventListener("touchend", this.endLensTouch, { passive: false });
        document.addEventListener("touchcancel", this.endLensTouch);
        this.showLens();
        this.moveTouchLens(x, y);
        logDebug("Touch lens shown");
    }

    /** Puts the lens centered above the finger, which magnifies the point under the finger. */
    private moveTouchLens(x: number, y: number): void
    {
        this.moveLens(x - this.diameter / 2, y - this.diameter - TOUCH_LENS_GAP, x, y);
    }

    /** The finger lifted, or the press was cancelled. */
    private hideTouchLens(): void
    {
        this.touchPressing = false;
        if (!this.touchLens) { return; }
        this.touchLens = false;
        document.removeEventListener("touchmove", this.holdPage);
        this.hideLens();
        logDebug("Touch lens hidden");
    }

    /** Puts the lens's top left at (left, top), and magnifies the target at (x, y). */
    private moveLens(left: number, top: number, x: number, y: number): void
    {
        if (!this.lensEl || !this.cloneEl)
        {
            return;
        }

        this.lensEl.style.left = `${left}px`;
        this.lensEl.style.top = `${top}px`;
        this.offsetCloneToCenter(x, y);
        this.options.onMove?.(x, y);
    }

    /** Offset the clone so the area under the pointer appears centered in the lens. */
    private offsetCloneToCenter(x: number, y: number): void
    {
        if (!this.cloneEl || !this.targetEl)
        {
            return;
        }

        const targetRect = this.targetEl.getBoundingClientRect();
        const mouseRelX = x - targetRect.left;
        const mouseRelY = y - targetRect.top;
        const radius = this.diameter / 2;

        this.cloneEl.style.transform = `scale(${this.zoom})`;
        this.cloneEl.style.left = `${-mouseRelX * this.zoom + radius}px`;
        this.cloneEl.style.top = `${-mouseRelY * this.zoom + radius}px`;
    }

    // ====================================================================
    // PRIVATE: LISTENER MANAGEMENT
    // ====================================================================

    /** Attach mouse event listeners to the target element. */
    private attachListeners(): void
    {
        if (!this.targetEl)
        {
            return;
        }

        this.targetEl.addEventListener("pointermove", this.boundMouseMove);
        this.targetEl.addEventListener("pointerenter", this.boundMouseEnter);
        this.targetEl.addEventListener("pointerleave", this.boundMouseLeave);
        this.attachTouchLens(this.targetEl);
    }

    /** Detach mouse event listeners from the target element. */
    private detachListeners(): void
    {
        if (!this.targetEl)
        {
            return;
        }

        this.targetEl.removeEventListener("pointermove", this.boundMouseMove);
        this.targetEl.removeEventListener("pointerenter", this.boundMouseEnter);
        this.targetEl.removeEventListener("pointerleave", this.boundMouseLeave);
        this.targetEl.removeEventListener("contextmenu", this.blockTouchMenu);
        this.gestures?.destroy();
        this.gestures = null;
        this.hideTouchLens();
        document.removeEventListener("touchend", this.endLensTouch);
        document.removeEventListener("touchcancel", this.endLensTouch);
    }

    // ====================================================================
    // PRIVATE: CLEANUP
    // ====================================================================

    /** Remove the lens element from the DOM. */
    private removeLensFromDom(): void
    {
        if (this.lensEl && this.lensEl.parentNode)
        {
            this.lensEl.parentNode.removeChild(this.lensEl);
        }
    }

    /** Nullify all DOM references for garbage collection. */
    private nullifyReferences(): void
    {
        this.lensEl = null;
        this.innerEl = null;
        this.cloneEl = null;
        this.crosshairEl = null;
        this.targetEl = null;
    }
}

// ============================================================================
// S5: FACTORY + GLOBAL EXPORTS
// ============================================================================

// @entrypoint

/**
 * A finger shows the lens with a long press, which GestureRecognizer reads
 * (TOUCH_EXPERIENCE.md section 9, item 3). Every Magnifier needs it, so a
 * page without it fails here, at creation, and not at the first touch.
 *
 * @throws When gesturerecognizer.js is not loaded.
 */
function requireGestureRecognizer(): void
{
    if (typeof window.createGestureRecognizer !== "function")
    {
        throw new Error(`${LOG_PREFIX} Magnifier needs GestureRecognizer for touch. Load `
            + "components/gesturerecognizer/gesturerecognizer.js before magnifier.js.");
    }
}

/**
 * Create a Magnifier instance.
 *
 * @param containerId - Logical owner container ID (lens is appended to
 *     body). The element must exist, and creation throws when it does not.
 * @param options - Configuration options
 * @returns Magnifier instance
 */
export function createMagnifier(
    containerId: string,
    options: MagnifierOptions = {}): MagnifierHandle
{
    return new Magnifier(containerId, options);
}

window["createMagnifier"] = createMagnifier;
