/**
 * SPDX-FileCopyrightText: 2026 Priya Vijai Kalyan <priyavijai.kalyan2007@proton.me>
 * SPDX-License-Identifier: MIT
 */
/*
 * ----------------------------------------------------------------------------
 * ⚓ COMPONENT: StatBand
 * 📜 PURPOSE: A row of two to four large figures on a public page, each with
 *             its label, and an optional list of sources that the figures
 *             link to. Static: no count-up.
 * 🔗 RELATES: [[SiteSection]], [[MetricCard]], [[PageLayout]]
 * ⚡ FLOW: [Static page] -> [statband.css] -> [Figures, no script]
 *         [Consumer App] -> [createStatBand(c, options)] -> [Figures]
 * ----------------------------------------------------------------------------
 */

// @entrypoint

// ============================================================================
// CONSTANTS
// ============================================================================

/** Log prefix for all console messages from this component. */
const LOG_PREFIX = "[StatBand]";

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

/** The most figures a band holds (B1). */
const MAX_ITEMS = 4;

/** Instance counter for unique ids. */
let instanceCounter = 0;

// ============================================================================
// INTERFACES
// ============================================================================

/** One figure and its label. */
export interface StatBandItem
{
    /** The figure, as text, such as "40%". */
    value: string;
    /** What the figure measures, such as "less time in status meetings". */
    label: string;
    /** The number of its source, from 1, in the order of sources. */
    source?: number;
}

/** Configuration options for the StatBand component. */
export interface StatBandOptions
{
    /** The region's name, such as "Results". */
    label: string;
    /** Up to four figures. An empty list draws nothing yet. */
    items: StatBandItem[];
    /** The sources, numbered from 1, under the figures. */
    sources?: string[];
    /** The start of the sources' ids. Default: a generated prefix. */
    idPrefix?: string;
    /** Additional CSS class(es) on the root. */
    cssClass?: string;
}

/** The StatBand surface a factory caller receives. */
export interface StatBandHandle
{
    /** Removes the band from the page. Idempotent. */
    destroy(): void;
    getElement(): HTMLElement | null;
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

/** An element with its text set safely. */
function textElement(tag: string, text: string, className?: string): HTMLElement
{
    const el = createElement(tag, className);
    el.textContent = text;
    return el;
}

// ============================================================================
// CHECKS
// ============================================================================

function checkOptions(options: StatBandOptions): void
{
    if (typeof options.label !== "string" || options.label.length === 0)
    {
        throw new Error(`${LOG_PREFIX} label is required: it names the region, such as "Results".`);
    }
    if (!Array.isArray(options.items))
    {
        throw new Error(`${LOG_PREFIX} items is required: give the figures as a list.`);
    }
    if (options.items.length > MAX_ITEMS)
    {
        throw new Error(`${LOG_PREFIX} A band holds at most ${MAX_ITEMS} figures.`);
    }
    const sources = options.sources?.length ?? 0;
    for (const item of options.items)
    {
        if (typeof item.value !== "string" || item.value.length === 0
            || typeof item.label !== "string" || item.label.length === 0)
        {
            throw new Error(`${LOG_PREFIX} Each figure needs a value and a label.`);
        }
        const n = item.source;
        if (n !== undefined && !(Number.isInteger(n) && n >= 1 && n <= sources))
        {
            throw new Error(`${LOG_PREFIX} "${item.value}": source ${n} is not one of the ${sources} sources.`);
        }
    }
}

// ============================================================================
// COMPONENT CLASS
// ============================================================================

/**
 * ⚓ COMPONENT: StatBand
 *
 * The stylesheet is the contract: a static page that writes the README's
 * markup gets the same figures with no script. `statband.test.ts` compares
 * each README block with this factory's markup.
 *
 * @example
 * createStatBand("stats-host", {
 *     label: "Results",
 *     items: [{ value: "40%", label: "less time in status meetings", source: 1 }],
 *     sources: ["A survey of 120 teams, November 2026."],
 * });
 */
export class StatBand implements StatBandHandle
{
    private readonly options: StatBandOptions;
    private readonly prefix: string;
    private rootEl: HTMLElement | null;

    constructor(container: HTMLElement, options: StatBandOptions)
    {
        checkOptions(options);
        this.options = options;
        this.prefix = options.idPrefix ?? `statband-${++instanceCounter}`;
        this.rootEl = this.buildRoot();
        container.appendChild(this.rootEl);
        logInfo("Created", options.items.length, "figures");
    }

    /** Removes the band from the page. Idempotent. */
    destroy(): void
    {
        if (!this.rootEl) { return; }
        this.rootEl.remove();
        this.rootEl = null;
        logDebug("Destroyed");
    }

    getElement(): HTMLElement | null
    {
        return this.rootEl;
    }

    // ========================================================================
    // DOM CONSTRUCTION
    // ========================================================================

    private buildRoot(): HTMLElement
    {
        const o = this.options;
        const root = createElement("section", o.cssClass ? `statband ${o.cssClass}` : "statband");
        root.setAttribute("aria-label", o.label);

        const list = createElement("dl", "statband-list");
        for (const item of o.items) { list.appendChild(this.buildItem(item)); }
        root.appendChild(list);

        if (o.sources !== undefined && o.sources.length > 0)
        {
            const sources = createElement("ol", "statband-sources");
            o.sources.forEach((text, i) =>
            {
                const li = textElement("li", text);
                li.id = `${this.prefix}-source-${i + 1}`;
                sources.appendChild(li);
            });
            root.appendChild(sources);
        }
        return root;
    }

    /** One pair: the label as the term, then the figure, which the stylesheet lifts above it. */
    private buildItem(item: StatBandItem): HTMLElement
    {
        const pair = createElement("div", "statband-item");
        pair.appendChild(textElement("dt", item.label, "statband-label"));
        const value = textElement("dd", item.value, "statband-value");
        if (item.source !== undefined)
        {
            const ref = textElement("a", String(item.source), "statband-ref");
            ref.setAttribute("href", `#${this.prefix}-source-${item.source}`);
            value.appendChild(ref);
        }
        pair.appendChild(value);
        return pair;
    }
}

// ============================================================================
// FACTORY
// ============================================================================

/**
 * ⚓ FUNCTION: createStatBand
 * Renders a StatBand into the container and returns its handle.
 */
export function createStatBand(container: string | HTMLElement, options: StatBandOptions): StatBandHandle
{
    return new StatBand(resolveContainer(container), options);
}

// ============================================================================
// GLOBAL EXPORTS
// ============================================================================

window.createStatBand = createStatBand;
