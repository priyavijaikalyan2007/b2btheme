/**
 * SPDX-FileCopyrightText: 2026 Priya Vijai Kalyan <priyavijai.kalyan2007@proton.me>
 * SPDX-License-Identifier: MIT
 */
/*
 * ----------------------------------------------------------------------------
 * ⚓ COMPONENT: FormDialog
 * 📜 PURPOSE: Modal dialog for form-based workflows with single-page and wizard
 *    modes, 19 field types, collapsible sections, resizable panel, validation,
 *    focus trapping, loading state, dirty tracking, step transitions, and an
 *    internal valueCache that survives wizard step rebuilds (ADR-135) so every
 *    field type round-trips state across step navigation and getValues() is
 *    step-agnostic.
 * 🔗 RELATES: [[EnterpriseTheme]], [[ConfirmDialog]], [[SplitLayout]], [[CardLayout]], [[DynamicFormSwitcher]]
 * ⚡ FLOW: [Consumer App] -> [createFormDialog()] -> [seedValueCacheFromDeclarations] -> [show/render] -> [user input -> onFieldInput -> valueCache] -> [step nav -> snapshotLiveValuesToCache -> renderFormContent -> applyCachedValue] -> [onSubmit(getValues())]
 * ----------------------------------------------------------------------------
 */

// ============================================================================
// 1. INTERFACES & TYPES
// ============================================================================

export type FormFieldType =
    | "text" | "email" | "password" | "url" | "number"
    | "select" | "radio" | "textarea" | "readonly" | "hidden"
    | "checkbox" | "toggle"
    | "date" | "datetime" | "time"
    | "color" | "code" | "richtext"
    | "custom";

export interface FormFieldDef
{
    name: string;
    label: string;
    type: FormFieldType;
    placeholder?: string;
    required?: boolean;
    value?: string;
    checked?: boolean;
    options?: { value: string; label: string }[];
    helpText?: string;
    rows?: number;
    disabled?: boolean;
    autocomplete?: string;
    width?: "full" | "half" | "third";
    section?: string;
    customElement?: HTMLElement;
    validate?: (value: string) => string | null;
}

export interface FormSection
{
    id: string;
    label: string;
    collapsed?: boolean;
    icon?: string;
}

export interface FormStep
{
    id: string;
    label: string;
    description?: string;
    icon?: string;
    fields: FormFieldDef[];
    sections?: FormSection[];
    validate?: (values: Record<string, string>) => string | null;
}

export interface FormDialogPanel
{
    content: HTMLElement | ((values: Record<string, string>) => HTMLElement);
    width?: number;
    minWidth?: number;
    maxWidth?: number;
    title?: string;
}

export interface FormDialogOptions
{
    /** Dialog title, shown in the header. Required. */
    title: string;

    /** A sentence under the title saying what the form is for. */
    description?: string;

    /**
     * Dialog width. Default: "md". "wide" is for a wide editor, such as ExpressionBuilder: 70% of the viewport and
     * never under 960 px wide, and 60% of the viewport high, with the body scrolling inside it.
     */
    size?: "sm" | "md" | "lg" | "xl" | "wide";

    /** The fields of a single-page form, in order. Ignored when steps is given. */
    fields?: FormFieldDef[];

    /** Collapsible groups; a field joins one by naming its id in its section. */
    sections?: FormSection[];

    /** Wizard steps, each with its own fields; given, the dialog is a wizard. */
    steps?: FormStep[];

    /** Animation between wizard steps. Default: "slide". */
    stepTransition?: "slide" | "fade" | "none";

    panel?: FormDialogPanel;

    /** Text of the Submit button. Default: "Submit". */
    submitLabel?: string;

    /** Text of the Cancel button. Default: "Cancel". */
    cancelLabel?: string;

    /** Text of a wizard's Next button. Default: "Next". */
    nextLabel?: string;

    /** Text of a wizard's Back button. Default: "Back". */
    backLabel?: string;

    /**
     * Called with the values on Submit; a returned promise holds the dialog
     * open, loading, until it settles. Optional since ADR-246, for a caller
     * that hears the "submit" channel instead.
     */
    onSubmit?: (values: Record<string, string>) => Promise<void> | void;
    onCancel?: () => void;
    onStepChange?: (stepIndex: number, stepId: string) => void;
    onFieldChange?: (name: string, value: string) => void;

    customContent?: HTMLElement;
    /** Whether to show the footer with Submit/Cancel buttons. Default: true. */
    showFooter?: boolean;
    /** Close after a successful submit. Default: true. */
    autoClose?: boolean;
    /**
     * Cancel on a tap or a click on the backdrop. Default: true. A form with
     * unsaved changes stays open on the tap, or with `warnOnDirty` asks first,
     * so a tap beside a phone's keyboard loses no work (TOUCH_EXPERIENCE.md
     * section 6.1).
     */
    closeOnBackdrop?: boolean;

    /** Cancel when the user presses Escape. Default: true. */
    closeOnEscape?: boolean;
    warnOnDirty?: boolean;

    /** Additional CSS class on the dialog's root. */
    cssClass?: string;
    keyBindings?: Partial<Record<string, string>>;

    /**
     * Contained mode (ADR-246). Default: false, a page modal as before. When
     * true the dialog renders inside `container` with no page backdrop: its
     * keys work only while focus is inside it, it takes no focus on open and
     * traps none, and it shows as soon as createFormDialog creates it.
     */
    contained?: boolean;

    /** Where a contained dialog renders. Required when `contained` is true. */
    container?: HTMLElement;
}

/** The FormDialog channels: the user submitted valid values, or cancelled. */
export type FormDialogChannel = "submit" | "cancel";

/** The "submit" channel's payload: every field's value by name. */
export interface FormDialogSubmit
{
    values: Record<string, string>;
}

export interface FormDialog
{
    show(): void;
    close(): void;
    destroy(): void;

    getValue(name: string): string;
    setValue(name: string, value: string): void;
    getValues(): Record<string, string>;
    setFieldError(name: string, message: string): void;
    clearFieldErrors(): void;

    setLoading(loading: boolean): void;
    setTitle(title: string): void;
    isDirty(): boolean;

    goToStep(index: number): void;
    nextStep(): void;
    prevStep(): void;
    getCurrentStep(): number;

    toggleSection(sectionId: string): void;
    setSectionCollapsed(sectionId: string, collapsed: boolean): void;

    updatePanel(content: HTMLElement): void;

    getElement(): HTMLElement;
    getContentElement(): HTMLElement;

    /**
     * Subscribes to "submit", with the values once onSubmit settles, or
     * "cancel", with an empty payload after onCancel (ADR-246). Returns an
     * unsubscribe.
     */
    on(channel: FormDialogChannel, handler: (payload: FormDialogSubmit | Record<string, never>) => void): () => void;

    /** A form dialog's values travel in the submit event, so it has no view state to carry. */
    getState(): Record<string, never>;

    /** Nothing to restore, see getState. */
    setState(state: Record<string, unknown>): void;

    /** A form dialog has no data slots, so this throws. */
    setData(slot: string, value: unknown): void;
}

const CHANNELS: readonly string[] = ["submit", "cancel"];

// ============================================================================
// 2. CONSTANTS
// ============================================================================

const LOG_PREFIX = "[FormDialog]";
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

const CLS = "formdialog";
let instanceCounter = 0;

const DEFAULT_SIZE = "md";
const DEFAULT_SUBMIT_LABEL = "Submit";
const DEFAULT_CANCEL_LABEL = "Cancel";
const DEFAULT_NEXT_LABEL = "Next";
const DEFAULT_BACK_LABEL = "Back";
const DEFAULT_TEXTAREA_ROWS = 3;
const DEFAULT_PANEL_WIDTH = 300;
const DEFAULT_PANEL_MIN = 200;
const DEFAULT_PANEL_MAX = 500;
const TRANSITION_DURATION = 200;

const SIZE_MAP: Record<string, string> = {
    sm: "400px",
    md: "550px",
    lg: "750px",
    xl: "960px",
    wide: "max(960px, 70vw)"
};

const DEFAULT_KEY_BINDINGS: Record<string, string> = {
    close: "Escape",
    submit: "Enter"
};

const FOCUSABLE_SELECTOR =
    'input:not([type="hidden"]):not([disabled]):not([readonly]),'
    + "select:not([disabled]),"
    + "textarea:not([disabled]),"
    + 'button:not([disabled]):not([style*="display: none"]),'
    + '[tabindex]:not([tabindex="-1"]):not([disabled])';

// ============================================================================
// 3. DOM HELPERS
// ============================================================================

function createElement(
    tag: string, classes: string[], text?: string): HTMLElement
{
    const el = document.createElement(tag);
    for (const c of classes)
    {
        if (c) { el.classList.add(c); }
    }
    if (text !== undefined) { el.textContent = text; }
    return el;
}

function setAttr(el: HTMLElement, key: string, value: string): void
{
    el.setAttribute(key, value);
}

function addIconClasses(el: HTMLElement, iconStr: string): void
{
    const parts = iconStr.trim().split(/\s+/);
    for (const p of parts)
    {
        if (p) { el.classList.add(p); }
    }
}

function safeCallback<T extends unknown[]>(
    fn: ((...args: T) => void) | undefined, ...args: T): void
{
    if (!fn) { return; }
    try { fn(...args); }
    catch (err) { logError("Callback error:", err); }
}

function clamp(v: number, min: number, max: number): number
{
    return Math.max(min, Math.min(max, v));
}

function prefersReducedMotion(): boolean
{
    return window.matchMedia("(prefers-reduced-motion: reduce)").matches;
}

// ============================================================================
// 4. KEY BINDING HELPERS
// ============================================================================

function resolveKeyCombo(
    action: string,
    overrides?: Partial<Record<string, string>>): string
{
    return overrides?.[action] ?? DEFAULT_KEY_BINDINGS[action] ?? "";
}

function matchesKeyCombo(e: KeyboardEvent, combo: string): boolean
{
    if (!combo) { return false; }
    const parts = combo.split("+");
    const key = parts.pop()!;
    const needCtrl = parts.includes("Ctrl");
    const needShift = parts.includes("Shift");
    const needAlt = parts.includes("Alt");
    return (
        e.key === key &&
        e.ctrlKey === needCtrl &&
        e.shiftKey === needShift &&
        e.altKey === needAlt
    );
}

// ============================================================================
// 5. FORMDIALOG CLASS
// ============================================================================

class FormDialogImpl implements FormDialog
{
    private readonly id: string;
    private readonly opts: FormDialogOptions;
    private readonly isWizard: boolean;

    // DOM refs
    private overlayEl: HTMLElement | null = null;
    private backdropEl: HTMLElement | null = null;
    private dialogEl: HTMLElement | null = null;
    private titleEl: HTMLElement | null = null;
    private bodyEl: HTMLElement | null = null;
    private formEl: HTMLElement | null = null;
    private footerActionsEl: HTMLElement | null = null;
    private submitBtnEl: HTMLElement | null = null;
    private stepsBarEl: HTMLElement | null = null;
    private panelContentEl: HTMLElement | null = null;
    private dividerEl: HTMLElement | null = null;
    private liveRegionEl: HTMLElement | null = null;

    // State
    private mounted = false;
    private destroyed = false;
    private loading = false;
    private currentStepIndex = 0;
    private transitioning = false;
    private initialValues: Record<string, string> = {};
    private fieldMap: Map<string, HTMLElement> = new Map();
    // Value cache survives step transitions: live DOM is destroyed when the
    // wizard rebuilds a step, but cached values are reapplied when the field
    // is rebuilt and remain readable via getValue/getValues from any step.
    private valueCache: Map<string, string> = new Map();
    private sectionMap: Map<string, { toggle: HTMLElement; body: HTMLElement }> = new Map();
    private previousFocusEl: HTMLElement | null = null;

    // Panel drag state
    private panelWidth = DEFAULT_PANEL_WIDTH;
    private dragStartX = 0;
    private dragStartWidth = 0;

    // Bound handlers
    private boundOnKeydown: (e: KeyboardEvent) => void;
    private keyTargetEl: HTMLElement | Document | null = null;
    private readonly handlers =
        new Map<string, Set<(payload: FormDialogSubmit | Record<string, never>) => void>>();

    constructor(options: FormDialogOptions)
    {
        // Absent means document.body unless contained; a container passed but missing is the caller's mistake.
        if ((options.contained || options.container !== undefined) && !(options.container instanceof HTMLElement))
        {
            throw new Error(
                `${LOG_PREFIX} options.container must be an element when options.contained is true or a `
                + "container is passed. Pass the element the dialog renders in.");
        }

        this.id = `${CLS}-${++instanceCounter}`;
        this.opts = options;
        this.isWizard = Array.isArray(options.steps) && options.steps.length > 0;

        if (this.isWizard && options.fields)
        {
            logWarn("Both 'fields' and 'steps' provided; using wizard mode.");
        }

        if (options.panel)
        {
            this.panelWidth = options.panel.width ?? DEFAULT_PANEL_WIDTH;
        }

        this.seedValueCacheFromDeclarations();
        this.boundOnKeydown = (e) => this.onKeydown(e);
    }

    private seedValueCacheFromDeclarations(): void
    {
        // Seed the cache from every declared field across every step so that
        // getValues() returns a stable, complete snapshot from any vantage
        // point — including fields the user has not yet visited.
        //
        // Only seed when a real declared value exists; an empty seed would
        // overwrite the browser's natural defaults (e.g. a <select> with no
        // declared value falls back to its first option, which would be lost
        // if we forced el.value = "" via applyCachedValue).
        const allFields = this.isWizard
            ? (this.opts.steps ?? []).flatMap((s) => s.fields)
            : (this.opts.fields ?? []);
        for (const field of allFields)
        {
            if (field.type === "checkbox" || field.type === "toggle")
            {
                this.valueCache.set(field.name, field.checked === true ? "true" : "false");
            }
            else if (field.value !== undefined && field.value !== "")
            {
                this.valueCache.set(field.name, field.value);
            }
        }
    }

    // ====================================================================
    // LIFECYCLE
    // ====================================================================

    public show(): void
    {
        if (this.destroyed) { return; }
        if (this.mounted) { return; }

        // A contained dialog takes no focus, so it gives none back (ADR-246).
        this.previousFocusEl = this.opts.contained ? null : document.activeElement as HTMLElement | null;
        this.buildDOM();
        (this.opts.contained ? this.opts.container! : document.body).appendChild(this.overlayEl!);
        this.mounted = true;

        // Snapshot initial values for dirty tracking
        this.initialValues = this.getValues();

        // Animate in, then clear transform to avoid containing-block trap
        requestAnimationFrame(() =>
        {
            this.backdropEl?.classList.add(`${CLS}-entering`);
            this.dialogEl?.classList.add(`${CLS}-entering`);
            this.promoteToEntered();
        });

        // Keys on the document for a page modal, on the dialog itself when contained (ADR-246).
        this.keyTargetEl = this.opts.contained ? this.overlayEl! : document;
        this.keyTargetEl.addEventListener("keydown", this.boundOnKeydown as EventListener);

        if (!this.opts.contained)
        {
            this.focusFirstField();
        }
    }

    public close(): void
    {
        if (!this.mounted || this.destroyed) { return; }

        if (this.opts.warnOnDirty && this.isDirty())
        {
            this.promptDirtyClose();
            return;
        }

        this.doClose();
    }

    private doClose(): void
    {
        safeCallback(this.opts.onCancel);
        this.emit("cancel", {});
        this.teardown();
    }

    /** Subscribes to "submit" or "cancel" (ADR-246). */
    public on(channel: FormDialogChannel,
        handler: (payload: FormDialogSubmit | Record<string, never>) => void): () => void
    {
        if (!CHANNELS.includes(channel))
        {
            throw new Error(`${LOG_PREFIX} on(): unknown channel "${channel}". Use "submit" or "cancel".`);
        }

        let set = this.handlers.get(channel);
        if (!set)
        {
            set = new Set();
            this.handlers.set(channel, set);
        }
        set.add(handler);

        return () => { this.handlers.get(channel)?.delete(handler); };
    }

    /** A form dialog has no view state (ADR-246). */
    public getState(): Record<string, never>
    {
        return {};
    }

    /** Nothing to restore, see getState. */
    public setState(_state: Record<string, unknown>): void
    {
        // No view state.
    }

    /** A form dialog has no data slots. */
    public setData(slot: string, _value: unknown): void
    {
        throw new Error(`${LOG_PREFIX} setData(): FormDialog has no data slots, so "${slot}" is unknown.`);
    }

    /** Fires a channel's subscribers after the legacy callback (ADR-246). */
    private emit(channel: FormDialogChannel, payload: FormDialogSubmit | Record<string, never>): void
    {
        for (const handler of [...(this.handlers.get(channel) ?? [])])
        {
            handler(payload);
        }
    }

    /**
     * Swap formdialog-entering → formdialog-entered after entrance completes.
     * Uses transitionend when transitions run; falls back to a timeout for
     * prefers-reduced-motion (where transition: none means no event fires).
     */
    private promoteToEntered(): void
    {
        if (!this.dialogEl) { return; }

        const style = getComputedStyle(this.dialogEl);
        const duration = parseFloat(style.transitionDuration || "0");

        const apply = (): void =>
        {
            this.dialogEl?.classList.remove(`${CLS}-entering`);
            this.dialogEl?.classList.add(`${CLS}-entered`);
        };

        if (duration > 0)
        {
            this.dialogEl.addEventListener(
                "transitionend", apply, { once: true }
            );
        }
        else
        {
            requestAnimationFrame(apply);
        }
    }

    public destroy(): void
    {
        if (this.destroyed) { return; }
        this.teardown();
        this.handlers.clear();
        this.destroyed = true;
    }

    private teardown(): void
    {
        this.keyTargetEl?.removeEventListener("keydown", this.boundOnKeydown as EventListener);
        this.keyTargetEl = null;

        if (this.overlayEl && this.overlayEl.parentNode)
        {
            this.overlayEl.parentNode.removeChild(this.overlayEl);
        }

        this.mounted = false;
        this.overlayEl = null;
        this.backdropEl = null;
        this.dialogEl = null;
        this.titleEl = null;
        this.bodyEl = null;
        this.formEl = null;
        this.footerActionsEl = null;
        this.submitBtnEl = null;
        this.stepsBarEl = null;
        this.panelContentEl = null;
        this.dividerEl = null;
        this.liveRegionEl = null;
        this.fieldMap.clear();
        this.sectionMap.clear();

        if (this.previousFocusEl)
        {
            try { this.previousFocusEl.focus(); } catch (_) { /* noop */ }
            this.previousFocusEl = null;
        }
    }

    // ====================================================================
    // DOM BUILDING — OVERLAY & DIALOG
    // ====================================================================

    private buildDOM(): void
    {
        this.overlayEl = createElement("div", [`${CLS}-overlay`]);
        if (this.opts.cssClass) { this.overlayEl.classList.add(this.opts.cssClass); }

        // Contained, the overlay fills its container and has no backdrop (ADR-246).
        if (this.opts.contained)
        {
            this.overlayEl.classList.add(`${CLS}-contained`);
        }
        else
        {
            this.backdropEl = createElement("div", [`${CLS}-backdrop`]);
            this.backdropEl.addEventListener("click", (e) => this.onBackdropClick(e));
            this.overlayEl.appendChild(this.backdropEl);
        }

        this.dialogEl = this.buildDialog();
        this.overlayEl.appendChild(this.dialogEl);

        this.liveRegionEl = createElement("div", ["visually-hidden"]);
        setAttr(this.liveRegionEl, "aria-live", "polite");
        setAttr(this.liveRegionEl, "aria-atomic", "true");
        this.overlayEl.appendChild(this.liveRegionEl);
    }

    private buildDialog(): HTMLElement
    {
        const size = this.opts.size || DEFAULT_SIZE;
        const dialog = createElement("div", [`${CLS}-dialog`, `${CLS}-dialog-${size}`]);
        setAttr(dialog, "role", "dialog");
        // A contained dialog blocks nothing outside its box, so it is not modal.
        setAttr(dialog, "aria-modal", this.opts.contained ? "false" : "true");
        setAttr(dialog, "aria-labelledby", `${this.id}-title`);
        dialog.style.maxWidth = SIZE_MAP[size] || SIZE_MAP[DEFAULT_SIZE];

        dialog.appendChild(this.buildHeader());

        if (this.opts.description)
        {
            const desc = createElement("div", [`${CLS}-description`], this.opts.description);
            dialog.appendChild(desc);
        }

        if (this.isWizard)
        {
            this.stepsBarEl = this.buildStepIndicator();
            dialog.appendChild(this.stepsBarEl);
        }

        this.bodyEl = this.buildBody();
        dialog.appendChild(this.bodyEl);

        if (this.opts.showFooter !== false)
        {
            dialog.appendChild(this.buildFooter());
        }

        return dialog;
    }

    // ====================================================================
    // DOM BUILDING — HEADER
    // ====================================================================

    private buildHeader(): HTMLElement
    {
        const header = createElement("div", [`${CLS}-header`]);

        this.titleEl = createElement("h2", [`${CLS}-title`], this.opts.title);
        setAttr(this.titleEl, "id", `${this.id}-title`);
        header.appendChild(this.titleEl);

        const closeBtn = createElement("button", [`${CLS}-close`]);
        setAttr(closeBtn, "type", "button");
        setAttr(closeBtn, "aria-label", "Close");
        const closeIcon = createElement("i", []);
        addIconClasses(closeIcon, "bi bi-x-lg");
        closeBtn.appendChild(closeIcon);
        closeBtn.addEventListener("click", () => this.close());
        header.appendChild(closeBtn);

        return header;
    }

    // ====================================================================
    // DOM BUILDING — STEP INDICATOR (WIZARD)
    // ====================================================================

    private buildStepIndicator(): HTMLElement
    {
        const bar = createElement("div", [`${CLS}-steps`]);
        // Canvas anchors name this region rather than counting it (ADR-162).
        bar.setAttribute("data-dui-region", "formdialog:steps");
        setAttr(bar, "role", "navigation");
        setAttr(bar, "aria-label", "Form steps");
        this.renderStepIndicator(bar);
        return bar;
    }

    private renderStepIndicator(bar: HTMLElement): void
    {
        while (bar.firstChild) { bar.removeChild(bar.firstChild); }

        const steps = this.opts.steps!;
        for (let i = 0; i < steps.length; i++)
        {
            if (i > 0)
            {
                const connector = createElement("div", [`${CLS}-step-connector`]);
                if (i <= this.currentStepIndex)
                {
                    connector.classList.add(`${CLS}-step-connector-done`);
                }
                bar.appendChild(connector);
            }

            const step = steps[i];
            const stepEl = createElement("button", [`${CLS}-step`]);
            setAttr(stepEl, "type", "button");

            if (i < this.currentStepIndex)
            {
                stepEl.classList.add(`${CLS}-step-complete`);
                stepEl.addEventListener("click", () => this.goToStep(i));
            }
            else if (i === this.currentStepIndex)
            {
                stepEl.classList.add(`${CLS}-step-active`);
                setAttr(stepEl, "aria-current", "step");
            }
            else
            {
                stepEl.classList.add(`${CLS}-step-pending`);
                stepEl.setAttribute("disabled", "");
            }

            const num = createElement("span", [`${CLS}-step-number`]);
            if (i < this.currentStepIndex)
            {
                const check = createElement("i", []);
                addIconClasses(check, "bi bi-check-lg");
                num.appendChild(check);
            }
            else
            {
                num.textContent = String(i + 1);
            }
            stepEl.appendChild(num);

            const label = createElement("span", [`${CLS}-step-label`], step.label);
            stepEl.appendChild(label);

            bar.appendChild(stepEl);
        }
    }

    // ====================================================================
    // DOM BUILDING — BODY
    // ====================================================================

    private buildBody(): HTMLElement
    {
        const body = createElement("div", [`${CLS}-body`]);
        const hasPanel = !!this.opts.panel;

        if (hasPanel)
        {
            body.classList.add(`${CLS}-body-split`);
        }

        this.formEl = createElement("div", [`${CLS}-form`]);
        this.formEl.setAttribute("data-dui-region", "formdialog:form");
        this.renderFormContent();
        body.appendChild(this.formEl);

        if (hasPanel)
        {
            this.dividerEl = this.buildDivider();
            body.appendChild(this.dividerEl);

            const panel = this.buildPanel();
            body.appendChild(panel);
        }

        return body;
    }

    private renderFormContent(): void
    {
        if (!this.formEl) { return; }
        while (this.formEl.firstChild) { this.formEl.removeChild(this.formEl.firstChild); }

        if (this.isWizard)
        {
            this.renderWizardPage();
        }
        else
        {
            this.renderSinglePageFields();
        }
    }

    // ====================================================================
    // DOM BUILDING — SINGLE-PAGE FIELDS
    // ====================================================================

    private renderSinglePageFields(): void
    {
        const fields = this.opts.fields || [];
        const sections = this.opts.sections || [];

        if (sections.length > 0)
        {
            this.renderFieldsWithSections(fields, sections);
        }
        else
        {
            this.renderFieldRows(fields, this.formEl!);
        }

        if (this.opts.customContent)
        {
            const slot = createElement("div", [`${CLS}-custom`]);
            slot.appendChild(this.opts.customContent);
            this.formEl!.appendChild(slot);
        }
    }

    private renderFieldsWithSections(
        fields: FormFieldDef[], sections: FormSection[]): void
    {
        const sectionIds = new Set(sections.map(s => s.id));
        const unsectioned = fields.filter(f => !f.section || !sectionIds.has(f.section));

        // Render unsectioned fields first
        if (unsectioned.length > 0)
        {
            this.renderFieldRows(unsectioned, this.formEl!);
        }

        // Render each section
        for (const sec of sections)
        {
            const secFields = fields.filter(f => f.section === sec.id);
            if (secFields.length === 0) { continue; }

            const secEl = this.buildSection(sec, secFields);
            this.formEl!.appendChild(secEl);
        }
    }

    private buildSection(sec: FormSection, fields: FormFieldDef[]): HTMLElement
    {
        const wrapper = createElement("div", [`${CLS}-section`]);
        setAttr(wrapper, "data-section-id", sec.id);

        const collapsed = sec.collapsed === true;
        const bodyId = `${this.id}-sec-${sec.id}`;

        // Toggle button
        const toggle = createElement("button", [`${CLS}-section-toggle`]);
        setAttr(toggle, "type", "button");
        setAttr(toggle, "aria-expanded", String(!collapsed));
        setAttr(toggle, "aria-controls", bodyId);

        const chevron = createElement("i", [`${CLS}-section-chevron`]);
        addIconClasses(chevron, collapsed ? "bi bi-chevron-right" : "bi bi-chevron-down");
        toggle.appendChild(chevron);

        if (sec.icon)
        {
            const icon = createElement("i", [`${CLS}-section-icon`]);
            addIconClasses(icon, sec.icon);
            toggle.appendChild(icon);
        }

        toggle.appendChild(document.createTextNode(sec.label));
        wrapper.appendChild(toggle);

        // Section body
        const body = createElement("div", [`${CLS}-section-body`]);
        setAttr(body, "id", bodyId);
        if (collapsed) { body.style.display = "none"; }

        this.renderFieldRows(fields, body);
        wrapper.appendChild(body);

        // Store refs
        this.sectionMap.set(sec.id, { toggle, body });

        // Toggle handler
        toggle.addEventListener("click", () => this.toggleSection(sec.id));

        return wrapper;
    }

    // ====================================================================
    // DOM BUILDING — FIELD ROWS (MULTI-COLUMN LAYOUT)
    // ====================================================================

    private renderFieldRows(fields: FormFieldDef[], container: HTMLElement): void
    {
        let i = 0;
        while (i < fields.length)
        {
            const field = fields[i];
            const w = field.width || "full";

            if (w === "full" || field.type === "hidden")
            {
                container.appendChild(this.buildFieldGroup(field));
                i++;
                continue;
            }

            // Collect adjacent same-width fields for a row
            const rowFields: FormFieldDef[] = [field];
            const maxInRow = w === "half" ? 2 : 3;
            let j = i + 1;
            while (j < fields.length && rowFields.length < maxInRow)
            {
                const nw = fields[j].width || "full";
                if (nw !== w) { break; }
                rowFields.push(fields[j]);
                j++;
            }

            const row = createElement("div", [`${CLS}-row`, `${CLS}-row-${w}`]);
            for (const rf of rowFields)
            {
                row.appendChild(this.buildFieldGroup(rf));
            }
            container.appendChild(row);
            i = j;
        }
    }

    // ====================================================================
    // DOM BUILDING — INDIVIDUAL FIELD
    // ====================================================================

    private buildFieldGroup(field: FormFieldDef): HTMLElement
    {
        if (field.type === "hidden")
        {
            return this.buildHiddenField(field);
        }

        const group = createElement("div", [`${CLS}-group`]);
        setAttr(group, "data-field-name", field.name);

        // Label
        const label = this.buildLabel(field);
        group.appendChild(label);

        // Input element
        const input = this.buildInput(field);
        this.fieldMap.set(field.name, input);
        this.applyCachedValue(field.name, input);

        const labelId = `${this.id}-label-${field.name}`;

        if (field.type === "checkbox" || field.type === "toggle")
        {
            const wrap = createElement("div", [`${CLS}-check-wrap`]);
            wrap.appendChild(input);
            const labelText = createElement("span", [`${CLS}-check-label`], field.label);
            setAttr(labelText, "id", labelId);
            setAttr(input, "aria-labelledby", labelId);
            wrap.appendChild(labelText);
            // Replace the block label with inline
            group.removeChild(label);
            group.appendChild(wrap);
        }
        else
        {
            setAttr(label, "id", labelId);
            this.nameControl(field, input, label, labelId);
            group.appendChild(input);
        }

        // Help text
        if (field.helpText)
        {
            const help = createElement("span", [`${CLS}-help`], field.helpText);
            const helpId = `${this.id}-help-${field.name}`;
            setAttr(help, "id", helpId);
            group.appendChild(help);
            setAttr(input, "aria-describedby", helpId);
        }

        // Error placeholder
        const error = createElement("span", [`${CLS}-error`]);
        const errorId = `${this.id}-err-${field.name}`;
        setAttr(error, "id", errorId);
        setAttr(error, "role", "alert");
        error.style.display = "none";
        group.appendChild(error);

        return group;
    }

    /**
     * Gives a field's control its label's name, so assistive technology and
     * getByLabel find it. Before this the label was tied to nothing. A native
     * control is the label's `for`; a radio group, the rich text surface and a
     * custom field's wrapper are labelled by the label's id.
     */
    private nameControl(field: FormFieldDef, input: HTMLElement, label: HTMLElement, labelId: string): void
    {
        if (input instanceof HTMLInputElement || input instanceof HTMLSelectElement
            || input instanceof HTMLTextAreaElement)
        {
            const controlId = `${this.id}-field-${field.name}`;
            setAttr(input, "id", controlId);
            setAttr(label, "for", controlId);
            return;
        }

        if (field.type === "radio")
        {
            setAttr(input, "role", "radiogroup");
        }
        else if (field.type === "custom")
        {
            setAttr(input, "role", "group");
        }

        const target = field.type === "richtext" ? input.querySelector<HTMLElement>("[role='textbox']") : input;
        target?.setAttribute("aria-labelledby", labelId);
    }

    private buildLabel(field: FormFieldDef): HTMLElement
    {
        const label = createElement("label", [`${CLS}-label`]);
        label.textContent = field.label;
        if (field.required)
        {
            const star = createElement("span", [`${CLS}-required`], " *");
            label.appendChild(star);
        }
        return label;
    }

    private buildInput(field: FormFieldDef): HTMLElement
    {
        switch (field.type)
        {
            case "select":   return this.buildSelect(field);
            case "radio":    return this.buildRadioGroup(field);
            case "textarea": return this.buildTextarea(field);
            case "checkbox": return this.buildCheckbox(field);
            case "toggle":   return this.buildToggle(field);
            case "custom":   return this.buildCustomField(field);
            case "readonly": return this.buildReadonlyInput(field);
            case "date":
            case "datetime":
            case "time":     return this.buildDateLikeInput(field);
            case "color":    return this.buildColorInput(field);
            case "code":     return this.buildCodeInput(field);
            case "richtext": return this.buildRichTextInput(field);
            default:         return this.buildTextInput(field);
        }
    }

    private buildTextInput(field: FormFieldDef): HTMLElement
    {
        const input = document.createElement("input");
        input.classList.add(`${CLS}-input`);
        input.type = htmlInputTypeFor(field.type);
        input.name = field.name;
        if (field.value) { input.value = field.value; }
        if (field.placeholder) { input.placeholder = field.placeholder; }
        if (field.disabled) { input.disabled = true; }
        if (field.required) { setAttr(input, "aria-required", "true"); }
        if (field.autocomplete) { input.setAttribute("autocomplete", field.autocomplete); }

        input.addEventListener("input", () => this.onFieldInput(field.name));
        return input;
    }

    private buildDateLikeInput(field: FormFieldDef): HTMLElement
    {
        const input = document.createElement("input");
        input.classList.add(`${CLS}-input`);
        input.type = field.type === "datetime" ? "datetime-local"
            : field.type === "time" ? "time" : "date";
        input.name = field.name;
        if (field.value) { input.value = field.value; }
        if (field.disabled) { input.disabled = true; }
        if (field.required) { setAttr(input, "aria-required", "true"); }

        input.addEventListener("input", () => this.onFieldInput(field.name));
        return input;
    }

    private buildColorInput(field: FormFieldDef): HTMLElement
    {
        const input = document.createElement("input");
        input.classList.add(`${CLS}-input`, `${CLS}-color`);
        input.type = "color";
        input.name = field.name;
        if (field.value) { input.value = field.value; }
        if (field.disabled) { input.disabled = true; }
        input.addEventListener("input", () => this.onFieldInput(field.name));
        input.addEventListener("change", () => this.onFieldInput(field.name));
        return input;
    }

    private buildCodeInput(field: FormFieldDef): HTMLElement
    {
        const ta = document.createElement("textarea");
        ta.classList.add(`${CLS}-textarea`, `${CLS}-code`);
        // Canvas anchors name this region rather than counting it (ADR-162).
        ta.setAttribute("data-dui-region", "formdialog:code");
        ta.name = field.name;
        ta.rows = field.rows ?? 6;
        ta.spellcheck = false;
        if (field.value) { ta.value = field.value; }
        if (field.placeholder) { ta.placeholder = field.placeholder; }
        if (field.disabled) { ta.disabled = true; }
        ta.addEventListener("input", () => this.onFieldInput(field.name));
        return ta;
    }

    private buildRichTextInput(field: FormFieldDef): HTMLElement
    {
        // Contenteditable surface paired with a hidden mirror input —
        // the mirror is what get/setValue read/write through.
        const wrap = createElement("div", [`${CLS}-richtext-wrap`]);
        const editor = buildRichTextEditor(field);
        const mirror = buildRichTextMirror(field);
        editor.addEventListener("input", () =>
        {
            logTrace("input handler");
            mirror.value = editor.innerHTML;
            this.onFieldInput(field.name);
        });
        wrap.appendChild(editor);
        wrap.appendChild(mirror);
        (wrap as unknown as { __formdialogRichTextMirror: HTMLInputElement })
            .__formdialogRichTextMirror = mirror;
        return wrap;
    }

    private buildRadioGroup(field: FormFieldDef): HTMLElement
    {
        const group = createElement("div", [`${CLS}-radio-group`]);
        for (const opt of (field.options ?? []))
        {
            const wrap = createElement("label", [`${CLS}-radio-wrap`]);
            const r = document.createElement("input");
            r.classList.add(`${CLS}-radio`);
            r.type = "radio";
            r.name = field.name;
            r.value = opt.value;
            if (opt.value === field.value) { r.checked = true; }
            if (field.disabled) { r.disabled = true; }
            r.addEventListener("change", () => this.onFieldInput(field.name));
            wrap.appendChild(r);
            wrap.appendChild(createElement("span", [`${CLS}-radio-label`], opt.label));
            group.appendChild(wrap);
        }
        // For the value-extraction path (which reads via fieldMap.get(name)),
        // we want a single input it can introspect. Store the group element
        // itself; getValue/setValue paths will detect this and walk children.
        return group;
    }

    private buildReadonlyInput(field: FormFieldDef): HTMLElement
    {
        const input = document.createElement("input");
        input.classList.add(`${CLS}-input`, `${CLS}-input-readonly`);
        input.type = "text";
        input.name = field.name;
        input.readOnly = true;
        if (field.value) { input.value = field.value; }

        return input;
    }

    private buildSelect(field: FormFieldDef): HTMLElement
    {
        const sel = document.createElement("select");
        sel.classList.add(`${CLS}-select`);
        sel.name = field.name;
        if (field.disabled) { sel.disabled = true; }
        if (field.required) { setAttr(sel, "aria-required", "true"); }

        for (const opt of (field.options || []))
        {
            const o = document.createElement("option");
            o.value = opt.value;
            o.textContent = opt.label;
            if (field.value === opt.value) { o.selected = true; }
            sel.appendChild(o);
        }

        sel.addEventListener("change", () => this.onFieldInput(field.name));
        return sel;
    }

    private buildTextarea(field: FormFieldDef): HTMLElement
    {
        const ta = document.createElement("textarea");
        ta.classList.add(`${CLS}-textarea`);
        ta.name = field.name;
        ta.rows = field.rows ?? DEFAULT_TEXTAREA_ROWS;
        if (field.value) { ta.value = field.value; }
        if (field.placeholder) { ta.placeholder = field.placeholder; }
        if (field.disabled) { ta.disabled = true; }
        if (field.required) { setAttr(ta, "aria-required", "true"); }

        ta.addEventListener("input", () => this.onFieldInput(field.name));
        return ta;
    }

    private buildCheckbox(field: FormFieldDef): HTMLElement
    {
        const cb = document.createElement("input");
        cb.classList.add(`${CLS}-checkbox`, "form-check-input");
        cb.type = "checkbox";
        cb.name = field.name;
        cb.checked = field.checked === true;
        if (field.disabled) { cb.disabled = true; }

        cb.addEventListener("change", () => this.onFieldInput(field.name));
        return cb;
    }

    private buildToggle(field: FormFieldDef): HTMLElement
    {
        const cb = document.createElement("input");
        cb.classList.add(`${CLS}-toggle`, "form-check-input");
        cb.type = "checkbox";
        cb.name = field.name;
        cb.checked = field.checked === true;
        if (field.disabled) { cb.disabled = true; }
        setAttr(cb, "role", "switch");

        cb.addEventListener("change", () => this.onFieldInput(field.name));
        return cb;
    }

    private buildCustomField(field: FormFieldDef): HTMLElement
    {
        const wrap = createElement("div", [`${CLS}-custom-field`]);
        if (field.customElement)
        {
            wrap.appendChild(field.customElement);
        }
        return wrap;
    }

    private buildHiddenField(field: FormFieldDef): HTMLElement
    {
        const input = document.createElement("input");
        input.type = "hidden";
        input.name = field.name;
        if (field.value) { input.value = field.value; }
        this.fieldMap.set(field.name, input);
        this.applyCachedValue(field.name, input);
        return input;
    }

    private applyCachedValue(name: string, el: HTMLElement): void
    {
        if (!this.valueCache.has(name)) { return; }
        this.writeFieldElementValue(el, this.valueCache.get(name) ?? "");
    }

    // ====================================================================
    // DOM BUILDING — WIZARD PAGE
    // ====================================================================

    private renderWizardPage(): void
    {
        if (!this.formEl || !this.opts.steps) { return; }

        const step = this.opts.steps[this.currentStepIndex];
        if (!step) { return; }

        // Step description
        if (step.description)
        {
            const desc = createElement("div", [`${CLS}-step-description`], step.description);
            this.formEl.appendChild(desc);
        }

        // Fields with optional sections
        if (step.sections && step.sections.length > 0)
        {
            this.renderFieldsWithSections(step.fields, step.sections);
        }
        else
        {
            this.renderFieldRows(step.fields, this.formEl);
        }
    }

    // ====================================================================
    // DOM BUILDING — PANEL (RESIZABLE)
    // ====================================================================

    private buildPanel(): HTMLElement
    {
        const panel = createElement("div", [`${CLS}-panel`]);
        panel.setAttribute("data-dui-region", "formdialog:panel");
        panel.style.width = `${this.panelWidth}px`;

        if (this.opts.panel!.title)
        {
            const header = createElement("div", [`${CLS}-panel-header`],
                this.opts.panel!.title);
            panel.appendChild(header);
        }

        this.panelContentEl = createElement("div", [`${CLS}-panel-content`]);
        this.renderPanelContent();
        panel.appendChild(this.panelContentEl);

        return panel;
    }

    private renderPanelContent(): void
    {
        if (!this.panelContentEl || !this.opts.panel) { return; }
        while (this.panelContentEl.firstChild)
        {
            this.panelContentEl.removeChild(this.panelContentEl.firstChild);
        }

        const content = this.opts.panel.content;
        if (typeof content === "function")
        {
            const el = content(this.getValues());
            this.panelContentEl.appendChild(el);
        }
        else
        {
            this.panelContentEl.appendChild(content);
        }
    }

    private buildDivider(): HTMLElement
    {
        const div = createElement("div", [`${CLS}-divider`]);
        setAttr(div, "role", "separator");
        setAttr(div, "aria-label", "Resize panel");

        div.addEventListener("pointerdown", (e) => this.onDividerDown(e));
        div.addEventListener("pointermove", (e) => this.onDividerMove(e));
        div.addEventListener("pointerup", (e) => this.onDividerUp(e));
        div.addEventListener("pointercancel", (e) => this.onDividerCancel(e));

        return div;
    }

    private onDividerDown(e: PointerEvent): void
    {
        e.preventDefault();
        this.dividerEl!.setPointerCapture(e.pointerId);
        this.dividerEl!.classList.add(`${CLS}-divider-active`);
        this.dragStartX = e.clientX;
        this.dragStartWidth = this.panelWidth;
    }

    private onDividerMove(e: PointerEvent): void
    {
        logTrace("pointermove handler:", { x: e.clientX, y: e.clientY });
        if (!this.dividerEl!.hasPointerCapture(e.pointerId)) { return; }

        const panel = this.opts.panel!;
        const minW = panel.minWidth ?? DEFAULT_PANEL_MIN;
        const maxW = panel.maxWidth ?? DEFAULT_PANEL_MAX;
        const delta = this.dragStartX - e.clientX;
        this.panelWidth = clamp(this.dragStartWidth + delta, minW, maxW);

        const panelEl = this.bodyEl?.querySelector(`.${CLS}-panel`) as HTMLElement;
        if (panelEl) { panelEl.style.width = `${this.panelWidth}px`; }
    }

    private onDividerUp(e: PointerEvent): void
    {
        this.dividerEl!.releasePointerCapture(e.pointerId);
        this.dividerEl!.classList.remove(`${CLS}-divider-active`);
    }

    /**
     * The browser canceled the drag, when it took the gesture for a scroll or a
     * call arrived: the panel goes back to its width from before the drag
     * (TOUCH_EXPERIENCE.md section 9, item 5).
     */
    private onDividerCancel(e: PointerEvent): void
    {
        if (!this.dividerEl!.hasPointerCapture(e.pointerId)) { return; }
        this.panelWidth = this.dragStartWidth;
        const panelEl = this.bodyEl?.querySelector(`.${CLS}-panel`) as HTMLElement;
        if (panelEl) { panelEl.style.width = `${this.panelWidth}px`; }
        this.onDividerUp(e);
        logDebug("Divider drag canceled; the panel's width is back");
    }

    // ====================================================================
    // DOM BUILDING — FOOTER
    // ====================================================================

    private buildFooter(): HTMLElement
    {
        const footer = createElement("div", [`${CLS}-footer`]);

        const left = createElement("div", [`${CLS}-footer-left`]);
        if (this.isWizard)
        {
            left.textContent = this.getStepInfoText();
        }
        footer.appendChild(left);

        this.footerActionsEl = createElement("div", [`${CLS}-actions`]);
        this.renderFooterButtons();
        footer.appendChild(this.footerActionsEl);

        return footer;
    }

    private renderFooterButtons(): void
    {
        if (!this.footerActionsEl) { return; }
        while (this.footerActionsEl.firstChild)
        {
            this.footerActionsEl.removeChild(this.footerActionsEl.firstChild);
        }

        if (this.isWizard)
        {
            this.renderWizardButtons();
        }
        else
        {
            this.renderSinglePageButtons();
        }
    }

    private renderSinglePageButtons(): void
    {
        const cancelBtn = createElement("button", [
            `${CLS}-btn-cancel`, "btn", "btn-secondary"
        ], this.opts.cancelLabel || DEFAULT_CANCEL_LABEL);
        setAttr(cancelBtn, "type", "button");
        cancelBtn.addEventListener("click", () => this.close());
        this.footerActionsEl!.appendChild(cancelBtn);

        this.submitBtnEl = this.buildSubmitButton(
            this.opts.submitLabel || DEFAULT_SUBMIT_LABEL);
        this.footerActionsEl!.appendChild(this.submitBtnEl);
    }

    private renderWizardButtons(): void
    {
        const steps = this.opts.steps!;
        const isFirst = this.currentStepIndex === 0;
        const isLast = this.currentStepIndex === steps.length - 1;

        // Cancel on first step only
        if (isFirst)
        {
            const cancelBtn = createElement("button", [
                `${CLS}-btn-cancel`, "btn", "btn-secondary"
            ], this.opts.cancelLabel || DEFAULT_CANCEL_LABEL);
            setAttr(cancelBtn, "type", "button");
            cancelBtn.addEventListener("click", () => this.close());
            this.footerActionsEl!.appendChild(cancelBtn);
        }
        else
        {
            const backBtn = createElement("button", [
                `${CLS}-btn-back`, "btn", "btn-secondary"
            ], this.opts.backLabel || DEFAULT_BACK_LABEL);
            setAttr(backBtn, "type", "button");
            backBtn.addEventListener("click", () => this.prevStep());
            this.footerActionsEl!.appendChild(backBtn);
        }

        if (isLast)
        {
            this.submitBtnEl = this.buildSubmitButton(
                this.opts.submitLabel || DEFAULT_SUBMIT_LABEL);
            this.footerActionsEl!.appendChild(this.submitBtnEl);
        }
        else
        {
            const nextBtn = createElement("button", [
                `${CLS}-btn-next`, "btn", "btn-primary"
            ], this.opts.nextLabel || DEFAULT_NEXT_LABEL);
            setAttr(nextBtn, "type", "button");
            nextBtn.addEventListener("click", () => this.nextStep());
            this.footerActionsEl!.appendChild(nextBtn);
        }
    }

    private buildSubmitButton(label: string): HTMLElement
    {
        const btn = createElement("button", [
            `${CLS}-btn-submit`, "btn", "btn-primary"
        ]);
        setAttr(btn, "type", "button");

        const spinner = createElement("span", [`${CLS}-spinner`]);
        spinner.style.display = "none";
        btn.appendChild(spinner);

        const text = createElement("span", [`${CLS}-btn-text`], label);
        btn.appendChild(text);

        btn.addEventListener("click", () => this.handleSubmit());
        return btn;
    }

    private getStepInfoText(): string
    {
        const total = this.opts.steps!.length;
        return `Step ${this.currentStepIndex + 1} of ${total}`;
    }

    // ====================================================================
    // VALIDATION
    // ====================================================================

    private validateFields(fields: FormFieldDef[]): boolean
    {
        this.clearFieldErrors();
        let firstInvalid: HTMLElement | null = null;

        for (const field of fields)
        {
            if (field.type === "hidden" || field.type === "custom") { continue; }

            const value = this.getValue(field.name);
            let error: string | null = null;

            if (field.required && !value.trim())
            {
                error = "This field is required";
            }
            else if (field.type === "email" && value.trim())
            {
                if (!value.includes("@") || !value.includes("."))
                {
                    error = "Please enter a valid email address";
                }
            }
            else if (field.type === "url" && value.trim())
            {
                try { new URL(value); }
                catch (_e) { error = "Please enter a valid URL"; }
            }

            if (!error && field.validate)
            {
                error = field.validate(value);
            }

            if (error)
            {
                this.setFieldError(field.name, error);
                if (!firstInvalid)
                {
                    firstInvalid = this.fieldMap.get(field.name) || null;
                }
            }
        }

        if (firstInvalid)
        {
            try { firstInvalid.focus(); } catch (_) { /* noop */ }
            return false;
        }

        return true;
    }

    private validateCurrentStep(): boolean
    {
        if (!this.isWizard || !this.opts.steps) { return true; }

        const step = this.opts.steps[this.currentStepIndex];
        if (!step) { return true; }

        // Validate individual fields
        if (!this.validateFields(step.fields)) { return false; }

        // Step-level cross-field validation
        if (step.validate)
        {
            const values = this.getValues();
            const error = step.validate(values);
            if (error)
            {
                this.announce(error);
                return false;
            }
        }

        return true;
    }

    // ====================================================================
    // SUBMIT HANDLING
    // ====================================================================

    private handleSubmit(): void
    {
        if (this.loading) { return; }

        // Validate all fields (single-page) or current step fields (wizard last step)
        const fields = this.isWizard
            ? this.opts.steps![this.currentStepIndex].fields
            : (this.opts.fields || []);

        if (!this.validateFields(fields)) { return; }

        // For wizard, also run step-level validation
        if (this.isWizard)
        {
            const step = this.opts.steps![this.currentStepIndex];
            if (step.validate)
            {
                const error = step.validate(this.getValues());
                if (error)
                {
                    this.announce(error);
                    return;
                }
            }
        }

        const values = this.getValues();
        let result: Promise<void> | void;

        try
        {
            result = this.opts.onSubmit?.(values);
        }
        catch (err)
        {
            this.handleSubmitError(err);
            return;
        }

        if (result && typeof (result as Promise<void>).then === "function")
        {
            this.setLoading(true);
            (result as Promise<void>)
                .then(() =>
                {
                    this.setLoading(false);
                    this.emit("submit", { values });
                    if (this.opts.autoClose !== false)
                    {
                        this.teardown();
                    }
                })
                .catch((err) =>
                {
                    this.setLoading(false);
                    this.handleSubmitError(err);
                });
        }
        else
        {
            this.emit("submit", { values });

            if (this.opts.autoClose !== false)
            {
                this.teardown();
            }
        }
    }

    private handleSubmitError(err: unknown): void
    {
        const msg = err instanceof Error ? err.message : String(err);
        const win = window;
        if (typeof win.showErrorToast === "function")
        {
            (win.showErrorToast as (m: string) => void)(msg);
        }
        else
        {
            logError("Submit error:", msg);
        }
    }

    // ====================================================================
    // FIELD ACCESS
    // ====================================================================

    public getValue(name: string): string
    {
        const el = this.fieldMap.get(name);
        if (!el) { return this.valueCache.get(name) ?? ""; }

        if (el instanceof HTMLInputElement)
        {
            if (el.type === "checkbox") { return el.checked ? "true" : "false"; }
            return el.value;
        }
        if (el instanceof HTMLSelectElement) { return el.value; }
        if (el instanceof HTMLTextAreaElement) { return el.value; }

        // Radio group — find the checked radio.
        if (el.classList.contains(`${CLS}-radio-group`))
        {
            const r = el.querySelector<HTMLInputElement>(
                `input[type="radio"][name="${name}"]:checked`);
            return r ? r.value : "";
        }
        // Rich-text wrap — read from the hidden mirror.
        const rt = (el as unknown as { __formdialogRichTextMirror?: HTMLInputElement })
            .__formdialogRichTextMirror;
        if (rt) { return rt.value; }

        return "";
    }

    public setValue(name: string, value: string): void
    {
        this.valueCache.set(name, value);
        const el = this.fieldMap.get(name);
        if (!el) { return; }
        this.writeFieldElementValue(el, value);
        this.onFieldInput(name);
    }

    private writeFieldElementValue(el: HTMLElement, value: string): void
    {
        if (el instanceof HTMLInputElement)
        {
            if (el.type === "checkbox") { el.checked = value === "true"; return; }
            el.value = value;
            return;
        }
        if (el instanceof HTMLSelectElement) { el.value = value; return; }
        if (el instanceof HTMLTextAreaElement) { el.value = value; return; }
        if (el.classList.contains(`${CLS}-radio-group`))
        {
            const radios = el.querySelectorAll<HTMLInputElement>('input[type="radio"]');
            radios.forEach((r) => { r.checked = (r.value === value); });
            return;
        }
        this.writeRichTextValue(el, value);
    }

    private writeRichTextValue(el: HTMLElement, value: string): void
    {
        const wrap = el as unknown as { __formdialogRichTextMirror?: HTMLInputElement };
        if (!wrap.__formdialogRichTextMirror) { return; }
        wrap.__formdialogRichTextMirror.value = value;
        const editor = el.querySelector<HTMLElement>(`.${CLS}-richtext`);
        if (editor) { editor.innerHTML = value; }
    }

    public getValues(): Record<string, string>
    {
        const values: Record<string, string> = {};
        // Cached fields from inactive steps first, then overlay anything live.
        for (const [name, cached] of this.valueCache)
        {
            values[name] = cached;
        }
        for (const [name] of this.fieldMap)
        {
            values[name] = this.getValue(name);
        }
        return values;
    }

    public setFieldError(name: string, message: string): void
    {
        const group = this.overlayEl?.querySelector(
            `[data-field-name="${name}"]`) as HTMLElement;
        if (!group) { return; }

        const errorEl = group.querySelector(`.${CLS}-error`) as HTMLElement;
        const inputEl = this.fieldMap.get(name);

        if (message)
        {
            if (errorEl)
            {
                errorEl.textContent = message;
                errorEl.style.display = "";
            }
            if (inputEl)
            {
                setAttr(inputEl, "aria-invalid", "true");
                const errorId = errorEl?.id;
                if (errorId)
                {
                    const existing = inputEl.getAttribute("aria-describedby") || "";
                    if (!existing.includes(errorId))
                    {
                        setAttr(inputEl, "aria-describedby",
                            (existing + " " + errorId).trim());
                    }
                }
            }
            group.classList.add(`${CLS}-group-invalid`);
        }
        else
        {
            if (errorEl)
            {
                errorEl.textContent = "";
                errorEl.style.display = "none";
            }
            if (inputEl) { inputEl.removeAttribute("aria-invalid"); }
            group.classList.remove(`${CLS}-group-invalid`);
        }
    }

    public clearFieldErrors(): void
    {
        const groups = this.overlayEl?.querySelectorAll(`.${CLS}-group-invalid`);
        if (!groups) { return; }

        for (const g of Array.from(groups))
        {
            const name = (g as HTMLElement).getAttribute("data-field-name") || "";
            this.setFieldError(name, "");
        }
    }

    // ====================================================================
    // LOADING STATE
    // ====================================================================

    public setLoading(loading: boolean): void
    {
        this.loading = loading;

        // Toggle spinner
        const spinner = this.submitBtnEl?.querySelector(`.${CLS}-spinner`) as HTMLElement;
        const text = this.submitBtnEl?.querySelector(`.${CLS}-btn-text`) as HTMLElement;
        if (spinner) { spinner.style.display = loading ? "" : "none"; }
        if (text) { text.style.opacity = loading ? "0.5" : "1"; }

        // Disable/enable submit
        if (this.submitBtnEl)
        {
            if (loading) { this.submitBtnEl.setAttribute("disabled", ""); }
            else { this.submitBtnEl.removeAttribute("disabled"); }
        }

        // Disable/enable all fields
        for (const [, el] of this.fieldMap)
        {
            if (el instanceof HTMLInputElement ||
                el instanceof HTMLSelectElement ||
                el instanceof HTMLTextAreaElement)
            {
                (el as HTMLInputElement).disabled = loading;
            }
        }
    }

    // ====================================================================
    // DIRTY TRACKING
    // ====================================================================

    public isDirty(): boolean
    {
        const current = this.getValues();
        for (const key of Object.keys(this.initialValues))
        {
            if (current[key] !== this.initialValues[key]) { return true; }
        }
        return false;
    }

    /**
     * Returns the confirm round trip so a caller can await or handle it.
     * It used to return void and float the promise, which made a rejected
     * confirm an unhandled rejection with nowhere to go.
     */
    private promptDirtyClose(): Promise<void>
    {
        const win = window;

        // FALLBACK-3. This used to call doClose() when the global was
        // absent, so a dirty form closed with no prompt at all and the
        // user's edits went with it. Nothing in this repository defines
        // showConfirmDialog except the confirmdialog bundle, so any page
        // that loaded formdialog.js without it discarded work silently.
        if (typeof win.showConfirmDialog !== "function")
        {
            logError(
                "Cannot prompt before discarding unsaved changes, because "
                + "showConfirmDialog is not defined.");

            throw new Error(
                "FormDialog needs showConfirmDialog before it can discard "
                + "unsaved changes. Load the confirmdialog bundle before "
                + "formdialog.js.");
        }

        // Kept as a local rather than called as `win.showConfirmDialog(...)`
        // so the call stays unbound, which is how it has always been
        // emitted. Removing the local would silently change `this` from
        // undefined to window.
        const showConfirm = win.showConfirmDialog;

        return showConfirm({
            title: "Unsaved Changes",
            message: "You have unsaved changes. Discard them?",
            confirmLabel: "Discard",
            variant: "warning"
        }).then((confirmed: boolean) =>
        {
            if (confirmed) { this.doClose(); }
        }).catch((err: unknown) =>
        {
            // The old `.catch(() => {})` left the user with no answer: they
            // clicked close and nothing happened, with nothing logged. The
            // form stays open, which is the safe side, and the rejection
            // reaches the caller rather than being absorbed here.
            logError("The confirm dialog failed, so the form stays open:",
                err);
            throw err;
        });
    }

    // ====================================================================
    // WIZARD NAVIGATION
    // ====================================================================

    public goToStep(index: number): void
    {
        if (!this.isWizard || !this.opts.steps) { return; }
        if (index < 0 || index >= this.opts.steps.length) { return; }
        if (index === this.currentStepIndex) { return; }
        if (this.transitioning) { return; }

        // Can only jump back to completed steps or forward by one
        if (index > this.currentStepIndex)
        {
            if (!this.validateCurrentStep()) { return; }
        }

        const direction = index > this.currentStepIndex ? "forward" : "backward";
        this.transitionToStep(index, direction);
    }

    public nextStep(): void
    {
        if (!this.isWizard || !this.opts.steps) { return; }
        if (this.currentStepIndex >= this.opts.steps.length - 1) { return; }

        if (!this.validateCurrentStep()) { return; }
        this.transitionToStep(this.currentStepIndex + 1, "forward");
    }

    public prevStep(): void
    {
        if (!this.isWizard || !this.opts.steps) { return; }
        if (this.currentStepIndex <= 0) { return; }

        this.transitionToStep(this.currentStepIndex - 1, "backward");
    }

    public getCurrentStep(): number
    {
        return this.currentStepIndex;
    }

    private transitionToStep(index: number, direction: "forward" | "backward"): void
    {
        const transition = prefersReducedMotion()
            ? "none"
            : (this.opts.stepTransition || "slide");

        if (transition === "none" || !this.formEl)
        {
            this.switchStepImmediate(index);
            return;
        }

        this.switchStepAnimated(index, direction, transition);
    }

    private switchStepImmediate(index: number): void
    {
        this.snapshotLiveValuesToCache();
        this.currentStepIndex = index;
        this.fieldMap.clear();
        this.sectionMap.clear();
        this.renderFormContent();
        this.updateWizardUI();
        this.focusFirstField();
    }

    private snapshotLiveValuesToCache(): void
    {
        for (const [name] of this.fieldMap)
        {
            this.valueCache.set(name, this.getValue(name));
        }
    }

    private switchStepAnimated(
        index: number, direction: "forward" | "backward", type: string): void
    {
        this.transitioning = true;
        const exitClass = type === "slide"
            ? (direction === "forward"
                ? `${CLS}-page-exit-left` : `${CLS}-page-exit-right`)
            : `${CLS}-page-exit-fade`;

        const enterClass = type === "slide"
            ? (direction === "forward"
                ? `${CLS}-page-enter-right` : `${CLS}-page-enter-left`)
            : `${CLS}-page-enter-fade`;

        // Snapshot before the animation begins so even a destroy mid-flight
        // (e.g. user closes the dialog before TRANSITION_DURATION elapses)
        // doesn't lose values that were on screen a moment ago.
        this.snapshotLiveValuesToCache();

        // Exit current page
        this.formEl!.classList.add(exitClass);

        setTimeout(() =>
        {
            this.currentStepIndex = index;
            this.fieldMap.clear();
            this.sectionMap.clear();
            this.renderFormContent();
            this.formEl!.classList.remove(exitClass);
            this.formEl!.classList.add(enterClass);

            setTimeout(() =>
            {
                this.formEl!.classList.remove(enterClass);
                this.transitioning = false;
                this.focusFirstField();
            }, TRANSITION_DURATION);

            this.updateWizardUI();
        }, TRANSITION_DURATION);
    }

    private updateWizardUI(): void
    {
        // Update step indicator
        if (this.stepsBarEl)
        {
            this.renderStepIndicator(this.stepsBarEl);
        }

        // Update footer (only when visible)
        if (this.opts.showFooter !== false)
        {
            this.renderFooterButtons();

            const footerLeft = this.overlayEl?.querySelector(
                `.${CLS}-footer-left`) as HTMLElement;
            if (footerLeft) { footerLeft.textContent = this.getStepInfoText(); }
        }

        // Callback
        if (this.opts.steps)
        {
            const step = this.opts.steps[this.currentStepIndex];
            safeCallback(this.opts.onStepChange, this.currentStepIndex, step.id);
        }
    }

    // ====================================================================
    // SECTIONS
    // ====================================================================

    public toggleSection(sectionId: string): void
    {
        const ref = this.sectionMap.get(sectionId);
        if (!ref) { return; }

        const isExpanded = ref.toggle.getAttribute("aria-expanded") === "true";
        this.setSectionCollapsed(sectionId, isExpanded);
    }

    public setSectionCollapsed(sectionId: string, collapsed: boolean): void
    {
        const ref = this.sectionMap.get(sectionId);
        if (!ref) { return; }

        setAttr(ref.toggle, "aria-expanded", String(!collapsed));
        ref.body.style.display = collapsed ? "none" : "";

        // Update chevron
        const chevron = ref.toggle.querySelector(`.${CLS}-section-chevron`);
        if (chevron)
        {
            chevron.className = `${CLS}-section-chevron`;
            addIconClasses(chevron as HTMLElement,
                collapsed ? "bi bi-chevron-right" : "bi bi-chevron-down");
        }
    }

    // ====================================================================
    // PANEL
    // ====================================================================

    public updatePanel(content: HTMLElement): void
    {
        if (!this.panelContentEl) { return; }
        while (this.panelContentEl.firstChild)
        {
            this.panelContentEl.removeChild(this.panelContentEl.firstChild);
        }
        this.panelContentEl.appendChild(content);
    }

    // ====================================================================
    // MISC PUBLIC METHODS
    // ====================================================================

    public setTitle(title: string): void
    {
        if (this.titleEl) { this.titleEl.textContent = title; }
    }

    public getElement(): HTMLElement
    {
        return this.overlayEl!;
    }

    public getContentElement(): HTMLElement
    {
        return this.formEl!;
    }

    // ====================================================================
    // KEYBOARD HANDLING
    // ====================================================================

    private onKeydown(e: KeyboardEvent): void
    {
        // Chrome sends a keydown with no key when a person picks a browser autofill entry. It is no key the dialog
        // handles, and reading its length threw (apps report 2026-12-10).
        if (typeof e.key !== "string") { return; }
        logTrace("keydown handler:", { key: e.key.length > 1 ? e.key : "(char)", ctrl: e.ctrlKey });
        // Ctrl+C — copy dialog title (Windows native dialog behaviour)
        if (e.ctrlKey && e.key === "c" && !window.getSelection()?.toString())
        {
            this.handleDialogCopy(e);
            return;
        }

        const closeCombo = resolveKeyCombo("close", this.opts.keyBindings);
        if (matchesKeyCombo(e, closeCombo))
        {
            if (this.opts.closeOnEscape !== false)
            {
                e.preventDefault();
                this.close();
            }
            return;
        }

        // Tab focus trap; a contained dialog traps none (ADR-246)
        if (e.key === "Tab" && !this.opts.contained)
        {
            this.handleFocusTrap(e);
            return;
        }

        // Enter to submit (single-line fields) — skip when footer is hidden
        if (e.key === "Enter" && !e.shiftKey && this.opts.showFooter !== false)
        {
            const target = e.target as HTMLElement;
            if (target instanceof HTMLTextAreaElement) { return; }
            if (target instanceof HTMLInputElement || target instanceof HTMLSelectElement)
            {
                e.preventDefault();
                if (this.isWizard)
                {
                    const isLast = this.currentStepIndex ===
                        (this.opts.steps!.length - 1);
                    if (isLast) { this.handleSubmit(); }
                    else { this.nextStep(); }
                }
                else
                {
                    this.handleSubmit();
                }
            }
        }
    }

    /**
     * Copies the dialog title to clipboard on Ctrl+C when no text is selected.
     * Form content is interactive, so only the title is copied.
     */
    private handleDialogCopy(e: KeyboardEvent): void
    {
        const title = this.titleEl?.textContent;
        if (!title) { return; }

        navigator.clipboard.writeText(`[Title] ${title}`).catch(() => {});
        e.preventDefault();
        logDebug("Dialog title copied via Ctrl+C");
    }

    private handleFocusTrap(e: KeyboardEvent): void
    {
        if (!this.dialogEl) { return; }

        const focusable = Array.from(
            this.dialogEl.querySelectorAll(FOCUSABLE_SELECTOR)
        ) as HTMLElement[];

        if (focusable.length === 0)
        {
            e.preventDefault();
            return;
        }

        const first = focusable[0];
        const last = focusable[focusable.length - 1];
        const active = document.activeElement as HTMLElement;

        if (e.shiftKey && active === first)
        {
            e.preventDefault();
            last.focus();
        }
        else if (!e.shiftKey && active === last)
        {
            e.preventDefault();
            first.focus();
        }
    }

    // ====================================================================
    // BACKDROP
    // ====================================================================

    private onBackdropClick(e: MouseEvent): void
    {
        if (this.opts.closeOnBackdrop === false) { return; }
        if (e.target !== this.backdropEl) { return; }
        // A tap outside closes only a form with no unsaved changes, or asks first with warnOnDirty (6.1).
        if (!this.opts.warnOnDirty && this.isDirty())
        {
            logDebug("Backdrop tap kept the form open: it has unsaved changes");
            return;
        }
        this.close();
    }

    // ====================================================================
    // FIELD INPUT EVENTS
    // ====================================================================

    private onFieldInput(name: string): void
    {
        logTrace("field input:", { field: name });
        // Clear error on edit
        this.setFieldError(name, "");

        // Notify consumer
        const value = this.getValue(name);
        this.valueCache.set(name, value);
        safeCallback(this.opts.onFieldChange, name, value);

        // Update reactive panel
        if (this.opts.panel && typeof this.opts.panel.content === "function")
        {
            this.renderPanelContent();
        }
    }

    // ====================================================================
    // FOCUS MANAGEMENT
    // ====================================================================

    private focusFirstField(): void
    {
        if (!this.dialogEl) { return; }

        requestAnimationFrame(() =>
        {
            const fields = this.dialogEl?.querySelectorAll(
                `.${CLS}-input:not([disabled]):not([readonly]),`
                + `.${CLS}-select:not([disabled]),`
                + `.${CLS}-textarea:not([disabled]),`
                + `.${CLS}-checkbox:not([disabled]),`
                + `.${CLS}-toggle:not([disabled])`
            );

            if (fields && fields.length > 0)
            {
                (fields[0] as HTMLElement).focus();
            }
        });
    }

    // ====================================================================
    // LIVE REGION
    // ====================================================================

    private announce(message: string): void
    {
        if (!this.liveRegionEl) { return; }
        this.liveRegionEl.textContent = "";
        requestAnimationFrame(() =>
        {
            if (this.liveRegionEl) { this.liveRegionEl.textContent = message; }
        });
    }
}

// ============================================================================
// 6. FACTORY FUNCTION
// ============================================================================

// ----------------------------------------------------------------------------
// Helpers
// ----------------------------------------------------------------------------

function htmlInputTypeFor(t: FormFieldType): string
{
    switch (t)
    {
        case "email":    return "email";
        case "password": return "password";
        case "url":      return "url";
        case "number":   return "number";
        default:         return "text";
    }
}

function buildRichTextEditor(field: FormFieldDef): HTMLElement
{
    const editor = document.createElement("div");
    editor.classList.add(`${CLS}-richtext`);
    editor.contentEditable = "true";
    editor.setAttribute("role", "textbox");
    editor.setAttribute("aria-multiline", "true");
    if (field.value) { editor.innerHTML = field.value; }
    return editor;
}

function buildRichTextMirror(field: FormFieldDef): HTMLInputElement
{
    const mirror = document.createElement("input");
    mirror.type = "hidden";
    mirror.name = field.name;
    if (field.value) { mirror.value = field.value; }
    return mirror;
}

/**
 * Creates a FormDialog and returns its handle; a missing required option throws.
 *
 * @param options - The title, fields and callbacks.
 * @returns The dialog's handle
 */
export function createFormDialog(options: FormDialogOptions): FormDialog
{
    // ERR-2. AGENTS.md: a missing option throws, it does not
    // get a silent default. Absent means undefined, so an empty
    // array and a zero are present and pass.
    if (options.title === undefined)
    {
        throw new Error(
            `${LOG_PREFIX} options.title is required. `
            + "Pass it when creating the FormDialog.");
    }

    const dialog = new FormDialogImpl(options);

    // A contained dialog shows at once, in its container (ADR-246).
    if (options.contained)
    {
        dialog.show();
    }

    return dialog;
}

// ============================================================================
// 7. WINDOW EXPORTS
// ============================================================================

(function register(): void
{
    const win = window;
    win.FormDialog = FormDialogImpl;
    win.createFormDialog = createFormDialog;
})();
