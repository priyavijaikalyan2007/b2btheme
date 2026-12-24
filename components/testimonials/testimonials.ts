/**
 * SPDX-FileCopyrightText: 2026 Priya Vijai Kalyan <priyavijai.kalyan2007@proton.me>
 * SPDX-License-Identifier: MIT
 */
/*
 * ----------------------------------------------------------------------------
 * ⚓ COMPONENT: Testimonials
 * 📜 PURPOSE: Customer quotes on a public page: one featured quote or a grid
 *             of up to three, each a figure tied to its source, with an
 *             optional photo, logo and link. Never a carousel.
 * 🔗 RELATES: [[LogoCloud]], [[SiteSection]], [[PageLayout]]
 * ⚡ FLOW: [Static page] -> [testimonials.css] -> [Quotes, no script]
 *         [Consumer App] -> [createTestimonials(c, options)] -> [Quotes]
 * ----------------------------------------------------------------------------
 */

// @entrypoint

// ============================================================================
// CONSTANTS
// ============================================================================

/** Log prefix for all console messages from this component. */
const LOG_PREFIX = "[Testimonials]";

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

/** The most quotes a grid holds (Q2). */
const MAX_GRID = 3;

// ============================================================================
// INTERFACES
// ============================================================================

/** One quote and its source. */
export interface TestimonialsItem
{
    /** The quote, as one paragraph of plain text, with no quotation marks: the stylesheet adds them. */
    quote: string;
    /** The person's name. */
    name: string;
    /** The person's role. */
    role?: string;
    /** The person's organization, shown after the role. */
    organization?: string;
    /** A photo of the person. It is decoration, since the caption names them. */
    photo?: string;
    /** The organization's logo, with an optional dark copy. It is decoration, since the caption names it. */
    logo?: { src: string; dark?: string };
    /** A link under the quote, such as "Read the story". */
    link?: { text: string; href: string };
}

/** Configuration options for the Testimonials component. */
export interface TestimonialsOptions
{
    /** The region's name, such as "What customers say". */
    label: string;
    /** One featured quote, or a grid of up to three. Default: "grid". */
    layout?: "grid" | "featured";
    /** The quotes: one for a featured layout, up to three for a grid. */
    items: TestimonialsItem[];
    /** Additional CSS class(es) on the root. */
    cssClass?: string;
}

/** The Testimonials surface a factory caller receives. */
export interface TestimonialsHandle
{
    /** Removes the quotes from the page. Idempotent. */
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
            + "Insert the element before creating the testimonials.");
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

function checkOptions(options: TestimonialsOptions): void
{
    if (typeof options.label !== "string" || options.label.length === 0)
    {
        throw new Error(`${LOG_PREFIX} label is required: it names the region, such as "What customers say".`);
    }
    if (!Array.isArray(options.items))
    {
        throw new Error(`${LOG_PREFIX} items is required: give the quotes as a list.`);
    }
    const layout = options.layout ?? "grid";
    if (layout !== "grid" && layout !== "featured")
    {
        throw new Error(`${LOG_PREFIX} layout "${layout}": the layouts are grid and featured.`);
    }
    if (layout === "featured" && options.items.length !== 1)
    {
        throw new Error(`${LOG_PREFIX} A featured layout holds one quote.`);
    }
    if (options.items.length > MAX_GRID)
    {
        throw new Error(`${LOG_PREFIX} A grid holds at most ${MAX_GRID} quotes.`);
    }
    for (const item of options.items)
    {
        if (typeof item.quote !== "string" || item.quote.length === 0
            || typeof item.name !== "string" || item.name.length === 0)
        {
            throw new Error(`${LOG_PREFIX} Each quote needs its text and the person's name.`);
        }
    }
}

// ============================================================================
// COMPONENT CLASS
// ============================================================================

/**
 * ⚓ COMPONENT: Testimonials
 *
 * The stylesheet is the contract: a static page that writes the README's
 * markup gets the same quotes with no script. `testimonials.test.ts`
 * compares each README block with this factory's markup.
 *
 * @example
 * createTestimonials("quotes-host", {
 *     label: "What customers say", layout: "featured",
 *     items: [{ quote: "Every change is in view.", name: "Sample Person", role: "Product lead",
 *               organization: "Example Corp" }],
 * });
 */
export class Testimonials implements TestimonialsHandle
{
    private readonly options: TestimonialsOptions;
    private rootEl: HTMLElement | null;

    constructor(container: HTMLElement, options: TestimonialsOptions)
    {
        checkOptions(options);
        this.options = options;
        this.rootEl = this.buildRoot();
        container.appendChild(this.rootEl);
        logInfo("Created", options.layout ?? "grid", options.items.length, "quotes");
    }

    /** Removes the quotes from the page. Idempotent. */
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
        const classes = ["testimonials", `testimonials-${o.layout ?? "grid"}`];
        if (o.cssClass) { classes.push(o.cssClass); }
        const root = createElement("section", classes.join(" "));
        root.setAttribute("aria-label", o.label);
        for (const item of o.items) { root.appendChild(this.buildItem(item)); }
        return root;
    }

    /** One quote: the quote, its source, then the logo and the link. */
    private buildItem(item: TestimonialsItem): HTMLElement
    {
        const figure = createElement("figure", "testimonials-item");
        const quote = createElement("blockquote", "testimonials-quote");
        quote.appendChild(textElement("p", item.quote));
        figure.appendChild(quote);

        const source = createElement("figcaption", "testimonials-source");
        if (item.photo !== undefined) { source.appendChild(this.image(item.photo, "testimonials-photo")); }
        source.appendChild(textElement("span", item.name, "testimonials-name"));
        const role = [item.role, item.organization].filter((p): p is string => p !== undefined).join(", ");
        if (role !== "") { source.appendChild(textElement("span", role, "testimonials-role")); }
        figure.appendChild(source);

        if (item.logo !== undefined)
        {
            const logo = createElement("div", "testimonials-logo");
            if (item.logo.dark === undefined)
            {
                logo.appendChild(this.image(item.logo.src));
            }
            else
            {
                logo.appendChild(this.image(item.logo.src, "testimonials-light"));
                logo.appendChild(this.image(item.logo.dark, "testimonials-dark"));
            }
            figure.appendChild(logo);
        }

        if (item.link !== undefined)
        {
            const more = createElement("p", "testimonials-more");
            const a = textElement("a", item.link.text, "testimonials-link");
            a.setAttribute("href", item.link.href);
            more.appendChild(a);
            figure.appendChild(more);
        }
        return figure;
    }

    /** A decorative image: the caption names the person and the organization. */
    private image(src: string, className?: string): HTMLElement
    {
        const img = createElement("img", className);
        img.setAttribute("src", src);
        img.setAttribute("alt", "");
        img.setAttribute("loading", "lazy");
        img.setAttribute("decoding", "async");
        return img;
    }
}

// ============================================================================
// FACTORY
// ============================================================================

/**
 * ⚓ FUNCTION: createTestimonials
 * Renders Testimonials into the container and returns its handle.
 */
export function createTestimonials(container: string | HTMLElement, options: TestimonialsOptions): TestimonialsHandle
{
    return new Testimonials(resolveContainer(container), options);
}

// ============================================================================
// GLOBAL EXPORTS
// ============================================================================

window.createTestimonials = createTestimonials;
