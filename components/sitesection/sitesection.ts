/**
 * SPDX-FileCopyrightText: 2026 Priya Vijai Kalyan <priyavijai.kalyan2007@proton.me>
 * SPDX-License-Identifier: MIT
 */
/*
 * ----------------------------------------------------------------------------
 * ⚓ COMPONENT: SiteSection
 * 📜 PURPOSE: The region of a public page that holds its text, tables and
 *             media between MarketingHero and SiteFooter: an optional header,
 *             the page width, a readable measure and an optional band.
 * 🔗 RELATES: [[MarketingHero]], [[SiteHeader]], [[SiteFooter]], [[PageLayout]]
 * ⚡ FLOW: [Static page] -> [sitesection.css] -> [A section, no script]
 *         [Consumer App] -> [createSiteSection(c, options)] -> [A section]
 * ----------------------------------------------------------------------------
 */

// @entrypoint

// ============================================================================
// CONSTANTS
// ============================================================================

/** Log prefix for all console messages from this component. */
const LOG_PREFIX = "[SiteSection]";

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

/** The class of each band the stylesheet defines (S6). */
const BAND_CLASSES: Record<SiteSectionBand, string> =
{
    muted: "sitesection-muted",
    emphasis: "sitesection-emphasis",
};

/** The heading levels a section title may take. The page chooses (S11). */
const LEVELS = [2, 3, 4] as const;

/** Instance counter for unique title ids. */
let instanceCounter = 0;

// ============================================================================
// INTERFACES
// ============================================================================

/** A section's background band. */
export type SiteSectionBand = "muted" | "emphasis";

/** Configuration options for the SiteSection component. */
export interface SiteSectionOptions
{
    /** The section's heading. It names the section. */
    title?: string;
    /** The heading's id, which names the section. Default: a generated id. */
    titleId?: string;
    /** The heading's level. Default: 2. */
    level?: 2 | 3 | 4;
    /** A small label shown above the heading. Needs a title. */
    eyebrow?: string;
    /** One or two sentences below the heading. Needs a title. */
    lede?: string;
    /** Centers the header, for a grid beneath it. Default: false. */
    centered?: boolean;
    /** The background band. Default: none, the page surface. */
    band?: SiteSectionBand;
    /** Keeps every part to the readable measure, for long text. Default: false. */
    prose?: boolean;
    /** The section's content, appended after the header as nodes, never parsed. */
    content?: HTMLElement | HTMLElement[];
    /** Additional CSS class(es) on the root. */
    cssClass?: string;
}

/** The SiteSection surface a factory caller receives. */
export interface SiteSectionHandle
{
    /** Removes the section from the page. Idempotent. */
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
            + "Insert the element before creating the section.");
    }
    return found;
}

// ============================================================================
// CHECKS
// ============================================================================

function checkOptions(options: SiteSectionOptions): void
{
    if (options.title === undefined && (options.eyebrow !== undefined || options.lede !== undefined))
    {
        throw new Error(`${LOG_PREFIX} An eyebrow or a lede needs a title: the header is named by its heading.`);
    }
    if (options.band !== undefined && !(options.band in BAND_CLASSES))
    {
        throw new Error(`${LOG_PREFIX} band "${options.band}": the bands are ${Object.keys(BAND_CLASSES)
            .join(", ")}.`);
    }
    if (options.level !== undefined && !(LEVELS as readonly number[]).includes(options.level))
    {
        throw new Error(`${LOG_PREFIX} level ${options.level}: the levels are ${LEVELS.join(", ")}.`);
    }
}

// ============================================================================
// COMPONENT CLASS
// ============================================================================

/**
 * ⚓ COMPONENT: SiteSection
 *
 * The stylesheet is the contract: a static page that writes the README's
 * markup gets the same section with no script. `sitesection.test.ts` compares
 * each README block with this factory's markup.
 *
 * @example
 * createSiteSection("platform-host", {
 *     title: "One platform under every app",
 *     eyebrow: "Enterprise platform",
 *     lede: "Every app shares one record of people, items and permissions.",
 *     centered: true,
 *     band: "muted",
 * });
 */
export class SiteSection implements SiteSectionHandle
{
    private readonly options: SiteSectionOptions;
    private rootEl: HTMLElement | null;

    constructor(container: HTMLElement, options: SiteSectionOptions)
    {
        checkOptions(options);
        this.options = options;
        this.rootEl = this.buildRoot();
        container.appendChild(this.rootEl);
        logInfo("Created", options.band ?? "plain", options.prose ? "prose" : "wide");
    }

    /** Removes the section from the page. Idempotent. */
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
        const classes = ["sitesection"];
        if (this.options.band) { classes.push(BAND_CLASSES[this.options.band]); }
        if (this.options.prose) { classes.push("sitesection-prose"); }
        if (this.options.cssClass) { classes.push(this.options.cssClass); }
        const root = createElement("section", classes.join(" "));

        if (this.options.title !== undefined)
        {
            instanceCounter++;
            const titleId = this.options.titleId ?? `sitesection-${instanceCounter}-title`;
            root.setAttribute("aria-labelledby", titleId);
            root.appendChild(this.buildHeader(this.options.title, titleId));
        }

        const content = this.options.content;
        for (const node of content === undefined ? [] : Array.isArray(content) ? content : [content])
        {
            root.appendChild(node);
        }
        return root;
    }

    /**
     * The header. The title comes BEFORE the eyebrow, which the stylesheet
     * lifts above it, so the heading stays first in document order (S7).
     */
    private buildHeader(text: string, titleId: string): HTMLElement
    {
        const header = createElement("header",
            this.options.centered ? "sitesection-header sitesection-header-centered" : "sitesection-header");

        const title = createElement(`h${this.options.level ?? 2}`, "sitesection-title");
        title.id = titleId;
        title.textContent = text;
        header.appendChild(title);

        if (this.options.eyebrow !== undefined)
        {
            const eyebrow = createElement("p", "sitesection-eyebrow");
            eyebrow.textContent = this.options.eyebrow;
            header.appendChild(eyebrow);
        }

        if (this.options.lede !== undefined)
        {
            const lede = createElement("p", "sitesection-lede");
            lede.textContent = this.options.lede;
            header.appendChild(lede);
        }
        return header;
    }
}

// ============================================================================
// FACTORY
// ============================================================================

/**
 * ⚓ FUNCTION: createSiteSection
 * Renders a SiteSection into the container and returns its handle.
 */
export function createSiteSection(container: string | HTMLElement, options: SiteSectionOptions): SiteSectionHandle
{
    return new SiteSection(resolveContainer(container), options);
}

// ============================================================================
// GLOBAL EXPORTS
// ============================================================================

window.createSiteSection = createSiteSection;
