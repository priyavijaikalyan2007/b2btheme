/**
 * SPDX-FileCopyrightText: 2026 Priya Vijai Kalyan <priyavijai.kalyan2007@proton.me>
 * SPDX-FileCopyrightText: 2026 Outcrop Inc
 * SPDX-License-Identifier: MIT
 */
/*
 * ----------------------------------------------------------------------------
 * ⚓ COMPONENT: HoverCard
 * 📜 PURPOSE: Informational floating card for rich-on-hover detail previews.
 *    Drop-in replacement for ad-hoc per-component tooltips (GraphCanvas,
 *    Timeline, TreeView). role="tooltip" + aria-describedby + pointer-events
 *    none. Yields to ContextMenu via native contextmenu DOM event.
 * 🔗 RELATES: [[ContextMenu]], [[PropertyInspector]], [[GraphCanvas]]
 * ⚡ FLOW: [Consumer] -> [createHoverCard] -> [show/hide] -> [HoverCardHandle]
 * 📎 SPEC: specs/hovercard.prd.md · ADR-125
 * ----------------------------------------------------------------------------
 */

// @entrypoint

// ============================================================================
// CONSTANTS
// ============================================================================

/** Log prefix for all console messages from this component. */
const LOG_PREFIX = "[HoverCard]";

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

function logDebug(...a: unknown[]): void
{
    if (_lu && typeof _lu.debug === "function")
    {
        _lu.debug(...a);
    }
    else
    {
        _dbg() && console.debug(new Date().toISOString(), "[DEBUG]", LOG_PREFIX, ...a);
    }
}

function logWarn(...a: unknown[]): void
{
    if (_lu && typeof _lu.warn === "function")
    {
        _lu.warn(...a);
    }
    else
    {
        console.warn(new Date().toISOString(), "[WARN]", LOG_PREFIX, ...a);
    }
}

/** True when the page asks for trace output. Read on every call. LOG-6. */
function _trc(): boolean { return !!window.__ebt_trace_logging; }

/** Emits a trace log. High-frequency handlers only. */
function logTrace(...a: unknown[]): void
{
    if (_lu && typeof _lu.trace === "function")
    {
        _lu.trace(...a);
    }
    else
    {
        _trc() && console.debug(new Date().toISOString(), "[TRACE]", LOG_PREFIX, ...a);
    }
}

// LOG-4a DECLARES THE SHIM PREAMBLE IN EVERY COMPONENT, whether it calls
// every level or not, so a developer adding a log line never has to wire
// one up. `noUnusedLocals` is on (UNUSED-1), and this reference is what
// says that uniformity is deliberate rather than an oversight. Deleting a
// shim to silence the compiler is the wrong repair: `dynamicVerboseShims`
// holds the logDebug and logTrace population as a floor, and the preamble
// is the contract FRONTEND_LOGGING.md section 1.1 states.
void [logWarn, logDebug, logTrace];

/** Default delay before opening (ms). */
const DEFAULT_OPEN_DELAY = 250;

/** Default delay before closing (ms). */
const DEFAULT_CLOSE_DELAY = 100;

/** Default maximum property rows shown before "+N more" summary. */
const DEFAULT_MAX_PROPERTIES = 5;

/** Default offset between anchor and card (px). */
const DEFAULT_OFFSET = 8;

/** Default maximum height of the card. */
const DEFAULT_MAX_HEIGHT = 320;

/** Viewport edge margin for clamping (px). */
const VIEWPORT_MARGIN = 8;

/** Character cap for property values before ellipsis truncation. */
const PROPERTY_VALUE_CAP = 160;

/** Description line clamp. */
const DESCRIPTION_LINE_CLAMP = 3;

/** Monotonic id counter for aria-describedby wiring. */
let hoverCardIdSeq = 0;

// ============================================================================
// INTERFACES
// ============================================================================

/** Structured content for the default card renderer. */
export interface HoverCardContent
{
    /** Header title line. Omitted when absent. */
    title?: string;
    /** Secondary dimmer line below the title (e.g. type key). */
    subtitle?: string;
    /** Bootstrap Icons class (e.g. "bi-diagram-3") or empty for color dot only. */
    icon?: string;
    /** CSS color for the icon/colored dot. */
    iconColor?: string;
    /** Optional status badge. */
    badge?: { text: string; variant?: "success" | "warning" | "danger" | "info" | "secondary" };
    /** Key/value rows. First `maxProperties` shown; remainder summarized. */
    properties?: Array<{ key: string; value: string }>;
    /** Free-form multi-line description. Rendered via textContent. */
    description?: string;
    /** Optional footer — string or caller-owned HTMLElement. */
    footer?: string | HTMLElement;
}

/** Union of supported content inputs. */
export type HoverCardInput = HoverCardContent | HTMLElement | string;

/**
 * Anchor can be an element (preferred — HTMLElement or SVGElement, anything
 * with getBoundingClientRect) or a rect-like for synthetic anchors.
 */
export type HoverCardAnchor =
    | Element
    | DOMRect
    | { x: number; y: number; width: number; height: number };

/** Configuration for a HoverCard instance. */
export interface HoverCardOptions
{
    /** Portal root for the card element. Default: document.body. */
    container?: HTMLElement;
    /** Placement relative to the anchor. Default: "auto". */
    placement?: "auto" | "top" | "bottom" | "left" | "right";
    /** Cross-axis alignment relative to the anchor. Default: "center". */
    align?: "start" | "center" | "end";
    /** Gap between anchor and card (px). Default: 8. */
    offset?: number;
    /** Delay before opening (ms). Default: 250. */
    openDelay?: number;
    /** Delay before closing (ms). Default: 100. */
    closeDelay?: number;
    /** Maximum property rows rendered. Default: 5. */
    maxProperties?: number;
    /** Maximum card height. Default: 320 (px). Accepts number or CSS value. */
    maxHeight?: number | string;
    /** Overflow cue when content exceeds maxHeight. Default: "fade". */
    overflowHint?: "fade" | "none";
    /** Extra class name appended to root. */
    className?: string;
    /** Fires when the card becomes visible. */
    onShow?: (anchor: HoverCardAnchor) => void;
    /** Fires when the card hides. */
    onHide?: () => void;
}

/** How show() opens the card. */
export interface HoverCardShowOptions
{
    /**
     * Open at once, and close on a tap or click outside the card and the anchor, as well as on Escape, a
     * scroll and a resize. For a card a person opened with a tap, since no hover will move away to close it
     * (TOUCH_EXPERIENCE.md section 8). Default: false.
     */
    pinned?: boolean;
}

/** Public handle returned by createHoverCard. */
export interface HoverCardHandle
{
    /** Show or update the card anchored to `anchor` with `content`. */
    show(anchor: HoverCardAnchor, content: HoverCardInput, opts?: HoverCardShowOptions): void;
    /** Hide the card (after closeDelay). */
    hide(): void;
    /** Replace content without moving the card. */
    update(content: HoverCardInput): void;
    /** Recompute position against current anchor. */
    reposition(): void;
    /** Whether the card is currently visible. */
    isOpen(): boolean;
    /** Returns the root element (creating it if needed). Escape hatch for tests. */
    getElement(): HTMLElement;
    /** Tear down all listeners and remove the card from the DOM. */
    destroy(): void;
}

// ============================================================================
// DOM HELPERS
// ============================================================================

/** Create an element with an optional class name. */
function createEl(tag: string, className?: string): HTMLElement
{
    const el = document.createElement(tag);

    if (className)
    {
        el.className = className;
    }

    return el;
}

/** Set multiple attributes on an element. */
function setAttr(el: HTMLElement, attrs: Record<string, string>): void
{
    for (const [k, v] of Object.entries(attrs))
    {
        el.setAttribute(k, v);
    }
}

/** Truncate long strings with a single-ellipsis tail. Returns original if short. */
function ellipsize(value: string, cap: number): string
{
    if (value.length <= cap)
    {
        return value;
    }

    return value.slice(0, Math.max(0, cap - 1)) + "\u2026";
}

/** Walk parents collecting scroll ancestors. */
function scrollAncestors(el: Element): Array<EventTarget>
{
    const result: Array<EventTarget> = [];
    let node: Element | null = el.parentElement;

    while (node && node !== document.body)
    {
        const style = getComputedStyle(node);
        const overflow = style.overflow + style.overflowY + style.overflowX;

        if (/auto|scroll|overlay/.test(overflow))
        {
            result.push(node);
        }

        node = node.parentElement;
    }

    result.push(window);
    return result;
}

// ============================================================================
// CONTENT RENDERING
// ============================================================================

/**
 * Render a HoverCardContent object into DOM. Caller owns the returned root
 * and must replace the body element when `update` is called.
 */
export function renderCardContent(
    content: HoverCardContent,
    maxProperties: number
): HTMLElement
{
    const body = createEl("div", "hovercard-body");

    appendHeader(body, content);
    appendBadge(body, content);
    appendProperties(body, content, maxProperties);
    appendDescription(body, content);
    appendFooter(body, content);

    return body;
}

/** Header row: icon + title + optional subtitle. */
function appendHeader(body: HTMLElement, content: HoverCardContent): void
{
    if (!content.title && !content.subtitle && !content.icon)
    {
        return;
    }

    const header = createEl("div", "hovercard-header");

    if (content.icon || content.iconColor)
    {
        header.appendChild(buildHeaderIcon(content));
    }

    header.appendChild(buildTitleBlock(content));
    body.appendChild(header);
}

/** Icon swatch (colored dot or Bootstrap Icons glyph) for the header. */
function buildHeaderIcon(content: HoverCardContent): HTMLElement
{
    const icon = createEl("span", "hovercard-icon");

    if (content.iconColor)
    {
        icon.style.color = content.iconColor;
    }

    if (content.icon)
    {
        const inner = createEl("i", content.icon);
        setAttr(inner, { "aria-hidden": "true" });
        icon.appendChild(inner);
    }
    else
    {
        icon.classList.add("hovercard-icon-dot");
    }

    return icon;
}

/** Title + subtitle column for the header. */
function buildTitleBlock(content: HoverCardContent): HTMLElement
{
    const titleBlock = createEl("div", "hovercard-title-block");

    if (content.title)
    {
        const title = createEl("div", "hovercard-title");
        title.textContent = content.title;
        titleBlock.appendChild(title);
    }

    if (content.subtitle)
    {
        const sub = createEl("div", "hovercard-subtitle");
        sub.textContent = content.subtitle;
        titleBlock.appendChild(sub);
    }

    return titleBlock;
}

/** Badge row: status pill. */
function appendBadge(body: HTMLElement, content: HoverCardContent): void
{
    if (!content.badge || !content.badge.text)
    {
        return;
    }

    const variant = content.badge.variant ?? "secondary";
    const badge = createEl("span", `hovercard-badge badge bg-${variant}`);
    badge.textContent = content.badge.text;
    body.appendChild(badge);
}

/** Properties block: key/value rows with truncation. */
function appendProperties(
    body: HTMLElement,
    content: HoverCardContent,
    maxProperties: number
): void
{
    if (!content.properties || content.properties.length === 0)
    {
        return;
    }

    const list = createEl("dl", "hovercard-properties");
    const visible = content.properties.slice(0, maxProperties);

    for (const entry of visible)
    {
        list.appendChild(renderPropertyRow(entry));
    }

    const overflow = content.properties.length - visible.length;
    if (overflow > 0)
    {
        list.appendChild(renderPropertyOverflow(overflow));
    }

    body.appendChild(list);
}

/** One dt/dd pair for a properties-block row. */
function renderPropertyRow(entry: { key: string; value: string }): HTMLElement
{
    const row = createEl("div", "hovercard-property");
    const dt = createEl("dt", "hovercard-property-key");
    const dd = createEl("dd", "hovercard-property-value");

    dt.textContent = entry.key;
    dd.textContent = ellipsize(entry.value, PROPERTY_VALUE_CAP);
    setAttr(dd, { title: entry.value });

    row.appendChild(dt);
    row.appendChild(dd);
    return row;
}

/** "+N more" trailer row for properties that exceeded maxProperties. */
function renderPropertyOverflow(overflow: number): HTMLElement
{
    const more = createEl("div", "hovercard-property-more");
    more.textContent = `+${overflow} more`;
    return more;
}

/** Description paragraph — multi-line, CSS-clamped. */
function appendDescription(body: HTMLElement, content: HoverCardContent): void
{
    if (!content.description)
    {
        return;
    }

    const desc = createEl("p", "hovercard-description");
    setAttr(desc, { style: `--hovercard-desc-clamp: ${DESCRIPTION_LINE_CLAMP};` });
    desc.textContent = content.description;
    body.appendChild(desc);
}

/** Footer row: string or caller-owned HTMLElement. */
function appendFooter(body: HTMLElement, content: HoverCardContent): void
{
    if (!content.footer)
    {
        return;
    }

    const footer = createEl("div", "hovercard-footer");

    if (typeof content.footer === "string")
    {
        footer.textContent = content.footer;
    }
    else
    {
        footer.appendChild(content.footer);
    }

    body.appendChild(footer);
}

/** Build a body node for the escape-hatch path (HTMLElement or string). */
function renderEscapeBody(content: HTMLElement | string): HTMLElement
{
    const wrap = createEl("div", "hovercard-body hovercard-body-custom");

    if (typeof content === "string")
    {
        const p = createEl("div", "hovercard-body-plain");
        p.textContent = content;
        wrap.appendChild(p);
    }
    else
    {
        wrap.appendChild(content);
    }

    return wrap;
}

// ============================================================================
// POSITIONING
// ============================================================================

/** A rect usable by the positioning engine. */
interface Rect { x: number; y: number; width: number; height: number }

/** Pure placement result (viewport-space). */
export interface PositionResult
{
    x: number;
    y: number;
    placement: "top" | "bottom" | "left" | "right";
}

/** Normalize any anchor into a Rect in viewport coordinates. */
export function resolveAnchorRect(anchor: HoverCardAnchor): Rect
{
    // Covers HTMLElement AND SVGElement — both descend from Element and both
    // implement getBoundingClientRect(). Important for GraphCanvas/DiagramEngine,
    // where the hovered anchor is an SVG <g> node.
    if (anchor instanceof Element)
    {
        const r = anchor.getBoundingClientRect();
        return { x: r.left, y: r.top, width: r.width, height: r.height };
    }

    const maybeRect = anchor as DOMRect;
    if (typeof maybeRect.left === "number" && typeof maybeRect.top === "number")
    {
        return { x: maybeRect.left, y: maybeRect.top, width: maybeRect.width, height: maybeRect.height };
    }

    const plain = anchor as { x: number; y: number; width: number; height: number };
    return { x: plain.x, y: plain.y, width: plain.width, height: plain.height };
}

/**
 * Try a specific placement. The primary axis (vertical for top/bottom,
 * horizontal for left/right) must fit; the cross axis is clamped into the
 * viewport. Returns null only when the primary axis can't fit at all.
 */
function tryPlace(
    anchor: Rect,
    card: { width: number; height: number },
    placement: "top" | "bottom" | "left" | "right",
    align: "start" | "center" | "end",
    offset: number,
    viewport: { width: number; height: number }
): PositionResult | null
{
    const raw = rawPlacement(anchor, card, placement, align, offset);
    const fits = primaryFits(raw, placement, card, viewport);

    if (!fits)
    {
        return null;
    }

    return clampToViewport({ x: raw.x, y: raw.y, placement }, card, viewport);
}

/** Unclamped (x,y) candidate for the requested placement + alignment. */
function rawPlacement(
    anchor: Rect,
    card: { width: number; height: number },
    placement: "top" | "bottom" | "left" | "right",
    align: "start" | "center" | "end",
    offset: number
): { x: number; y: number }
{
    if (placement === "bottom" || placement === "top")
    {
        return verticalPlacement(anchor, card, placement, align, offset);
    }

    return horizontalPlacement(anchor, card, placement, align, offset);
}

function verticalPlacement(
    anchor: Rect,
    card: { width: number; height: number },
    placement: "top" | "bottom",
    align: "start" | "center" | "end",
    offset: number
): { x: number; y: number }
{
    const x = alignAcross(anchor.x, anchor.width, card.width, align);
    const y = placement === "bottom"
        ? anchor.y + anchor.height + offset
        : anchor.y - card.height - offset;
    return { x, y };
}

function horizontalPlacement(
    anchor: Rect,
    card: { width: number; height: number },
    placement: "left" | "right",
    align: "start" | "center" | "end",
    offset: number
): { x: number; y: number }
{
    const y = alignAcross(anchor.y, anchor.height, card.height, align);
    const x = placement === "right"
        ? anchor.x + anchor.width + offset
        : anchor.x - card.width - offset;
    return { x, y };
}

/** Whether the primary axis for a placement fits in the viewport. */
function primaryFits(
    raw: { x: number; y: number },
    placement: "top" | "bottom" | "left" | "right",
    card: { width: number; height: number },
    viewport: { width: number; height: number }
): boolean
{
    if (placement === "bottom") { return raw.y + card.height <= viewport.height - VIEWPORT_MARGIN; }
    if (placement === "top")    { return raw.y >= VIEWPORT_MARGIN; }
    if (placement === "right")  { return raw.x + card.width <= viewport.width - VIEWPORT_MARGIN; }
    return raw.x >= VIEWPORT_MARGIN;
}

/** Compute cross-axis offset for a given alignment. */
function alignAcross(
    anchorStart: number,
    anchorSize: number,
    cardSize: number,
    align: "start" | "center" | "end"
): number
{
    if (align === "start")
    {
        return anchorStart;
    }

    if (align === "end")
    {
        return anchorStart + anchorSize - cardSize;
    }

    return anchorStart + (anchorSize - cardSize) / 2;
}

/** Clamp a candidate into the viewport, preserving placement. */
function clampToViewport(
    pos: PositionResult,
    card: { width: number; height: number },
    viewport: { width: number; height: number }
): PositionResult
{
    const x = Math.max(
        VIEWPORT_MARGIN,
        Math.min(pos.x, viewport.width - card.width - VIEWPORT_MARGIN)
    );
    const y = Math.max(
        VIEWPORT_MARGIN,
        Math.min(pos.y, viewport.height - card.height - VIEWPORT_MARGIN)
    );

    return { x, y, placement: pos.placement };
}

/** Pure compute: returns viewport-space x/y and the chosen placement. */
export function computePosition(
    anchor: Rect,
    card: { width: number; height: number },
    placement: HoverCardOptions["placement"],
    align: "start" | "center" | "end",
    offset: number,
    viewport: { width: number; height: number }
): PositionResult
{
    const order = placementChain(placement);

    for (const candidate of order)
    {
        const hit = tryPlace(anchor, card, candidate, align, offset, viewport);
        if (hit)
        {
            return hit;
        }
    }

    const fallback: PositionResult = {
        x: anchor.x + anchor.width / 2 - card.width / 2,
        y: anchor.y + anchor.height + offset,
        placement: "bottom",
    };

    return clampToViewport(fallback, card, viewport);
}

/** Resolve placement preference into an ordered attempt chain. */
function placementChain(
    pref: HoverCardOptions["placement"]
): Array<"top" | "bottom" | "left" | "right">
{
    if (pref === "top")
    {
        return ["top", "bottom", "right", "left"];
    }

    if (pref === "bottom" || !pref || pref === "auto")
    {
        return ["bottom", "top", "right", "left"];
    }

    if (pref === "left")
    {
        return ["left", "right", "bottom", "top"];
    }

    return ["right", "left", "bottom", "top"];
}

// ============================================================================
// INTERNAL STATE
// ============================================================================

interface CardState
{
    options: Required<Omit<HoverCardOptions, "container" | "className" | "onShow" | "onHide">>
        & Pick<HoverCardOptions, "container" | "className" | "onShow" | "onHide">;
    rootEl: HTMLElement | null;
    bodyEl: HTMLElement | null;
    anchor: HoverCardAnchor | null;
    content: HoverCardInput | null;
    open: boolean;
    /** Opened by a tap, so it waits for a tap outside rather than a hover away. */
    pinned: boolean;
    destroyed: boolean;
    openTimer: number;
    closeTimer: number;
    anchorRafId: number;
    attachedAnchorEl: HTMLElement | null;
    id: string;
    listeners: Array<{ target: EventTarget; type: string; fn: EventListener; opts?: AddEventListenerOptions }>;
    globalListeners: Array<{ target: EventTarget; type: string; fn: EventListener; opts?: AddEventListenerOptions }>;
}

function buildState(options: HoverCardOptions | undefined): CardState
{
    return {
        options: resolveOptions(options ?? {}),
        rootEl: null,
        bodyEl: null,
        anchor: null,
        content: null,
        open: false,
        pinned: false,
        destroyed: false,
        openTimer: 0,
        closeTimer: 0,
        anchorRafId: 0,
        attachedAnchorEl: null,
        id: `hovercard-${++hoverCardIdSeq}`,
        listeners: [],
        globalListeners: [],
    };
}

/** Fill in defaults for any omitted HoverCardOptions fields. */
function resolveOptions(opts: HoverCardOptions): CardState["options"]
{
    return {
        container: opts.container,
        placement: opts.placement ?? "auto",
        align: opts.align ?? "center",
        offset: opts.offset ?? DEFAULT_OFFSET,
        openDelay: opts.openDelay ?? DEFAULT_OPEN_DELAY,
        closeDelay: opts.closeDelay ?? DEFAULT_CLOSE_DELAY,
        maxProperties: opts.maxProperties ?? DEFAULT_MAX_PROPERTIES,
        maxHeight: opts.maxHeight ?? DEFAULT_MAX_HEIGHT,
        overflowHint: opts.overflowHint ?? "fade",
        className: opts.className,
        onShow: opts.onShow,
        onHide: opts.onHide,
    };
}

// ============================================================================
// FACTORY
// ============================================================================

// ⚓ createHoverCard
/**
 * Create a HoverCard instance. The card DOM is lazily created on first show.
 * Hosts managing many anchors (e.g. GraphCanvas) should create one handle
 * and wire multiple anchors via attachHoverCard(..., { shared }).
 */
export function createHoverCard(options?: HoverCardOptions): HoverCardHandle
{
    // ERR-1. `?? document.body` collapsed two different things. An omitted
    // container is a caller who said nothing, and the README documents
    // document.body for that. An explicit null is a caller who resolved a
    // container and did not get one, which is the ERR-1 case.
    // Object.is rather than `=== null`, which TypeScript rejects as an
    // impossible comparison against `HTMLElement | undefined`. The null
    // arrives from JavaScript consumers and from getElementById, which
    // the declared type does not describe. Key presence is the WRONG
    // test here: `{ ...defaults, container: cfg.container }` is the
    // ordinary way to compose options, and it sets the key to undefined.
    if (Object.is(options?.container, null))
    {
        throw new Error(
            `${LOG_PREFIX} options.container was null. `
            + "Pass the portal element, or omit the option to use document.body.");
    }

    const state = buildState(options);
    attachGlobalListeners(state);
    logDebug("created", state.id);

    return {
        show: (anchor, content, opts) => showCard(state, anchor, content, opts?.pinned ?? false),
        hide: () => hideCard(state, "api"),
        update: (content) => updateCard(state, content),
        reposition: () => repositionCard(state),
        isOpen: () => state.open,
        getElement: () => ensureRoot(state),
        destroy: () => destroyCard(state),
    };
}

// ============================================================================
// LIFECYCLE
// ============================================================================

/** Build the root card element on first use. */
function ensureRoot(state: CardState): HTMLElement
{
    if (state.rootEl)
    {
        return state.rootEl;
    }

    if (state.destroyed)
    {
        throw new Error(`${LOG_PREFIX} handle is destroyed`);
    }

    const root = buildRootElement(state);
    const body = createEl("div", "hovercard-body-slot");
    root.appendChild(body);
    state.bodyEl = body;

    const container = state.options.container ?? document.body;
    container.appendChild(root);
    state.rootEl = root;

    return root;
}

/** Construct the bare root element with attrs, classes, and inline style. */
function buildRootElement(state: CardState): HTMLElement
{
    const root = createEl("div", "hovercard");
    setAttr(root, {
        role: "tooltip",
        "aria-live": "polite",
        id: state.id,
    });

    if (state.options.className)
    {
        root.classList.add(state.options.className);
    }

    if (state.options.overflowHint === "none")
    {
        root.classList.add("hovercard-no-fade");
    }

    root.style.position = "fixed";
    root.style.visibility = "hidden";
    root.style.maxHeight = normalizeCssSize(state.options.maxHeight);
    return root;
}

function normalizeCssSize(value: number | string): string
{
    if (typeof value === "number")
    {
        return `${value}px`;
    }

    return value;
}

/**
 * Show or update the card. If already open for a different anchor, the card
 * updates in place (no close/reopen flash).
 */
function showCard(state: CardState, anchor: HoverCardAnchor, content: HoverCardInput, pinned: boolean): void
{
    if (state.destroyed)
    {
        logWarn("show() on destroyed handle");
        return;
    }

    state.anchor = anchor;
    state.content = content;
    state.pinned = pinned;

    if (state.closeTimer)
    {
        clearTimeout(state.closeTimer);
        state.closeTimer = 0;
    }

    if (state.open)
    {
        renderAndPosition(state);
        // The listeners hold the anchor and whether the card is pinned, and both can change here.
        attachOpenListeners(state);
        return;
    }

    if (state.openTimer)
    {
        clearTimeout(state.openTimer);
        state.openTimer = 0;
    }

    // A tap asked for the card, so it opens at once rather than after a hover delay.
    if (pinned)
    {
        openNow(state);
        return;
    }

    const delay = state.options.openDelay;
    state.openTimer = window.setTimeout(() => openNow(state), delay);
}

/** Perform the actual open — render, position, show. */
function openNow(state: CardState): void
{
    state.openTimer = 0;

    if (state.destroyed || !state.anchor || state.content == null)
    {
        return;
    }

    renderAndPosition(state);
    const root = ensureRoot(state);
    root.classList.add("hovercard-open");
    root.style.visibility = "visible";
    state.open = true;

    attachOpenListeners(state);
    startAnchorWatch(state);
    state.options.onShow?.(state.anchor);
    logDebug("show", state.id);
}

/** Render current content and apply position. */
function renderAndPosition(state: CardState): void
{
    ensureRoot(state);

    if (state.bodyEl)
    {
        state.bodyEl.replaceChildren();
        const rendered = renderContent(state.content as HoverCardInput, state.options.maxProperties);
        state.bodyEl.appendChild(rendered);
    }

    applyPlacement(state);
}

/** Dispatch rendering to the correct path (declarative vs escape hatch). */
function renderContent(input: HoverCardInput, maxProperties: number): HTMLElement
{
    if (input instanceof HTMLElement || typeof input === "string")
    {
        return renderEscapeBody(input);
    }

    return renderCardContent(input, maxProperties);
}

/** Compute and apply position against the current anchor. */
function applyPlacement(state: CardState): void
{
    if (!state.rootEl || !state.anchor)
    {
        return;
    }

    const anchorRect = resolveAnchorRect(state.anchor);
    const cardSize = { width: state.rootEl.offsetWidth || 280, height: state.rootEl.offsetHeight || 120 };
    const viewport = { width: window.innerWidth, height: window.innerHeight };

    const pos = computePosition(
        anchorRect,
        cardSize,
        state.options.placement,
        state.options.align,
        state.options.offset,
        viewport
    );

    state.rootEl.style.left = `${Math.round(pos.x)}px`;
    state.rootEl.style.top = `${Math.round(pos.y)}px`;
    state.rootEl.dataset.placement = pos.placement;
}

/** Hide the card (after closeDelay unless immediate). */
function hideCard(state: CardState, reason: string, immediate = false): void
{
    if (state.openTimer)
    {
        clearTimeout(state.openTimer);
        state.openTimer = 0;
    }

    if (!state.open && !state.openTimer)
    {
        return;
    }

    if (immediate)
    {
        closeNow(state, reason);
        return;
    }

    if (state.closeTimer)
    {
        return;
    }

    state.closeTimer = window.setTimeout(() => closeNow(state, reason), state.options.closeDelay);
}

function closeNow(state: CardState, reason: string): void
{
    state.closeTimer = 0;

    if (!state.rootEl)
    {
        return;
    }

    state.rootEl.classList.remove("hovercard-open");
    state.rootEl.style.visibility = "hidden";
    state.open = false;
    state.pinned = false;
    stopAnchorWatch(state);
    detachOpenListeners(state);
    state.options.onHide?.();
    logDebug("hide", state.id, reason);
}

/** Replace content in-place without moving. */
function updateCard(state: CardState, content: HoverCardInput): void
{
    state.content = content;

    if (!state.open)
    {
        return;
    }

    renderAndPosition(state);
}

/** Recompute position without changing content. */
function repositionCard(state: CardState): void
{
    if (!state.open)
    {
        return;
    }

    applyPlacement(state);
}

function destroyCard(state: CardState): void
{
    if (state.destroyed)
    {
        return;
    }

    closeNow(state, "destroy");
    detachGlobalListeners(state);

    if (state.rootEl && state.rootEl.parentElement)
    {
        state.rootEl.parentElement.removeChild(state.rootEl);
    }

    state.rootEl = null;
    state.bodyEl = null;
    state.destroyed = true;
    logDebug("destroy", state.id);
}

// ============================================================================
// LISTENERS
// ============================================================================

/** Listeners always present for the handle's lifetime. */
function attachGlobalListeners(state: CardState): void
{
    const onNativeContext = (): void => hideCard(state, "native-contextmenu", true);
    const onYield = (): void => hideCard(state, "yield-event", true);

    addTracked(state.globalListeners, document, "contextmenu", onNativeContext, { capture: true });
    addTracked(state.globalListeners, document, "hovercard:yield", onYield, {});
}

/** Listeners installed on show, removed on hide. */
function attachOpenListeners(state: CardState): void
{
    detachOpenListeners(state);

    const onKey = (ev: Event): void =>
    {
        const ke = ev as KeyboardEvent;
        // Chrome autofill sends a keydown with no key (#283).
        if (typeof ke.key !== "string") { return; }
        logTrace("keydown handler:", { key: ke.key.length > 1 ? ke.key : "(char)", ctrl: ke.ctrlKey });
        if (ke.key === "Escape")
        {
            hideCard(state, "escape", true);
        }
    };
    const onScroll = (): void =>
    {
        // No payload. Reading scrollTop here forces the layout that a
        // scroll handler exists to avoid.
        logTrace("scroll handler");
        hideCard(state, "scroll", true);
    };
    const onResize = (): void =>
    {
        logTrace("resize handler");
        hideCard(state, "resize", true);
    };

    addTracked(state.listeners, document, "keydown", onKey, {});
    addTracked(state.listeners, window, "resize", onResize, { passive: true });

    if (state.pinned)
    {
        const onOutside = (ev: Event): void =>
        {
            const target = ev.target as Node | null;
            const anchorEl = state.anchor instanceof Element ? state.anchor : null;
            if (target && (state.rootEl?.contains(target) || anchorEl?.contains(target))) { return; }
            hideCard(state, "outside", true);
        };
        addTracked(state.listeners, document, "pointerdown", onOutside, { capture: true });
    }

    if (state.anchor instanceof Element)
    {
        for (const target of scrollAncestors(state.anchor))
        {
            addTracked(state.listeners, target, "scroll", onScroll, { passive: true, capture: true });
        }
    }
    else
    {
        addTracked(state.listeners, window, "scroll", onScroll, { passive: true, capture: true });
    }
}

function detachOpenListeners(state: CardState): void
{
    for (const l of state.listeners)
    {
        l.target.removeEventListener(l.type, l.fn, l.opts);
    }
    state.listeners = [];
}

function detachGlobalListeners(state: CardState): void
{
    for (const l of state.globalListeners)
    {
        l.target.removeEventListener(l.type, l.fn, l.opts);
    }
    state.globalListeners = [];
}

function addTracked(
    bucket: CardState["listeners"],
    target: EventTarget,
    type: string,
    fn: EventListener,
    opts: AddEventListenerOptions
): void
{
    target.addEventListener(type, fn, opts);
    bucket.push({ target, type, fn, opts });
}

// ============================================================================
// ANCHOR WATCH
// ============================================================================

/** Poll (via rAF) so the card hides if the anchor element is detached. */
function startAnchorWatch(state: CardState): void
{
    stopAnchorWatch(state);

    const tick = (): void =>
    {
        if (!state.open)
        {
            return;
        }

        const el = state.anchor instanceof Element ? state.anchor : null;
        if (el && !document.contains(el))
        {
            hideCard(state, "anchor-detached", true);
            return;
        }

        state.anchorRafId = requestAnimationFrame(tick);
    };

    state.anchorRafId = requestAnimationFrame(tick);
}

function stopAnchorWatch(state: CardState): void
{
    if (state.anchorRafId)
    {
        cancelAnimationFrame(state.anchorRafId);
        state.anchorRafId = 0;
    }
}

// ============================================================================
// attachHoverCard HELPER
// ============================================================================

/** Options for attachHoverCard. */
export interface AttachHoverCardOptions extends HoverCardOptions
{
    /** Reuse an existing handle across many anchors (recommended for large graphs). */
    shared?: HoverCardHandle;
    /**
     * A tap on the anchor opens the card pinned, and a second tap closes it. For an anchor with no tap action
     * of its own, such as an information icon or a badge. Without it a tap never opens the card, because the
     * anchor's own tap action comes first (TOUCH_EXPERIENCE.md rule 4). Default: false.
     */
    openOnTap?: boolean;
}

// ⚓ attachHoverCard
/**
 * Wire an anchor element to a HoverCard. A mouse or pen hover opens the card, and so does keyboard focus.
 * A touch pointer opens it only with openOnTap. The pointer decides, not the device, so a laptop with a
 * touch screen gets the card from its mouse (TOUCH_EXPERIENCE.md section 9, item 6). Returns a detach()
 * function that cleans up listeners and, if the handle was owned internally, destroys it.
 */
export function attachHoverCard(
    anchor: HTMLElement,
    getContent: () => HoverCardInput | null,
    options?: AttachHoverCardOptions
): () => void
{
    const owned = !options?.shared;
    const handle = options?.shared ?? createHoverCard(options);
    // The pointer that pressed the anchor last, so a click can tell a tap from a mouse click and a key.
    let downType = "";

    const onEnter = (e: Event): void =>
    {
        if ((e as PointerEvent).pointerType === "touch") { return; }
        openOnAnchor(handle, anchor, getContent);
    };
    const onLeave = (e: Event): void =>
    {
        if ((e as PointerEvent).pointerType === "touch") { return; }
        closeOnAnchor(handle, anchor);
    };
    // A tap focuses the anchor too. Only focus the browser shows as keyboard focus opens the card.
    const onFocus = (): void =>
    {
        if (!anchor.matches(":focus-visible")) { return; }
        openOnAnchor(handle, anchor, getContent);
    };
    const onBlur = (): void => closeOnAnchor(handle, anchor);
    const onDown = (e: Event): void => { downType = (e as PointerEvent).pointerType; };
    const onClick = (): void =>
    {
        const tapped = downType === "touch";
        downType = "";
        if (!tapped) { return; }
        if (handle.isOpen() && anchor.getAttribute("aria-describedby") === handle.getElement().id)
        {
            closeOnAnchor(handle, anchor);
            return;
        }
        openOnAnchor(handle, anchor, getContent, true);
    };

    const listeners: Array<[string, EventListener]> = [
        ["pointerenter", onEnter], ["pointerleave", onLeave],
        ["focusin", onFocus],      ["focusout", onBlur],
    ];
    if (options?.openOnTap)
    {
        listeners.push(["pointerdown", onDown], ["click", onClick]);
    }
    for (const [type, fn] of listeners)
    {
        anchor.addEventListener(type, fn);
    }

    return () => detachAnchorListeners(anchor, listeners, handle, owned);
}

/** Show + wire aria-describedby. Skips when getContent returns null. */
function openOnAnchor(
    handle: HoverCardHandle,
    anchor: HTMLElement,
    getContent: () => HoverCardInput | null,
    pinned = false
): void
{
    const content = getContent();
    if (content == null) { return; }

    handle.show(anchor, content, { pinned });
    setAttr(anchor, { "aria-describedby": handle.getElement().id });
}

/** Hide + clear aria-describedby. */
function closeOnAnchor(handle: HoverCardHandle, anchor: HTMLElement): void
{
    handle.hide();
    anchor.removeAttribute("aria-describedby");
}

/** Remove listeners and optionally destroy the owned handle. */
function detachAnchorListeners(
    anchor: HTMLElement,
    listeners: Array<[string, EventListener]>,
    handle: HoverCardHandle,
    owned: boolean
): void
{
    for (const [type, fn] of listeners)
    {
        anchor.removeEventListener(type, fn);
    }
    anchor.removeAttribute("aria-describedby");

    if (owned) { handle.destroy(); }
}

// ============================================================================
// WINDOW GLOBALS (IIFE runtime access)
// ============================================================================
// IIFE-wrapped component files share state only through window. ActionItems,
// DiagramEngine and GraphCanvas call createHoverCard through
// window.createHoverCard, which components/globals.d.ts declares, so the
// lookup is typed and needs no cast. Each of the three guards with a typeof
// check, because a page that does not load hovercard.js leaves it undefined.
// See scripts/wrap-iife.sh for the bundling.

window.createHoverCard = createHoverCard;
window.attachHoverCard = attachHoverCard;
