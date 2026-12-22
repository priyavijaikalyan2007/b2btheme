/**
 * SPDX-FileCopyrightText: 2026 Priya Vijai Kalyan <priyavijai.kalyan2007@proton.me>
 * SPDX-License-Identifier: MIT
 */
/*
 * ----------------------------------------------------------------------------
 * ⚓ COMPONENT: Slider
 * 📜 PURPOSE: Range input component with single-value and dual-thumb range modes,
 *             tick marks, value labels, keyboard navigation, and size variants.
 * 🔗 RELATES: [[EnterpriseTheme]], [[Magnifier]], [[ColorPicker]]
 * ⚡ FLOW: [Consumer App] -> [createSlider()] -> [DOM Slider Element]
 * ----------------------------------------------------------------------------
 */

// @entrypoint

// ============================================================================
// S1: INTERFACES
// ============================================================================

/** Configuration options for the Slider component. */
export interface SliderOptions
{
    /** Slider mode. Default: "single". */
    mode?: "single" | "range";
    /** Minimum value. Default: 0. */
    min?: number;
    /** Maximum value. Default: 100. */
    max?: number;
    /** Step increment. Default: 1. */
    step?: number;
    /** Current value (single mode). Default: 50. */
    value?: number;
    /** Low value (range mode). Default: 25. */
    valueLow?: number;
    /** High value (range mode). Default: 75. */
    valueHigh?: number;
    /** Label text above the slider. */
    label?: string;
    /** The name a screen reader gives the low thumb in range mode. Default: label. */
    labelLow?: string;
    /** The name a screen reader gives the high thumb in range mode. Default: label. */
    labelHigh?: string;
    /** Show the current value label. Default: true. */
    showValue?: boolean;
    /** Show tick marks along the track. Default: false. */
    showTicks?: boolean;
    /** Interval between tick marks. Defaults to step. */
    tickInterval?: number;
    /** Custom value formatter. A screen reader reads each thumb's value through it too. */
    formatValue?: (v: number) => string;
    /** Disable the slider. Default: false. */
    disabled?: boolean;
    /** Orientation. Default: "horizontal". */
    orientation?: "horizontal" | "vertical";
    /** Size variant. Default: "default". */
    size?: "mini" | "sm" | "default" | "lg";
    /** Fired when value changes. */
    onChange?: (value: number | { low: number; high: number }) => void;
    /** Fired when drag starts. */
    onSlideStart?: () => void;
    /** Fired when drag ends. */
    onSlideEnd?: () => void;
}

/** Public handle returned by createSlider(). */
export interface SliderHandle
{
    getValue(): number;
    getRange(): { low: number; high: number };
    setValue(v: number): void;
    setRange(low: number, high: number): void;
    setMin(v: number): void;
    setMax(v: number): void;
    setStep(v: number): void;
    enable(): void;
    disable(): void;
    getElement(): HTMLElement;
    destroy(): void;

    /** The surface contract (additive): Slider has no data slots, so this throws. */
    setData(slot: string, value: unknown): void;
    /** Subscribes to "change": the value, or { low, high } in range mode. Returns the unsubscribe. */
    on(channel: string, handler: (payload: unknown) => void): () => void;
    /** { value, range }: the single value and the range, whichever mode is shown. */
    getState(): Record<string, unknown>;
    /** Applies state.value and state.range when present. */
    setState(state: Record<string, unknown>): void;
}

// ============================================================================
// S2: CONSTANTS
// ============================================================================

const LOG_PREFIX = "[Slider]";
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

const CLS = "slider";
let instanceCounter = 0;

const KEY_LEFT = "ArrowLeft";
const KEY_RIGHT = "ArrowRight";
const KEY_UP = "ArrowUp";
const KEY_DOWN = "ArrowDown";
const KEY_HOME = "Home";
const KEY_END = "End";
const KEY_PAGE_UP = "PageUp";
const KEY_PAGE_DOWN = "PageDown";
const PAGE_STEP_MULTIPLIER = 10;

// ============================================================================
// S3: DOM HELPERS
// ============================================================================

/** Create an element with optional CSS classes and text. */
function createElement(
    tag: string, classes: string[], text?: string
): HTMLElement
{
    const el = document.createElement(tag);

    if (classes.length > 0)
    {
        el.classList.add(...classes);
    }

    if (text)
    {
        el.textContent = text;
    }

    return el;
}

/** Set multiple attributes on an element. */
function setAttr(
    el: HTMLElement, attrs: Record<string, string>
): void
{
    for (const key of Object.keys(attrs))
    {
        el.setAttribute(key, attrs[key]);
    }
}

/** Invoke callback safely, catching and logging errors. */
function safeCallback<T extends unknown[]>(
    fn: ((...a: T) => void) | undefined, ...args: T
): void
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

/** Clamp a number between min and max. */
function clamp(val: number, min: number, max: number): number
{
    return Math.min(Math.max(val, min), max);
}

/** Snap a value to the nearest step. */
function snapToStep(val: number, min: number, step: number): number
{
    if (step <= 0) { return val; }

    const steps = Math.round((val - min) / step);

    return min + (steps * step);
}

/** Convert a pixel position percentage to a value. */
function pctToValue(pct: number, min: number, max: number): number
{
    return min + (pct * (max - min));
}

/** Convert a value to a percentage of the range. */
function valueToPct(val: number, min: number, max: number): number
{
    if (max === min) { return 0; }

    return (val - min) / (max - min);
}

// ============================================================================
// S4: SLIDER CLASS
// ============================================================================

class SliderImpl implements SliderHandle
{
    private readonly instanceId: number;
    private opts: Required<Pick<SliderOptions, "min" | "max" | "step">> & SliderOptions;
    private mode: "single" | "range";
    private readonly changeHandlers = new Set<(payload: unknown) => void>();
    private value: number;
    private valueLow: number;
    private valueHigh: number;
    private isDisabled: boolean;
    private destroyed = false;
    private orientation: "horizontal" | "vertical";

    // DOM
    private rootEl: HTMLElement;
    private trackWrap: HTMLElement;
    // `trackEl` LEFT ON 2026-10-21 (UNUSED-1): queried once in the
    // constructor and never read. The pointer maths uses
    // `trackWrap`, which is the element that carries the width.
    private fillEl: HTMLElement;
    private thumbEl: HTMLElement;
    private thumbLowEl: HTMLElement | null = null;
    private thumbHighEl: HTMLElement | null = null;
    private valueLabelEl: HTMLElement | null = null;
    private tickContainer: HTMLElement | null = null;

    // Drag state
    private activeThumb: "single" | "low" | "high" | null = null;

    constructor(options: SliderOptions)
    {
        this.instanceId = ++instanceCounter;
        this.opts = {
            min: 0,
            max: 100,
            step: 1,
            ...options,
        };
        this.mode = this.opts.mode ?? "single";
        this.orientation = this.opts.orientation ?? "horizontal";
        this.isDisabled = this.opts.disabled ?? false;
        this.value = clamp(this.opts.value ?? 50, this.opts.min, this.opts.max);
        this.valueLow = clamp(this.opts.valueLow ?? 25, this.opts.min, this.opts.max);
        this.valueHigh = clamp(this.opts.valueHigh ?? 75, this.opts.min, this.opts.max);

        this.rootEl = this.buildRoot();
        this.trackWrap = this.rootEl.querySelector(`.${CLS}-track-wrap`) as HTMLElement;
        this.fillEl = this.rootEl.querySelector(`.${CLS}-fill`) as HTMLElement;
        this.thumbEl = this.rootEl.querySelector(`.${CLS}-thumb`) as HTMLElement;

        if (this.mode === "range")
        {
            this.thumbLowEl = this.rootEl.querySelector(`.${CLS}-thumb-low`) as HTMLElement;
            this.thumbHighEl = this.rootEl.querySelector(`.${CLS}-thumb-high`) as HTMLElement;
        }

        this.updatePositions();
        logInfo("created instance", this.instanceId);
    }

    // ── Public API ──

    /** Return current value (single mode). */
    public getValue(): number
    {
        return this.value;
    }

    /** Return range values. */
    public getRange(): { low: number; high: number }
    {
        return { low: this.valueLow, high: this.valueHigh };
    }

    /** Set value (single mode). */
    public setValue(v: number): void
    {
        this.value = clamp(snapToStep(v, this.opts.min, this.opts.step), this.opts.min, this.opts.max);
        this.updatePositions();
    }

    /** Set range values. */
    public setRange(low: number, high: number): void
    {
        this.valueLow = clamp(snapToStep(low, this.opts.min, this.opts.step), this.opts.min, this.opts.max);
        this.valueHigh = clamp(snapToStep(high, this.opts.min, this.opts.step), this.opts.min, this.opts.max);

        if (this.valueLow > this.valueHigh)
        {
            this.valueLow = this.valueHigh;
        }

        this.updatePositions();
    }

    /** Update minimum value. */
    public setMin(v: number): void
    {
        this.opts.min = v;
        this.clampCurrentValues();
        this.rebuildTicks();
        this.updatePositions();
    }

    /** Update maximum value. */
    public setMax(v: number): void
    {
        this.opts.max = v;
        this.clampCurrentValues();
        this.rebuildTicks();
        this.updatePositions();
    }

    /** Update step value. */
    public setStep(v: number): void
    {
        this.opts.step = v;
        this.rebuildTicks();
    }

    /** Enable the slider. */
    public enable(): void
    {
        this.isDisabled = false;
        this.rootEl.classList.remove(`${CLS}-disabled`);
        this.setThumbTabIndex("0");
    }

    /** Disable the slider. */
    public disable(): void
    {
        this.isDisabled = true;
        this.rootEl.classList.add(`${CLS}-disabled`);
        this.setThumbTabIndex("-1");
    }

    /** Return root DOM element. */
    public getElement(): HTMLElement
    {
        return this.rootEl;
    }

    // ── Surface contract (additive, readiness step 2 B3) ──

    /** Slider has no data slots; use setValue() or setRange(). */
    public setData(slot: string, _value: unknown): void
    {
        throw new Error(`${LOG_PREFIX} setData("${slot}"): Slider has no data slots. Use setValue() or setRange().`);
    }

    /** Subscribes to "change"; returns the unsubscribe. */
    public on(channel: string, handler: (payload: unknown) => void): () => void
    {
        if (channel !== "change")
        {
            throw new Error(`${LOG_PREFIX} on("${channel}"): the only channel is "change".`);
        }

        this.changeHandlers.add(handler);

        return () => { this.changeHandlers.delete(handler); };
    }

    /** The single value and the range. */
    public getState(): Record<string, unknown>
    {
        return { value: this.getValue(), range: this.getRange() };
    }

    /** Restores state captured by getState(). */
    public setState(state: Record<string, unknown>): void
    {
        if ("value" in state) { this.setValue(state.value as number); }

        if ("range" in state)
        {
            const r = state.range as { low: number; high: number };
            this.setRange(r.low, r.high);
        }
    }

    /** Destroy the component. */
    public destroy(): void
    {
        if (this.destroyed) { return; }

        this.changeHandlers.clear();
        this.destroyed = true;
        this.rootEl.remove();
        logInfo("destroyed instance", this.instanceId);
    }

    // ── DOM Construction ──

    /** Build the complete slider DOM. */
    private buildRoot(): HTMLElement
    {
        const root = createElement("div", [CLS]);

        this.applySizeClass(root);
        this.applyOrientationClass(root);

        if (this.isDisabled)
        {
            root.classList.add(`${CLS}-disabled`);
        }

        if (this.opts.label)
        {
            root.appendChild(this.buildLabel());
        }

        root.appendChild(this.buildTrackSection());

        if (this.opts.showValue !== false)
        {
            root.appendChild(this.buildValueLabel());
        }

        return root;
    }

    /** Apply size CSS class to root. */
    private applySizeClass(root: HTMLElement): void
    {
        const size = this.opts.size ?? "default";

        if (size !== "default")
        {
            root.classList.add(`${CLS}-${size}`);
        }
    }

    /** Apply orientation CSS class to root. */
    private applyOrientationClass(root: HTMLElement): void
    {
        if (this.orientation === "vertical")
        {
            root.classList.add(`${CLS}-vertical`);
        }
    }

    /** Build the label element. */
    private buildLabel(): HTMLElement
    {
        return createElement("label", [`${CLS}-label`], this.opts.label);
    }

    /** Build the track section with track, fill, and thumb(s). */
    private buildTrackSection(): HTMLElement
    {
        const wrap = createElement("div", [`${CLS}-track-wrap`]);
        const track = createElement("div", [`${CLS}-track`]);
        const fill = createElement("div", [`${CLS}-fill`]);

        wrap.appendChild(track);
        wrap.appendChild(fill);

        if (this.mode === "range")
        {
            wrap.appendChild(this.buildThumb("low"));
            wrap.appendChild(this.buildThumb("high"));
        }
        else
        {
            wrap.appendChild(this.buildThumb("single"));
        }

        if (this.opts.showTicks)
        {
            wrap.appendChild(this.buildTicks());
        }

        wrap.addEventListener("pointerdown", (e) => this.onTrackPointerDown(e));

        return wrap;
    }

    /** Build a thumb element. */
    private buildThumb(role: "single" | "low" | "high"): HTMLElement
    {
        const classes = [`${CLS}-thumb`];

        if (role === "low") { classes.push(`${CLS}-thumb-low`); }
        if (role === "high") { classes.push(`${CLS}-thumb-high`); }

        const thumb = createElement("div", classes);
        const tabIdx = this.isDisabled ? "-1" : "0";

        setAttr(thumb, {
            tabindex: tabIdx,
            role: "slider",
            "aria-valuemin": String(this.opts.min),
            "aria-valuemax": String(this.opts.max),
            "aria-valuenow": String(this.getThumbValue(role)),
            "aria-orientation": this.orientation,
        });

        const name = (role === "low" ? this.opts.labelLow : role === "high" ? this.opts.labelHigh : undefined)
            ?? this.opts.label;
        if (name)
        {
            setAttr(thumb, { "aria-label": name });
        }
        if (this.opts.formatValue)
        {
            setAttr(thumb, { "aria-valuetext": this.formatVal(this.getThumbValue(role)) });
        }

        thumb.addEventListener("keydown", (e) => this.onThumbKeydown(e, role));

        return thumb;
    }

    /** Build tick marks container. */
    private buildTicks(): HTMLElement
    {
        const container = createElement("div", [`${CLS}-ticks`]);
        this.tickContainer = container;
        this.populateTicks(container);
        return container;
    }

    /** Populate tick mark elements into a container. */
    private populateTicks(container: HTMLElement): void
    {
        container.innerHTML = "";
        const interval = this.opts.tickInterval ?? this.opts.step;
        const { min, max } = this.opts;

        for (let v = min; v <= max; v += interval)
        {
            const pct = valueToPct(v, min, max) * 100;
            const tick = createElement("div", [`${CLS}-tick`]);

            if (this.orientation === "vertical")
            {
                tick.style.bottom = `${pct}%`;
            }
            else
            {
                tick.style.left = `${pct}%`;
            }

            container.appendChild(tick);
        }
    }

    /** Rebuild tick marks (after min/max/step change). */
    private rebuildTicks(): void
    {
        if (this.tickContainer)
        {
            this.populateTicks(this.tickContainer);
        }
    }

    /** Build the value display label. */
    private buildValueLabel(): HTMLElement
    {
        const el = createElement("div", [`${CLS}-value-label`]);
        this.valueLabelEl = el;
        this.updateValueLabel();
        return el;
    }

    // ── Position Updates ──

    /** Update all thumb/fill positions and labels. */
    private updatePositions(): void
    {
        if (this.mode === "range")
        {
            this.updateRangePositions();
        }
        else
        {
            this.updateSinglePosition();
        }

        this.updateValueLabel();
        this.updateAriaValues();
    }

    /** Update positions for single-thumb mode. */
    private updateSinglePosition(): void
    {
        const pct = valueToPct(this.value, this.opts.min, this.opts.max) * 100;

        if (this.orientation === "vertical")
        {
            this.thumbEl.style.bottom = `${pct}%`;
            this.fillEl.style.bottom = "0";
            this.fillEl.style.height = `${pct}%`;
        }
        else
        {
            this.thumbEl.style.left = `${pct}%`;
            this.fillEl.style.left = "0";
            this.fillEl.style.width = `${pct}%`;
        }
    }

    /** Update positions for range (dual-thumb) mode. */
    private updateRangePositions(): void
    {
        const pctLow = valueToPct(this.valueLow, this.opts.min, this.opts.max) * 100;
        const pctHigh = valueToPct(this.valueHigh, this.opts.min, this.opts.max) * 100;

        if (this.orientation === "vertical")
        {
            this.updateRangeVertical(pctLow, pctHigh);
        }
        else
        {
            this.updateRangeHorizontal(pctLow, pctHigh);
        }
    }

    /** Update horizontal range thumb and fill positions. */
    private updateRangeHorizontal(pctLow: number, pctHigh: number): void
    {
        if (this.thumbLowEl)
        {
            this.thumbLowEl.style.left = `${pctLow}%`;
        }

        if (this.thumbHighEl)
        {
            this.thumbHighEl.style.left = `${pctHigh}%`;
        }

        this.fillEl.style.left = `${pctLow}%`;
        this.fillEl.style.width = `${pctHigh - pctLow}%`;
    }

    /** Update vertical range thumb and fill positions. */
    private updateRangeVertical(pctLow: number, pctHigh: number): void
    {
        if (this.thumbLowEl)
        {
            this.thumbLowEl.style.bottom = `${pctLow}%`;
        }

        if (this.thumbHighEl)
        {
            this.thumbHighEl.style.bottom = `${pctHigh}%`;
        }

        this.fillEl.style.bottom = `${pctLow}%`;
        this.fillEl.style.height = `${pctHigh - pctLow}%`;
    }

    /** Update the value label text. */
    private updateValueLabel(): void
    {
        if (!this.valueLabelEl) { return; }

        if (this.mode === "range")
        {
            const lo = this.formatVal(this.valueLow);
            const hi = this.formatVal(this.valueHigh);
            this.valueLabelEl.textContent = `${lo} – ${hi}`;
        }
        else
        {
            this.valueLabelEl.textContent = this.formatVal(this.value);
        }
    }

    /** Format a value using the custom formatter or default. */
    private formatVal(v: number): string
    {
        if (this.opts.formatValue)
        {
            return this.opts.formatValue(v);
        }

        return String(v);
    }

    /** Update ARIA valuenow on thumb(s), and valuetext when a formatter is given. */
    private updateAriaValues(): void
    {
        if (this.mode === "range")
        {
            this.setThumbAria(this.thumbLowEl, this.valueLow);
            this.setThumbAria(this.thumbHighEl, this.valueHigh);
        }
        else
        {
            this.setThumbAria(this.thumbEl, this.value);
        }
    }

    private setThumbAria(thumb: HTMLElement | null, v: number): void
    {
        thumb?.setAttribute("aria-valuemin", String(this.opts.min));
        thumb?.setAttribute("aria-valuemax", String(this.opts.max));
        thumb?.setAttribute("aria-valuenow", String(v));
        if (this.opts.formatValue)
        {
            thumb?.setAttribute("aria-valuetext", this.formatVal(v));
        }
    }

    // ── Pointer Events ──

    /** Handle pointerdown on the track area. */
    private onTrackPointerDown(e: PointerEvent): void
    {
        if (this.isDisabled) { return; }

        e.preventDefault();
        const val = this.pointerToSnappedValue(e);
        const before = { value: this.value, low: this.valueLow, high: this.valueHigh };

        this.activeThumb = this.resolveClosestThumb(val);
        this.applyThumbValue(val);
        this.beginDrag(e, before);
    }

    /** Convert a pointer event to a snapped slider value. */
    private pointerToSnappedValue(e: PointerEvent): number
    {
        const pct = this.getPointerPct(e);
        const rawVal = pctToValue(pct, this.opts.min, this.opts.max);
        const snapped = snapToStep(rawVal, this.opts.min, this.opts.step);

        return clamp(snapped, this.opts.min, this.opts.max);
    }

    /** Attach pointermove/pointerup listeners for drag tracking. `before` holds the values from before the press. */
    private beginDrag(e: PointerEvent, before: { value: number; low: number; high: number }): void
    {
        const target = e.target as HTMLElement;
        target.setPointerCapture(e.pointerId);

        const onMove = (ev: PointerEvent): void =>
        {
            this.onPointerMove(ev);
        };

        const onUp = (): void =>
        {
            target.removeEventListener("pointermove", onMove);
            target.removeEventListener("pointerup", onUp);
            target.removeEventListener("pointercancel", onCancel);
            this.activeThumb = null;
            safeCallback(this.opts.onSlideEnd);
        };

        // The browser canceled the drag, when it took a vertical swipe for a scroll or a call arrived: the values
        // from before the press come back, and onChange hears them (TOUCH_EXPERIENCE.md section 9, item 5).
        const onCancel = (): void =>
        {
            this.value = before.value;
            this.valueLow = before.low;
            this.valueHigh = before.high;
            this.updatePositions();
            this.fireChange();
            logDebug("Drag canceled; the value is back");
            onUp();
        };

        target.addEventListener("pointermove", onMove);
        target.addEventListener("pointerup", onUp);
        target.addEventListener("pointercancel", onCancel);

        safeCallback(this.opts.onSlideStart);
    }

    /** Handle pointermove during drag. */
    private onPointerMove(e: PointerEvent): void
    {
        logTrace("pointermove handler:", { x: e.clientX, y: e.clientY });
        const pct = this.getPointerPct(e);
        const rawVal = pctToValue(pct, this.opts.min, this.opts.max);
        const snapped = snapToStep(rawVal, this.opts.min, this.opts.step);
        const val = clamp(snapped, this.opts.min, this.opts.max);

        this.applyThumbValue(val);
    }

    /** Calculate pointer position as a percentage of the track. */
    private getPointerPct(e: PointerEvent): number
    {
        const rect = this.trackWrap.getBoundingClientRect();

        if (this.orientation === "vertical")
        {
            return clamp(1 - ((e.clientY - rect.top) / rect.height), 0, 1);
        }

        return clamp((e.clientX - rect.left) / rect.width, 0, 1);
    }

    /** Determine which thumb is closest to a value (range mode). */
    private resolveClosestThumb(val: number): "single" | "low" | "high"
    {
        if (this.mode !== "range") { return "single"; }

        const distLow = Math.abs(val - this.valueLow);
        const distHigh = Math.abs(val - this.valueHigh);

        return distLow <= distHigh ? "low" : "high";
    }

    /** Apply a value to the active thumb with constraint enforcement. */
    private applyThumbValue(val: number): void
    {
        if (this.activeThumb === "low")
        {
            this.valueLow = Math.min(val, this.valueHigh);
        }
        else if (this.activeThumb === "high")
        {
            this.valueHigh = Math.max(val, this.valueLow);
        }
        else
        {
            this.value = val;
        }

        this.updatePositions();
        this.fireChange();
    }

    // ── Keyboard Navigation ──

    /** Handle keydown on a thumb element. */
    private onThumbKeydown(e: KeyboardEvent, role: "single" | "low" | "high"): void
    {
        // Chrome autofill sends a keydown with no key (#283).
        if (typeof e.key !== "string") { return; }
        logTrace("keydown handler:", { key: e.key.length > 1 ? e.key : "(char)", ctrl: e.ctrlKey });
        if (this.isDisabled) { return; }

        const delta = this.getKeyDelta(e);

        if (delta === null) { return; }

        e.preventDefault();
        this.activeThumb = role;
        const current = this.getThumbValue(role);
        const newVal = clamp(
            snapToStep(current + delta, this.opts.min, this.opts.step),
            this.opts.min,
            this.opts.max
        );

        this.applyThumbValue(newVal);
        this.activeThumb = null;
    }

    /** Map a keyboard event to a value delta, or null. */
    private getKeyDelta(e: KeyboardEvent): number | null
    {
        const isVert = this.orientation === "vertical";
        const arrowDelta = this.getArrowDelta(e.key, isVert);

        if (arrowDelta !== null)
        {
            return arrowDelta;
        }

        return this.getSpecialKeyDelta(e.key);
    }

    /** Return delta for arrow keys, or null. */
    private getArrowDelta(key: string, isVert: boolean): number | null
    {
        const step = this.opts.step;

        if (key === KEY_RIGHT || (isVert && key === KEY_UP))
        {
            return step;
        }

        if (key === KEY_LEFT || (isVert && key === KEY_DOWN))
        {
            return -step;
        }

        if ((!isVert && key === KEY_UP) || key === KEY_PAGE_UP)
        {
            return step * PAGE_STEP_MULTIPLIER;
        }

        if ((!isVert && key === KEY_DOWN) || key === KEY_PAGE_DOWN)
        {
            return -(step * PAGE_STEP_MULTIPLIER);
        }

        return null;
    }

    /** Return delta for Home/End keys, or null. */
    private getSpecialKeyDelta(key: string): number | null
    {
        const range = this.opts.max - this.opts.min;

        if (key === KEY_HOME)
        {
            return -range;
        }

        if (key === KEY_END)
        {
            return range;
        }

        return null;
    }

    // ── Helpers ──

    /** Get the value associated with a given thumb role. */
    private getThumbValue(role: "single" | "low" | "high"): number
    {
        if (role === "low") { return this.valueLow; }
        if (role === "high") { return this.valueHigh; }
        return this.value;
    }

    /** Clamp current values to min/max after bounds change. */
    private clampCurrentValues(): void
    {
        this.value = clamp(this.value, this.opts.min, this.opts.max);
        this.valueLow = clamp(this.valueLow, this.opts.min, this.opts.max);
        this.valueHigh = clamp(this.valueHigh, this.opts.min, this.opts.max);

        if (this.valueLow > this.valueHigh)
        {
            this.valueLow = this.valueHigh;
        }
    }

    /** Set tabindex on all thumb elements. */
    private setThumbTabIndex(idx: string): void
    {
        this.thumbEl?.setAttribute("tabindex", idx);
        this.thumbLowEl?.setAttribute("tabindex", idx);
        this.thumbHighEl?.setAttribute("tabindex", idx);
    }

    /** Fire the onChange callback with current value(s). */
    private fireChange(): void
    {
        const payload = this.mode === "range" ? { low: this.valueLow, high: this.valueHigh } : this.value;

        safeCallback(this.opts.onChange, payload);

        for (const handler of this.changeHandlers)
        {
            safeCallback(handler, (typeof payload === "number" ? payload : { ...payload }) as unknown);
        }
    }
}

// ============================================================================
// S5: FACTORY FUNCTION
// ============================================================================

/**
 * Create a Slider component and mount it into a container.
 * @param containerOrId - The element to mount into, or its ID. An element need not be in the document yet.
 * @param options       - Slider configuration options.
 * @returns A SliderHandle for programmatic control.
 */
export function createSlider(
    containerOrId: string | HTMLElement, options?: SliderOptions
): SliderHandle
{
    const impl = new SliderImpl(options ?? {});

    const container = typeof containerOrId === "string" ? document.getElementById(containerOrId) : containerOrId;

    // ERR-1. The else branch used to warn and carry on, so the caller got
    // a working handle to a slider that was nowhere on the page.
    if (!container)
    {
        throw new Error(
            `${LOG_PREFIX} Container "${containerOrId}" was not found. `
            + "Insert the element before creating the slider.");
    }

    container.appendChild(impl.getElement());

    return {
        getValue: () => impl.getValue(),
        getRange: () => impl.getRange(),
        setValue: (v) => impl.setValue(v),
        setRange: (lo, hi) => impl.setRange(lo, hi),
        setMin: (v) => impl.setMin(v),
        setMax: (v) => impl.setMax(v),
        setStep: (v) => impl.setStep(v),
        enable: () => impl.enable(),
        disable: () => impl.disable(),
        getElement: () => impl.getElement(),
        destroy: () => impl.destroy(),
        setData: (slot, value) => impl.setData(slot, value),
        on: (channel, handler) => impl.on(channel, handler),
        getState: () => impl.getState(),
        setState: (state) => impl.setState(state),
    };
}

// ── Window Global ──
window["createSlider"] = createSlider;
