/**
 * SPDX-FileCopyrightText: 2026 Priya Vijai Kalyan <priyavijai.kalyan2007@proton.me>
 * SPDX-License-Identifier: MIT
 */
/*
 * ----------------------------------------------------------------------------
 * ⚓ COMPONENT: Pill
 * 📜 PURPOSE: Reusable inline pill element for mentions, issues, documents,
 *             tags, and other entity references in text flows.
 * 🔗 RELATES: [[SmartTextInput]], [[EnterpriseTheme]]
 * ⚡ FLOW: [Consumer] -> [createPill()] -> [Pill DOM element]
 * ----------------------------------------------------------------------------
 */

// @entrypoint

// ============================================================================
// CONSTANTS
// ============================================================================

/** Log prefix for all console messages from this component. */
const LOG_PREFIX = "[Pill]";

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

/** Valid colour preset names. */
const VALID_COLORS = ["blue", "gray", "green", "red", "purple", "orange"] as const;

// ============================================================================
// TYPES
// ============================================================================

/** Colour preset type. */
export type PillColor = typeof VALID_COLORS[number];

/** Configuration for a Pill instance. */
export interface PillOptions
{
    /** Display text. Required unless adopting. */
    label?: string;
    /** Bootstrap icon class, e.g. "bi bi-person". */
    icon?: string;
    /** Preset: "blue" (default) | "gray" | "green" | "red" | "purple" | "orange". */
    color?: PillColor;
    /** CSS override for background — takes precedence over preset. */
    background?: string;
    /** CSS text colour override. */
    foreground?: string;
    /** CSS border-color override. */
    borderColor?: string;
    /** CSS border-radius override, default "9999px". */
    borderRadius?: string;
    /** Size variant. Default "md". */
    size?: "sm" | "md" | "lg";
    /** Shows a close button; onDismiss fires only when this is true. Default: false. */
    dismissible?: boolean;
    /** Makes the pill respond to clicks and Enter or Space; onClick fires only when this is true. Default: false. */
    clickable?: boolean;
    /** Render as anchor instead of span. */
    href?: string;
    /** Native title attribute. */
    tooltip?: string;
    /** Additional CSS class(es). */
    cssClass?: string;
    /** data-* attributes. */
    metadata?: Record<string, string>;
    /** Called on click or keyboard activation. */
    onClick?: (pill: Pill) => void;
    /** Called when dismiss button is clicked. */
    onDismiss?: (pill: Pill) => void;
    /** Called when a mouse or pen moves onto the pill. A touch pointer does not hover, so it never calls this. */
    onHover?: (pill: Pill, event: MouseEvent) => void;
    /** Called when a mouse or pen moves off the pill. */
    onHoverOut?: (pill: Pill, event: MouseEvent) => void;
    /**
     * Adopts the pill markup already in the container, as a static page writes
     * it, in place of rendering it. The label, color and size are read from the
     * markup, and clickable, dismissible, tooltip and the callbacks add their
     * behavior to it. Default: false.
     */
    adopt?: boolean;
    /** With adopt, the element that holds the page's pill. */
    container?: HTMLElement;
}

/** The channels on() accepts. */
type PillChannel = "click" | "dismiss";

/** Style overrides for setStyle(). */
export interface PillStyleOverrides
{
    background?: string;
    foreground?: string;
    borderColor?: string;
    borderRadius?: string;
}

// ============================================================================
// DOM HELPERS
// ============================================================================

/** Create an element with optional class name. */
function createElement(tag: string, className?: string): HTMLElement
{
    const el = document.createElement(tag);
    if (className) { el.className = className; }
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
// PILL CLASS
// ============================================================================

/** Inline pill element for entity references. */
/**
 * The Pill surface a factory caller receives.
 *
 * PAT-1. `implements` below is what keeps this in step with the
 * class: remove a member there and the typecheck fails here. Adding
 * one to the class does NOT add it here, which is the point — a new
 * method is API when somebody writes it into this interface.
 */
export interface PillHandle
{
    getElement(): HTMLElement;
    setLabel(text: string): void;
    setColor(color: PillColor): void;
    setStyle(overrides: PillStyleOverrides): void;
    destroy(): void;

    /** The surface contract (additive): Pill has no data slots, so this throws. Use setLabel(). */
    setData(slot: string, value: unknown): void;
    /** Subscribes to "click" or "dismiss", each hearing the label. Returns the unsubscribe. */
    on(channel: string, handler: (payload: unknown) => void): () => void;
    /** Nothing to capture (ADR-229): returns {}. */
    getState(): Record<string, unknown>;
    /** Nothing to restore (ADR-229). */
    setState(state: Record<string, unknown>): void;
}

export class Pill implements PillHandle
{
    private rootEl: HTMLElement | null = null;
    private labelEl: HTMLElement | null = null;
    private options: PillOptions;
    private boundHandlers: Array<{ el: HTMLElement; event: string; fn: EventListener }> = [];
    private readonly channelHandlers: Record<PillChannel, Set<(payload: unknown) => void>> =
        { click: new Set(), dismiss: new Set() };
    /** True when the pill adopted the page's markup in place of rendering it. */
    private readonly adopted: boolean;
    /** In adopt mode, what destroy() undoes, so the markup is left as the page sent it. */
    private readonly undo: Array<() => void> = [];

    constructor(options: PillOptions)
    {
        this.options = { ...options };
        this.adopted = options.adopt === true;
        if (this.adopted)
        {
            this.adoptMarkup();
            logInfo("Adopted pill:", this.options.label);
            return;
        }
        this.buildRoot();
        logInfo("Created pill:", options.label);
    }

    // ====================================================================
    // PUBLIC API
    // ====================================================================

    /** Return the root DOM element. */
    // @entrypoint
    public getElement(): HTMLElement
    {
        return this.rootEl!;
    }

    /** Update label text and aria-label. */
    public setLabel(text: string): void
    {
        this.options.label = text;

        if (this.labelEl)
        {
            this.labelEl.textContent = text;
        }
        if (this.rootEl)
        {
            this.rootEl.setAttribute("aria-label", text);
        }
    }

    /** Swap colour preset class. */
    public setColor(color: PillColor): void
    {
        if (!this.rootEl) { return; }

        this.removeColorClasses();
        this.options.color = color;
        this.rootEl.classList.add(`pill-${color}`);
    }

    /** Apply inline style overrides via CSS custom properties. */
    public setStyle(overrides: PillStyleOverrides): void
    {
        if (!this.rootEl) { return; }

        if (overrides.background !== undefined)
        {
            this.rootEl.style.setProperty("--pill-bg", overrides.background);
        }
        if (overrides.foreground !== undefined)
        {
            this.rootEl.style.setProperty("--pill-fg", overrides.foreground);
        }
        if (overrides.borderColor !== undefined)
        {
            this.rootEl.style.setProperty("--pill-border-color", overrides.borderColor);
        }
        if (overrides.borderRadius !== undefined)
        {
            this.rootEl.style.setProperty("--pill-border-radius", overrides.borderRadius);
        }
    }

    // ── Surface contract (additive, B4) ──

    /** Pill has no data slots; use setLabel(). */
    public setData(slot: string, _value: unknown): void
    {
        throw new Error(`${LOG_PREFIX} setData("${slot}"): Pill has no data slots. Use setLabel().`);
    }

    /** Subscribes to "click" or "dismiss"; returns the unsubscribe. */
    public on(channel: string, handler: (payload: unknown) => void): () => void
    {
        if (channel !== "click" && channel !== "dismiss")
        {
            throw new Error(`${LOG_PREFIX} on("${channel}"): the valid channels are "click", "dismiss".`);
        }

        const handlers = this.channelHandlers[channel];
        handlers.add(handler);

        return () => { handlers.delete(handler); };
    }

    /** Nothing to capture (ADR-229). */
    public getState(): Record<string, unknown>
    {
        return {};
    }

    /** Nothing to restore (ADR-229). */
    public setState(_state: Record<string, unknown>): void
    {
        // No state keys.
    }

    /** Remove listeners, remove from DOM, null refs. */
    public destroy(): void
    {
        this.channelHandlers.click.clear();
        this.channelHandlers.dismiss.clear();

        for (const { el, event, fn } of this.boundHandlers)
        {
            el.removeEventListener(event, fn);
        }
        this.boundHandlers = [];

        if (this.adopted)
        {
            for (const step of this.undo.reverse()) { step(); }
            this.undo.length = 0;
        }
        else if (this.rootEl?.parentNode)
        {
            this.rootEl.parentNode.removeChild(this.rootEl);
        }

        this.rootEl = null;
        this.labelEl = null;
        logInfo("Destroyed pill:", this.options.label);
    }

    // ====================================================================
    // PRIVATE: DOM BUILD
    // ====================================================================

    // ====================================================================
    // PRIVATE: ADOPTION
    // ====================================================================

    /**
     * Takes the pill a static page wrote in the container, reads its label,
     * color and size, and adds only the behavior the options ask for. No node
     * is replaced.
     */
    private adoptMarkup(): void
    {
        const root = this.options.container?.matches(".pill")
            ? this.options.container
            : this.options.container?.querySelector<HTMLElement>(".pill") ?? null;
        if (!root)
        {
            throw new Error(`${LOG_PREFIX} adopt: the container holds no pill to adopt. Pass the element that holds `
                + "a .pill, as the README's canonical markup writes it, as options.container.");
        }
        this.rootEl = root;
        this.labelEl = root.querySelector<HTMLElement>(":scope > .pill-label");
        this.options.label = this.labelEl?.textContent?.trim() || root.getAttribute("aria-label") || "";
        this.options.color = VALID_COLORS.find((c) => root.classList.contains(`pill-${c}`)) ?? this.options.color;

        const added = [this.options.cssClass, this.options.clickable ? "pill-clickable" : undefined,
            this.options.dismissible ? "pill-dismissible" : undefined]
            .join(" ").split(" ").filter((c) => c && !root.classList.contains(c));
        root.classList.add(...added);
        this.undo.push(() => { root.classList.remove(...added); });

        if (this.options.tooltip !== undefined)
        {
            const before = root.getAttribute("title");
            root.setAttribute("title", this.options.tooltip);
            this.undo.push(() =>
            {
                if (before === null) { root.removeAttribute("title"); } else { root.setAttribute("title", before); }
            });
        }
        if (this.options.clickable && !root.hasAttribute("tabindex"))
        {
            this.undo.push(() => { root.removeAttribute("tabindex"); });
        }
        if (this.options.dismissible)
        {
            const btn = this.buildDismissButton();
            root.appendChild(btn);
            this.undo.push(() => { btn.remove(); });
        }
        this.attachClickBehaviour();
        this.attachHoverBehaviour();
    }

    /** The label. The factory requires it and adopting reads it, so it is set once the pill exists. */
    private get label(): string
    {
        return this.options.label as string;
    }

    /** Orchestrate DOM build. */
    private buildRoot(): void
    {
        const tag = this.options.href ? "a" : "span";
        const sizeClass = `pill-${this.options.size ?? "md"}`;
        const colorClass = `pill-${this.options.color ?? "blue"}`;
        const classes = this.assembleClasses(sizeClass, colorClass);

        this.rootEl = createElement(tag, classes);
        setAttr(this.rootEl, {
            role: "status",
            "aria-label": this.label
        });

        if (this.options.href)
        {
            (this.rootEl as HTMLAnchorElement).href = this.options.href;
        }
        if (this.options.tooltip)
        {
            this.rootEl.title = this.options.tooltip;
        }

        this.appendChildren();
        this.applyCustomStyles();
        this.applyMetadata();
        this.attachClickBehaviour();
        this.attachHoverBehaviour();
    }

    /** Assemble CSS class string from parts. */
    private assembleClasses(
        sizeClass: string, colorClass: string
    ): string
    {
        const parts = ["pill", colorClass, sizeClass];

        if (this.options.clickable) { parts.push("pill-clickable"); }
        if (this.options.dismissible) { parts.push("pill-dismissible"); }
        if (this.options.cssClass) { parts.push(this.options.cssClass); }

        return parts.join(" ");
    }

    /** Append icon, label, and dismiss children to root. */
    private appendChildren(): void
    {
        if (!this.rootEl) { return; }

        if (this.options.icon)
        {
            this.rootEl.appendChild(this.buildIcon());
        }

        this.labelEl = this.buildLabel();
        this.rootEl.appendChild(this.labelEl);

        if (this.options.dismissible)
        {
            this.rootEl.appendChild(this.buildDismissButton());
        }
    }

    /** Create icon element. */
    private buildIcon(): HTMLElement
    {
        const icon = createElement("i", `${this.options.icon} pill-icon`);
        setAttr(icon, { "aria-hidden": "true" });
        return icon;
    }

    /** Create label span. */
    private buildLabel(): HTMLElement
    {
        const span = createElement("span", "pill-label");
        span.textContent = this.label;
        return span;
    }

    /** Create close button with handler. */
    private buildDismissButton(): HTMLElement
    {
        const btn = createElement("button", "pill-dismiss");
        setAttr(btn, {
            type: "button",
            "aria-label": "Remove",
            tabindex: "-1"
        });

        const icon = createElement("i", "bi bi-x");
        setAttr(icon, { "aria-hidden": "true" });
        btn.appendChild(icon);

        const handler = (e: Event): void =>
        {
            e.stopPropagation();
            this.options.onDismiss?.(this);
            this.emit("dismiss");
            const root = this.rootEl;
            this.destroy();
            if (this.adopted) { root?.remove(); }
        };

        btn.addEventListener("click", handler);
        this.boundHandlers.push(
            { el: btn, event: "click", fn: handler as EventListener }
        );

        return btn;
    }

    // ====================================================================
    // PRIVATE: STYLE & METADATA
    // ====================================================================

    /** Set CSS custom property overrides from options. */
    private applyCustomStyles(): void
    {
        if (!this.rootEl) { return; }

        const overrides: PillStyleOverrides = {};
        if (this.options.background) { overrides.background = this.options.background; }
        if (this.options.foreground) { overrides.foreground = this.options.foreground; }
        if (this.options.borderColor) { overrides.borderColor = this.options.borderColor; }
        if (this.options.borderRadius) { overrides.borderRadius = this.options.borderRadius; }

        this.setStyle(overrides);
    }

    /** Set data-* attributes from metadata. */
    private applyMetadata(): void
    {
        if (!this.rootEl || !this.options.metadata) { return; }

        for (const [key, value] of Object.entries(this.options.metadata))
        {
            this.rootEl.setAttribute(`data-${key}`, value);
        }
    }

    /** Remove all colour preset classes from root. */
    private removeColorClasses(): void
    {
        if (!this.rootEl) { return; }

        for (const c of VALID_COLORS)
        {
            this.rootEl.classList.remove(`pill-${c}`);
        }
    }

    // ====================================================================
    // PRIVATE: EVENT HANDLERS
    // ====================================================================

    /** Click + Enter/Space handlers for clickable pills. */
    private attachClickBehaviour(): void
    {
        if (!this.rootEl || !this.options.clickable) { return; }

        this.rootEl.setAttribute("tabindex", "0");

        const clickHandler = (): void =>
        {
            this.options.onClick?.(this);
            this.emit("click");
        };

        const keyHandler = (e: Event): void =>
        {
            logTrace("keydown handler");
            const key = (e as KeyboardEvent).key;
            if (key === "Enter" || key === " ")
            {
                e.preventDefault();
                this.options.onClick?.(this);
                this.emit("click");
            }
        };

        this.rootEl.addEventListener("click", clickHandler);
        this.rootEl.addEventListener("keydown", keyHandler);
        this.boundHandlers.push(
            { el: this.rootEl, event: "click", fn: clickHandler as EventListener },
            { el: this.rootEl, event: "keydown", fn: keyHandler as EventListener }
        );
    }

    /** Tells each subscriber of the channel the label, a plain string. A throwing handler is logged, not rethrown. */
    private emit(channel: PillChannel): void
    {
        for (const handler of this.channelHandlers[channel])
        {
            try
            {
                handler(this.options.label);
            }
            catch (err)
            {
                logError(`on("${channel}") handler threw:`, err);
            }
        }
    }

    /**
     * Hover handlers. A tap sends pointerenter and pointerleave at once, and the browser's mouse events after
     * it, so a touch pointer does not hover (TOUCH_EXPERIENCE.md section 9, item 6).
     */
    private attachHoverBehaviour(): void
    {
        if (!this.rootEl) { return; }
        if (!this.options.onHover && !this.options.onHoverOut) { return; }

        const enterHandler = (e: PointerEvent): void =>
        {
            if (e.pointerType === "touch") { return; }
            this.options.onHover?.(this, e);
        };

        const leaveHandler = (e: PointerEvent): void =>
        {
            if (e.pointerType === "touch") { return; }
            this.options.onHoverOut?.(this, e);
        };

        this.rootEl.addEventListener("pointerenter", enterHandler);
        this.rootEl.addEventListener("pointerleave", leaveHandler);
        this.boundHandlers.push(
            { el: this.rootEl, event: "pointerenter", fn: enterHandler as EventListener },
            { el: this.rootEl, event: "pointerleave", fn: leaveHandler as EventListener }
        );
    }
}

// ============================================================================
// FACTORY FUNCTION
// ============================================================================

/** Create a Pill instance and return it. */
// @entrypoint
export function createPill(options: PillOptions): PillHandle
{
    // ERR-2. AGENTS.md: a missing option throws, it does not
    // get a silent default. Absent means undefined, so an empty
    // array and a zero are present and pass.
    if (options.label === undefined && !options.adopt)
    {
        throw new Error(
            `${LOG_PREFIX} options.label is required. `
            + "Pass it when creating the Pill, or adopt the page's pill with adopt: true.");
    }

    return new Pill(options);
}

// ============================================================================
// GLOBAL EXPORTS
// ============================================================================

window.createPill = createPill;
