/**
 * SPDX-FileCopyrightText: 2026 Priya Vijai Kalyan <priyavijai.kalyan2007@proton.me>
 * SPDX-License-Identifier: MIT
 */
/*
 * ----------------------------------------------------------------------------
 * ⚓ COMPONENT: SiteBackdrop
 * 📜 PURPOSE: A faint light and dark image fixed behind a whole public page,
 *             under every component, as decoration only.
 * 🔗 RELATES: [[SiteSection]], [[MarketingHero]], [[MediaFrame]], [[ThemeToggle]]
 * ⚡ FLOW: [Static page] -> [sitebackdrop.css] -> [Backdrop, no script]
 *         [Consumer App] -> [createSiteBackdrop(c, options)] -> [Backdrop]
 * ----------------------------------------------------------------------------
 */

// @entrypoint

// ============================================================================
// CONSTANTS
// ============================================================================

/** Log prefix for all console messages from this component. */
const LOG_PREFIX = "[SiteBackdrop]";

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

// ============================================================================
// INTERFACES
// ============================================================================

/** The backdrop's image, with an optional copy for the dark theme. */
export interface SiteBackdropImage
{
    /** The image for the light theme, or for both when there is no dark copy. */
    src: string;
    /** The image for the dark theme. */
    dark?: string;
    /** The image's own width, in pixels. */
    width: number;
    /** The image's own height, in pixels. */
    height: number;
}

/** Configuration options for the SiteBackdrop component. */
export interface SiteBackdropOptions
{
    /** The image, and its dark copy. */
    image: SiteBackdropImage;
    /** Additional CSS class(es) on the root. */
    cssClass?: string;
}

/** The SiteBackdrop surface a factory caller receives. */
export interface SiteBackdropHandle
{
    /** Removes the backdrop from the page. Idempotent. */
    destroy(): void;
    getElement(): HTMLElement | null;
}

// ============================================================================
// HELPERS
// ============================================================================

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
            + "Insert the element before creating the backdrop, or pass document.body.");
    }
    return found;
}

function checkOptions(options: SiteBackdropOptions): void
{
    const image = options.image;
    if (!image || typeof image.src !== "string" || image.src.length === 0)
    {
        throw new Error(`${LOG_PREFIX} image.src is required: the backdrop's image.`);
    }
    if (!(image.width > 0 && image.height > 0))
    {
        throw new Error(`${LOG_PREFIX} image.width and image.height are required: the image's own size, `
            + "so the browser reserves its space.");
    }
    if (document.querySelector(".sitebackdrop"))
    {
        throw new Error(`${LOG_PREFIX} The page already has a backdrop. One page has one.`);
    }
}

/** One of the backdrop's images: decoration, so its alternative text is empty. */
function buildImage(src: string, image: SiteBackdropImage, className?: string): HTMLImageElement
{
    const img = document.createElement("img");
    if (className) { img.className = className; }
    img.src = src;
    img.alt = "";
    img.width = image.width;
    img.height = image.height;
    img.setAttribute("decoding", "async");
    return img;
}

// ============================================================================
// COMPONENT CLASS
// ============================================================================

/**
 * ⚓ COMPONENT: SiteBackdrop
 *
 * The stylesheet is the contract: a static page that writes the README's
 * markup gets the same backdrop with no script. `sitebackdrop.test.ts`
 * compares the README block with this factory's markup.
 *
 * @example
 * createSiteBackdrop(document.body, {
 *     image: { src: "/art/backdrop-light.webp", dark: "/art/backdrop-dark.webp", width: 2048, height: 2048 },
 * });
 */
export class SiteBackdrop implements SiteBackdropHandle
{
    private rootEl: HTMLElement | null;

    constructor(container: HTMLElement, options: SiteBackdropOptions)
    {
        checkOptions(options);
        this.rootEl = this.buildRoot(options);
        // First in its container, so nothing on the page comes before it in the markup.
        container.prepend(this.rootEl);
        logInfo("Created", options.image.dark ? "with a dark copy" : "with one image");
    }

    /** Removes the backdrop from the page. Idempotent. */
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

    private buildRoot(options: SiteBackdropOptions): HTMLElement
    {
        const root = document.createElement("div");
        root.className = options.cssClass ? `sitebackdrop ${options.cssClass}` : "sitebackdrop";
        root.setAttribute("aria-hidden", "true");
        const image = options.image;
        if (image.dark === undefined)
        {
            root.appendChild(buildImage(image.src, image));
            return root;
        }
        root.appendChild(buildImage(image.src, image, "sitebackdrop-light"));
        root.appendChild(buildImage(image.dark, image, "sitebackdrop-dark"));
        return root;
    }
}

// ============================================================================
// FACTORY
// ============================================================================

/**
 * ⚓ FUNCTION: createSiteBackdrop
 * Puts a SiteBackdrop first in the container, usually document.body, and returns its handle.
 */
export function createSiteBackdrop(container: string | HTMLElement, options: SiteBackdropOptions): SiteBackdropHandle
{
    return new SiteBackdrop(resolveContainer(container), options);
}

// ============================================================================
// GLOBAL EXPORTS
// ============================================================================

window.createSiteBackdrop = createSiteBackdrop;
