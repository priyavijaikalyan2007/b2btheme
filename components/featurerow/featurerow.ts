/**
 * SPDX-FileCopyrightText: 2026 Priya Vijai Kalyan <priyavijai.kalyan2007@proton.me>
 * SPDX-License-Identifier: MIT
 */
/*
 * ----------------------------------------------------------------------------
 * ⚓ COMPONENT: FeatureRow
 * 📜 PURPOSE: A product image beside text on a public page: an eyebrow, a
 *             heading, a short paragraph, optional points and a link or up to
 *             two buttons, with a MediaFrame in the wider column.
 * 🔗 RELATES: [[MediaFrame]], [[SiteSection]], [[FeatureGrid]], [[PageLayout]]
 * ⚡ FLOW: [Static page] -> [featurerow.css] -> [A row, no script]
 *         [Consumer App] -> [createFeatureRow(c, options)] -> [A row]
 * ----------------------------------------------------------------------------
 */

// @entrypoint

// ============================================================================
// CONSTANTS
// ============================================================================

/** Log prefix for all console messages from this component. */
const LOG_PREFIX = "[FeatureRow]";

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

/** The heading levels a row title may take. The page chooses. */
const LEVELS = [2, 3, 4] as const;

/** The most buttons a row holds (R10). */
const MAX_ACTIONS = 2;

/** Instance counter for unique title ids. */
let instanceCounter = 0;

// ============================================================================
// INTERFACES
// ============================================================================

/** The text link under the paragraph. */
export interface FeatureRowLink
{
    /** Visible label. Rendered as text. */
    text: string;
    /** Destination. Without it, the link is a button that sends "action". */
    href?: string;
}

/** A button under the paragraph. */
export interface FeatureRowAction
{
    /** Visible label. Rendered as text. */
    text: string;
    /** Destination. Present means the action navigates. */
    href?: string;
    /** True for the one action styled as the primary button. */
    primary?: boolean;
}

/** Configuration options for the FeatureRow component. */
export interface FeatureRowOptions
{
    /** The row's heading. It names the row. */
    title: string;
    /** The heading's id. Default: a generated id. */
    titleId?: string;
    /** The heading's level. Default: 3. */
    level?: 2 | 3 | 4;
    /** A small label shown above the heading. */
    eyebrow?: string;
    /** A larger first paragraph, at the size of a section's lede, before the short paragraph. */
    lede?: string;
    /** The short paragraph under the heading. */
    text?: string;
    /** Points, each shown with a check mark. */
    points?: string[];
    /** A text link with an arrow. Give link or actions, not both. */
    link?: FeatureRowLink;
    /** Up to two buttons. Give link or actions, not both. */
    actions?: FeatureRowAction[];
    /** The media, such as a MediaFrame's element. Appended as a node, never parsed. */
    media?: HTMLElement;
    /** Puts the media on the left from the large breakpoint up. Default: false. */
    reverse?: boolean;
    /** Equal columns, in place of 5 to 7. Default: false. */
    equal?: boolean;
    /** Additional CSS class(es) on the root. */
    cssClass?: string;
}

/**
 * The FeatureRow surface a factory caller receives.
 *
 * PAT-1. `implements` below is what keeps this in step with the
 * class: remove a member there and the typecheck fails here.
 */
export interface FeatureRowHandle
{
    /** Removes the row from the page. Idempotent. */
    destroy(): void;
    getElement(): HTMLElement | null;

    /** The surface contract: FeatureRow has no data slots, so this throws. */
    setData(slot: string, value: unknown): void;
    /** Subscribes to "action": { text } for a click on the link or a button. Returns the unsubscribe. */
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
            + "Insert the element before creating the row.");
    }
    return found;
}

// ============================================================================
// CHECKS
// ============================================================================

function checkOptions(options: FeatureRowOptions): void
{
    if (typeof options.title !== "string" || options.title.length === 0)
    {
        throw new Error(`${LOG_PREFIX} options.title is required. Pass it when creating the FeatureRow.`);
    }
    if (options.level !== undefined && !(LEVELS as readonly number[]).includes(options.level))
    {
        throw new Error(`${LOG_PREFIX} level ${options.level}: the levels are ${LEVELS.join(", ")}.`);
    }
    if (options.link !== undefined && options.actions !== undefined)
    {
        throw new Error(`${LOG_PREFIX} Give link or actions, not both.`);
    }
    if (options.actions !== undefined && options.actions.length > MAX_ACTIONS)
    {
        throw new Error(`${LOG_PREFIX} A row holds at most ${MAX_ACTIONS} actions.`);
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
 * ⚓ COMPONENT: FeatureRow
 *
 * The stylesheet is the contract: a static page that writes the README's
 * markup gets the same row with no script. `featurerow.test.ts` compares
 * each README block with this factory's markup.
 *
 * @example
 * createFeatureRow("row-thinker", {
 *     eyebrow: "Apps", title: "Thinker",
 *     text: "Capture ideas and work them into plans with your team.",
 *     link: { text: "Explore Thinker", href: "/platform/thinker/" },
 *     media: frame.getElement(),
 * });
 */
export class FeatureRow implements FeatureRowHandle
{
    private readonly options: FeatureRowOptions;
    private rootEl: HTMLElement | null;
    private readonly actionHandlers = new Set<(payload: unknown) => void>();
    private readonly onClick = (e: MouseEvent): void => { this.handleClick(e); };

    constructor(container: HTMLElement, options: FeatureRowOptions)
    {
        checkOptions(options);
        this.options = options;
        this.rootEl = this.buildRoot();
        this.rootEl.addEventListener("click", this.onClick);
        container.appendChild(this.rootEl);
        logInfo("Created", options.reverse ? "reverse" : "default", options.equal ? "equal" : "wide media");
    }

    /** Removes the row from the page. Idempotent. */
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

    /** FeatureRow has no data slots: its content is options. */
    setData(slot: string, _value: unknown): void
    {
        throw new Error(`${LOG_PREFIX} setData("${slot}"): FeatureRow has no data slots. Its content is options.`);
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

    /** A click on the link or a button reports its text. */
    private handleClick(e: MouseEvent): void
    {
        const target = e.target as Element | null;
        const text = target?.closest(".featurerow-link, .featurerow-actions > .btn")?.textContent;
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
        const classes = ["featurerow"];
        if (o.reverse) { classes.push("featurerow-reverse"); }
        if (o.equal) { classes.push("featurerow-equal"); }
        if (o.cssClass) { classes.push(o.cssClass); }
        const root = createElement("section", classes.join(" "));
        instanceCounter++;
        const titleId = o.titleId ?? `featurerow-${instanceCounter}-title`;
        root.setAttribute("aria-labelledby", titleId);
        root.appendChild(this.buildText(titleId));
        const media = createElement("div", "featurerow-media");
        if (o.media) { media.appendChild(o.media); }
        root.appendChild(media);
        return root;
    }

    /**
     * The text column. The title comes BEFORE the eyebrow, which the
     * stylesheet lifts above it, so the heading stays first in document order.
     */
    private buildText(titleId: string): HTMLElement
    {
        const o = this.options;
        const text = createElement("div", "featurerow-text");
        const title = createElement(`h${o.level ?? 3}`, "featurerow-title");
        title.id = titleId;
        title.textContent = o.title;
        text.appendChild(title);
        if (o.eyebrow !== undefined) { text.appendChild(this.paragraph(o.eyebrow, "featurerow-eyebrow")); }
        if (o.lede !== undefined) { text.appendChild(this.paragraph(o.lede, "featurerow-lede")); }
        if (o.text !== undefined) { text.appendChild(this.paragraph(o.text)); }
        if (o.points !== undefined && o.points.length > 0)
        {
            const list = createElement("ul", "featurerow-points");
            for (const point of o.points)
            {
                const li = createElement("li");
                li.textContent = point;
                list.appendChild(li);
            }
            text.appendChild(list);
        }
        if (o.link !== undefined)
        {
            const more = createElement("p", "featurerow-more");
            more.appendChild(createLink(o.link.href, o.link.text, "featurerow-link"));
            text.appendChild(more);
        }
        if (o.actions !== undefined && o.actions.length > 0)
        {
            const actions = createElement("div", "featurerow-actions");
            for (const action of o.actions)
            {
                actions.appendChild(createLink(action.href, action.text,
                    action.primary ? "btn btn-primary" : "btn btn-outline-secondary"));
            }
            text.appendChild(actions);
        }
        return text;
    }

    private paragraph(value: string, className?: string): HTMLElement
    {
        const p = createElement("p", className);
        p.textContent = value;
        return p;
    }
}

// ============================================================================
// FACTORY
// ============================================================================

/**
 * ⚓ FUNCTION: createFeatureRow
 * Renders a FeatureRow into the container and returns its handle.
 */
export function createFeatureRow(container: string | HTMLElement, options: FeatureRowOptions): FeatureRowHandle
{
    return new FeatureRow(resolveContainer(container), options);
}

// ============================================================================
// GLOBAL EXPORTS
// ============================================================================

window.createFeatureRow = createFeatureRow;
