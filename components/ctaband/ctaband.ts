/**
 * SPDX-FileCopyrightText: 2026 Priya Vijai Kalyan <priyavijai.kalyan2007@proton.me>
 * SPDX-License-Identifier: MIT
 */
/*
 * ----------------------------------------------------------------------------
 * ⚓ COMPONENT: CTABand
 * 📜 PURPOSE: The strong band near the end of a public page: a heading, one
 *             sentence and up to two actions, on the primary or the muted
 *             band, centered or split.
 * 🔗 RELATES: [[SiteSection]], [[SiteFooter]], [[MarketingHero]], [[PageLayout]]
 * ⚡ FLOW: [Static page] -> [ctaband.css] -> [A band, no script]
 *         [Consumer App] -> [createCTABand(c, options)] -> [A band]
 * ----------------------------------------------------------------------------
 */

// @entrypoint

// ============================================================================
// CONSTANTS
// ============================================================================

/** Log prefix for all console messages from this component. */
const LOG_PREFIX = "[CTABand]";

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

/** The heading levels a band title may take. The page chooses. */
const LEVELS = [2, 3, 4] as const;

/** The most actions a band holds. */
const MAX_ACTIONS = 2;

/** Instance counter for unique title ids. */
let instanceCounter = 0;

// ============================================================================
// INTERFACES
// ============================================================================

/** One action of the band. */
export interface CTABandAction
{
    /** Visible label. Rendered as text. */
    text: string;
    /** Destination. Without it, the action is a button that sends "action". */
    href?: string;
    /** True for the one action styled as the primary button. */
    primary?: boolean;
}

/** Configuration options for the CTABand component. */
export interface CTABandOptions
{
    /** The band's heading. It names the band. */
    title: string;
    /** The heading's id. Default: a generated id. */
    titleId?: string;
    /** The heading's level. Default: 2. */
    level?: 2 | 3 | 4;
    /** One sentence under the heading. */
    lede?: string;
    /** Up to two actions. */
    actions?: CTABandAction[];
    /** The text on the left and the actions on the right, from the medium breakpoint up. Default: false. */
    split?: boolean;
    /** The muted band, in place of the primary band. Default: false. */
    muted?: boolean;
    /** Additional CSS class(es) on the root. */
    cssClass?: string;
}

/**
 * The CTABand surface a factory caller receives.
 *
 * PAT-1. `implements` below is what keeps this in step with the
 * class: remove a member there and the typecheck fails here.
 */
export interface CTABandHandle
{
    /** Removes the band from the page. Idempotent. */
    destroy(): void;
    getElement(): HTMLElement | null;

    /** The surface contract: CTABand has no data slots, so this throws. */
    setData(slot: string, value: unknown): void;
    /** Subscribes to "action": { text } for a click on an action. Returns the unsubscribe. */
    on(channel: string, handler: (payload: unknown) => void): () => void;
    /** Nothing to report. Always {}. */
    getState(): Record<string, unknown>;
    /** Nothing to restore. */
    setState(state: Record<string, unknown>): void;
}

// ============================================================================
// DOM HELPERS
// ============================================================================

/** Create an element with an optional class name. */
function createElement(tag: string, className?: string): HTMLElement
{
    const el = document.createElement(tag);
    if (className)
    {
        el.className = className;
    }
    return el;
}

/** An anchor, or a button for a link with no address, as an agent writes it. */
function createLink(href: string | undefined, text: string, className?: string): HTMLElement
{
    const el = createElement(href === undefined ? "button" : "a", className);
    if (href === undefined)
    {
        el.setAttribute("type", "button");
    }
    else
    {
        el.setAttribute("href", href);
    }
    el.textContent = text;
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
            + "Insert the element before creating the band.");
    }
    return found;
}

// ============================================================================
// CHECKS
// ============================================================================

function checkOptions(options: CTABandOptions): void
{
    if (typeof options.title !== "string" || options.title.length === 0)
    {
        throw new Error(`${LOG_PREFIX} options.title is required. Pass it when creating the CTABand.`);
    }
    if (options.level !== undefined && !(LEVELS as readonly number[]).includes(options.level))
    {
        throw new Error(`${LOG_PREFIX} level ${options.level}: the levels are ${LEVELS.join(", ")}.`);
    }
    if (options.actions !== undefined && options.actions.length > MAX_ACTIONS)
    {
        throw new Error(`${LOG_PREFIX} A band holds at most ${MAX_ACTIONS} actions.`);
    }
    if (options.actions !== undefined && options.actions.filter(a => a.primary).length > 1)
    {
        throw new Error(`${LOG_PREFIX} Only one action may be primary.`);
    }
}

// ============================================================================
// COMPONENT CLASS
// ============================================================================

/**
 * ⚓ COMPONENT: CTABand
 *
 * The stylesheet is the contract: a static page that writes the README's
 * markup gets the same band with no script. `ctaband.test.ts` compares each
 * README block with this factory's markup.
 *
 * @example
 * createCTABand("cta-host", {
 *     title: "Bring your enterprise to Knobby", split: true,
 *     actions: [{ text: "Sign in", href: "/signin/", primary: true }, { text: "Contact us", href: "/contact/" }],
 * });
 */
export class CTABand implements CTABandHandle
{
    private readonly options: CTABandOptions;
    private rootEl: HTMLElement | null;
    private readonly actionHandlers = new Set<(payload: unknown) => void>();
    private readonly onClick = (e: MouseEvent): void => { this.handleClick(e); };

    constructor(container: HTMLElement, options: CTABandOptions)
    {
        checkOptions(options);
        this.options = options;
        this.rootEl = this.buildRoot();
        this.rootEl.addEventListener("click", this.onClick);
        container.appendChild(this.rootEl);
        logInfo("Created", options.muted ? "muted" : "primary", options.split ? "split" : "centered");
    }

    /** Removes the band from the page. Idempotent. */
    destroy(): void
    {
        if (!this.rootEl) { return; }
        this.rootEl.removeEventListener("click", this.onClick);
        this.actionHandlers.clear();
        this.rootEl.remove();
        this.rootEl = null;
        logDebug("Destroyed");
    }

    getElement(): HTMLElement | null
    {
        return this.rootEl;
    }

    // ========================================================================
    // SURFACE CONTRACT
    // ========================================================================

    /** CTABand has no data slots: its content is options. */
    setData(slot: string, _value: unknown): void
    {
        throw new Error(`${LOG_PREFIX} setData("${slot}"): CTABand has no data slots. Its content is options.`);
    }

    /** Subscribes to "action"; returns the unsubscribe. */
    on(channel: string, handler: (payload: unknown) => void): () => void
    {
        if (channel !== "action")
        {
            throw new Error(`${LOG_PREFIX} on("${channel}"): the only channel is "action".`);
        }
        this.actionHandlers.add(handler);
        return () => { this.actionHandlers.delete(handler); };
    }

    /** Nothing to report. */
    getState(): Record<string, unknown>
    {
        return {};
    }

    /** Nothing to restore. */
    setState(_state: Record<string, unknown>): void
    {
    }

    // ========================================================================
    // BEHAVIOR
    // ========================================================================

    /** A click on an action reports its text. */
    private handleClick(e: MouseEvent): void
    {
        const target = e.target as Element | null;
        const text = target?.closest(".ctaband-actions > .btn")?.textContent;
        if (!text) { return; }
        for (const handler of this.actionHandlers)
        {
            try
            {
                handler({ text });
            }
            catch (err)
            {
                logError("Channel \"action\" handler threw:", err);
            }
        }
    }

    // ========================================================================
    // DOM CONSTRUCTION
    // ========================================================================

    private buildRoot(): HTMLElement
    {
        const o = this.options;
        const classes = ["ctaband"];
        if (o.split) { classes.push("ctaband-split"); }
        if (o.muted) { classes.push("ctaband-muted"); }
        if (o.cssClass) { classes.push(o.cssClass); }
        const root = createElement("section", classes.join(" "));
        instanceCounter++;
        const titleId = o.titleId ?? `ctaband-${instanceCounter}-title`;
        root.setAttribute("aria-labelledby", titleId);

        const text = createElement("div", "ctaband-text");
        const title = createElement(`h${o.level ?? 2}`, "ctaband-title");
        title.id = titleId;
        title.textContent = o.title;
        text.appendChild(title);
        if (o.lede !== undefined)
        {
            const lede = createElement("p", "ctaband-lede");
            lede.textContent = o.lede;
            text.appendChild(lede);
        }
        root.appendChild(text);

        if (o.actions !== undefined && o.actions.length > 0)
        {
            const actions = createElement("div", "ctaband-actions");
            for (const action of o.actions)
            {
                actions.appendChild(createLink(action.href, action.text,
                    action.primary ? "btn btn-primary" : "btn btn-outline-secondary"));
            }
            root.appendChild(actions);
        }
        return root;
    }
}

// ============================================================================
// FACTORY
// ============================================================================

/**
 * ⚓ FUNCTION: createCTABand
 * Renders a CTABand into the container and returns its handle.
 */
export function createCTABand(container: string | HTMLElement, options: CTABandOptions): CTABandHandle
{
    return new CTABand(resolveContainer(container), options);
}

// ============================================================================
// GLOBAL EXPORTS
// ============================================================================

window.createCTABand = createCTABand;
