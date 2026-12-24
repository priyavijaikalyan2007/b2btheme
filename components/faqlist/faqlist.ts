/**
 * SPDX-FileCopyrightText: 2026 Priya Vijai Kalyan <priyavijai.kalyan2007@proton.me>
 * SPDX-License-Identifier: MIT
 */
/*
 * ----------------------------------------------------------------------------
 * ⚓ COMPONENT: FAQList
 * 📜 PURPOSE: A list of questions whose answers open in place, on details and
 *             summary, with an optional section header beside it.
 * 🔗 RELATES: [[SiteSection]], [[PageLayout]]
 * ⚡ FLOW: [Static page] -> [faqlist.css] -> [A list, no script]
 *         [Consumer App] -> [createFAQList(c, options)] -> [A list]
 * ----------------------------------------------------------------------------
 */

// @entrypoint

// ============================================================================
// CONSTANTS
// ============================================================================

/** Log prefix for all console messages from this component. */
const LOG_PREFIX = "[FAQList]";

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

/** The heading levels the header's title may take. The page chooses. */
const LEVELS = [2, 3, 4] as const;

/** Instance counter for unique title ids. */
let instanceCounter = 0;

// ============================================================================
// INTERFACES
// ============================================================================

/** One question and its answer. */
export interface FAQListItem
{
    /** The question, as plain text. */
    question: string;
    /** The answer, as one paragraph of plain text. */
    answer: string;
    /** Shows the answer when the list is created. Default: false. */
    open?: boolean;
}

/** A section header beside the questions, from the large breakpoint up. */
export interface FAQListHeader
{
    /** The header's heading. */
    title: string;
    /** The heading's id. Default: a generated id. */
    titleId?: string;
    /** The heading's level. Default: 2. */
    level?: 2 | 3 | 4;
    /** A small label shown above the heading. */
    eyebrow?: string;
    /** One or two sentences below the heading. */
    lede?: string;
}

/** Configuration options for the FAQList component. */
export interface FAQListOptions
{
    /** The questions, at least one. */
    items: FAQListItem[];
    /** A section header on the left of the questions. Needs SiteSection's stylesheet. */
    header?: FAQListHeader;
    /** Additional CSS class(es) on the root. */
    cssClass?: string;
}

/** The FAQList surface a factory caller receives. */
export interface FAQListHandle
{
    /** Removes the list from the page. Idempotent. */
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
            + "Insert the element before creating the list.");
    }
    return found;
}

// ============================================================================
// CHECKS
// ============================================================================

function checkOptions(options: FAQListOptions): void
{
    if (!Array.isArray(options.items) || options.items.length === 0)
    {
        throw new Error(`${LOG_PREFIX} items is required: give at least one question.`);
    }
    for (const item of options.items)
    {
        if (typeof item.question !== "string" || item.question.length === 0 || typeof item.answer !== "string")
        {
            throw new Error(`${LOG_PREFIX} Each item needs a question and an answer.`);
        }
    }
    const header = options.header;
    if (header !== undefined && (typeof header.title !== "string" || header.title.length === 0))
    {
        throw new Error(`${LOG_PREFIX} header.title is required: the header is named by its heading.`);
    }
    if (header?.level !== undefined && !(LEVELS as readonly number[]).includes(header.level))
    {
        throw new Error(`${LOG_PREFIX} header.level ${header.level}: the levels are ${LEVELS.join(", ")}.`);
    }
}

// ============================================================================
// COMPONENT CLASS
// ============================================================================

/**
 * ⚓ COMPONENT: FAQList
 *
 * The stylesheet is the contract: a static page that writes the README's
 * markup gets the same list with no script. `faqlist.test.ts` compares each
 * README block with this factory's markup.
 *
 * @example
 * createFAQList("faq-host", {
 *     items: [{ question: "Where is my data stored?", answer: "In the region you choose." }],
 * });
 */
export class FAQList implements FAQListHandle
{
    private readonly options: FAQListOptions;
    private rootEl: HTMLElement | null;

    constructor(container: HTMLElement, options: FAQListOptions)
    {
        checkOptions(options);
        this.options = options;
        this.rootEl = this.buildRoot();
        container.appendChild(this.rootEl);
        logInfo("Created", options.items.length, "questions", options.header ? "with a header" : "");
    }

    /** Removes the list from the page. Idempotent. */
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
        const list = createElement("div", o.header === undefined && o.cssClass ? `faqlist ${o.cssClass}` : "faqlist");
        for (const item of o.items) { list.appendChild(this.buildItem(item)); }
        if (o.header === undefined) { return list; }

        const split = createElement("div", o.cssClass ? `faqlist-split ${o.cssClass}` : "faqlist-split");
        split.appendChild(this.buildHeader(o.header));
        split.appendChild(list);
        return split;
    }

    /** One question row. The question is plain text: a heading inside summary loses its role in some readers. */
    private buildItem(item: FAQListItem): HTMLElement
    {
        const details = createElement("details", "faqlist-item");
        if (item.open) { details.setAttribute("open", ""); }
        const summary = createElement("summary", "faqlist-question");
        summary.textContent = item.question;
        details.appendChild(summary);
        const answer = createElement("div", "faqlist-answer");
        const p = createElement("p");
        p.textContent = item.answer;
        answer.appendChild(p);
        details.appendChild(answer);
        return details;
    }

    /** The header, in SiteSection's markup: the title BEFORE the eyebrow, which the stylesheet lifts above it. */
    private buildHeader(h: FAQListHeader): HTMLElement
    {
        const header = createElement("header", "sitesection-header");
        const title = createElement(`h${h.level ?? 2}`, "sitesection-title");
        title.id = h.titleId ?? `faqlist-${++instanceCounter}-title`;
        title.textContent = h.title;
        header.appendChild(title);
        if (h.eyebrow !== undefined)
        {
            const eyebrow = createElement("p", "sitesection-eyebrow");
            eyebrow.textContent = h.eyebrow;
            header.appendChild(eyebrow);
        }
        if (h.lede !== undefined)
        {
            const lede = createElement("p", "sitesection-lede");
            lede.textContent = h.lede;
            header.appendChild(lede);
        }
        return header;
    }
}

// ============================================================================
// FACTORY
// ============================================================================

/**
 * ⚓ FUNCTION: createFAQList
 * Renders a FAQList into the container and returns its handle.
 */
export function createFAQList(container: string | HTMLElement, options: FAQListOptions): FAQListHandle
{
    return new FAQList(resolveContainer(container), options);
}

// ============================================================================
// GLOBAL EXPORTS
// ============================================================================

window.createFAQList = createFAQList;
