/**
 * SPDX-FileCopyrightText: 2026 Priya Vijai Kalyan <priyavijai.kalyan2007@proton.me>
 * SPDX-License-Identifier: MIT
 */
/*
 * ----------------------------------------------------------------------------
 * ⚓ COMPONENT: MarketingHero
 * 📜 PURPOSE: Public-page introduction area — eyebrow, heading, lede, up to two
 *             actions, and an optional media slot, in stacked, centered, or
 *             split layouts.
 * 🔗 RELATES: [[EnterpriseTheme]], [[SiteFooter]], [[AuthCard]]
 * ⚡ FLOW: [Static page] -> [marketinghero.css] -> [Rendered hero]
 *         [Consumer App] -> [createMarketingHero()] -> [Rendered hero]
 * ----------------------------------------------------------------------------
 */

// @entrypoint

// ============================================================================
// CONSTANTS
// ============================================================================

/** Log prefix for all console messages from this component. */
const LOG_PREFIX = "[MarketingHero]";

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

// LOG-4a DECLARES THE SHIM PREAMBLE IN EVERY COMPONENT, whether it calls
// every level or not, so a developer adding a log line never has to wire
// one up. `noUnusedLocals` is on (UNUSED-1), and this reference is what
// says that uniformity is deliberate rather than an oversight. Deleting a
// shim to silence the compiler is the wrong repair: `dynamicVerboseShims`
// holds the logDebug and logTrace population as a floor, and the preamble
// is the contract FRONTEND_LOGGING.md section 1.1 states.
void [logInfo, logWarn, logError, logDebug];

/** Breakpoint below which a split hero stacks, when the caller says nothing. */
const DEFAULT_STACK_BELOW = "lg";

/** Instance counter for unique IDs. */
let instanceCounter = 0;

// ============================================================================
// INTERFACES
// ============================================================================

/** One call to action. `href` renders an anchor; otherwise a button. */
export interface MarketingHeroAction
{
    /** Visible label. Rendered as text. */
    text: string;
    /** Destination. Present means the action navigates. */
    href?: string;
    /** Click handler. Used alone for in-page actions. */
    onClick?: () => void;
}

/** Configuration options for the MarketingHero component. */
export interface MarketingHeroOptions
{
    /** Heading text. Required. */
    title: string;
    /** Small label shown above the heading. */
    eyebrow?: string;
    /** Supporting paragraph below the heading. */
    lede?: string;
    /** Layout variant. Default: "stacked". */
    layout?: "stacked" | "centered" | "split";
    /** Breakpoint below which a split hero stacks. Default: "lg". */
    stackBelow?: "sm" | "md" | "lg" | "xl";
    /** The larger display title and more space, for a home page. Default: false. */
    display?: boolean;
    /** In a split layout, the aside takes 7 of 12 columns and the text 5. Default: false. */
    asideWide?: boolean;
    /** Sets the hero on the muted band. Default: false. */
    band?: boolean;
    /** Primary call to action. */
    primaryAction?: MarketingHeroAction;
    /** Secondary call to action. */
    secondaryAction?: MarketingHeroAction;
    /** Media, illustration, or callout. Appended as a node, never parsed. */
    aside?: HTMLElement;
    /** Additional CSS class(es) on the root. */
    cssClass?: string;
}

// ============================================================================
// DOM HELPERS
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

// ============================================================================
// COMPONENT CLASS
// ============================================================================

/**
 * ⚓ COMPONENT: MarketingHero
 *
 * The introduction area for a public page.
 *
 * The stylesheet is the contract: this factory renders exactly the markup the
 * README documents, so a static page can hand-author the same HTML and load no
 * script at all. `marketinghero.test.ts` asserts that equality.
 *
 * @example
 * var hero = createMarketingHero("hero-host", {
 *     eyebrow: "New",
 *     title: "Ship enterprise UI faster",
 *     lede: "A compact Bootstrap 5 theme and component library.",
 *     layout: "split",
 *     primaryAction: { text: "Get started", href: "/signup" }
 * });
 */
/**
 * The MarketingHero surface a factory caller receives.
 *
 * PAT-1. `implements` below is what keeps this in step with the
 * class: remove a member there and the typecheck fails here. Adding
 * one to the class does NOT add it here, which is the point — a new
 * method is API when somebody writes it into this interface.
 */
export interface MarketingHeroHandle
{
    show(containerId?: string): void;
    hide(): void;
    destroy(): void;
    getElement(): HTMLElement | null;

    /** The surface contract (additive, B8): MarketingHero has no data slots, so this throws. */
    setData(slot: string, value: unknown): void;
    /**
     * Subscribes to "primary" or "secondary": the clicked action's text, after
     * its onClick. The buttons emit with or without onClick or href. Returns
     * the unsubscribe.
     */
    on(channel: string, handler: (payload: unknown) => void): () => void;
    /** Nothing to report (ADR-229): always {}. */
    getState(): Record<string, unknown>;
    /** Nothing to restore (ADR-229). */
    setState(state: Record<string, unknown>): void;
}

/** The surface contract's channels: one per action (B8). */
type HeroChannel = "primary" | "secondary";

export class MarketingHero implements MarketingHeroHandle
{
    private readonly instanceId!: string;
    private readonly options!: MarketingHeroOptions;

    private rootEl: HTMLElement | null = null;
    private destroyed = false;
    private readonly boundHandlers: Array<[HTMLElement, () => void]> = [];
    private readonly handlers: Record<HeroChannel, Set<(payload: unknown) => void>> =
        { primary: new Set(), secondary: new Set() };

    constructor(options: MarketingHeroOptions)
    {
        if (!options.title)
        {
            logError("title is required");
            return;
        }

        instanceCounter++;
        this.instanceId = `marketinghero-${instanceCounter}`;
        this.options = options;
        this.rootEl = this.buildRoot();
        logInfo("Created instance", this.instanceId);
    }

    // ========================================================================
    // PUBLIC API
    // ========================================================================

    /** Append to the container element, or to body when no id is given. */
    show(containerId?: string): void
    {
        if (this.destroyed || !this.rootEl) { return; }

        const container = containerId
            ? document.getElementById(containerId)
            : document.body;

        if (!container)
        {
            // ERR-1. This logged and carried on, so the caller got a
            // handle to a component that was never mounted.
            throw new Error(
                `${LOG_PREFIX} Container "${containerId}" was not found. `
                + "Insert the element before showing it.");
        }

        container.appendChild(this.rootEl);
    }

    /** Remove from the DOM but keep state. */
    hide(): void
    {
        if (this.rootEl?.parentNode)
        {
            this.rootEl.parentNode.removeChild(this.rootEl);
        }
    }

    /** Tear down listeners and DOM. Idempotent. */
    destroy(): void
    {
        if (this.destroyed) { return; }
        this.destroyed = true;

        for (const [el, handler] of this.boundHandlers)
        {
            el.removeEventListener("click", handler);
        }
        this.boundHandlers.length = 0;
        this.handlers.primary.clear();
        this.handlers.secondary.clear();

        this.hide();
        this.rootEl = null;
        logInfo("Destroyed", this.instanceId);
    }

    /** Return the root DOM element. */
    getElement(): HTMLElement | null
    {
        return this.rootEl;
    }

    // ========================================================================
    // SURFACE CONTRACT (additive, readiness step 2 B8)
    // ========================================================================

    /** MarketingHero has no data slots: its text and actions are options. */
    setData(slot: string, _value: unknown): void
    {
        throw new Error(
            `${LOG_PREFIX} setData("${slot}"): MarketingHero has no data slots. `
            + "Its title, text and actions are options.");
    }

    /** Subscribes to "primary" or "secondary"; returns the unsubscribe. */
    on(channel: string, handler: (payload: unknown) => void): () => void
    {
        if (channel !== "primary" && channel !== "secondary")
        {
            throw new Error(`${LOG_PREFIX} on("${channel}"): the valid channels are "primary" and "secondary".`);
        }

        this.handlers[channel].add(handler);

        return () => { this.handlers[channel].delete(handler); };
    }

    /** Nothing to report (ADR-229). */
    getState(): Record<string, unknown>
    {
        return {};
    }

    /** Nothing to restore (ADR-229). */
    setState(_state: Record<string, unknown>): void
    {
    }

    /** Call every handler on a channel, isolating each so one throw cannot starve the rest. */
    private emit(channel: HeroChannel, payload: string): void
    {
        for (const handler of this.handlers[channel])
        {
            try
            {
                handler(payload);
            }
            catch (err)
            {
                logError(`Channel "${channel}" handler threw:`, err);
            }
        }
    }

    // ========================================================================
    // DOM CONSTRUCTION
    // ========================================================================

    /** Build the root element tree. */
    private buildRoot(): HTMLElement
    {
        const root = createElement("section", this.buildRootClasses());
        root.id = this.instanceId;

        root.appendChild(this.buildContent());

        if (this.options.aside)
        {
            const aside = createElement("aside", "marketinghero-aside");
            aside.appendChild(this.options.aside);
            root.appendChild(aside);
        }

        root.setAttribute("aria-labelledby", `${this.instanceId}-title`);
        return root;
    }

    /** Build the root class string from the layout options. */
    private buildRootClasses(): string
    {
        const parts = ["marketinghero"];
        const layout = this.options.layout ?? "stacked";

        if (layout === "centered")
        {
            parts.push("marketinghero-centered");
        }

        if (layout === "split")
        {
            const stackBelow = this.options.stackBelow ?? DEFAULT_STACK_BELOW;
            parts.push("marketinghero-split", `marketinghero-stack-${stackBelow}`);
        }

        if (this.options.display)
        {
            parts.push("marketinghero-display");
        }

        if (this.options.asideWide && layout === "split")
        {
            parts.push("marketinghero-aside-wide");
        }

        if (this.options.band)
        {
            parts.push("marketinghero-band");
        }

        if (this.options.cssClass)
        {
            parts.push(this.options.cssClass);
        }

        return parts.join(" ");
    }

    /**
     * Build the text column.
     *
     * The title is appended BEFORE the eyebrow deliberately. The eyebrow is
     * lifted above it with `order: -1` in the stylesheet, which keeps the
     * heading first in document order without nesting the eyebrow inside it
     * and polluting the heading's accessible name. Nothing here is focusable,
     * so displaced visual order carries no keyboard hazard. See ADR-146, D4.
     */
    private buildContent(): HTMLElement
    {
        const content = createElement("div", "marketinghero-content");

        const title = createElement("h1", "marketinghero-title");
        title.id = `${this.instanceId}-title`;
        title.textContent = this.options.title;
        content.appendChild(title);

        if (this.options.eyebrow)
        {
            const eyebrow = createElement("p", "marketinghero-eyebrow");
            eyebrow.textContent = this.options.eyebrow;
            content.appendChild(eyebrow);
        }

        if (this.options.lede)
        {
            const lede = createElement("p", "marketinghero-lede");
            lede.textContent = this.options.lede;
            content.appendChild(lede);
        }

        this.appendActions(content);
        return content;
    }

    /** Append the actions row, when there is at least one action. */
    private appendActions(content: HTMLElement): void
    {
        const { primaryAction, secondaryAction } = this.options;
        if (!primaryAction && !secondaryAction) { return; }

        const actions = createElement("div", "marketinghero-actions");

        if (primaryAction)
        {
            actions.appendChild(this.buildAction(primaryAction, "btn-primary", "primary"));
        }

        if (secondaryAction)
        {
            actions.appendChild(
                this.buildAction(secondaryAction, "btn-outline-secondary", "secondary"));
        }

        content.appendChild(actions);
    }

    /**
     * Build one action. An href renders an anchor; otherwise a button. The
     * channel's listener is added after onClick's, so onClick runs first and
     * the channel still hears the click if onClick throws (B8).
     */
    private buildAction(action: MarketingHeroAction, variant: string, channel: HeroChannel): HTMLElement
    {
        const tag = action.href ? "a" : "button";
        const el = createElement(tag, `btn ${variant}`);
        el.textContent = action.text;

        if (action.href)
        {
            el.setAttribute("href", action.href);
        }
        else
        {
            el.setAttribute("type", "button");
        }

        if (action.onClick)
        {
            const handler = action.onClick;
            el.addEventListener("click", handler);
            this.boundHandlers.push([el, handler]);
        }

        const text = action.text;
        const emitClick = (): void => { this.emit(channel, text); };
        el.addEventListener("click", emitClick);
        this.boundHandlers.push([el, emitClick]);

        return el;
    }
}

// ============================================================================
// CONVENIENCE FUNCTION
// ============================================================================

/**
 * ⚓ FUNCTION: createMarketingHero
 * Create, show, and return a MarketingHero in one call.
 */
export function createMarketingHero(
    containerId: string, options: MarketingHeroOptions
): MarketingHeroHandle
{
    // ERR-2. AGENTS.md: a missing option throws, it does not
    // get a silent default. Absent means undefined, so an empty
    // array and a zero are present and pass.
    if (options.title === undefined)
    {
        throw new Error(
            `${LOG_PREFIX} options.title is required. `
            + "Pass it when creating the MarketingHero.");
    }

    const hero = new MarketingHero(options);
    hero.show(containerId);
    return hero;
}

// ============================================================================
// GLOBAL EXPORTS
// ============================================================================

window.createMarketingHero = createMarketingHero;
