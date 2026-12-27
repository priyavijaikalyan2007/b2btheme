/**
 * SPDX-FileCopyrightText: 2026 Priya Vijai Kalyan <priyavijai.kalyan2007@proton.me>
 * SPDX-License-Identifier: MIT
 */
/*
 * ----------------------------------------------------------------------------
 * COMPONENT: ConfirmDialog
 * PURPOSE: General-purpose confirmation modal with customizable title,
 *    message, icon, buttons, and a promise-based API. Distinct from
 *    ErrorDialog (which is error-specific with technical details).
 * RELATES: [[EnterpriseTheme]], [[CustomComponents]], [[ErrorDialog]]
 * FLOW: [Consumer App] -> [showConfirmDialog()] -> [Promise<boolean>]
 * ----------------------------------------------------------------------------
 */

// @entrypoint

// ============================================================================
// TYPES AND INTERFACES
// ============================================================================

/** The words and icon of slide to confirm. */
export interface ConfirmDialogSlide
{
    /** The text on the track, such as "Slide to delete 12 records". Default "Slide to confirm". */
    label?: string;

    /** A Bootstrap Icons name for the handle, such as "trash". Default: an arrow. */
    icon?: string;

    /** Shown and announced after a first press of the handle. Default "Press again to confirm". */
    pressAgain?: string;
}

/**
 * Configuration options for the ConfirmDialog component.
 * Only `message` is required; all other fields have sensible defaults.
 */
export interface ConfirmDialogOptions
{
    /** Dialog title. Default: "Confirm". */
    title?: string;

    /** Main message text. Required. */
    message: string;

    /** Bootstrap icon class for the header icon (e.g. "bi-exclamation-triangle"). */
    icon?: string;

    /** Visual variant controlling icon/button color. Default: "default". */
    variant?: "default" | "danger" | "warning" | "info";

    /** Text for the confirm button. Default: "Confirm". */
    confirmLabel?: string;

    /** Text for the cancel button. Default: "Cancel". */
    cancelLabel?: string;

    /** Show the cancel button. Default: true. */
    showCancel?: boolean;

    /** Callback when user confirms. */
    onConfirm?: () => void;

    /** Callback when user cancels. */
    onCancel?: () => void;

    /** Close when clicking the backdrop. Default: true. */
    closeOnBackdrop?: boolean;

    /** Additional CSS class on the root. */
    cssClass?: string;

    /** Override default key combos. */
    keyBindings?: Partial<Record<string, string>>;

    /**
     * Contained mode (ADR-246). Default: false, a page modal as before. When
     * true the dialog renders inside `container` with no page backdrop: its
     * keys work only while focus is inside it, it takes no focus on open and
     * traps none, and it shows as soon as createConfirmDialog creates it.
     */
    contained?: boolean;

    /** Where a contained dialog renders. Required when `contained` is true. */
    container?: HTMLElement;

    /**
     * Confirm by sliding a handle to the end of a track, in place of the
     * confirm button, for an action that must not happen by accident. Pass
     * it, even empty, to turn it on. The handle is also a button: a first
     * press asks for a second one within 3 seconds.
     */
    slide?: ConfirmDialogSlide;
}

/** The answer an agent surface receives on the "confirm" and "cancel" channels. */
export type ConfirmDialogChannel = "confirm" | "cancel";

/**
 * The ConfirmDialog surface a factory caller receives (ADR-246).
 *
 * PAT-1. `implements` below is what keeps this in step with the class.
 */
export interface ConfirmDialogHandle
{
    /** Shows the dialog; a second call while it is open returns the same promise. */
    show(): Promise<boolean>;

    /**
     * Subscribes to "confirm" or "cancel", which fire after onConfirm and
     * onCancel with an empty payload. Returns an unsubscribe.
     */
    on(channel: ConfirmDialogChannel, handler: (payload: Record<string, never>) => void): () => void;

    /** A confirm dialog has no view state to carry across a rebuild. */
    getState(): Record<string, never>;

    /** Nothing to restore, see getState. */
    setState(state: Record<string, unknown>): void;

    /** A confirm dialog has no data slots, so this throws. */
    setData(slot: string, value: unknown): void;

    /** The dialog's root element while it is open, or null. */
    getElement(): HTMLElement | null;

    /** Removes the dialog without answering it. Idempotent. */
    destroy(): void;
}

// ============================================================================
// CONSTANTS
// ============================================================================

const LOG_PREFIX = "[ConfirmDialog]";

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

/** Unique ID counter to prevent DOM collisions when multiple dialogs exist. */
let instanceCounter = 0;

/** Default keyboard bindings for dialog actions. */
const DEFAULT_KEY_BINDINGS: Record<string, string> = {
    cancel: "Escape",
    confirm: "Enter",
};

const CHANNELS: readonly string[] = ["confirm", "cancel"];

/** S2. The share of the handle's travel past which a drag confirms. */
const SLIDE_THRESHOLD = 0.85;

/** S3. How long, in milliseconds, a first press of the handle waits for the second. */
const SLIDE_ARM_MS = 3000;

/** S4. A pointer that moves this many pixels is a drag, and its click is not a press. */
const SLIDE_DRAG_PX = 4;

const SLIDE_DEFAULTS: Required<ConfirmDialogSlide> = {
    label: "Slide to confirm",
    icon: "arrow-right",
    pressAgain: "Press again to confirm",
};

/** Maps variant to default Bootstrap icon class. */
const VARIANT_ICONS: Record<string, string> = {
    default: "bi-question-circle",
    danger: "bi-exclamation-triangle",
    warning: "bi-exclamation-circle",
    info: "bi-info-circle",
};

/** Maps variant to Bootstrap button class. */
const VARIANT_BTN_CLASS: Record<string, string> = {
    default: "btn-primary",
    danger: "btn-danger",
    warning: "btn-warning",
    info: "btn-info",
};

/** Maps variant to CSS icon colour class. */
const VARIANT_ICON_CLASS: Record<string, string> = {
    default: "confirmdialog-icon-default",
    danger: "confirmdialog-icon-danger",
    warning: "confirmdialog-icon-warning",
    info: "confirmdialog-icon-info",
};

// ============================================================================
// PRIVATE HELPERS
// ============================================================================

/**
 * Creates an HTML element with optional classes and text content.
 * Uses textContent exclusively — never innerHTML — for security.
 */
function createElement(
    tag: string,
    classes: string[],
    text?: string): HTMLElement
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

/**
 * Sets an attribute on an element.
 */
function setAttr(el: HTMLElement, name: string, value: string): void
{
    el.setAttribute(name, value);
}

/**
 * Resolves a key combo for a named action, checking user overrides first.
 */
function resolveKeyCombo(
    action: string,
    overrides?: Partial<Record<string, string>>): string
{
    return overrides?.[action] ?? DEFAULT_KEY_BINDINGS[action] ?? "";
}

/**
 * Tests whether a KeyboardEvent matches the combo string for a named action.
 * Combo format: "Modifier+Modifier+Key" (e.g. "Ctrl+Shift+Enter").
 */
function matchesKeyCombo(
    e: KeyboardEvent,
    action: string,
    overrides?: Partial<Record<string, string>>): boolean
{
    const combo = resolveKeyCombo(action, overrides);

    if (!combo)
    {
        return false;
    }

    const parts = combo.split("+");
    const key = parts[parts.length - 1];
    const needCtrl = parts.includes("Ctrl");
    const needShift = parts.includes("Shift");
    const needAlt = parts.includes("Alt");

    return e.key === key
        && e.ctrlKey === needCtrl
        && e.shiftKey === needShift
        && e.altKey === needAlt;
}

/**
 * Merges user-supplied options with sensible defaults.
 */
type MergedOptions = Required<Omit<ConfirmDialogOptions, "container" | "slide">>
    & { container: HTMLElement | null; slide: Required<ConfirmDialogSlide> | null };

function mergeOptions(options: ConfirmDialogOptions): MergedOptions
{
    const variant = options.variant ?? "default";

    return {
        title: options.title ?? "Confirm",
        message: options.message,
        icon: options.icon ?? VARIANT_ICONS[variant] ?? VARIANT_ICONS["default"],
        variant: variant,
        confirmLabel: options.confirmLabel ?? "Confirm",
        cancelLabel: options.cancelLabel ?? "Cancel",
        showCancel: options.showCancel ?? true,
        onConfirm: options.onConfirm ?? (() => {}),
        onCancel: options.onCancel ?? (() => {}),
        closeOnBackdrop: options.closeOnBackdrop ?? true,
        cssClass: options.cssClass ?? "",
        keyBindings: options.keyBindings ?? {},
        contained: options.contained ?? false,
        container: options.container ?? null,
        slide: options.slide ? { ...SLIDE_DEFAULTS, ...options.slide } : null,
    };
}

// ============================================================================
// DOM BUILDER FUNCTIONS
// ============================================================================

/**
 * Builds the header row: icon, title text, and close button.
 */
function buildHeader(
    id: string,
    opts: MergedOptions): HTMLElement
{
    const header = createElement("div", ["confirmdialog-header"]);

    // Icon — split class string on spaces (e.g. "bi-question-circle" -> ["bi", "bi-question-circle"])
    const iconClasses = ["bi", ...opts.icon.split(/\s+/).filter(Boolean),
        "confirmdialog-icon", VARIANT_ICON_CLASS[opts.variant] ?? ""];
    const icon = createElement("i", iconClasses.filter(Boolean));
    header.appendChild(icon);

    // Title
    const title = createElement("h5", ["confirmdialog-title"], opts.title);
    setAttr(title, "id", `${id}-title`);
    header.appendChild(title);

    // Close button
    const closeBtn = createElement("button", ["confirmdialog-close"]);
    setAttr(closeBtn, "type", "button");
    setAttr(closeBtn, "aria-label", "Close");
    closeBtn.textContent = "\u00D7";
    header.appendChild(closeBtn);

    return header;
}

/**
 * Builds the body section containing the message paragraph.
 */
function buildBody(
    id: string,
    opts: MergedOptions): HTMLElement
{
    const body = createElement("div", ["confirmdialog-body"]);

    const message = createElement("p", ["confirmdialog-message"], opts.message);
    setAttr(message, "id", `${id}-message`);
    body.appendChild(message);

    return body;
}

/**
 * Builds the footer with cancel and confirm buttons.
 */
function buildFooter(id: string, opts: MergedOptions): HTMLElement
{
    const footer = createElement("div", ["confirmdialog-footer"]);

    // Cancel button (conditionally shown)
    if (opts.showCancel)
    {
        const cancelBtn = createElement(
            "button",
            ["confirmdialog-cancel", "btn", "btn-secondary"],
            opts.cancelLabel
        );
        setAttr(cancelBtn, "type", "button");
        footer.appendChild(cancelBtn);
    }

    if (opts.slide)
    {
        footer.appendChild(buildSlide(id, opts, opts.slide));
        return footer;
    }

    // Confirm button
    const btnClass = VARIANT_BTN_CLASS[opts.variant] ?? VARIANT_BTN_CLASS["default"];
    const confirmBtn = createElement(
        "button",
        ["confirmdialog-confirm", "btn", btnClass],
        opts.confirmLabel
    );
    setAttr(confirmBtn, "type", "button");
    footer.appendChild(confirmBtn);

    return footer;
}

/**
 * S1, S3. The track in place of the confirm button: its label, the handle,
 * which is a button named by confirmLabel, and a live region for the press.
 */
function buildSlide(id: string, opts: MergedOptions, slide: Required<ConfirmDialogSlide>): HTMLElement
{
    const track = createElement("div", ["confirmdialog-slide"]);

    const label = createElement("span", ["confirmdialog-slide-label"], slide.label);
    setAttr(label, "id", `${id}-slide-label`);

    const handle = createElement("button", ["confirmdialog-slide-handle"]);
    setAttr(handle, "type", "button");
    setAttr(handle, "aria-label", opts.confirmLabel);
    setAttr(handle, "aria-describedby", `${id}-slide-label`);

    const icon = createElement("i", ["bi", `bi-${slide.icon}`]);
    setAttr(icon, "aria-hidden", "true");
    handle.appendChild(icon);

    const live = createElement("span", ["visually-hidden", "confirmdialog-slide-live"]);
    setAttr(live, "role", "status");
    setAttr(live, "aria-live", "polite");

    track.append(label, handle, live);

    return track;
}

/**
 * Creates the dialog element with ARIA attributes and variant class.
 */
function buildDialogElement(
    id: string,
    opts: MergedOptions): HTMLElement
{
    const variantClass = `confirmdialog-${opts.variant}`;
    const dialogClasses = ["confirmdialog", variantClass];

    if (opts.cssClass)
    {
        dialogClasses.push(opts.cssClass);
    }

    const dialog = createElement("div", dialogClasses);
    setAttr(dialog, "role", "alertdialog");
    // A contained dialog blocks nothing outside its box, so it is not modal.
    setAttr(dialog, "aria-modal", opts.contained ? "false" : "true");
    setAttr(dialog, "aria-labelledby", `${id}-title`);
    setAttr(dialog, "aria-describedby", `${id}-message`);

    return dialog;
}

/**
 * Assembles the complete dialog DOM tree and backdrop.
 */
function buildDialogDOM(
    id: string,
    opts: MergedOptions): HTMLElement
{
    // Contained, the root fills its container and dims nothing (ADR-246).
    const backdrop = createElement("div",
        opts.contained ? ["confirmdialog-backdrop", "confirmdialog-contained"] : ["confirmdialog-backdrop"]);
    const dialog = buildDialogElement(id, opts);

    dialog.appendChild(buildHeader(id, opts));
    dialog.appendChild(buildBody(id, opts));
    dialog.appendChild(buildFooter(id, opts));

    backdrop.appendChild(dialog);

    return backdrop;
}

// ============================================================================
// FOCUS TRAP HELPERS
// ============================================================================

/**
 * Collects all focusable button elements within the dialog.
 */
function getFocusableButtons(dialogEl: HTMLElement): HTMLElement[]
{
    const buttons = dialogEl.querySelectorAll<HTMLElement>(
        "button.confirmdialog-confirm, button.confirmdialog-cancel, button.confirmdialog-close, "
        + "button.confirmdialog-slide-handle"
    );

    return Array.from(buttons);
}

/**
 * Handles Tab key to trap focus within the dialog buttons.
 */
function handleFocusTrap(e: KeyboardEvent, dialogEl: HTMLElement): void
{
    if (e.key !== "Tab")
    {
        return;
    }

    const focusable = getFocusableButtons(dialogEl);

    if (focusable.length === 0)
    {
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

// ============================================================================
// PUBLIC API: CLASS
// ============================================================================

// @entrypoint

/**
 * ConfirmDialog manages the lifecycle of a confirmation modal.
 * Returns a Promise that resolves to true (confirmed) or false (cancelled).
 *
 * @example
 * const dialog = new ConfirmDialog({ message: "Delete this item?" });
 * const confirmed = await dialog.show();
 * if (confirmed) { deleteItem(); }
 */
export class ConfirmDialog implements ConfirmDialogHandle
{
    private options: MergedOptions;
    private backdropEl: HTMLElement | null = null;
    private dialogEl: HTMLElement | null = null;
    private confirmBtnEl: HTMLElement | null = null;
    private cancelBtnEl: HTMLElement | null = null;
    private resolvePromise: ((value: boolean) => void) | null = null;
    private previousFocusEl: HTMLElement | null = null;
    private boundKeyHandler: ((e: KeyboardEvent) => void) | null = null;
    private readonly instanceId: string;
    private pending: Promise<boolean> | null = null;
    private readonly handlers = new Map<string, Set<(payload: Record<string, never>) => void>>();
    private destroyed = false;

    // Slide to confirm (specs/confirmdialog-slide.prd.md).
    private slideHandleEl: HTMLElement | null = null;
    private slideArmTimer: ReturnType<typeof setTimeout> | null = null;
    private slideDrag: { pointerId: number; startX: number; max: number; sign: number; x: number;
        moved: boolean } | null = null;
    private slideClickIsDrag = false;

    constructor(options: ConfirmDialogOptions)
    {
        if (!options.message)
        {
            logError("Message is required");
        }

        // Absent means document.body unless contained; a container passed but missing is the caller's mistake.
        if ((options.contained || options.container !== undefined) && !(options.container instanceof HTMLElement))
        {
            throw new Error(
                `${LOG_PREFIX} options.container must be an element when options.contained is true or a `
                + "container is passed. Pass the element the dialog renders in.");
        }

        instanceCounter++;
        this.instanceId = `confirmdialog-${instanceCounter}`;
        this.options = mergeOptions(options);

        logDebug("Instance created:", this.instanceId);
    }

    // ====================================================================
    // PUBLIC METHODS
    // ====================================================================

    /**
     * Show the dialog. Returns Promise<boolean>: true = confirmed, false = cancelled.
     */
    public show(): Promise<boolean>
    {
        if (this.pending)
        {
            return this.pending;
        }

        this.pending = new Promise<boolean>((resolve) =>
        {
            this.resolvePromise = resolve;
            this.buildAndMount();

            // A contained dialog takes no focus on open (ADR-246).
            if (!this.options.contained)
            {
                this.previousFocusEl = document.activeElement as HTMLElement;
                this.focusConfirmButton();
            }

            logInfo("Showing dialog:", this.options.title);
        });

        return this.pending;
    }

    /** Subscribes to "confirm" or "cancel" (ADR-246). */
    public on(channel: ConfirmDialogChannel, handler: (payload: Record<string, never>) => void): () => void
    {
        if (!CHANNELS.includes(channel))
        {
            throw new Error(`${LOG_PREFIX} on(): unknown channel "${channel}". Use "confirm" or "cancel".`);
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

    /** A confirm dialog has no view state (ADR-246). */
    public getState(): Record<string, never>
    {
        return {};
    }

    /** Nothing to restore, see getState. */
    public setState(_state: Record<string, unknown>): void
    {
        // No view state.
    }

    /** A confirm dialog has no data slots. */
    public setData(slot: string, _value: unknown): void
    {
        throw new Error(`${LOG_PREFIX} setData(): ConfirmDialog has no data slots, so "${slot}" is unknown.`);
    }

    /** The dialog's root element while it is open, or null. */
    public getElement(): HTMLElement | null
    {
        return this.backdropEl;
    }

    /** Removes the dialog without answering it. Idempotent. */
    public destroy(): void
    {
        if (this.destroyed)
        {
            return;
        }

        this.destroyed = true;
        this.teardown();
        this.handlers.clear();
    }

    // ====================================================================
    // PRIVATE: BUILD AND MOUNT
    // ====================================================================

    /**
     * Constructs the DOM, mounts it, and wires up all event listeners.
     */
    private buildAndMount(): void
    {
        this.backdropEl = buildDialogDOM(this.instanceId, this.options);
        this.dialogEl = this.backdropEl.querySelector(".confirmdialog") as HTMLElement;
        this.confirmBtnEl = this.backdropEl.querySelector(".confirmdialog-confirm") as HTMLElement;
        this.cancelBtnEl = this.backdropEl.querySelector(".confirmdialog-cancel") as HTMLElement;
        this.slideHandleEl = this.backdropEl.querySelector<HTMLElement>(".confirmdialog-slide-handle");

        (this.options.container ?? document.body).appendChild(this.backdropEl);

        this.bindEvents();
    }

    /**
     * Focuses the confirm button after the dialog is mounted.
     */
    private focusConfirmButton(): void
    {
        // S5. One press of the handle only arms it, so it can take the focus as the button did.
        const target = this.slideHandleEl ?? this.confirmBtnEl;

        target?.focus();
    }

    // ====================================================================
    // PRIVATE: EVENT BINDING
    // ====================================================================

    /**
     * Wires up click and keyboard event listeners.
     */
    private bindEvents(): void
    {
        this.bindButtonClicks();
        this.bindBackdropClick();
        this.bindKeyboard();
    }

    /**
     * Binds click handlers to confirm, cancel, and close buttons.
     */
    private bindButtonClicks(): void
    {
        if (this.confirmBtnEl)
        {
            this.confirmBtnEl.addEventListener("click", () =>
            {
                logDebug("Confirm button clicked");
                this.resolve(true);
            });
        }

        if (this.cancelBtnEl)
        {
            this.cancelBtnEl.addEventListener("click", () =>
            {
                logDebug("Cancel button clicked");
                this.resolve(false);
            });
        }

        this.bindCloseButton();
        this.bindSlide();
    }

    /**
     * Binds the header close ("x") button to cancel the dialog.
     */
    private bindCloseButton(): void
    {
        const closeBtn = this.backdropEl?.querySelector(".confirmdialog-close");

        if (closeBtn)
        {
            closeBtn.addEventListener("click", () =>
            {
                logDebug("Close button clicked");
                this.resolve(false);
            });
        }
    }

    /**
     * Binds backdrop click to cancel when closeOnBackdrop is enabled.
     */
    private bindBackdropClick(): void
    {
        // Contained, there is no backdrop to click (ADR-246).
        if (!this.options.closeOnBackdrop || this.options.contained || !this.backdropEl)
        {
            return;
        }

        this.backdropEl.addEventListener("click", (e) =>
        {
            if (e.target === this.backdropEl)
            {
                logDebug("Backdrop clicked — cancelling");
                this.resolve(false);
            }
        });
    }

    /**
     * Attaches a keydown handler for Escape, Enter, and Tab: on the document
     * for a page modal, and on the dialog itself when contained (ADR-246).
     */
    private bindKeyboard(): void
    {
        this.boundKeyHandler = (e: KeyboardEvent) =>
        {
            this.handleKeydown(e);
        };

        this.keyTarget().addEventListener("keydown", this.boundKeyHandler as EventListener);
    }

    /** Where the keydown handler listens. */
    private keyTarget(): HTMLElement | Document
    {
        return (this.options.contained && this.backdropEl) ? this.backdropEl : document;
    }

    // ====================================================================
    // PRIVATE: SLIDE TO CONFIRM (specs/confirmdialog-slide.prd.md)
    // ====================================================================

    /** S2, S3. The handle is dragged by a pointer, and pressed by a key or a screen reader. */
    private bindSlide(): void
    {
        const handle = this.slideHandleEl;

        if (!handle) { return; }

        handle.addEventListener("pointerdown", (e) => this.onSlideDown(e));
        handle.addEventListener("pointermove", (e) => this.onSlideMove(e));
        handle.addEventListener("pointerup", (e) => this.onSlideUp(e));
        handle.addEventListener("pointercancel", () => this.endSlideDrag(false));
        handle.addEventListener("lostpointercapture", () => this.endSlideDrag(false));
        handle.addEventListener("click", () => this.onSlideClick());
    }

    private onSlideDown(e: PointerEvent): void
    {
        if (e.button !== 0 || !this.slideHandleEl) { return; }

        const handle = this.slideHandleEl;
        const track = handle.parentElement as HTMLElement;
        const style = getComputedStyle(track);
        const inner = track.clientWidth - parseFloat(style.paddingLeft || "0") - parseFloat(style.paddingRight || "0");

        this.slideDrag = {
            pointerId: e.pointerId,
            startX: e.clientX,
            max: Math.max(0, inner - handle.offsetWidth),
            // S7. The handle moves toward the end of the line.
            sign: style.direction === "rtl" ? -1 : 1,
            x: 0,
            moved: false,
        };
        this.slideClickIsDrag = false;
        handle.setPointerCapture(e.pointerId);
        track.classList.add("confirmdialog-slide-dragging");
    }

    private onSlideMove(e: PointerEvent): void
    {
        const drag = this.slideDrag;

        if (!drag || e.pointerId !== drag.pointerId) { return; }

        logTrace("slide pointermove:", { x: e.clientX });

        const dx = (e.clientX - drag.startX) * drag.sign;

        if (Math.abs(dx) > SLIDE_DRAG_PX) { drag.moved = true; }

        drag.x = Math.min(drag.max, Math.max(0, dx));
        this.placeSlideHandle(drag.x, drag.max, drag.sign);
    }

    private onSlideUp(e: PointerEvent): void
    {
        const drag = this.slideDrag;

        if (!drag || e.pointerId !== drag.pointerId) { return; }

        this.endSlideDrag(drag.max > 0 && drag.x >= drag.max * SLIDE_THRESHOLD);
    }

    /** S2, S4. Past the threshold confirms; anything else springs back. A drag's click is not a press. */
    private endSlideDrag(confirmed: boolean): void
    {
        const drag = this.slideDrag;

        if (!drag) { return; }

        this.slideDrag = null;
        this.slideClickIsDrag = drag.moved;
        this.slideHandleEl?.parentElement?.classList.remove("confirmdialog-slide-dragging");

        if (confirmed)
        {
            logDebug("Slid to the end — confirming");
            this.resolve(true);
            return;
        }

        this.placeSlideHandle(0, drag.max, drag.sign);
    }

    private placeSlideHandle(x: number, max: number, sign: number): void
    {
        const handle = this.slideHandleEl;

        if (!handle) { return; }

        handle.style.transform = x === 0 ? "" : `translateX(${sign * x}px)`;

        const label = handle.parentElement?.querySelector<HTMLElement>(".confirmdialog-slide-label");

        if (label) { label.style.opacity = max > 0 && x > 0 ? String(1 - x / max) : ""; }
    }

    /** S3. A first press arms the handle for 3 seconds; a second press within them confirms. */
    private onSlideClick(): void
    {
        if (this.slideClickIsDrag)
        {
            this.slideClickIsDrag = false;
            return;
        }

        if (this.slideArmTimer !== null)
        {
            logDebug("Second press of the handle — confirming");
            this.resolve(true);
            return;
        }

        this.setSlideArmed(true);
        this.slideArmTimer = setTimeout(() => this.setSlideArmed(false), SLIDE_ARM_MS);
    }

    private setSlideArmed(armed: boolean): void
    {
        const slide = this.options.slide;
        const track = this.slideHandleEl?.parentElement;

        if (!armed && this.slideArmTimer !== null)
        {
            clearTimeout(this.slideArmTimer);
        }
        if (!armed) { this.slideArmTimer = null; }

        if (!slide || !track) { return; }

        logDebug(armed ? "Handle armed" : "Handle disarmed");
        track.classList.toggle("confirmdialog-slide-armed", armed);
        track.querySelector(".confirmdialog-slide-label")!.textContent = armed ? slide.pressAgain : slide.label;
        track.querySelector(".confirmdialog-slide-live")!.textContent = armed ? slide.pressAgain : "";
    }

    // ====================================================================
    // PRIVATE: KEYBOARD HANDLING
    // ====================================================================

    /**
     * Routes keydown events to the appropriate handler.
     */
    private handleKeydown(e: KeyboardEvent): void
    {
        // Chrome autofill sends a keydown with no key (#283).
        if (typeof e.key !== "string") { return; }
        logTrace("keydown handler:", { key: e.key.length > 1 ? e.key : "(char)", ctrl: e.ctrlKey });
        // Ctrl+C — copy dialog content (Windows native dialog behaviour)
        if (e.ctrlKey && e.key === "c" && !window.getSelection()?.toString())
        {
            this.handleDialogCopy(e);
            return;
        }

        // Escape — cancel
        if (matchesKeyCombo(e, "cancel", this.options.keyBindings))
        {
            e.preventDefault();
            logDebug("Escape key — cancelling");
            this.resolve(false);
            return;
        }

        // Enter — confirm ONLY when the confirm button is focused
        if (matchesKeyCombo(e, "confirm", this.options.keyBindings))
        {
            if (document.activeElement === this.confirmBtnEl)
            {
                e.preventDefault();
                logDebug("Enter key on confirm button — confirming");
                this.resolve(true);
            }

            return;
        }

        // Tab — focus trap within the dialog; a contained dialog traps none (ADR-246)
        if (this.dialogEl && !this.options.contained)
        {
            handleFocusTrap(e, this.dialogEl);
        }
    }

    /**
     * Copies dialog content to clipboard on Ctrl+C when no text is selected.
     * Mirrors the Windows native dialog Ctrl+C behaviour.
     */
    private handleDialogCopy(e: KeyboardEvent): void
    {
        const parts = this.collectCopyParts();
        navigator.clipboard.writeText(parts.join("\n")).catch(() => {});
        e.preventDefault();
        logDebug("Dialog content copied via Ctrl+C");
    }

    /**
     * Collects title, message, and button labels for clipboard copy.
     */
    private collectCopyParts(): string[]
    {
        const parts: string[] = [];
        const opts = this.options;

        parts.push(`[Title] ${opts.title}`);
        parts.push(`[Message] ${opts.message}`);

        // A slide dialog's confirm control is the track, so its label is copied.
        const confirmText = opts.slide ? opts.slide.label : opts.confirmLabel;

        if (opts.showCancel)
        {
            parts.push(`[${opts.cancelLabel}] [${confirmText}]`);
        }
        else
        {
            parts.push(`[${confirmText}]`);
        }

        return parts;
    }

    // ====================================================================
    // PRIVATE: RESOLUTION AND TEARDOWN
    // ====================================================================

    /**
     * Resolves the promise, fires callbacks, and tears down the dialog.
     */
    private resolve(confirmed: boolean): void
    {
        if (this.resolvePromise)
        {
            this.resolvePromise(confirmed);
            this.resolvePromise = null;
        }

        // Answered, so a later show() opens it again, as before.
        this.pending = null;

        if (confirmed && this.options.onConfirm)
        {
            this.options.onConfirm();
        }

        if (!confirmed && this.options.onCancel)
        {
            this.options.onCancel();
        }

        this.emit(confirmed ? "confirm" : "cancel");
        this.teardown();
        this.restoreFocus();

        logInfo("Dialog resolved:", confirmed ? "confirmed" : "cancelled");
    }

    /** Fires a channel's subscribers after the legacy callback (ADR-246). */
    private emit(channel: ConfirmDialogChannel): void
    {
        for (const handler of [...(this.handlers.get(channel) ?? [])])
        {
            handler({});
        }
    }

    /**
     * Removes the dialog DOM, detaches the keyboard handler, and clears references.
     */
    private teardown(): void
    {
        if (this.boundKeyHandler)
        {
            this.keyTarget().removeEventListener("keydown", this.boundKeyHandler as EventListener);
            this.boundKeyHandler = null;
        }

        if (this.backdropEl)
        {
            this.backdropEl.remove();
            this.backdropEl = null;
        }

        if (this.slideArmTimer !== null)
        {
            clearTimeout(this.slideArmTimer);
            this.slideArmTimer = null;
        }

        this.dialogEl = null;
        this.confirmBtnEl = null;
        this.cancelBtnEl = null;
        this.slideHandleEl = null;
        this.slideDrag = null;

        logDebug("Dialog torn down:", this.instanceId);
    }

    /**
     * Restores focus to the element that was active before the dialog opened.
     */
    private restoreFocus(): void
    {
        if (this.previousFocusEl && typeof this.previousFocusEl.focus === "function")
        {
            this.previousFocusEl.focus();
        }

        this.previousFocusEl = null;
    }
}

// ============================================================================
// PUBLIC API: CONVENIENCE FUNCTIONS
// ============================================================================

// @entrypoint

/**
 * Show a confirm dialog and return a promise.
 * Resolves to true if the user confirms, false if they cancel.
 *
 * @example
 * const confirmed = await showConfirmDialog({ message: "Proceed?" });
 * if (confirmed) { doAction(); }
 */
export function showConfirmDialog(options: ConfirmDialogOptions): Promise<boolean>
{
    const dialog = new ConfirmDialog(options);
    return dialog.show();
}

/**
 * Creates a confirm dialog and returns its handle (ADR-246). A page modal
 * waits for show(); a contained dialog shows at once, in its container.
 * The answer arrives through show()'s promise, the callbacks, and the
 * "confirm" and "cancel" channels.
 *
 * @example
 * const dialog = createConfirmDialog({ message: "Publish?", contained: true, container: panel });
 * dialog.on("confirm", () => publish());
 */
export function createConfirmDialog(options: ConfirmDialogOptions): ConfirmDialogHandle
{
    // ERR-2. AGENTS.md: a missing option throws, it does not get a silent
    // default. showConfirmDialog keeps logging, as it always has.
    if (options.message === undefined)
    {
        throw new Error(
            `${LOG_PREFIX} options.message is required. `
            + "Pass it when creating the ConfirmDialog.");
    }

    const dialog = new ConfirmDialog(options);

    if (options.contained)
    {
        void dialog.show();
    }

    return dialog;
}

/**
 * Shortcut for danger/destructive confirmation dialogs.
 * Pre-configures the danger variant with a "Delete" confirm label.
 *
 * @example
 * const confirmed = await showDangerConfirmDialog("Delete this project?");
 * if (confirmed) { deleteProject(); }
 */
export function showDangerConfirmDialog(
    message: string,
    title?: string): Promise<boolean>
{
    return showConfirmDialog({
        message,
        title: title || "Are you sure?",
        variant: "danger",
        confirmLabel: "Delete",
        icon: "bi-exclamation-triangle",
    });
}

// ============================================================================
// GLOBAL EXPORTS (for <script> tag usage)
// ============================================================================

// Expose on window for consumers who load via <script> tag
if (typeof window !== "undefined")
{
    window["showConfirmDialog"] = showConfirmDialog;
    window["showDangerConfirmDialog"] = showDangerConfirmDialog;
    window["createConfirmDialog"] = createConfirmDialog;
}
