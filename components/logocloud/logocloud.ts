/**
 * SPDX-FileCopyrightText: 2026 Priya Vijai Kalyan <priyavijai.kalyan2007@proton.me>
 * SPDX-License-Identifier: MIT
 */
/*
 * ----------------------------------------------------------------------------
 * ⚓ COMPONENT: LogoCloud
 * 📜 PURPOSE: A short heading and a row of organization logos on a public
 *             page, in one muted tone or full color, with a light and a dark
 *             copy for each logo that follows the theme.
 * 🔗 RELATES: [[MediaFrame]], [[SiteSection]], [[PageLayout]]
 * ⚡ FLOW: [Static page] -> [logocloud.css] -> [A row of logos, no script]
 *         [Consumer App] -> [createLogoCloud(c, options)] -> [A row of logos]
 * ----------------------------------------------------------------------------
 */

// @entrypoint

// ============================================================================
// CONSTANTS
// ============================================================================

/** Log prefix for all console messages from this component. */
const LOG_PREFIX = "[LogoCloud]";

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

/** The heading levels the title may take. The page chooses. */
const LEVELS = [2, 3, 4] as const;

/** Instance counter for unique title ids. */
let instanceCounter = 0;

// ============================================================================
// INTERFACES
// ============================================================================

/** One organization's logo. */
export interface LogoCloudLogo
{
    /** The organization's name: each image's alt text, and the link's name. */
    name: string;
    /** The logo, or the light theme's logo when `dark` is given. */
    src: string;
    /** The dark theme's logo. */
    dark?: string;
    /** The logo's width in pixels, so the page reserves its space. */
    width?: number;
    /** The logo's height in pixels, so the page reserves its space. */
    height?: number;
    /** The organization's page. Without it, the logo is not a link. */
    href?: string;
}

/** Configuration options for the LogoCloud component. */
export interface LogoCloudOptions
{
    /** The heading above the row, such as "Trusted by". It names the region. */
    title: string;
    /** The heading's id. Default: a generated id. */
    titleId?: string;
    /** The heading's level. Default: 2. */
    level?: 2 | 3 | 4;
    /** The logos. An empty list draws the heading only, before any logo may be named. */
    logos: LogoCloudLogo[];
    /** A line under the row, such as "and 40 more". */
    more?: string;
    /** Aligns the heading and the row left, in place of centered. Default: false. */
    start?: boolean;
    /** Shows each logo in its own colors, in place of one muted tone. Default: false. */
    color?: boolean;
    /** Additional CSS class(es) on the root. */
    cssClass?: string;
}

/** The LogoCloud surface a factory caller receives. */
export interface LogoCloudHandle
{
    /** Removes the logo cloud from the page. Idempotent. */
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
            + "Insert the element before creating the logo cloud.");
    }
    return found;
}

// ============================================================================
// CHECKS
// ============================================================================

function checkOptions(options: LogoCloudOptions): void
{
    if (typeof options.title !== "string" || options.title.length === 0)
    {
        throw new Error(`${LOG_PREFIX} title is required: it names the logo cloud.`);
    }
    if (options.level !== undefined && !(LEVELS as readonly number[]).includes(options.level))
    {
        throw new Error(`${LOG_PREFIX} level ${options.level}: the levels are ${LEVELS.join(", ")}.`);
    }
    if (!Array.isArray(options.logos))
    {
        throw new Error(`${LOG_PREFIX} logos is required: give the logos as a list.`);
    }
    for (const logo of options.logos)
    {
        if (typeof logo.name !== "string" || logo.name.length === 0)
        {
            throw new Error(`${LOG_PREFIX} Each logo needs the organization's name, its alt text.`);
        }
        if (typeof logo.src !== "string" || logo.src.length === 0)
        {
            throw new Error(`${LOG_PREFIX} "${logo.name}" needs a src.`);
        }
    }
}

// ============================================================================
// COMPONENT CLASS
// ============================================================================

/**
 * ⚓ COMPONENT: LogoCloud
 *
 * The stylesheet is the contract: a static page that writes the README's
 * markup gets the same row with no script. `logocloud.test.ts` compares each
 * README block with this factory's markup.
 *
 * @example
 * createLogoCloud("logos-host", {
 *     title: "Trusted by",
 *     logos: [{ name: "Example Corp", src: "/logos/example-light.svg", dark: "/logos/example-dark.svg" }],
 * });
 */
export class LogoCloud implements LogoCloudHandle
{
    private readonly options: LogoCloudOptions;
    private rootEl: HTMLElement | null;

    constructor(container: HTMLElement, options: LogoCloudOptions)
    {
        checkOptions(options);
        this.options = options;
        this.rootEl = this.buildRoot();
        container.appendChild(this.rootEl);
        logInfo("Created", options.logos.length, "logos", options.color ? "in color" : "muted");
    }

    /** Removes the logo cloud from the page. Idempotent. */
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
        const classes = ["logocloud"];
        if (o.start) { classes.push("logocloud-start"); }
        if (o.color) { classes.push("logocloud-color"); }
        if (o.cssClass) { classes.push(o.cssClass); }
        const root = createElement("section", classes.join(" "));
        const titleId = o.titleId ?? `logocloud-${++instanceCounter}-title`;
        root.setAttribute("aria-labelledby", titleId);

        const title = createElement(`h${o.level ?? 2}`, "logocloud-title");
        title.id = titleId;
        title.textContent = o.title;
        root.appendChild(title);

        const list = createElement("ul", "logocloud-list");
        for (const logo of o.logos) { list.appendChild(this.buildItem(logo)); }
        root.appendChild(list);

        if (o.more !== undefined)
        {
            const more = createElement("p", "logocloud-more");
            more.textContent = o.more;
            root.appendChild(more);
        }
        return root;
    }

    /** One logo: its image, or its light and dark images, in a link when it has an address. */
    private buildItem(logo: LogoCloudLogo): HTMLElement
    {
        const li = createElement("li", "logocloud-item");
        const host = logo.href === undefined ? li : createElement("a");
        if (logo.href !== undefined)
        {
            host.setAttribute("href", logo.href);
            li.appendChild(host);
        }
        if (logo.dark === undefined)
        {
            host.appendChild(this.buildImage(logo.src, logo));
        }
        else
        {
            host.appendChild(this.buildImage(logo.src, logo, "logocloud-light"));
            host.appendChild(this.buildImage(logo.dark, logo, "logocloud-dark"));
        }
        return li;
    }

    private buildImage(src: string, logo: LogoCloudLogo, className?: string): HTMLElement
    {
        const img = createElement("img", className);
        img.setAttribute("src", src);
        img.setAttribute("alt", logo.name);
        if (logo.width !== undefined) { img.setAttribute("width", String(logo.width)); }
        if (logo.height !== undefined) { img.setAttribute("height", String(logo.height)); }
        img.setAttribute("loading", "lazy");
        img.setAttribute("decoding", "async");
        return img;
    }
}

// ============================================================================
// FACTORY
// ============================================================================

/**
 * ⚓ FUNCTION: createLogoCloud
 * Renders a LogoCloud into the container and returns its handle.
 */
export function createLogoCloud(container: string | HTMLElement, options: LogoCloudOptions): LogoCloudHandle
{
    return new LogoCloud(resolveContainer(container), options);
}

// ============================================================================
// GLOBAL EXPORTS
// ============================================================================

window.createLogoCloud = createLogoCloud;
