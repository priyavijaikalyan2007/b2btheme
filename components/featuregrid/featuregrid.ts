/**
 * SPDX-FileCopyrightText: 2026 Priya Vijai Kalyan <priyavijai.kalyan2007@proton.me>
 * SPDX-License-Identifier: MIT
 */
/*
 * ----------------------------------------------------------------------------
 * ⚓ COMPONENT: FeatureGrid
 * 📜 PURPOSE: A grid of short items on a public page, each with an optional
 *             icon, a title, a sentence or two, and an optional link or
 *             badge. Plain or tiles, with linked tiles and numbered items.
 * 🔗 RELATES: [[SiteSection]], [[MarketingHero]], [[PageLayout]]
 * ⚡ FLOW: [Static page] -> [featuregrid.css] -> [A grid, no script]
 *         [Consumer App] -> [createFeatureGrid(c, options)] -> [A grid]
 * ----------------------------------------------------------------------------
 */

// @entrypoint

// ============================================================================
// CONSTANTS
// ============================================================================

/** Log prefix for all console messages from this component. */
const LOG_PREFIX = "[FeatureGrid]";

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

/** The column counts the stylesheet defines (F1). */
const COLUMNS = [2, 3, 4] as const;

/** The heading levels an item title may take. The page chooses. */
const LEVELS = [2, 3, 4] as const;

// ============================================================================
// INTERFACES
// ============================================================================

/** One item of the grid. */
export interface FeatureGridItem
{
    /** The item's heading. */
    title: string;
    /** One or two sentences under the title. */
    text?: string;
    /** The classes of an icon font glyph, such as "bi bi-plug". Not on a numbered grid. */
    icon?: string;
    /** The item's address. On a linked grid the title links to it, otherwise the link under the text does. */
    href?: string;
    /** The text of the link under the text. Not on a linked grid, where the title is the link. */
    linkText?: string;
    /** A short label such as "Coming soon". It carries its meaning in its text. */
    badge?: string;
}

/** Configuration options for the FeatureGrid component. */
export interface FeatureGridOptions
{
    /** The items, at least one. */
    items: FeatureGridItem[];
    /** The columns on a wide window. Default: 3. */
    columns?: 2 | 3 | 4;
    /** Each item on a raised surface with a border. Default: false. */
    tiles?: boolean;
    /** The whole item is its title's link, with one focus stop. Default: false. */
    linked?: boolean;
    /** An ordered list, each item showing its number in place of an icon. Default: false. */
    numbered?: boolean;
    /** The heading level of each title. Default: 3. */
    level?: 2 | 3 | 4;
    /** Additional CSS class(es) on the root. */
    cssClass?: string;
}

/**
 * The FeatureGrid surface a factory caller receives.
 *
 * PAT-1. `implements` below is what keeps this in step with the
 * class: remove a member there and the typecheck fails here.
 */
export interface FeatureGridHandle
{
    /** Removes the grid from the page. Idempotent. */
    destroy(): void;
    getElement(): HTMLElement | null;

    /** The surface contract: FeatureGrid has no data slots, so this throws. */
    setData(slot: string, value: unknown): void;
    /** Subscribes to "itemClick": { title } for a click on an item's link. Returns the unsubscribe. */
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
            + "Insert the element before creating the grid.");
    }
    return found;
}

// ============================================================================
// CHECKS
// ============================================================================

function checkOptions(options: FeatureGridOptions): void
{
    if (!Array.isArray(options.items) || options.items.length === 0)
    {
        throw new Error(`${LOG_PREFIX} items is required: give at least one item.`);
    }
    if (options.columns !== undefined && !(COLUMNS as readonly number[]).includes(options.columns))
    {
        throw new Error(`${LOG_PREFIX} columns ${options.columns}: the counts are ${COLUMNS.join(", ")}.`);
    }
    if (options.level !== undefined && !(LEVELS as readonly number[]).includes(options.level))
    {
        throw new Error(`${LOG_PREFIX} level ${options.level}: the levels are ${LEVELS.join(", ")}.`);
    }
    for (const item of options.items) { checkItem(item, options); }
}

function checkItem(item: FeatureGridItem, options: FeatureGridOptions): void
{
    if (typeof item.title !== "string" || item.title.length === 0)
    {
        throw new Error(`${LOG_PREFIX} Each item needs a title.`);
    }
    if (options.numbered && item.icon !== undefined)
    {
        throw new Error(`${LOG_PREFIX} "${item.title}": a numbered item shows its number in place of an icon.`);
    }
    if (options.linked && item.linkText !== undefined)
    {
        throw new Error(`${LOG_PREFIX} "${item.title}": on a linked grid the title is the link, so an item `
            + "has no linkText.");
    }
    if (!options.linked && item.href !== undefined && item.linkText === undefined)
    {
        throw new Error(`${LOG_PREFIX} "${item.title}": an href needs linkText, the link's visible text.`);
    }
}

// ============================================================================
// COMPONENT CLASS
// ============================================================================

/**
 * ⚓ COMPONENT: FeatureGrid
 *
 * The stylesheet is the contract: a static page that writes the README's
 * markup gets the same grid with no script. `featuregrid.test.ts` compares
 * each README block with this factory's markup.
 *
 * @example
 * createFeatureGrid("capabilities", {
 *     columns: 3, tiles: true, linked: true,
 *     items: [{ icon: "bi bi-diagram-3", title: "Diagrams", href: "/platform/diagrams/",
 *               text: "Draw and connect architecture and flow diagrams." }],
 * });
 */
export class FeatureGrid implements FeatureGridHandle
{
    private readonly options: FeatureGridOptions;
    private rootEl: HTMLElement | null;
    private readonly itemClickHandlers = new Set<(payload: unknown) => void>();
    private readonly onClick = (e: MouseEvent): void => { this.handleClick(e); };

    constructor(container: HTMLElement, options: FeatureGridOptions)
    {
        checkOptions(options);
        this.options = options;
        this.rootEl = this.buildRoot();
        this.rootEl.addEventListener("click", this.onClick);
        container.appendChild(this.rootEl);
        logInfo("Created", options.items.length, "items");
    }

    /** Removes the grid from the page. Idempotent. */
    destroy(): void
    {
        if (!this.rootEl) { return; }
        this.rootEl.removeEventListener("click", this.onClick);
        this.itemClickHandlers.clear();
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

    /** FeatureGrid has no data slots: its items are options. */
    setData(slot: string, _value: unknown): void
    {
        throw new Error(`${LOG_PREFIX} setData("${slot}"): FeatureGrid has no data slots. Its items are options.`);
    }

    /** Subscribes to "itemClick"; returns the unsubscribe. */
    on(channel: string, handler: (payload: unknown) => void): () => void
    {
        if (channel !== "itemClick")
        {
            throw new Error(`${LOG_PREFIX} on("${channel}"): the only channel is "itemClick".`);
        }
        this.itemClickHandlers.add(handler);
        return () => { this.itemClickHandlers.delete(handler); };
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

    /** A click on an item's link or title button reports the item's title. */
    private handleClick(e: MouseEvent): void
    {
        const target = e.target as Element | null;
        const link = target?.closest(".featuregrid-title > a, .featuregrid-title > button, .featuregrid-link");
        const item = link?.closest(".featuregrid-item");
        const title = item?.querySelector(".featuregrid-title")?.textContent;
        if (!title) { return; }
        for (const handler of this.itemClickHandlers)
        {
            try
            {
                handler({ title });
            }
            catch (err)
            {
                logError("Channel \"itemClick\" handler threw:", err);
            }
        }
    }

    // ========================================================================
    // DOM CONSTRUCTION
    // ========================================================================

    private buildRoot(): HTMLElement
    {
        const o = this.options;
        const classes = ["featuregrid", `featuregrid-cols-${o.columns ?? 3}`];
        if (o.tiles) { classes.push("featuregrid-tiles"); }
        if (o.linked) { classes.push("featuregrid-linked"); }
        if (o.numbered) { classes.push("featuregrid-numbered"); }
        if (o.cssClass) { classes.push(o.cssClass); }
        const root = createElement(o.numbered ? "ol" : "ul", classes.join(" "));
        for (const item of o.items) { root.appendChild(this.buildItem(item)); }
        return root;
    }

    /** One item: the icon, the title, the badge, the text and the link, in that order. */
    private buildItem(item: FeatureGridItem): HTMLElement
    {
        const li = createElement("li", "featuregrid-item");
        if (item.icon !== undefined)
        {
            const icon = createElement("span", "featuregrid-icon");
            icon.setAttribute("aria-hidden", "true");
            icon.appendChild(createElement("i", item.icon));
            li.appendChild(icon);
        }

        const title = createElement(`h${this.options.level ?? 3}`, "featuregrid-title");
        if (this.options.linked)
        {
            title.appendChild(createLink(item.href, item.title));
        }
        else
        {
            title.textContent = item.title;
        }
        li.appendChild(title);

        if (item.badge !== undefined) { li.appendChild(this.paragraph("featuregrid-badge", item.badge)); }
        if (item.text !== undefined) { li.appendChild(this.paragraph("featuregrid-text", item.text)); }
        if (item.linkText !== undefined)
        {
            const more = createElement("p", "featuregrid-more");
            more.appendChild(createLink(item.href, item.linkText, "featuregrid-link"));
            li.appendChild(more);
        }
        return li;
    }

    private paragraph(className: string, text: string): HTMLElement
    {
        const p = createElement("p", className);
        p.textContent = text;
        return p;
    }
}

// ============================================================================
// FACTORY
// ============================================================================

/**
 * ⚓ FUNCTION: createFeatureGrid
 * Renders a FeatureGrid into the container and returns its handle.
 */
export function createFeatureGrid(container: string | HTMLElement, options: FeatureGridOptions): FeatureGridHandle
{
    return new FeatureGrid(resolveContainer(container), options);
}

// ============================================================================
// GLOBAL EXPORTS
// ============================================================================

window.createFeatureGrid = createFeatureGrid;
