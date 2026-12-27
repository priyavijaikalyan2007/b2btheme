/**
 * SPDX-FileCopyrightText: 2026 Priya Vijai Kalyan <priyavijai.kalyan2007@proton.me>
 * SPDX-FileCopyrightText: 2026 Outcrop Inc
 * SPDX-License-Identifier: MIT
 * Created: 2026-12-16
 */
/*
 * ----------------------------------------------------------------------------
 * ⚓ COMPONENT: NumberInput
 * 📜 PURPOSE: A field for one number, with a unit, the separators of a
 *    locale, limits and step buttons. The value is a number, or null when
 *    the field is empty (specs/numberinput.prd.md, MASTER_COMPONENT_LIST.md
 *    31.2.6).
 * 🔗 RELATES: [[Slider]], [[MaskedEntry]], [[FormDialog]], [[DynamicFormSwitcher]]
 * ⚡ FLOW: [type] -> [Enter, blur or a step commits] -> [parse, round,
 *          clamp] -> [onChange when the value changed]
 * 🔒 SECURITY: No innerHTML. Labels, the unit and errors are set as text.
 * ----------------------------------------------------------------------------
 */

// @entrypoint

// ============================================================================
// CONSTANTS
// ============================================================================

/** Log prefix for all console messages from this component. */
const LOG_PREFIX = "[NumberInput]";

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

const CLS = "numberinput";

/** PageUp and PageDown move this many steps, as in Slider. */
const PAGE_STEP_MULTIPLIER = 10;

/** A held step button waits this long, then repeats at the interval below (PRD section 4). */
const REPEAT_DELAY_MS = 400;
const REPEAT_INTERVAL_MS = 60;

/** Intl.NumberFormat accepts at most 20 fraction digits. */
const MAX_DECIMALS = 20;

/** Every space a locale may put between groups: space, no-break space, narrow no-break space. */
const SPACES = /[\s  ]/g;

const DEFAULT_LABELS = {
    decrease: "Decrease",
    increase: "Increase",
    outOfRange: "Enter a number from {min} to {max}",
    atLeast: "Enter {min} or more",
    atMost: "Enter {max} or less",
};

let instanceCounter = 0;

// ============================================================================
// INTERFACES
// ============================================================================

/** Where the step buttons sit (N11). */
export type NumberInputButtons = "plus-minus" | "up-down" | "left-right" | "none";

/** The text of the step buttons and of the range error. {min} and {max} are filled in. */
export interface NumberInputLabels
{
    decrease?: string;
    increase?: string;
    /** Shown when the value is below the minimum or above the maximum, and both are set. */
    outOfRange?: string;
    /** Shown when the value is below the minimum, and there is no maximum. */
    atLeast?: string;
    /** Shown when the value is above the maximum, and there is no minimum. */
    atMost?: string;
}

/** Options for createNumberInput (specs/numberinput.prd.md section 3). */
export interface NumberInputOptions
{
    /** The first value. null, or no value, leaves the field empty. */
    value?: number | null;

    /** The lowest value a step or a typed number can reach. */
    min?: number;

    /** The highest value a step or a typed number can reach. */
    max?: number;

    /** The amount one step changes the value. Default 1. Must be above 0. */
    step?: number;

    /** The amount PageUp and PageDown change the value. Default 10 steps. */
    largeStep?: number;

    /** Fraction digits shown. Default: the fraction digits of step. */
    decimals?: number;

    /** Shown in the field, such as "ms", "%" or "GB". */
    unit?: string;

    /** Where the unit sits. Default "end". */
    unitPosition?: "start" | "end";

    /** The unit a screen reader speaks, such as "milliseconds". Default: unit. */
    unitLabel?: string;

    /** A BCP 47 locale, such as "de-DE". Default: the page's lang, then the browser's. */
    locale?: string;

    /** Where the step buttons sit. Default "plus-minus". */
    buttons?: NumberInputButtons;

    /** Only the buttons and keys change the value; the text cannot be typed. */
    stepperOnly?: boolean;

    /** Nothing changes the value, as in a read-only input. */
    readonly?: boolean;

    /** Disables the field and its buttons. */
    disabled?: boolean;

    /** Marks the field as required for assistive technology. The host validates. */
    required?: boolean;

    /** A label above the field. Leave it out inside FormDialog or DynamicFormSwitcher. */
    label?: string;

    /** The field's name for a screen reader when it has no visible label, as inside DynamicFormSwitcher. */
    ariaLabel?: string;

    /** Help text below the field. */
    helpText?: string;

    /** Shown when the field is empty. */
    placeholder?: string;

    /** The name of a hidden input that holds the plain number, for a native form. */
    name?: string;

    /** Bootstrap size. Default "default". */
    size?: "sm" | "default" | "lg";

    /** The text of the step buttons and of the range error. */
    labels?: NumberInputLabels;

    /** More CSS classes for the root element. */
    cssClass?: string;

    /** Fires when the value changes, by the person or by setValue. */
    onChange?: (value: number | null) => void;
}

/** The handle createNumberInput returns. */
export interface NumberInputHandle
{
    /** The value, or null when the field is empty. Never NaN. */
    getValue(): number | null;
    /** Sets the value as given, without moving it into the limits (N6). */
    setValue(value: number | null): void;
    /** Shows the host's error below the field, or clears it with null. */
    setError(message: string | null): void;
    enable(): void;
    disable(): void;
    focus(): void;
    getElement(): HTMLElement;
    destroy(): void;
}

// ============================================================================
// NUMBERS
// ============================================================================

/** The number of fraction digits in n, as written: 0.25 has 2, 1e-7 has 7. */
function fractionDigitsOf(n: number): number
{
    const [mantissa, exponent] = String(n).split("e");
    const digits = mantissa.split(".")[1]?.length ?? 0;
    const shift = exponent ? -Number(exponent) : 0;

    return Math.min(MAX_DECIMALS, Math.max(0, digits + shift));
}

/** Rounds to a number of fraction digits, so 0.1 + 0.2 is 0.3 and 1.005 is 1.01. */
function roundTo(n: number, decimals: number): number
{
    const f = 10 ** decimals;
    const rounded = Math.round(parseFloat((n * f).toPrecision(15))) / f;

    return rounded === 0 ? 0 : rounded;
}

/** Fills {min} and {max} in a label. */
function fill(template: string, values: Record<string, string>): string
{
    return template.replace(/\{(\w+)\}/g, (all, key: string) => values[key] ?? all);
}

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

/** Makes an element with classes and, when given, text. */
function createElement(tag: string, classes: string[], text?: string): HTMLElement
{
    const el = document.createElement(tag);

    if (classes.length > 0) { el.classList.add(...classes); }
    if (text !== undefined) { el.textContent = text; }

    return el;
}

/**
 * Reads and writes numbers in one locale. The separators for parsing come
 * from the same formatter that writes them (N9).
 */
class LocaleNumbers
{
    private readonly display: Intl.NumberFormat;
    private readonly group: string;
    private readonly decimal: string;
    private readonly minus: string;

    constructor(locale: string, decimals: number)
    {
        this.display = new Intl.NumberFormat(locale, {
            minimumFractionDigits: decimals,
            maximumFractionDigits: decimals,
        });

        const parts = new Intl.NumberFormat(locale, { minimumFractionDigits: 1 }).formatToParts(-12345.6);
        const part = (type: string) => parts.find((p) => p.type === type)?.value ?? "";

        this.group = part("group").replace(SPACES, "");
        this.decimal = part("decimal") || ".";
        this.minus = part("minusSign") || "-";
    }

    format(n: number): string
    {
        return this.display.format(n);
    }

    /** The number the text says, or null when it says no number. */
    parse(text: string): number | null
    {
        let s = text.replace(SPACES, "");

        if (this.group) { s = s.split(this.group).join(""); }

        s = s.split(this.decimal).join(".").split(this.minus).join("-").replace(/−/g, "-");

        if (!/^[-+]?(\d+\.?\d*|\.\d+)$/.test(s)) { return null; }

        const n = Number(s);

        return Number.isFinite(n) ? n : null;
    }
}

// ============================================================================
// IMPLEMENTATION
// ============================================================================

class NumberInputImpl implements NumberInputHandle
{
    private readonly opts: NumberInputOptions;
    private readonly labels: Required<NumberInputLabels>;
    private readonly id: string;
    private readonly step: number;
    private readonly largeStep: number;
    private readonly decimals: number;
    private readonly numbers: LocaleNumbers;

    private readonly root: HTMLElement;
    private readonly input: HTMLInputElement;
    private readonly decBtn: HTMLButtonElement | null = null;
    private readonly incBtn: HTMLButtonElement | null = null;
    private readonly hidden: HTMLInputElement | null = null;
    private readonly errorEl: HTMLElement;
    private readonly helpId: string | null = null;

    private value: number | null;
    private shownText = "";
    private hostError: string | null = null;
    private disabled: boolean;
    private repeatTimer: number | undefined;
    private destroyed = false;

    constructor(container: HTMLElement, opts: NumberInputOptions)
    {
        this.opts = opts;
        this.labels = { ...DEFAULT_LABELS, ...(opts.labels ?? {}) };
        this.id = `${CLS}-${++instanceCounter}`;
        this.step = opts.step ?? 1;
        this.largeStep = opts.largeStep ?? this.step * PAGE_STEP_MULTIPLIER;
        this.decimals = opts.decimals ?? fractionDigitsOf(this.step);
        this.numbers = new LocaleNumbers(
            opts.locale || document.documentElement.lang || navigator.language, this.decimals);
        this.value = opts.value ?? null;
        this.disabled = opts.disabled === true;

        this.root = createElement("div", [CLS]);
        if (opts.cssClass) { this.root.classList.add(...opts.cssClass.split(/\s+/).filter(Boolean)); }

        if (opts.label)
        {
            const label = createElement("label", [`${CLS}-label`, "form-label"], opts.label);
            label.setAttribute("for", `${this.id}-input`);
            this.root.appendChild(label);
        }

        const group = createElement("div", [`${CLS}-group`, "input-group", `${CLS}-buttons-${this.layout()}`]);
        if (opts.size === "sm" || opts.size === "lg") { group.classList.add(`input-group-${opts.size}`); }
        this.root.appendChild(group);

        this.input = this.buildInput();

        if (this.layout() !== "none")
        {
            this.decBtn = this.buildButton(-1);
            this.incBtn = this.buildButton(1);
        }

        this.assemble(group);

        if (opts.helpText)
        {
            this.helpId = `${this.id}-help`;
            const help = createElement("div", [`${CLS}-help`, "form-text"], opts.helpText);
            help.id = this.helpId;
            this.root.appendChild(help);
        }

        this.errorEl = createElement("div", [`${CLS}-error`]);
        this.errorEl.id = `${this.id}-error`;
        this.errorEl.setAttribute("role", "alert");
        this.errorEl.hidden = true;
        this.root.appendChild(this.errorEl);

        if (opts.name)
        {
            this.hidden = document.createElement("input");
            this.hidden.type = "hidden";
            this.hidden.name = opts.name;
            this.root.appendChild(this.hidden);
        }

        container.appendChild(this.root);
        this.render();
        this.warnIfOutOfRange("value option");
    }

    // ── Public ──────────────────────────────────────────────────────────

    getValue(): number | null
    {
        return this.value;
    }

    setValue(value: number | null): void
    {
        checkValue(value, "setValue");
        this.apply(value);
        this.warnIfOutOfRange("setValue");
    }

    setError(message: string | null): void
    {
        this.hostError = message || null;
        this.renderError();
    }

    enable(): void
    {
        this.setDisabled(false);
    }

    disable(): void
    {
        this.setDisabled(true);
    }

    focus(): void
    {
        this.input.focus();
    }

    private setDisabled(disabled: boolean): void
    {
        this.disabled = disabled;
        this.stopRepeat();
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
        this.stopRepeat();
        this.root.remove();
        logDebug("destroyed", this.id);
    }

    // ── Building ────────────────────────────────────────────────────────

    private layout(): NumberInputButtons
    {
        return this.opts.buttons ?? "plus-minus";
    }

    private buildInput(): HTMLInputElement
    {
        const input = document.createElement("input");
        input.type = "text";
        input.id = `${this.id}-input`;
        input.className = `${CLS}-input form-control`;
        input.setAttribute("role", "spinbutton");
        input.autocomplete = "off";
        input.spellcheck = false;

        const whole = this.decimals === 0 && this.opts.min !== undefined && this.opts.min >= 0;
        input.inputMode = this.opts.stepperOnly ? "none" : (whole ? "numeric" : "decimal");

        if (this.opts.placeholder) { input.placeholder = this.opts.placeholder; }
        if (this.opts.ariaLabel && !this.opts.label) { input.setAttribute("aria-label", this.opts.ariaLabel); }
        if (this.opts.min !== undefined) { input.setAttribute("aria-valuemin", String(this.opts.min)); }
        if (this.opts.max !== undefined) { input.setAttribute("aria-valuemax", String(this.opts.max)); }
        if (this.opts.required) { input.setAttribute("aria-required", "true"); }
        if (this.opts.readonly) { input.readOnly = true; }

        input.addEventListener("keydown", (e) => this.onKeyDown(e));
        input.addEventListener("blur", () => this.commitText());
        input.addEventListener("beforeinput", (e) =>
        {
            // N13. A stepper-only field takes no typing, pasting or dropping.
            if (this.opts.stepperOnly) { e.preventDefault(); }
        });

        return input;
    }

    private buildButton(direction: 1 | -1): HTMLButtonElement
    {
        const icons: Record<NumberInputButtons, [string, string]> = {
            "plus-minus": ["bi-dash-lg", "bi-plus-lg"],
            "up-down": ["bi-chevron-down", "bi-chevron-up"],
            "left-right": ["bi-chevron-left", "bi-chevron-right"],
            none: ["", ""],
        };
        const icon = icons[this.layout()][direction < 0 ? 0 : 1];

        const btn = document.createElement("button");
        btn.type = "button";
        btn.className = `${CLS}-btn ${CLS}-${direction < 0 ? "decrease" : "increase"} btn btn-outline-secondary`;
        // N12. The keys do what the buttons do, so the buttons stay out of the tab order.
        btn.tabIndex = -1;
        btn.setAttribute("aria-label", direction < 0 ? this.labels.decrease : this.labels.increase);
        btn.setAttribute("aria-controls", `${this.id}-input`);

        const i = createElement("i", ["bi", icon]);
        i.setAttribute("aria-hidden", "true");
        btn.appendChild(i);

        btn.addEventListener("pointerdown", (e) => this.onPointerDown(e as PointerEvent, direction));
        btn.addEventListener("pointerup", () => this.stopRepeat());
        btn.addEventListener("pointerleave", () => this.stopRepeat());
        btn.addEventListener("pointercancel", () => this.stopRepeat());
        btn.addEventListener("click", (e) =>
        {
            // A pointer stepped on pointerdown. A click with no pointer, from a
            // screen reader, has detail 0 and steps here.
            if (e.detail === 0) { this.stepBy(direction * this.step); }
        });

        return btn;
    }

    /** Puts the input, the unit and the buttons in the group in their order (N11, N14). */
    private assemble(group: HTMLElement): void
    {
        const unit = this.opts.unit
            ? createElement("span", [`${CLS}-unit`, "input-group-text"], this.opts.unit)
            : null;
        unit?.setAttribute("aria-hidden", "true");

        const field = unit && this.opts.unitPosition === "start" ? [unit, this.input]
            : unit ? [this.input, unit] : [this.input];

        if (this.layout() === "up-down" && this.decBtn && this.incBtn)
        {
            const spin = createElement("div", [`${CLS}-spin`]);
            spin.append(this.incBtn, this.decBtn);
            group.append(...field, spin);
        }
        else if (this.decBtn && this.incBtn)
        {
            group.append(this.decBtn, ...field, this.incBtn);
        }
        else
        {
            group.append(...field);
        }
    }

    // ── Input ───────────────────────────────────────────────────────────

    private onKeyDown(e: KeyboardEvent): void
    {
        if (typeof e.key !== "string") { return; }
        if (this.disabled || this.opts.readonly) { return; }

        const { min, max } = this.opts;

        switch (e.key)
        {
            case "ArrowUp": this.stepBy(this.step); break;
            case "ArrowDown": this.stepBy(-this.step); break;
            case "PageUp": this.stepBy(this.largeStep); break;
            case "PageDown": this.stepBy(-this.largeStep); break;
            case "Home":
                if (min === undefined) { return; }
                this.apply(min);
                break;
            case "End":
                if (max === undefined) { return; }
                this.apply(max);
                break;
            case "Enter":
                // Commit and let the key go on, so a form around the field can submit.
                this.commitText();
                return;
            case "Escape":
                // N7. Only typed text is put back; otherwise a dialog around the field may close.
                if (this.input.value === this.shownText) { return; }
                this.render();
                e.stopPropagation();
                break;
            default:
                return;
        }

        e.preventDefault();
    }

    private onPointerDown(e: PointerEvent, direction: 1 | -1): void
    {
        if (e.button !== 0 || this.disabled || this.opts.readonly) { return; }

        // Keeps the focus where it is, so the press does not blur and commit the field.
        e.preventDefault();
        this.stopRepeat();
        this.stepBy(direction * this.step);

        const repeat = (): void =>
        {
            const before = this.value;
            logTrace("repeat step", direction, before);
            this.stepBy(direction * this.step);

            if (this.value === before) { this.stopRepeat(); return; }

            this.repeatTimer = window.setTimeout(repeat, REPEAT_INTERVAL_MS);
        };

        this.repeatTimer = window.setTimeout(repeat, REPEAT_DELAY_MS);
    }

    private stopRepeat(): void
    {
        window.clearTimeout(this.repeatTimer);
        this.repeatTimer = undefined;
    }

    // ── Value rules ─────────────────────────────────────────────────────

    /** N3, N4, N5. Commits typed text: empty, a number rounded and clamped, or back to the value. */
    private commitText(): void
    {
        if (this.destroyed || this.input.value === this.shownText) { return; }

        const text = this.stripUnit(this.input.value.trim());

        if (text === "")
        {
            this.apply(null);
            return;
        }

        const typed = this.numbers.parse(text);

        if (typed === null)
        {
            logDebug("not a number, put back:", this.input.value);
            this.render();
            return;
        }

        this.apply(this.clamp(roundTo(typed, this.decimals)));
    }

    /** A step from the typed text, or from the value. From an empty field it gives 0, clamped. */
    private stepBy(amount: number): void
    {
        if (this.disabled || this.opts.readonly) { return; }

        const typed = this.input.value === this.shownText ? this.value : this.numbers.parse(this.stripUnit(
            this.input.value.trim()));
        const base = typed ?? this.value;
        const next = base === null ? 0 : base + amount;

        this.apply(this.clamp(roundTo(next, this.decimals)));
    }

    private clamp(n: number): number
    {
        const { min, max } = this.opts;

        if (min !== undefined && n < min) { return min; }
        if (max !== undefined && n > max) { return max; }

        return n;
    }

    private stripUnit(text: string): string
    {
        const unit = this.opts.unit?.trim();

        if (!unit) { return text; }
        if (text.endsWith(unit)) { return text.slice(0, -unit.length).trim(); }
        if (text.startsWith(unit)) { return text.slice(unit.length).trim(); }

        return text;
    }

    /** Sets the value and shows it. onChange fires only when the value changed (N3). */
    private apply(value: number | null): void
    {
        const changed = value !== this.value;

        this.value = value;
        this.render();

        if (!changed) { return; }

        logDebug("value", value);
        safeCallback(this.opts.onChange, value);
    }

    private outOfRange(): boolean
    {
        const { min, max } = this.opts;
        const v = this.value;

        return v !== null && ((min !== undefined && v < min) || (max !== undefined && v > max));
    }

    private warnIfOutOfRange(source: string): void
    {
        if (this.outOfRange())
        {
            logWarn(`${source} ${this.value} is outside the limits; it is kept and shown as invalid (N6).`);
        }
    }

    // ── Rendering ───────────────────────────────────────────────────────

    private render(): void
    {
        const v = this.value;
        const text = v === null ? "" : this.numbers.format(v);

        this.shownText = text;
        this.input.value = text;
        this.input.disabled = this.disabled;

        if (v === null)
        {
            this.input.removeAttribute("aria-valuenow");
            this.input.removeAttribute("aria-valuetext");
        }
        else
        {
            const unit = this.opts.unitLabel ?? this.opts.unit;
            this.input.setAttribute("aria-valuenow", String(v));
            this.input.setAttribute("aria-valuetext", unit ? `${text} ${unit}` : text);
        }

        if (this.hidden) { this.hidden.value = v === null ? "" : String(v); }

        const { min, max } = this.opts;
        const locked = this.disabled || this.opts.readonly === true;

        if (this.decBtn) { this.decBtn.disabled = locked || (v !== null && min !== undefined && v <= min); }
        if (this.incBtn) { this.incBtn.disabled = locked || (v !== null && max !== undefined && v >= max); }

        this.root.classList.toggle(`${CLS}-disabled`, this.disabled);
        this.renderError();
    }

    /** A host error, else the range error of N6, else none (N16). */
    private renderError(): void
    {
        const message = this.hostError ?? (this.outOfRange() ? this.rangeMessage() : null);
        const described = [this.helpId, message ? this.errorEl.id : null].filter(Boolean).join(" ");

        this.errorEl.textContent = message ?? "";
        this.errorEl.hidden = message === null;
        this.root.classList.toggle(`${CLS}-invalid`, message !== null);
        this.input.classList.toggle("is-invalid", message !== null);

        if (message === null) { this.input.removeAttribute("aria-invalid"); }
        else { this.input.setAttribute("aria-invalid", "true"); }

        if (described) { this.input.setAttribute("aria-describedby", described); }
        else { this.input.removeAttribute("aria-describedby"); }
    }

    private rangeMessage(): string
    {
        const { min, max } = this.opts;
        const values = {
            min: min === undefined ? "" : this.numbers.format(min),
            max: max === undefined ? "" : this.numbers.format(max),
        };

        if (min !== undefined && max !== undefined) { return fill(this.labels.outOfRange, values); }

        return fill(min !== undefined ? this.labels.atLeast : this.labels.atMost, values);
    }
}

// ============================================================================
// FACTORY
// ============================================================================

function checkValue(value: unknown, where: string): void
{
    if (value !== null && (typeof value !== "number" || !Number.isFinite(value)))
    {
        throw new Error(`${LOG_PREFIX} ${where}: the value is ${String(value)}; `
            + "pass a finite number, or null for an empty field.");
    }
}

function checkOptions(o: NumberInputOptions): void
{
    const positive = (n: number | undefined) => n === undefined || (Number.isFinite(n) && n > 0);

    if (!positive(o.step) || !positive(o.largeStep))
    {
        throw new Error(`${LOG_PREFIX} createNumberInput: step and largeStep must be numbers above 0; `
            + `they are ${String(o.step)} and ${String(o.largeStep)}.`);
    }

    if (o.min !== undefined && o.max !== undefined && o.min > o.max)
    {
        throw new Error(`${LOG_PREFIX} createNumberInput: min ${o.min} is above max ${o.max}.`);
    }

    if (o.decimals !== undefined && !(Number.isInteger(o.decimals) && o.decimals >= 0 && o.decimals <= MAX_DECIMALS))
    {
        throw new Error(`${LOG_PREFIX} createNumberInput: decimals is ${o.decimals}; `
            + `use a whole number from 0 to ${MAX_DECIMALS}.`);
    }

    checkValue(o.value ?? null, "createNumberInput");
}

/**
 * Creates a NumberInput in the given element, or the element with the given id.
 *
 * @param containerOrId - The element to render into, or its id. An element need not be in the document yet, so a
 *     component such as the Ribbon can mount a field into its own markup before it is placed.
 * @param options - The value, limits, unit and buttons.
 * @returns The field's handle.
 */
export function createNumberInput(containerOrId: string | HTMLElement, options: NumberInputOptions = {}):
    NumberInputHandle
{
    const container = typeof containerOrId === "string" ? document.getElementById(containerOrId) : containerOrId;

    if (!container)
    {
        throw new Error(`${LOG_PREFIX} createNumberInput: container "${containerOrId}" was not found. `
            + "Insert the element before creating the field.");
    }

    checkOptions(options);

    const impl = new NumberInputImpl(container, options);

    return {
        getValue: () => impl.getValue(),
        setValue: (v) => impl.setValue(v),
        setError: (m) => impl.setError(m),
        enable: () => impl.enable(),
        disable: () => impl.disable(),
        focus: () => impl.focus(),
        getElement: () => impl.getElement(),
        destroy: () => impl.destroy(),
    };
}

// ============================================================================
// GLOBAL EXPORTS
// ============================================================================

window.createNumberInput = createNumberInput;
