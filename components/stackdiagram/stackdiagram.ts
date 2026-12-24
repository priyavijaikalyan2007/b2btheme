/**
 * SPDX-FileCopyrightText: 2026 Priya Vijai Kalyan <priyavijai.kalyan2007@proton.me>
 * SPDX-License-Identifier: MIT
 */
/*
 * ----------------------------------------------------------------------------
 * ⚓ COMPONENT: StackDiagram
 * 📜 PURPOSE: A platform drawn as stacked layers in HTML and CSS: two to five
 *             layers, each a label and a row of items, one of them emphasized,
 *             and an optional rail across every layer.
 * 🔗 RELATES: [[SiteSection]], [[FeatureGrid]], [[PageLayout]]
 * ⚡ FLOW: [Static page] -> [stackdiagram.css] -> [A diagram, no script]
 *         [Consumer App] -> [createStackDiagram(c, options)] -> [A diagram]
 * ----------------------------------------------------------------------------
 */

// @entrypoint

// ============================================================================
// CONSTANTS
// ============================================================================

/** Log prefix for all console messages from this component. */
const LOG_PREFIX = "[StackDiagram]";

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

/** The fewest and the most layers a diagram draws (D1). */
const MIN_LAYERS = 2;
const MAX_LAYERS = 5;

/** Instance counter for unique caption ids. */
let instanceCounter = 0;

// ============================================================================
// INTERFACES
// ============================================================================

/** One item of a layer or of the rail. */
export interface StackDiagramItem
{
    /** The item's text. */
    text: string;
    /** The item's address. Without it, the item is plain text. */
    href?: string;
    /** A short label such as "Coming soon". It carries its meaning in its text. */
    badge?: string;
}

/** One layer, or the rail. */
export interface StackDiagramLayer
{
    /** The layer's label. */
    label: string;
    /** The layer's items. */
    items: StackDiagramItem[];
    /** The layer a page is about. At most one. Not on the rail. */
    emphasis?: boolean;
}

/** Configuration options for the StackDiagram component. */
export interface StackDiagramOptions
{
    /** Two to five layers, top to bottom. */
    layers: StackDiagramLayer[];
    /** A column on the right that spans every layer. */
    rail?: StackDiagramLayer;
    /** The caption under the diagram. It names the diagram. Give a caption or a label. */
    caption?: string;
    /** The caption's id. Default: a generated id. */
    captionId?: string;
    /** The diagram's name when it has no caption. Give a caption or a label. */
    label?: string;
    /** Additional CSS class(es) on the root. */
    cssClass?: string;
}

/** The StackDiagram surface a factory caller receives. */
export interface StackDiagramHandle
{
    /** Removes the diagram from the page. Idempotent. */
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
            + "Insert the element before creating the diagram.");
    }
    return found;
}

// ============================================================================
// CHECKS
// ============================================================================

function checkOptions(options: StackDiagramOptions): void
{
    const layers = options.layers;
    if (!Array.isArray(layers) || layers.length < MIN_LAYERS || layers.length > MAX_LAYERS)
    {
        throw new Error(`${LOG_PREFIX} layers is required: give ${MIN_LAYERS} to ${MAX_LAYERS} layers.`);
    }
    if (layers.filter(l => l.emphasis).length > 1)
    {
        throw new Error(`${LOG_PREFIX} At most one layer may be emphasized.`);
    }
    if (options.rail?.emphasis)
    {
        throw new Error(`${LOG_PREFIX} The rail cannot be emphasized: only a layer can.`);
    }
    if (options.caption === undefined && options.label === undefined)
    {
        throw new Error(`${LOG_PREFIX} Give a caption or a label, so the diagram has a name.`);
    }
    for (const layer of options.rail ? [...layers, options.rail] : layers)
    {
        if (typeof layer.label !== "string" || layer.label.length === 0 || !Array.isArray(layer.items))
        {
            throw new Error(`${LOG_PREFIX} Each layer and the rail need a label and a list of items.`);
        }
    }
}

// ============================================================================
// COMPONENT CLASS
// ============================================================================

/**
 * ⚓ COMPONENT: StackDiagram
 *
 * The stylesheet is the contract: a static page that writes the README's
 * markup gets the same diagram with no script. `stackdiagram.test.ts`
 * compares each README block with this factory's markup.
 *
 * @example
 * createStackDiagram("stack-host", {
 *     caption: "Apps run on one enterprise platform, built on the ontology.",
 *     layers: [
 *         { label: "Apps", items: [{ text: "Thinker", href: "/platform/thinker/" }] },
 *         { label: "Ontology", items: [{ text: "Types" }, { text: "Links" }] },
 *     ],
 * });
 */
export class StackDiagram implements StackDiagramHandle
{
    private readonly options: StackDiagramOptions;
    private rootEl: HTMLElement | null;

    constructor(container: HTMLElement, options: StackDiagramOptions)
    {
        checkOptions(options);
        this.options = options;
        this.rootEl = this.buildRoot();
        container.appendChild(this.rootEl);
        logInfo("Created", options.layers.length, "layers", options.rail ? "with a rail" : "");
    }

    /** Removes the diagram from the page. Idempotent. */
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
        const root = createElement("figure", o.cssClass ? `stackdiagram ${o.cssClass}` : "stackdiagram");
        const captionId = o.caption === undefined
            ? undefined
            : (o.captionId ?? `stackdiagram-${++instanceCounter}-caption`);
        if (captionId !== undefined)
        {
            root.setAttribute("aria-labelledby", captionId);
        }
        else
        {
            root.setAttribute("aria-label", o.label as string);
        }

        const layers = createElement("ol", "stackdiagram-layers");
        for (const layer of o.layers)
        {
            const li = createElement("li",
                layer.emphasis ? "stackdiagram-layer stackdiagram-layer-emphasis" : "stackdiagram-layer");
            this.fill(li, layer);
            layers.appendChild(li);
        }
        root.appendChild(layers);

        if (o.rail)
        {
            const rail = createElement("div", "stackdiagram-rail");
            this.fill(rail, o.rail);
            root.appendChild(rail);
        }

        if (captionId !== undefined)
        {
            const caption = createElement("figcaption");
            caption.id = captionId;
            caption.textContent = o.caption as string;
            root.appendChild(caption);
        }
        return root;
    }

    /** A layer's or the rail's label, then its items. */
    private fill(host: HTMLElement, layer: StackDiagramLayer): void
    {
        const label = createElement("p", "stackdiagram-label");
        label.textContent = layer.label;
        host.appendChild(label);

        const items = createElement("ul", "stackdiagram-items");
        for (const item of layer.items)
        {
            const li = createElement("li");
            if (item.href !== undefined)
            {
                const a = createElement("a");
                a.setAttribute("href", item.href);
                a.textContent = item.text;
                li.appendChild(a);
            }
            else
            {
                li.appendChild(document.createTextNode(item.text));
            }
            if (item.badge !== undefined)
            {
                const badge = createElement("span", "stackdiagram-badge");
                badge.textContent = item.badge;
                li.appendChild(document.createTextNode(" "));
                li.appendChild(badge);
            }
            items.appendChild(li);
        }
        host.appendChild(items);
    }
}

// ============================================================================
// FACTORY
// ============================================================================

/**
 * ⚓ FUNCTION: createStackDiagram
 * Renders a StackDiagram into the container and returns its handle.
 */
export function createStackDiagram(container: string | HTMLElement, options: StackDiagramOptions): StackDiagramHandle
{
    return new StackDiagram(resolveContainer(container), options);
}

// ============================================================================
// GLOBAL EXPORTS
// ============================================================================

window.createStackDiagram = createStackDiagram;
