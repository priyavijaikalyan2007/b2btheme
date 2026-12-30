/**
 * SPDX-FileCopyrightText: 2026 Priya Vijai Kalyan <priyavijai.kalyan2007@proton.me>
 * SPDX-License-Identifier: MIT
 */
/*
 * ----------------------------------------------------------------------------
 * ⚓ COMPONENT: GraphCanvas
 * 📜 PURPOSE: Interactive SVG graph visualization with multiple layout
 *             algorithms, zoom/pan, selection, edge creation, keyboard
 *             shortcuts, and export. Works in schema and instance modes.
 *             Multi-edge routing fans parallel edges via Bézier offsets.
 *             Icon resolution draws a Bootstrap Icons name, a font class
 *             (Font Awesome) or an icon-pack class (docs/ICON_PACKS.md).
 * 🔗 RELATES: [[GraphToolbar]], [[PropertyInspector]], [[TypeBadge]]
 * ⚡ FLOW: [Consumer] -> [createGraphCanvas()] -> [GraphCanvas handle]
 * ----------------------------------------------------------------------------
 */

// @entrypoint

// ============================================================================
// CONSTANTS
// ============================================================================

const LOG_PREFIX = "[GraphCanvas]";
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
function _trc(): boolean { return !!window.__ebt_trace_logging; }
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
function logTrace(...a: unknown[]): void
{
    _lu ? _lu.trace(...a) : _trc() && console.debug(new Date().toISOString(), "[TRACE]", LOG_PREFIX, ...a);
}

// LOG-4a DECLARES ALL FIVE SHIMS IN EVERY COMPONENT, used or not, so a
// developer adding a log line never has to wire one up. `noUnusedLocals`
// is on (UNUSED-1), and this reference is what says that uniformity is
// deliberate rather than an oversight. Deleting a shim to silence the
// compiler is the wrong repair: `dynamicVerboseShims` holds the logDebug
// and logTrace population as a floor, and the preamble is the contract
// FRONTEND_LOGGING.md section 1.1 states.
void [logInfo, logWarn, logError, logDebug, logTrace];

const SVG_NS = "http://www.w3.org/2000/svg";

/**
 * Safari on macOS sends a trackpad pinch as these events instead of
 * `Ctrl` + wheel. The DOM library has no type for them. `scale` is 1
 * when the pinch starts.
 */
interface SafariGestureEvent extends UIEvent
{
    readonly scale: number;
    readonly clientX: number;
    readonly clientY: number;
}

// GestureRecognizer is its own component (#182), so its types come from the
// window global rather than an import, which the build would strip. The same
// as DiagramEngine and Timeline.
type GestureFactory = NonNullable<Window["createGestureRecognizer"]>;
type GestureRecognizerHandle = ReturnType<GestureFactory>;
type GestureOptions = Parameters<GestureFactory>[1];
type PointerGesture = Parameters<NonNullable<GestureOptions["onPress"]>>[0];
type DragGesture = Parameters<NonNullable<GestureOptions["onDragStart"]>>[0];
type TwoFingerGesture = Parameters<NonNullable<GestureOptions["onTwoFingerStart"]>>[0];

/** What a one-pointer drag does, chosen when it starts from what was pressed. */
type DragMode = "none" | "node" | "pan" | "rubberBand" | "edge";

const DEFAULT_MIN_ZOOM = 0.1;
const DEFAULT_MAX_ZOOM = 4.0;
const ZOOM_STEP = 0.15;
/** The pixels of one line, for a wheel that reports its delta in lines. */
const WHEEL_LINE_PX = 16;
/** The delta of one mouse wheel notch. `Ctrl` + a notch zooms one step, and a larger delta no more. */
const WHEEL_NOTCH_PX = 100;
const FIT_PADDING = 40;
const NUDGE_PX = 10;
const FORCE_ITERATIONS = 150;
const FORCE_REPULSION = 5000;
const FORCE_SPRING = 0.01;
const FORCE_DAMPING = 0.95;
/**
 * Farthest a node moves in one force iteration, in px. Repulsion grows as
 * 1 / distance², so two nodes that start a few px apart push each other
 * thousands of px in one step. The layout then spans more than the 0.1
 * zoom limit can fit, and nodes fall off the screen (#193).
 */
const FORCE_MAX_STEP = 50;
/** Clear space the force layout leaves between two node boxes, in px. */
const NODE_GAP = 12;
/** Most overlap-separation passes after the force iterations. A pass that moves nothing ends it early. */
const SEPARATION_PASSES = 100;
/** The padding of a namespace's background around its node boxes, in the group-by-namespace layout. */
const GROUP_BG_PAD = 40;
/** The space between two namespaces' node boxes: both backgrounds' padding, and a node gap between the backgrounds. */
const GROUP_GAP = GROUP_BG_PAD * 2 + NODE_GAP;
/**
 * Extra px a separated pair moves past the gap. Without it, a node pressed
 * between two others is pushed back and forth by halves, and the passes
 * crawl towards the gap instead of reaching it.
 */
const SEPARATION_SLACK = 2;

const DEFAULT_NODE_W = 160;
const DEFAULT_NODE_H = 48;
const EDGE_HIT_WIDTH = 12;
const MULTI_EDGE_SPACING = 25;
const RUBBER_BAND_MIN = 5;
/** Default node degree at which an endpoint counts as a hub. */
const DEFAULT_HUB_DEGREE_THRESHOLD = 5;
/** Font size used when rendering edge labels on canvas. */
const EDGE_LABEL_FONT_SIZE = 10;
/** Vertical offset of an edge label above its anchor point, in px. */
const EDGE_LABEL_Y_OFFSET = 8;
/** Parameter-t candidates for greedy collision avoidance along the edge. */
const EDGE_LABEL_T_CANDIDATES: readonly number[] = [
    0.5, 0.45, 0.55, 0.4, 0.6, 0.35, 0.65, 0.3, 0.7, 0.25, 0.75
];
/** Approximate glyph width ratio (css px) per font-size px for label bbox estimation. */
const LABEL_CHAR_WIDTH_RATIO = 0.6;
/** Minimum label bbox width in px — prevents zero-width boxes from never colliding. */
const LABEL_MIN_BBOX_W = 8;
/** Maximum property rows extracted from node.properties / edge.properties. */
const HOVER_CARD_PROPERTIES_MAX = 5;

// ============================================================================
// TYPES & INTERFACES
// ============================================================================

/** Graph operating mode. */
export type GraphMode = "schema" | "instance";

/** Available layout algorithms. */
export type GraphLayout =
    | "force"
    | "hierarchical"
    | "radial"
    | "dagre"
    | "group-by-namespace";

/** Hierarchical layout direction. */
export type LayoutDirection = "TB" | "LR" | "BT" | "RL";

/** Node status in the graph. */
export type GraphNodeStatus = "active" | "planned" | "deprecated" | "external";

/** Edge line style. */
export type EdgeStyle = "solid" | "dashed" | "dotted";

/** Edge provenance type. */
export type EdgeProvenance = "manual" | "system" | "ai_inferred" | "integration";

/**
 * Controls on-canvas edge label rendering density.
 * - "all": render every edge's full label at the edge midpoint. Labels step
 *   along the edge to avoid collisions; falls back to midpoint if nothing fits.
 * - "hub-compact" (default): for edges where either endpoint has degree ≥
 *   `hubDegreeThreshold`, render a 2–3 char abbreviation on canvas; the full
 *   label remains available via the edge HoverCard. Non-hub edges keep full
 *   labels with collision stepping.
 * - "none": suppress on-canvas labels entirely. Equivalent to
 *   `showEdgeLabels: false` (kept for backward compatibility).
 * See specs/2026-04-21-graphcanvas-edge-label-stacking-at-hubs.md.
 */
export type EdgeLabelDensity = "all" | "hub-compact" | "none";

export interface GraphNode
{
    /** Stable id, referenced by edges' sourceId and targetId. */
    id: string;
    /** Display label. */
    label: string;
    /** A second, smaller line under the label. */
    sublabel?: string;
    /** The node's type, used for its legend entry and type filters. */
    type: string;
    /** Namespace, for the group-by-namespace layout. */
    namespace?: string;
    /**
     * Icon shown in the node: a Bootstrap Icons name ("person" or "bi-person"),
     * a Feather name, a single character, or a full icon class string such as
     * "fa-solid fa-user" or "fluent-ui-person-16-regular". A class string has
     * a space or an icon-pack prefix; its stylesheet must be on the page.
     */
    icon?: string;
    /**
     * Node colour.
     * @pattern ^#([0-9a-fA-F]{3}|[0-9a-fA-F]{6})$
     */
    color?: string;
    /** Lifecycle status, shown as a badge. */
    status?: GraphNodeStatus;
    /** Short badge text. */
    badge?: string;
    /** Extra fields, shown as rows in the hover card. */
    properties?: Record<string, unknown>;
    /** Shows a + indicator; clicking it sends an expand request. */
    expandable?: boolean;
    /** Shows the indicator as − (already expanded). */
    expanded?: boolean;
    /** Keeps the node where x and y put it instead of where the layout would. */
    pinned?: boolean;
    /** Horizontal position, for a pinned node. */
    x?: number;
    /** Vertical position, for a pinned node. */
    y?: number;
    /** Free-form description shown in the hover card body. Rendered via textContent. */
    description?: string;
}

export interface GraphEdge
{
    /** Stable id. */
    id: string;
    /** Id of the node the edge starts at. */
    sourceId: string;
    /** Id of the node the edge ends at. */
    targetId: string;
    /** Label drawn on the edge. */
    label?: string;
    /** The relationship type, used for type filters. */
    type: string;
    /** Line style. Default: "solid". */
    style?: EdgeStyle;
    /**
     * Line colour.
     * @pattern ^#([0-9a-fA-F]{3}|[0-9a-fA-F]{6})$
     */
    color?: string;
    /** Line width in px. */
    width?: number;
    /** Animates the line, to show flow. */
    animated?: boolean;
    /** Extra fields, shown as rows in the hover card. */
    properties?: Record<string, unknown>;
    /** Where the relationship came from. */
    provenance?: EdgeProvenance;
    /** Confidence from 0 to 1, for inferred relationships. */
    confidence?: number;
    /** Free-form description shown in the hover card body. */
    description?: string;
}

// ---------------------------------------------------------------------------
// HoverCard integration types (see components/hovercard for the full API).
// Duplicated structurally here because IIFE-wrapped components cannot import
// from each other at runtime; we resolve createHoverCard via window.
// ---------------------------------------------------------------------------

export interface GraphHoverCardBadge { text: string; variant?: "success" | "warning" | "danger" | "info" | "secondary" }

export interface GraphHoverCardContent
{
    title?: string;
    subtitle?: string;
    icon?: string;
    iconColor?: string;
    badge?: GraphHoverCardBadge;
    properties?: Array<{ key: string; value: string }>;
    description?: string;
    footer?: string | HTMLElement;
}

export type GraphTooltipRenderResult = GraphHoverCardContent | HTMLElement | string | null;

/** How GraphCanvas surfaces its hover content. */
export type GraphTooltipMode = "builtin" | "custom" | "off";

export interface GraphCanvasOptions
{
    container: HTMLElement;
    /** "schema" draws types and relationships; "instance" draws records. Default: "schema". */
    mode?: GraphMode;
    /** The nodes. */
    nodes?: GraphNode[];
    /** The edges between nodes. */
    edges?: GraphEdge[];
    /** Layout algorithm. Default: "force". */
    layout?: GraphLayout;
    /** Direction of the hierarchical layout. Default: "TB" (top to bottom). */
    layoutDirection?: LayoutDirection;
    /** Colour theme. Default: the page's. */
    theme?: "light" | "dark";
    /** Node box size in px. */
    nodeSize?: { width: number; height: number };
    /**
     * Seeds the random start of the force and group-by-namespace layouts, so the same graph lays out the same
     * way every time. Default: a new random start on each layout.
     */
    layoutSeed?: number;
    /**
     * Shows labels on edges; false hides them all.
     * @deprecated Prefer `edgeLabelDensity`. `false` still forces density = "none".
     */
    showEdgeLabels?: boolean;
    /** On-canvas edge label density. Defaults to "hub-compact". */
    edgeLabelDensity?: EdgeLabelDensity;
    /** Node degree at which the endpoint is treated as a hub. Defaults to 5. */
    hubDegreeThreshold?: number;
    /** Shows each node's icon. Default: true. */
    showNodeIcons?: boolean;
    /** Does nothing: GraphCanvas draws no minimap. Create a GraphMinimap with the canvas instead (#309). */
    showMinimap?: boolean;
    /** Does nothing: GraphCanvas draws no legend. Create a GraphLegend instead (#309). */
    showLegend?: boolean;
    /** Field of properties to group nodes by. */
    groupByField?: string;
    /**
     * Lets the user zoom with `Ctrl` + wheel or a trackpad pinch. When
     * false, the page takes them. Default: true.
     */
    zoomEnabled?: boolean;
    /**
     * Lets the user pan by dragging the background or with the wheel.
     * When false, the wheel scrolls the page. Default: true.
     */
    panEnabled?: boolean;
    /** Lets the user select nodes and edges. Default: true. */
    selectEnabled?: boolean;
    /** Lets Ctrl/Cmd-click add to the selection. Default: true. */
    multiSelectEnabled?: boolean;
    /** Lets the user drag nodes. Default: true. */
    dragEnabled?: boolean;
    /** Offers "Create edge from here" on a node's context menu. Default: false. */
    edgeCreationEnabled?: boolean;
    /** Shows only nodes of these types. Default: all. */
    visibleNodeTypes?: string[];
    /** Shows only edges of these types. Default: all. */
    visibleEdgeTypes?: string[];
    /** Hides nodes deeper than this from the roots. */
    maxDepth?: number;
    onNodeClick?: (node: GraphNode) => void;
    onNodeDoubleClick?: (node: GraphNode) => void;
    onNodeHover?: (node: GraphNode | null) => void;
    onEdgeClick?: (edge: GraphEdge) => void;
    onEdgeHover?: (edge: GraphEdge | null) => void;
    onSelectionChange?: (nodes: GraphNode[], edges: GraphEdge[]) => void;
    onEdgeCreated?: (sourceId: string, targetId: string) => void | Promise<void>;
    onExpandRequest?: (nodeId: string) => void | Promise<void>;
    onLayoutComplete?: () => void;

    // -----------------------------------------------------------------
    // Hover card (ADR-125). Defaults to "builtin" — a Bootstrap-styled
    // card derived from node/edge fields (label, icon, color, type,
    // status, properties, description). Set "custom" to override via
    // renderNodeTooltip / renderEdgeTooltip, or "off" to suppress.
    // -----------------------------------------------------------------
    /** Hover card: "builtin" (default), "custom" (the render hooks) or "off". */
    tooltipMode?: GraphTooltipMode;
    renderNodeTooltip?: (node: GraphNode) => GraphTooltipRenderResult;
    renderEdgeTooltip?: (edge: GraphEdge) => GraphTooltipRenderResult;
}

/** The surface contract's channels (B9). */
const GRAPH_CHANNELS = ["nodeClick", "nodeDoubleClick", "edgeClick", "selection", "edgeCreated",
    "expandRequest"] as const;
/**
 * Channels for the host page only. They are not in the manifest, so an agent never sees them. "layoutComplete"
 * fires after every layout, and GraphMinimap redraws on it (#309).
 */
const HOST_CHANNELS = ["layoutComplete"] as const;
type GraphChannel = typeof GRAPH_CHANNELS[number] | typeof HOST_CHANNELS[number];

/** A node or edge as a channel payload: a JSON copy without properties, which are host-only (B9). */
function itemPayload(item: GraphNode | GraphEdge): unknown
{
    const { properties: _properties, ...rest } = item;
    return JSON.parse(JSON.stringify(rest));
}

/** Internal position type. */
interface NodePos
{
    x: number;
    y: number;
}

/** Viewport transform state. */
interface ViewportState
{
    tx: number;
    ty: number;
    scale: number;
}

/** Selection state. */
interface SelectionState
{
    nodeIds: Set<string>;
    edgeIds: Set<string>;
}

/** Public API for GraphCanvas. */
export interface GraphCanvas
{
    setData(nodes: GraphNode[], edges: GraphEdge[]): void;
    /**
     * The surface contract's form (additive, B9): replaces "nodes" or "edges"
     * alone, silently, keeping the other, the zoom, the pan and the selection
     * of items that remain. Any other slot, or a value that is not an array,
     * throws.
     */
    setData(slot: string, value: unknown): void;
    /**
     * Subscribes to "nodeClick", "nodeDoubleClick", "edgeClick" (the node or
     * edge, without properties), "selection" ({ nodeIds, edgeIds }),
     * "edgeCreated" ({ sourceId, targetId }) or "expandRequest" (the node id).
     * Each fires after its callback. Returns the unsubscribe.
     *
     * The host page may also subscribe to "layoutComplete" (no payload). It
     * fires after every layout: at setData, addNode, setLayout and relayout.
     * onLayoutComplete still fires only at setLayout and relayout.
     */
    on(channel: string, handler: (payload: unknown) => void): () => void;
    /** Removes a handler that on() added. */
    off(channel: string, handler: (payload: unknown) => void): void;
    /** { selection: { nodeIds, edgeIds } }. */
    getState(): Record<string, unknown>;
    /** Restores the selection silently: no onSelectionChange, no channel. */
    setState(state: Record<string, unknown>): void;
    addNode(node: GraphNode): void;
    addEdge(edge: GraphEdge): void;
    removeNode(nodeId: string): void;
    removeEdge(edgeId: string): void;
    updateNode(nodeId: string, updates: Partial<GraphNode>): void;
    updateEdge(edgeId: string, updates: Partial<GraphEdge>): void;
    /** Copies of the nodes. A node on the canvas has x and y set to where it is drawn. */
    getNodes(): GraphNode[];
    getEdges(): GraphEdge[];
    getSelectedNodes(): GraphNode[];
    getSelectedEdges(): GraphEdge[];
    selectNode(nodeId: string): void;
    selectEdge(edgeId: string): void;
    clearSelection(): void;
    zoomIn(): void;
    zoomOut(): void;
    zoomToFit(): void;
    zoomToNode(nodeId: string): void;
    getZoomLevel(): number;
    setZoomLevel(level: number): void;
    centerOnNode(nodeId: string): void;
    /**
     * The view: x and y are the canvas point at its top left, zoom is the
     * scale, and width and height are its size in px.
     */
    getViewport(): { x: number; y: number; zoom: number; width: number; height: number };
    /** Moves the view so the canvas point (x, y) is at its center. The zoom stays. */
    panTo(x: number, y: number): void;
    setLayout(layout: string, direction?: string): void;
    relayout(): void;
    setNodeFilter(typeKeys: string[] | null): void;
    setEdgeFilter(relationshipKeys: string[] | null): void;
    setDepthFilter(maxDepth: number): void;
    highlightPath(nodeIds: string[]): void;
    highlightNeighbors(nodeId: string, depth?: number): void;
    highlightBlastRadius(nodeId: string): void;
    clearHighlights(): void;
    exportSVG(): string;
    exportPNG(): Promise<Blob>;
    exportJSON(): { nodes: GraphNode[]; edges: GraphEdge[] };
    setMode(mode: GraphMode): void;
    getMode(): string;
    resize(): void;
    destroy(): void;
}

// ============================================================================
// SVG / DOM HELPERS
// ============================================================================

// ============================================================================
// HOVER CARD HELPERS
// ============================================================================

/** Map GraphNodeStatus to a Bootstrap badge variant for HoverCard badge. */
function nodeStatusVariant(status: GraphNodeStatus): "success" | "warning" | "danger" | "info" | "secondary"
{
    if (status === "active") { return "success"; }
    if (status === "planned") { return "info"; }
    if (status === "deprecated") { return "warning"; }
    return "secondary";
}

/** Convert a node/edge properties Record into HoverCard property rows. */
function propertiesFromRecord(
    props: Record<string, unknown> | undefined,
    namespace: string | undefined
): Array<{ key: string; value: string }>
{
    const out: Array<{ key: string; value: string }> = [];

    if (namespace)
    {
        out.push({ key: "namespace", value: namespace });
    }

    if (!props)
    {
        return out;
    }

    for (const [k, v] of Object.entries(props))
    {
        if (out.length >= HOVER_CARD_PROPERTIES_MAX) { break; }
        out.push({ key: k, value: stringifyPropValue(v) });
    }

    return out;
}

/** Stringify any property value; objects are JSON for predictability. */
function stringifyPropValue(v: unknown): string
{
    if (v === null || v === undefined) { return ""; }
    if (typeof v === "string") { return v; }
    if (typeof v === "number" || typeof v === "boolean") { return String(v); }
    // FALLBACK-8. `String(v)` here rendered a circular or otherwise
    // unstringifiable value as "[object Object]", which reads as data
    // rather than as a failure to read it. Same shape as spinemap's
    // stringifyForView, fixed under FALLBACK-4.
    try { return JSON.stringify(v); }
    catch (e)
    {
        const err = new Error(
            "GraphCanvas cannot stringify a property value. A circular "
            + "structure is the usual cause.");
        (err as Error & { cause?: unknown }).cause = e;
        throw err;
    }
}

function svgCreate(
    tag: string,
    attrs?: Record<string, string>
): SVGElement
{
    const el = document.createElementNS(SVG_NS, tag);
    if (attrs)
    {
        for (const [k, v] of Object.entries(attrs))
        {
            el.setAttribute(k, v);
        }
    }
    return el;
}

function htmlEl(
    tag: string,
    attrs?: Record<string, string>,
    text?: string
): HTMLElement
{
    const el = document.createElement(tag);
    if (attrs)
    {
        for (const [k, v] of Object.entries(attrs))
        {
            el.setAttribute(k, v);
        }
    }
    if (text) { el.textContent = text; }
    return el;
}

function setAttr(el: Element, key: string, val: string): void
{
    el.setAttribute(key, val);
}

/**
 * Derive the compact form of an edge label for hub-incident edges.
 * Rule (fixed to keep it predictable and testable):
 *   - multi-word ("Sourced From")  → word initials, up to 3 chars ("SF").
 *   - single-word ("Mirrors")      → first two chars uppercased ("MI").
 * The full label is still surfaced via the edge HoverCard on hover.
 */
function shortenEdgeLabel(label: string): string
{
    const words = label.trim().split(/\s+/).filter(w => w.length > 0);
    if (words.length === 0) { return ""; }
    if (words.length >= 2)
    {
        return words
            .slice(0, 3)
            .map(w => (w[0] ?? "").toUpperCase())
            .join("");
    }
    return words[0]!.slice(0, 2).toUpperCase();
}

/** Resolve a CSS custom property from :root, with fallback. */
function resolveThemeColor(prop: string, fallback: string): string
{
    const val = getComputedStyle(document.documentElement)
        .getPropertyValue(prop).trim();
    return val || fallback;
}

// ============================================================================
// ICON RESOLUTION
// ============================================================================

// ⚓ IconResolution — resolves icon class names to Unicode glyphs for SVG text

/** Feather/Lucide icon names mapped to Bootstrap Icons equivalents. */
const FEATHER_TO_BI: Record<string, string> = {
    "external-link": "box-arrow-up-right",
    "share-2": "share",
    "user": "person",
    "users": "people",
    "user-plus": "person-plus",
    "git-branch": "diagram-2",
    "badge": "award",
    "clipboard-list": "clipboard-data",
    "file-presentation": "file-earmark-slides",
    "pen-tool": "vector-pen",
    "notebook": "journal",
    "hard-drive": "hdd",
    "zap": "lightning-charge",
    "package": "box-seam",
    "layout": "layout-text-window",
    "home": "house",
    "message-square": "chat-square",
    "alert-circle": "exclamation-circle",
    "alert-triangle": "exclamation-triangle",
    "bar-chart-2": "bar-chart",
    "dollar-sign": "currency-dollar",
    "target": "bullseye",
    "tool": "tools",
    "refresh-cw": "arrow-clockwise",
    "shopping-cart": "cart",
    "book-open": "book"
};

/**
 * How a node icon is drawn. A glyph is SVG text in the icon's font; an
 * icon-pack class is an image, either as is (colour) or as a mask over the
 * text colour (monochrome), as its stylesheet draws it.
 */
type NodeIconDrawing =
    | { kind: "glyph"; char: string; fontFamily: string; fontWeight: string }
    | { kind: "image"; url: string }
    | { kind: "mask"; url: string };

/** Class prefixes of the CDN icon packs (docs/ICON_PACKS.md). */
const ICON_PACK_PREFIXES = ["fluent-ui-", "fluent-emoji-", "aws-", "azure-", "gcp-", "outcrop-"];

/** The font Bootstrap Icons names are drawn in. */
const BI_FONT = { fontFamily: "bootstrap-icons", fontWeight: "normal" };

/** Counter for icon mask ids, unique across every GraphCanvas on the page. */
let iconMaskSeq = 0;

/** Cache of resolved icon → drawing. */
const iconCache = new Map<string, NodeIconDrawing | null>();

/**
 * True when `icon` is a full class string rather than a name: it has a
 * space ("fa-solid fa-user", "bi bi-person") or an icon-pack prefix.
 */
function isIconClassString(icon: string): boolean
{
    const trimmed = icon.trim();
    return /\s/.test(trimmed) || ICON_PACK_PREFIXES.some((p) => trimmed.startsWith(p));
}

/**
 * Resolve a node icon to how it is drawn, or null when nothing on the page
 * defines it. Names take the Bootstrap Icons path; class strings are read
 * from the page's stylesheets.
 */
function resolveNodeIcon(icon: string): NodeIconDrawing | null
{
    if (!icon) { return null; }
    if (isSingleUnicodeChar(icon)) { return { kind: "glyph", char: icon, ...BI_FONT }; }

    const cached = iconCache.get(icon);
    if (cached !== undefined) { return cached; }

    const resolved = isIconClassString(icon)
        ? probeIconClass(icon.trim().split(/\s+/).join(" "))
        : resolveBiName(normalizeToBiName(icon));

    // A class whose stylesheet has not loaded yet resolves later.
    if (resolved || !isIconClassString(icon)) { iconCache.set(icon, resolved); }
    return resolved;
}

/** Check if a string is a single Unicode character (including astral plane). */
function isSingleUnicodeChar(s: string): boolean
{
    const codePoints = [...s];
    return codePoints.length === 1 && s.charCodeAt(0) > 255;
}

/** Normalize an icon name to a BI class name (without "bi-" prefix). */
function normalizeToBiName(name: string): string
{
    let biName = name.startsWith("bi-") ? name.slice(3) : name;
    if (FEATHER_TO_BI[biName]) { biName = FEATHER_TO_BI[biName]; }
    return biName;
}

/** A Bootstrap Icons name, drawn in the Bootstrap Icons font. */
function resolveBiName(biName: string): NodeIconDrawing | null
{
    const style = probeIconStyles(`bi bi-${biName}`);
    return style.char ? { kind: "glyph", char: style.char, ...BI_FONT } : null;
}

/** A class string, drawn as its stylesheet draws it. */
function probeIconClass(className: string): NodeIconDrawing | null
{
    const style = probeIconStyles(className);
    if (style.char)
    {
        return { kind: "glyph", char: style.char, fontFamily: style.fontFamily, fontWeight: style.fontWeight };
    }

    const mask = cssUrl(style.maskImage);
    if (mask) { return { kind: "mask", url: mask }; }

    const image = cssUrl(style.backgroundImage);
    return image ? { kind: "image", url: image } : null;
}

interface IconStyles
{
    char: string;
    fontFamily: string;
    fontWeight: string;
    maskImage: string;
    backgroundImage: string;
}

/** Read an icon class's glyph (::before), font, mask and background from the page. */
function probeIconStyles(className: string): IconStyles
{
    const tmp = document.createElement("i");
    tmp.className = className;
    tmp.style.cssText = "position:absolute;visibility:hidden;pointer-events:none";
    document.body.appendChild(tmp);

    const before = getComputedStyle(tmp, "::before");
    const own = getComputedStyle(tmp);
    const styles: IconStyles = {
        char: cssContentChar(before.content),
        fontFamily: before.fontFamily,
        fontWeight: before.fontWeight,
        maskImage: own.maskImage || own.getPropertyValue("-webkit-mask-image"),
        backgroundImage: own.backgroundImage
    };
    document.body.removeChild(tmp);
    return styles;
}

/** The text of a CSS `content` value, or "" when it has none. */
function cssContentChar(raw: string | undefined): string
{
    if (!raw || raw === "none" || raw === "normal") { return ""; }

    // CSS content strings are quoted — strip outer quotes
    return raw.replace(/^["']|["']$/g, "");
}

/** The URL of a CSS image value such as `url("a.svg")`, or "" when it has none. */
function cssUrl(value: string | undefined): string
{
    const match = /^url\((["']?)(.*)\1\)$/.exec((value ?? "").trim());
    return match ? match[2] : "";
}

// ============================================================================
// LAYOUT ALGORITHMS — Pure functions returning Map<id, NodePos>
// ============================================================================

/** The size of every node box, which the force layout keeps apart. */
interface NodeBox { w: number; h: number }

/**
 * Spring-embedder force layout. O(N²) repulsion + spring edges, then a
 * separation step. Repulsion treats each node as a point, so two boxes can
 * settle on top of each other and one takes the other's clicks (apps#249).
 * Springs rest at a box width apart, so connected nodes settle clear of each
 * other and the separation step has little left to do.
 */
function runForceLayout(
    nodes: GraphNode[],
    edges: GraphEdge[],
    w: number,
    h: number,
    box: NodeBox,
    random: () => number
): Map<string, NodePos>
{
    const pos = new Map<string, NodePos>();
    initRandomPositions(nodes, pos, w, h, random);

    const vel = new Map<string, { vx: number; vy: number }>();
    for (const n of nodes)
    {
        vel.set(n.id, { vx: 0, vy: 0 });
    }

    for (let iter = 0; iter < FORCE_ITERATIONS; iter++)
    {
        applyRepulsion(nodes, pos, vel);
        applySpringForces(edges, pos, vel, box.w + NODE_GAP);
        applyDampingStep(nodes, pos, vel);
    }
    separateOverlaps(nodes, pos, box);
    centerPositions(pos, w, h);
    return pos;
}

/** Seed random positions within canvas bounds. */
function initRandomPositions(
    nodes: GraphNode[],
    pos: Map<string, NodePos>,
    w: number,
    h: number,
    random: () => number
): void
{
    for (const n of nodes)
    {
        const px = n.x ?? (w * 0.2 + random() * w * 0.6);
        const py = n.y ?? (h * 0.2 + random() * h * 0.6);
        pos.set(n.id, { x: px, y: py });
    }
}

/** A seeded random source (mulberry32), so a seeded layout repeats exactly. */
function seededRandom(seed: number): () => number
{
    let t = seed >>> 0;

    return () =>
    {
        t = (t + 0x6D2B79F5) >>> 0;
        let r = Math.imul(t ^ (t >>> 15), 1 | t);
        r = (r + Math.imul(r ^ (r >>> 7), 61 | r)) ^ r;
        return ((r ^ (r >>> 14)) >>> 0) / 4294967296;
    };
}

/**
 * Pushes apart every pair of boxes closer than NODE_GAP, along the axis that
 * needs the smaller move. A pinned node stays put and its partner moves the
 * whole way. Two pinned nodes are where the caller put them, so they are left.
 */
function separateOverlaps(nodes: GraphNode[], pos: Map<string, NodePos>, box: NodeBox): void
{
    let overlaps = 0;

    for (let pass = 0; pass < SEPARATION_PASSES; pass++)
    {
        overlaps = separatePass(nodes, pos, box);

        if (overlaps === 0) { return; }
    }

    logWarn(`Force layout: ${overlaps} node pairs overlapped in the last of ${SEPARATION_PASSES} separation passes.`);
}

/** One sweep over every pair. Returns how many pairs it moved apart. */
function separatePass(nodes: GraphNode[], pos: Map<string, NodePos>, box: NodeBox): number
{
    let moved = 0;

    for (let i = 0; i < nodes.length; i++)
    {
        for (let j = i + 1; j < nodes.length; j++)
        {
            if (separatePair(nodes[i], nodes[j], pos, box)) { moved++; }
        }
    }
    return moved;
}

/** Moves one pair apart if their boxes are closer than NODE_GAP. Returns true if it moved them. */
function separatePair(a: GraphNode, b: GraphNode, pos: Map<string, NodePos>, box: NodeBox): boolean
{
    if (a.pinned && b.pinned) { return false; }

    const p = pos.get(a.id)!;
    const q = pos.get(b.id)!;
    const dx = q.x - p.x;
    const dy = q.y - p.y;
    const needX = box.w + NODE_GAP - Math.abs(dx);
    const needY = box.h + NODE_GAP - Math.abs(dy);

    if (needX <= 0 || needY <= 0) { return false; }

    // Coincident centres split the same way every time, so a seeded layout stays repeatable.
    const alongX = needX <= needY;
    const sign = (alongX ? dx : dy) < 0 ? -1 : 1;
    const need = (alongX ? needX : needY) + SEPARATION_SLACK;
    const shareA = a.pinned ? 0 : (b.pinned ? 1 : 0.5);
    const shareB = 1 - shareA;

    if (alongX) { p.x -= sign * need * shareA; q.x += sign * need * shareB; }
    else { p.y -= sign * need * shareA; q.y += sign * need * shareB; }

    return true;
}

/** Repulsion between all node pairs. */
function applyRepulsion(
    nodes: GraphNode[],
    pos: Map<string, NodePos>,
    vel: Map<string, { vx: number; vy: number }>
): void
{
    for (let i = 0; i < nodes.length; i++)
    {
        for (let j = i + 1; j < nodes.length; j++)
        {
            const a = pos.get(nodes[i].id)!;
            const b = pos.get(nodes[j].id)!;
            let dx = b.x - a.x;
            let dy = b.y - a.y;
            const dist = Math.max(Math.sqrt(dx * dx + dy * dy), 1);
            const force = FORCE_REPULSION / (dist * dist);
            dx = (dx / dist) * force;
            dy = (dy / dist) * force;
            vel.get(nodes[i].id)!.vx -= dx;
            vel.get(nodes[i].id)!.vy -= dy;
            vel.get(nodes[j].id)!.vx += dx;
            vel.get(nodes[j].id)!.vy += dy;
        }
    }
}

/** Spring attraction along edges. */
function applySpringForces(
    edges: GraphEdge[],
    pos: Map<string, NodePos>,
    vel: Map<string, { vx: number; vy: number }>,
    rest: number
): void
{
    for (const e of edges)
    {
        const a = pos.get(e.sourceId);
        const b = pos.get(e.targetId);
        if (!a || !b) { continue; }
        const dx = b.x - a.x;
        const dy = b.y - a.y;
        const d = Math.max(Math.hypot(dx, dy), 1);
        const pull = FORCE_SPRING * (d - rest) / d;
        const fx = dx * pull;
        const fy = dy * pull;
        const va = vel.get(e.sourceId);
        const vb = vel.get(e.targetId);
        if (va) { va.vx += fx; va.vy += fy; }
        if (vb) { vb.vx -= fx; vb.vy -= fy; }
    }
}

/** Apply damping and update positions. */
function applyDampingStep(
    nodes: GraphNode[],
    pos: Map<string, NodePos>,
    vel: Map<string, { vx: number; vy: number }>
): void
{
    for (const n of nodes)
    {
        if (n.pinned) { continue; }
        const v = vel.get(n.id)!;
        const p = pos.get(n.id)!;
        v.vx *= FORCE_DAMPING;
        v.vy *= FORCE_DAMPING;

        const speed = Math.hypot(v.vx, v.vy);

        if (speed > FORCE_MAX_STEP)
        {
            v.vx *= FORCE_MAX_STEP / speed;
            v.vy *= FORCE_MAX_STEP / speed;
        }

        p.x += v.vx;
        p.y += v.vy;
    }
}

/** Center all positions around (w/2, h/2). */
function centerPositions(
    pos: Map<string, NodePos>,
    w: number,
    h: number
): void
{
    let cx = 0;
    let cy = 0;
    let count = 0;
    pos.forEach((p) => { cx += p.x; cy += p.y; count++; });
    if (count === 0) { return; }
    cx /= count;
    cy /= count;
    const ox = w / 2 - cx;
    const oy = h / 2 - cy;
    pos.forEach((p) => { p.x += ox; p.y += oy; });
}

/** BFS-based hierarchical layout (Sugiyama-lite). */
function runHierarchicalLayout(
    nodes: GraphNode[],
    edges: GraphEdge[],
    w: number,
    h: number,
    direction: LayoutDirection
): Map<string, NodePos>
{
    const pos = new Map<string, NodePos>();
    const levels = assignBfsLevels(nodes, edges);
    const groups = groupByLevel(nodes, levels);
    arrangeHierarchical(groups, pos, w, h, direction);
    return pos;
}

/** BFS level assignment from roots. */
function assignBfsLevels(
    nodes: GraphNode[],
    edges: GraphEdge[]
): Map<string, number>
{
    const levels = new Map<string, number>();
    const children = new Map<string, string[]>();
    const hasParent = new Set<string>();

    for (const e of edges)
    {
        if (!children.has(e.sourceId))
        {
            children.set(e.sourceId, []);
        }
        children.get(e.sourceId)!.push(e.targetId);
        hasParent.add(e.targetId);
    }

    const roots = nodes.filter((n) => !hasParent.has(n.id));
    if (roots.length === 0 && nodes.length > 0)
    {
        roots.push(nodes[0]);
    }

    const queue: string[] = [];
    for (const r of roots)
    {
        levels.set(r.id, 0);
        queue.push(r.id);
    }

    while (queue.length > 0)
    {
        const id = queue.shift()!;
        const lvl = levels.get(id)!;
        const ch = children.get(id) ?? [];
        for (const c of ch)
        {
            if (!levels.has(c))
            {
                levels.set(c, lvl + 1);
                queue.push(c);
            }
        }
    }

    // Assign unvisited nodes
    for (const n of nodes)
    {
        if (!levels.has(n.id)) { levels.set(n.id, 0); }
    }
    return levels;
}

/** Group node IDs by their BFS level. */
function groupByLevel(
    nodes: GraphNode[],
    levels: Map<string, number>
): Map<number, string[]>
{
    const groups = new Map<number, string[]>();
    for (const n of nodes)
    {
        const lvl = levels.get(n.id) ?? 0;
        if (!groups.has(lvl)) { groups.set(lvl, []); }
        groups.get(lvl)!.push(n.id);
    }
    return groups;
}

/** Arrange groups into rows/columns based on direction. */
function arrangeHierarchical(
    groups: Map<number, string[]>,
    pos: Map<string, NodePos>,
    w: number,
    h: number,
    direction: LayoutDirection
): void
{
    const maxLevel = Math.max(0, ...groups.keys());
    const isVertical = direction === "TB" || direction === "BT";
    const spacing = isVertical
        ? h / (maxLevel + 2)
        : w / (maxLevel + 2);

    for (const [level, ids] of groups)
    {
        const count = ids.length;
        const cross = isVertical ? w : h;
        const gap = cross / (count + 1);
        const along = spacing * (level + 1);

        for (let i = 0; i < count; i++)
        {
            const crossPos = gap * (i + 1);
            if (direction === "TB")
            {
                pos.set(ids[i], { x: crossPos, y: along });
            }
            else if (direction === "BT")
            {
                pos.set(ids[i], { x: crossPos, y: h - along });
            }
            else if (direction === "LR")
            {
                pos.set(ids[i], { x: along, y: crossPos });
            }
            else
            {
                pos.set(ids[i], { x: w - along, y: crossPos });
            }
        }
    }
}

/** BFS-based radial layout — concentric rings. */
function runRadialLayout(
    nodes: GraphNode[],
    edges: GraphEdge[],
    w: number,
    h: number
): Map<string, NodePos>
{
    const pos = new Map<string, NodePos>();
    const levels = assignBfsLevels(nodes, edges);
    const groups = groupByLevel(nodes, levels);
    const cx = w / 2;
    const cy = h / 2;
    const maxLevel = Math.max(0, ...groups.keys());
    const ringStep = Math.min(w, h) / (2 * (maxLevel + 2));

    for (const [level, ids] of groups)
    {
        if (level === 0)
        {
            arrangeRadialCenter(ids, pos, cx, cy);
            continue;
        }
        arrangeRadialRing(ids, pos, cx, cy, ringStep * level);
    }
    return pos;
}

/** Place center-level nodes at the origin. */
function arrangeRadialCenter(
    ids: string[],
    pos: Map<string, NodePos>,
    cx: number,
    cy: number
): void
{
    if (ids.length === 1)
    {
        pos.set(ids[0], { x: cx, y: cy });
        return;
    }
    const step = (2 * Math.PI) / ids.length;
    for (let i = 0; i < ids.length; i++)
    {
        pos.set(ids[i], {
            x: cx + 30 * Math.cos(step * i),
            y: cy + 30 * Math.sin(step * i)
        });
    }
}

/** Place nodes on a ring at given radius. */
function arrangeRadialRing(
    ids: string[],
    pos: Map<string, NodePos>,
    cx: number,
    cy: number,
    radius: number
): void
{
    const step = (2 * Math.PI) / ids.length;
    for (let i = 0; i < ids.length; i++)
    {
        pos.set(ids[i], {
            x: cx + radius * Math.cos(step * i - Math.PI / 2),
            y: cy + radius * Math.sin(step * i - Math.PI / 2)
        });
    }
}

/**
 * Lays out each namespace alone, then places the namespaces in rows by their real size. Each used to get an equal
 * cell of the canvas, and a namespace wider than its cell spilled onto its neighbor's nodes, where one box took the
 * other's clicks (apps request, 23 November 2026). Placed by size, no two namespaces' boxes or backgrounds overlap.
 */
function runGroupByNamespaceLayout(
    nodes: GraphNode[],
    edges: GraphEdge[],
    w: number,
    h: number,
    box: NodeBox,
    random: () => number
): Map<string, NodePos>
{
    const groups = Array.from(partitionByNamespace(nodes).values());
    const cols = Math.ceil(Math.sqrt(groups.length));
    const cellW = w / cols;
    const cellH = h / Math.ceil(groups.length / cols);
    const laid = groups.map((groupNodes) =>
    {
        const sub = runForceLayout(groupNodes, edgesWithin(groupNodes, edges), cellW, cellH, box, random);
        return { sub, bounds: boxBounds(sub, box) };
    });
    const pos = new Map<string, NodePos>();
    let top = 0;

    for (let first = 0; first < laid.length; first += cols)
    {
        const row = laid.slice(first, first + cols);
        let left = 0;

        for (const { sub, bounds } of row)
        {
            sub.forEach((p, id) => pos.set(id, { x: p.x - bounds.minX + left, y: p.y - bounds.minY + top }));
            left += bounds.maxX - bounds.minX + GROUP_GAP;
        }
        top += Math.max(...row.map(({ bounds }) => bounds.maxY - bounds.minY)) + GROUP_GAP;
    }
    centerPositions(pos, w, h);
    return pos;
}

/** The edges whose two ends are both in the group. */
function edgesWithin(groupNodes: GraphNode[], edges: GraphEdge[]): GraphEdge[]
{
    const ids = new Set(groupNodes.map((n) => n.id));
    return edges.filter((e) => ids.has(e.sourceId) && ids.has(e.targetId));
}

/** The box around every node box of a layout, from the nodes' centres. */
function boxBounds(pos: Map<string, NodePos>, box: NodeBox): { minX: number; minY: number; maxX: number; maxY: number }
{
    const xs = Array.from(pos.values(), (p) => p.x);
    const ys = Array.from(pos.values(), (p) => p.y);
    return {
        minX: Math.min(...xs) - box.w / 2,
        minY: Math.min(...ys) - box.h / 2,
        maxX: Math.max(...xs) + box.w / 2,
        maxY: Math.max(...ys) + box.h / 2,
    };
}

/** Partition nodes by namespace field. */
function partitionByNamespace(
    nodes: GraphNode[]
): Map<string, GraphNode[]>
{
    const groups = new Map<string, GraphNode[]>();
    for (const n of nodes)
    {
        const ns = n.namespace ?? "default";
        if (!groups.has(ns)) { groups.set(ns, []); }
        groups.get(ns)!.push(n);
    }
    return groups;
}

// ============================================================================
// GRAPH CANVAS IMPLEMENTATION
// ============================================================================

class GraphCanvasImpl implements GraphCanvas
{
    private readonly channelHandlers = new Map<GraphChannel, Set<(payload: unknown) => void>>(
        [...GRAPH_CHANNELS, ...HOST_CHANNELS].map((c) => [c, new Set()]));

    private opts: Required<Pick<GraphCanvasOptions, "container">> & GraphCanvasOptions;
    private nodes: GraphNode[] = [];
    private edges: GraphEdge[] = [];
    private positions: Map<string, NodePos> = new Map();
    private viewport: ViewportState = { tx: 0, ty: 0, scale: 1 };
    private selection: SelectionState = { nodeIds: new Set(), edgeIds: new Set() };
    private highlightedIds: Set<string> = new Set();
    private mode: GraphMode;
    private layout: GraphLayout;
    private layoutDirection: LayoutDirection;
    private nodeW: number;
    private nodeH: number;
    private minZoom: number;
    private maxZoom: number;
    private nodeFilter: string[] | null = null;
    private edgeFilter: string[] | null = null;

    // DOM refs
    private root: HTMLElement | null = null;
    private svg: SVGElement | null = null;
    private defs: SVGElement | null = null;
    /** One alpha mask per monochrome icon-pack image, by URL. */
    private readonly iconMasks = new Map<string, string>();
    private transformG: SVGElement | null = null;
    private groupsG: SVGElement | null = null;
    private edgesG: SVGElement | null = null;
    private nodesG: SVGElement | null = null;
    private overlayG: SVGElement | null = null;
    // HoverCard handle (lazily created; shared across all nodes/edges).
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    /** Created on first hover. The factory's own return type, read from
     *  components/globals.d.ts rather than imported, because components
     *  in this library do not import one another. */
    private hoverCard: ReturnType<NonNullable<Window["createHoverCard"]>> | null = null;
    private contextMenuEl: HTMLElement | null = null;
    private liveRegion: HTMLElement | null = null;
    private nodeElements: Map<string, SVGElement> = new Map();
    private edgeElements: Map<string, SVGElement> = new Map();
    /**
     * Axis-aligned bounding boxes of edge labels already placed in the
     * current render pass. Reset at the start of each renderEdges() call
     * and consulted by tryPlaceEdgeLabel() for greedy collision avoidance.
     */
    private placedLabelBoxes: Array<{ x: number; y: number; w: number; h: number }> = [];

    // Interaction state
    private panStart = { x: 0, y: 0 };
    private dragNodeId: string | null = null;
    private dragStart = { x: 0, y: 0 };
    /** The pressed node's position and pin at the drag's start, for a cancel to put back. */
    private dragOrigin: { x: number; y: number; pinned: boolean | undefined } | null = null;
    private dragMode: DragMode = "none";
    /** The element the pointer went down on. A drag reports the element under it now. */
    private pressTarget: Element | null = null;
    /** The viewport when a pan or a pinch began, for a cancel to put back. */
    private gestureViewport = { tx: 0, ty: 0, scale: 1 };
    private pinching = false;
    /** The canvas point under the fingers' midpoint when the pinch began. */
    private pinchAnchor = { x: 0, y: 0 };
    /** Touch pointers down on the canvas. Safari's own gesture events yield to them. */
    private touchesDown = new Set<number>();
    /** The pointer that pressed the canvas last, so a touch contextmenu event yields to the long press. */
    private lastPointerType = "";
    private gestures: GestureRecognizerHandle | null = null;
    private rubberBandStart = { x: 0, y: 0 };
    private rubberBandRect: SVGElement | null = null;
    private isCreatingEdge = false;
    private edgeSourceId: string | null = null;
    private tempEdgeLine: SVGElement | null = null;

    // Bound handlers for cleanup
    private boundWheel: ((e: WheelEvent) => void) | null = null;
    private boundPointerDown: ((e: PointerEvent) => void) | null = null;
    private boundPointerMove: ((e: PointerEvent) => void) | null = null;
    private boundPointerUp: ((e: PointerEvent) => void) | null = null;
    private boundPointerCancel: ((e: PointerEvent) => void) | null = null;
    private boundKeyDown: ((e: KeyboardEvent) => void) | null = null;
    private boundContextMenu: ((e: MouseEvent) => void) | null = null;
    private boundPinchStart: ((e: Event) => void) | null = null;
    private boundPinchChange: ((e: Event) => void) | null = null;
    private boundPinchEnd: (() => void) | null = null;

    /** The scale of Safari's trackpad pinch at its last change, or null when none is in progress. */
    private safariPinchScale: number | null = null;

    constructor(opts: GraphCanvasOptions)
    {
        requireGestureRecognizer();
        this.opts = opts as typeof this.opts;
        this.mode = opts.mode ?? "schema";
        this.layout = opts.layout ?? "force";
        this.layoutDirection = opts.layoutDirection ?? "TB";
        this.nodeW = opts.nodeSize?.width ?? DEFAULT_NODE_W;
        this.nodeH = opts.nodeSize?.height ?? DEFAULT_NODE_H;
        this.minZoom = DEFAULT_MIN_ZOOM;
        this.maxZoom = DEFAULT_MAX_ZOOM;

        this.buildRoot();
        this.bindEvents();

        if (opts.nodes && opts.nodes.length > 0)
        {
            this.setData(opts.nodes, opts.edges ?? []);
        }
        logInfo("Created canvas, mode:", this.mode);
    }

    // ====================================================================
    // LIFECYCLE
    // ====================================================================

    private buildRoot(): void
    {
        this.root = htmlEl("div", { class: "gc-root" });
        this.root.setAttribute("tabindex", "0");
        this.buildSvgLayers();
        // HoverCard is instantiated lazily on first hover (see ensureHoverCard).
        this.buildContextMenu();
        this.buildLiveRegion();
        this.opts.container.appendChild(this.root);
    }

    private buildSvgLayers(): void
    {
        this.svg = svgCreate("svg", {
            class: "gc-svg",
            role: "application",
            "aria-label": "Graph canvas"
        }) as SVGElement;

        const defs = svgCreate("defs");
        this.buildArrowMarkers(defs);
        this.svg.appendChild(defs);
        this.defs = defs;

        this.transformG = svgCreate("g", { class: "gc-transform" });
        this.groupsG = svgCreate("g", { class: "gc-groups" });
        this.edgesG = svgCreate("g", { class: "gc-edges" });
        this.nodesG = svgCreate("g", { class: "gc-nodes" });
        this.overlayG = svgCreate("g", { class: "gc-overlay" });

        this.transformG.appendChild(this.groupsG);
        this.transformG.appendChild(this.edgesG);
        this.transformG.appendChild(this.nodesG);
        this.transformG.appendChild(this.overlayG);
        this.svg.appendChild(this.transformG);
        this.root!.appendChild(this.svg);
    }

    private buildArrowMarkers(defs: SVGElement): void
    {
        const marker = svgCreate("marker", {
            id: "gc-arrow",
            viewBox: "0 0 10 10",
            refX: "10",
            refY: "5",
            markerWidth: "8",
            markerHeight: "8",
            orient: "auto-start-reverse"
        });
        const path = svgCreate("path", {
            d: "M 0 0 L 10 5 L 0 10 z",
            fill: resolveThemeColor("--theme-text-muted", "#64748b")
        });
        marker.appendChild(path);
        defs.appendChild(marker);
    }

    /**
     * Lazily construct the shared HoverCard handle. Resolved via window
     * so each IIFE-wrapped component stays decoupled at runtime.
     * Returns null if the HoverCard component was not loaded (e.g. the
     * host chose to ship GraphCanvas standalone); callers must tolerate
     * that case and silently skip the card.
     */
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    private ensureHoverCard(): ReturnType<NonNullable<Window["createHoverCard"]>> | null
    {
        if (this.hoverCard) { return this.hoverCard; }

        const factory = window.createHoverCard;
        if (typeof factory !== "function") { return null; }

        // Portal to document.body (HoverCard's default) so position: fixed
        // resolves against the viewport. Mounting inside this.root breaks
        // fixed positioning whenever an ancestor has transform / filter /
        // will-change / contain — common in app shells.
        this.hoverCard = factory({
            placement: "auto",
            openDelay: 250,
            closeDelay: 100,
        });
        return this.hoverCard;
    }

    private buildContextMenu(): void
    {
        this.contextMenuEl = htmlEl("div", { class: "gc-context-menu" });
        this.contextMenuEl.style.display = "none";
        this.root!.appendChild(this.contextMenuEl);
    }

    private buildLiveRegion(): void
    {
        this.liveRegion = htmlEl("div", {
            class: "gc-live",
            "aria-live": "polite",
            "aria-atomic": "true"
        });
        this.liveRegion.style.cssText =
            "position:absolute;width:1px;height:1px;overflow:hidden;clip:rect(0,0,0,0)";
        this.root!.appendChild(this.liveRegion);
    }

    // ====================================================================
    // EVENT BINDING
    // ====================================================================

    private bindEvents(): void
    {
        this.boundWheel = (e) => { this.onWheel(e); };
        this.boundPointerDown = (e) => { this.onPointerDown(e); };
        this.boundPointerMove = (e) => { this.onPointerMove(e); };
        this.boundPointerUp = (e) => { this.onPointerLift(e); };
        this.boundPointerCancel = (e) => { this.onPointerLift(e); };
        this.boundKeyDown = (e) => { this.onKeyDown(e); };
        this.boundContextMenu = (e) => { this.onContextMenuEvent(e); };
        this.boundPinchStart = (e) => { this.onSafariPinchStart(e as SafariGestureEvent); };
        this.boundPinchChange = (e) => { this.onSafariPinchChange(e as SafariGestureEvent); };
        this.boundPinchEnd = () => { this.safariPinchScale = null; };

        // Not passive, only so that `Ctrl` + wheel does not zoom the page
        // (TOUCH_EXPERIENCE.md section 9, item 13).
        this.root!.addEventListener("wheel", this.boundWheel, { passive: false });
        this.root!.addEventListener("gesturestart", this.boundPinchStart);
        this.root!.addEventListener("gesturechange", this.boundPinchChange);
        this.root!.addEventListener("gestureend", this.boundPinchEnd);
        this.root!.addEventListener("pointerdown", this.boundPointerDown);
        this.root!.addEventListener("pointermove", this.boundPointerMove);
        this.root!.addEventListener("pointerup", this.boundPointerUp);
        this.root!.addEventListener("pointercancel", this.boundPointerCancel);
        this.root!.addEventListener("keydown", this.boundKeyDown);
        this.root!.addEventListener("contextmenu", this.boundContextMenu);
        this.attachGestures(this.svg!);
    }

    /**
     * Reads the pointer on the canvas through GestureRecognizer (TOUCH_EXPERIENCE.md
     * sections 6.2 and 9). It captures a dragged pointer, so a node drag or a pan
     * that leaves the canvas keeps going, and a lift outside it ends the drag. Only
     * the main button and a finger count. The secondary button opens the menu.
     */
    private attachGestures(svg: SVGElement): void
    {
        this.gestures = window.createGestureRecognizer!(svg, {
            accept: (e) => e.button === 0,
            onPress: (g) => { this.pressTarget = g.event.target as Element; },
            onTap: () => this.onGestureTap(),
            onLongPress: (g) => this.onGestureLongPress(g),
            onDragStart: (g) => this.onGestureDragStart(g),
            onDragMove: (g) => this.onGestureDragMove(g),
            onDragEnd: (g) => this.onGestureDragEnd(g),
            onDragCancel: () => this.onGestureDragCancel(),
            onTwoFingerStart: (g) => this.onPinchStart(g),
            onTwoFingerMove: (g) => this.onPinchMove(g),
            onTwoFingerEnd: () => { this.pinching = false; },
            onTwoFingerCancel: () => this.onPinchCancel(),
        });
    }

    private unbindEvents(): void
    {
        this.gestures?.destroy();
        this.gestures = null;
        if (!this.root) { return; }
        if (this.boundWheel) { this.root.removeEventListener("wheel", this.boundWheel); }
        if (this.boundPointerDown) { this.root.removeEventListener("pointerdown", this.boundPointerDown); }
        if (this.boundPointerMove) { this.root.removeEventListener("pointermove", this.boundPointerMove); }
        if (this.boundPointerUp) { this.root.removeEventListener("pointerup", this.boundPointerUp); }
        if (this.boundPointerCancel) { this.root.removeEventListener("pointercancel", this.boundPointerCancel); }
        if (this.boundKeyDown) { this.root.removeEventListener("keydown", this.boundKeyDown); }
        if (this.boundContextMenu) { this.root.removeEventListener("contextmenu", this.boundContextMenu); }
        if (this.boundPinchStart) { this.root.removeEventListener("gesturestart", this.boundPinchStart); }
        if (this.boundPinchChange) { this.root.removeEventListener("gesturechange", this.boundPinchChange); }
        if (this.boundPinchEnd) { this.root.removeEventListener("gestureend", this.boundPinchEnd); }
    }

    // ====================================================================
    // PUBLIC API — DATA
    // ====================================================================

    /** Replace all nodes and edges, recompute layout, and re-render. */
    public setData(nodes: GraphNode[], edges: GraphEdge[]): void;
    public setData(slot: string, value: unknown): void;
    /** Replaces the graph from (nodes, edges), or one Surface data slot from (slot, value). */
    public setData(first: GraphNode[] | string, second: unknown): void
    {
        if (typeof first === "string")
        {
            this.setSlot(first, second);
            return;
        }

        this.nodes = [...first];
        this.edges = [...(second as GraphEdge[])];
        this.computeLayout();
        this.renderAll();
        this.emitChannel("layoutComplete", () => undefined);
    }

    // ====================================================================
    // PUBLIC API — SURFACE CONTRACT (additive, readiness step 2 B9)
    // ====================================================================

    /** Subscribes to a declared channel; returns the unsubscribe. */
    public on(channel: string, handler: (payload: unknown) => void): () => void
    {
        const handlers = this.handlersFor("on", channel);

        handlers.add(handler);

        return () => { handlers.delete(handler); };
    }

    /** Removes a handler that on() added. */
    public off(channel: string, handler: (payload: unknown) => void): void
    {
        this.handlersFor("off", channel).delete(handler);
    }

    /** The handlers of a channel. A name that is not a channel throws. */
    private handlersFor(method: "on" | "off", channel: string): Set<(payload: unknown) => void>
    {
        const handlers = this.channelHandlers.get(channel as GraphChannel);

        if (!handlers)
        {
            throw new Error(`${LOG_PREFIX} ${method}("${channel}"): the valid channels are `
                + `${[...GRAPH_CHANNELS, ...HOST_CHANNELS].map((c) => `"${c}"`).join(", ")}.`);
        }

        return handlers;
    }

    /** The selection, as ids. */
    public getState(): Record<string, unknown>
    {
        return { selection: { nodeIds: [...this.selection.nodeIds], edgeIds: [...this.selection.edgeIds] } };
    }

    /** Restores the selection without onSelectionChange or the selection channel. */
    public setState(state: Record<string, unknown>): void
    {
        const sel = state.selection as { nodeIds?: unknown; edgeIds?: unknown } | undefined;

        if (!sel || typeof sel !== "object") { return; }

        this.selection.nodeIds = new Set(Array.isArray(sel.nodeIds) ? sel.nodeIds.map(String) : []);
        this.selection.edgeIds = new Set(Array.isArray(sel.edgeIds) ? sel.edgeIds.map(String) : []);
        this.updateSelectionVisuals();
    }

    /**
     * Replaces nodes or edges alone, silently: the zoom and pan stay, and the
     * selection keeps the items that remain (an edge whose node went goes too).
     */
    private setSlot(slot: string, value: unknown): void
    {
        if (slot !== "nodes" && slot !== "edges")
        {
            throw new Error(`${LOG_PREFIX} setData("${slot}"): GraphCanvas's slots are "nodes" and "edges".`);
        }

        if (!Array.isArray(value))
        {
            throw new Error(`${LOG_PREFIX} setData("${slot}"): expected an array of ${slot}.`);
        }

        if (slot === "nodes") { this.nodes = [...value] as GraphNode[]; }
        else { this.edges = [...value] as GraphEdge[]; }

        const nodeIds = new Set(this.nodes.map((n) => n.id));
        const edgeIds = new Set(this.edges.filter((e) => nodeIds.has(e.sourceId) && nodeIds.has(e.targetId))
            .map((e) => e.id));
        this.selection.nodeIds = new Set([...this.selection.nodeIds].filter((id) => nodeIds.has(id)));
        this.selection.edgeIds = new Set([...this.selection.edgeIds].filter((id) => edgeIds.has(id)));
        this.computeLayout();
        this.renderAll();
        this.updateSelectionVisuals();
        this.emitChannel("layoutComplete", () => undefined);
    }

    /** Delivers a payload to each subscriber, isolated so one throw cannot starve the rest. */
    private emitChannel(channel: GraphChannel, payload: () => unknown): void
    {
        for (const handler of this.channelHandlers.get(channel)!)
        {
            try
            {
                handler(payload());
            }
            catch (err)
            {
                logError(`Channel "${channel}" handler threw:`, err);
            }
        }
    }

    /** Add a single node, recompute layout, and re-render. */
    public addNode(node: GraphNode): void
    {
        this.nodes.push(node);
        this.computeLayout();
        this.renderAll();
        this.emitChannel("layoutComplete", () => undefined);
    }

    /** Add a single edge and re-render. */
    public addEdge(edge: GraphEdge): void
    {
        this.edges.push(edge);
        this.renderAll();
    }

    /** Remove a node and all its connected edges, then re-render. */
    public removeNode(nodeId: string): void
    {
        this.nodes = this.nodes.filter((n) => n.id !== nodeId);
        this.edges = this.edges.filter(
            (e) => e.sourceId !== nodeId && e.targetId !== nodeId
        );
        this.selection.nodeIds.delete(nodeId);
        this.positions.delete(nodeId);
        this.renderAll();
    }

    /** Remove an edge by ID and re-render. */
    public removeEdge(edgeId: string): void
    {
        this.edges = this.edges.filter((e) => e.id !== edgeId);
        this.selection.edgeIds.delete(edgeId);
        this.renderAll();
    }

    /** Merge partial updates into an existing node and re-render. */
    public updateNode(nodeId: string, updates: Partial<GraphNode>): void
    {
        const node = this.nodes.find((n) => n.id === nodeId);
        if (node) { Object.assign(node, updates); this.renderAll(); }
    }

    /** Merge partial updates into an existing edge and re-render. */
    public updateEdge(edgeId: string, updates: Partial<GraphEdge>): void
    {
        const edge = this.edges.find((e) => e.id === edgeId);
        if (edge) { Object.assign(edge, updates); this.renderAll(); }
    }

    /** Return a copy of all nodes. */
    public getNodes(): GraphNode[]
    {
        return this.nodes.map((n) =>
        {
            const pos = this.positions.get(n.id);

            return pos ? { ...n, x: pos.x, y: pos.y } : { ...n };
        });
    }
    /** Return a copy of all edges. */
    public getEdges(): GraphEdge[] { return [...this.edges]; }

    // ====================================================================
    // PUBLIC API — SELECTION
    // ====================================================================

    /** Return all currently selected nodes. */
    public getSelectedNodes(): GraphNode[]
    {
        return this.nodes.filter((n) => this.selection.nodeIds.has(n.id));
    }

    /** Return all currently selected edges. */
    public getSelectedEdges(): GraphEdge[]
    {
        return this.edges.filter((e) => this.selection.edgeIds.has(e.id));
    }

    /** Select a single node by ID, clearing previous selection. */
    public selectNode(nodeId: string): void
    {
        this.selectNodeInternal(nodeId, false);
    }

    /** Select a single edge by ID, clearing previous selection. */
    public selectEdge(edgeId: string): void
    {
        this.selectEdgeInternal(edgeId, false);
    }

    /** Clear all node and edge selections. */
    public clearSelection(): void
    {
        this.clearSelectionInternal();
    }

    // ====================================================================
    // PUBLIC API — VIEWPORT
    // ====================================================================

    /** Increase the zoom level by one step. */
    public zoomIn(): void
    {
        this.setZoomLevel(this.viewport.scale + ZOOM_STEP);
    }

    /** Decrease the zoom level by one step. */
    public zoomOut(): void
    {
        this.setZoomLevel(this.viewport.scale - ZOOM_STEP);
    }

    /** Adjust zoom and pan to fit all nodes within the viewport. */
    public zoomToFit(): void
    {
        const bbox = this.computeBBox();
        if (!bbox) { return; }
        this.zoomToRect(bbox.x, bbox.y, bbox.w, bbox.h);
    }

    /**
     * Center on a node and zoom in to 1.5x magnification. It zooms first and then centers, so the node ends at the
     * center of the view whatever the zoom was (#431).
     */
    public zoomToNode(nodeId: string): void
    {
        this.setZoomLevel(1.5);
        this.centerOnNode(nodeId);
    }

    /** Return the current zoom scale factor. */
    public getZoomLevel(): number { return this.viewport.scale; }

    /** Set the zoom scale factor, clamped to min/max bounds, about the middle of the view (#434). */
    public setZoomLevel(level: number): void
    {
        if (!this.svg) { return; }
        const scale = Math.max(
            this.minZoom,
            Math.min(this.maxZoom, level)
        );
        const rect = this.svg.getBoundingClientRect();
        const mx = rect.width / 2;
        const my = rect.height / 2;
        const ratio = scale / this.viewport.scale;
        this.viewport.tx = mx - (mx - this.viewport.tx) * ratio;
        this.viewport.ty = my - (my - this.viewport.ty) * ratio;
        this.viewport.scale = scale;
        this.applyTransform();
    }

    /** Pan the viewport to center on the given node. */
    public centerOnNode(nodeId: string): void
    {
        const pos = this.positions.get(nodeId);
        if (!pos) { return; }
        this.panTo(pos.x, pos.y);
    }

    /** The canvas point at the view's top left, the scale, and the view's size. */
    public getViewport(): { x: number; y: number; zoom: number; width: number; height: number }
    {
        const rect = this.svg?.getBoundingClientRect();
        const { tx, ty, scale } = this.viewport;

        return { x: -tx / scale, y: -ty / scale, zoom: scale, width: rect?.width ?? 0, height: rect?.height ?? 0 };
    }

    /** Moves the view so the canvas point (x, y) is at its center, keeping the zoom. */
    public panTo(x: number, y: number): void
    {
        if (!this.svg) { return; }
        const rect = this.svg.getBoundingClientRect();
        this.viewport.tx = rect.width / 2 - x * this.viewport.scale;
        this.viewport.ty = rect.height / 2 - y * this.viewport.scale;
        this.applyTransform();
    }

    // ====================================================================
    // PUBLIC API — LAYOUT
    // ====================================================================

    /** Switch the layout algorithm and optionally set direction, then relayout. */
    public setLayout(layout: string, direction?: string): void
    {
        this.layout = layout as GraphLayout;
        if (direction) { this.layoutDirection = direction as LayoutDirection; }
        this.relayout();
    }

    /** Recompute the current layout and re-render all elements. */
    public relayout(): void
    {
        this.computeLayout();
        this.renderAll();
        this.opts.onLayoutComplete?.();
        this.emitChannel("layoutComplete", () => undefined);
    }

    // ====================================================================
    // PUBLIC API — FILTERING
    // ====================================================================

    /** Filter visible nodes by type keys, or pass null to show all. */
    public setNodeFilter(typeKeys: string[] | null): void
    {
        this.nodeFilter = typeKeys;
        this.renderAll();
    }

    /** Filter visible edges by relationship type keys, or pass null to show all. */
    public setEdgeFilter(relationshipKeys: string[] | null): void
    {
        this.edgeFilter = relationshipKeys;
        this.renderAll();
    }

    /** Set depth filter (delegated to the application layer via onExpandRequest). */
    public setDepthFilter(_maxDepth: number): void
    {
        // Depth filtering handled by app layer via onExpandRequest
        logInfo("Depth filter set (handled externally).");
    }

    // ====================================================================
    // PUBLIC API — HIGHLIGHTING
    // ====================================================================

    /** Highlight a specific set of nodes by their IDs. */
    public highlightPath(nodeIds: string[]): void
    {
        this.highlightedIds = new Set(nodeIds);
        this.applyHighlightState();
    }

    /** Highlight a node and its neighbors up to the given BFS depth. */
    public highlightNeighbors(nodeId: string, depth = 1): void
    {
        const ids = this.collectNeighborIds(nodeId, depth);
        ids.add(nodeId);
        this.highlightedIds = ids;
        this.applyHighlightState();
    }

    /** Highlight the full blast radius (up to depth 10) from a node. */
    public highlightBlastRadius(nodeId: string): void
    {
        this.highlightNeighbors(nodeId, 10);
    }

    /** Remove all node and edge highlights. */
    public clearHighlights(): void
    {
        this.highlightedIds.clear();
        this.applyHighlightState();
    }

    // ====================================================================
    // PUBLIC API — EXPORT
    // ====================================================================

    /** Serialize the current SVG to a string. */
    public exportSVG(): string
    {
        if (!this.svg) { return ""; }
        return new XMLSerializer().serializeToString(this.svg);
    }

    /** Render the graph to a 2x resolution PNG blob. */
    public async exportPNG(): Promise<Blob>
    {
        const svgStr = this.exportSVG();
        const canvas = document.createElement("canvas");
        const rect = this.svg!.getBoundingClientRect();
        canvas.width = rect.width * 2;
        canvas.height = rect.height * 2;
        const ctx = canvas.getContext("2d")!;
        const img = new Image();
        const blob = new Blob([svgStr], { type: "image/svg+xml" });
        const url = URL.createObjectURL(blob);

        return new Promise((resolve) =>
        {
            img.onload = () =>
            {
                ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
                URL.revokeObjectURL(url);
                canvas.toBlob((b) => { resolve(b!); }, "image/png");
            };
            img.src = url;
        });
    }

    /** Export the current graph data as a JSON-serializable object. */
    public exportJSON(): { nodes: GraphNode[]; edges: GraphEdge[] }
    {
        return { nodes: [...this.nodes], edges: [...this.edges] };
    }

    // ====================================================================
    // PUBLIC API — MODE & LIFECYCLE
    // ====================================================================

    /** Switch between schema and instance mode, then re-render. */
    public setMode(mode: GraphMode): void
    {
        this.mode = mode;
        this.renderAll();
    }

    /** Return the current graph mode ("schema" or "instance"). */
    public getMode(): string { return this.mode; }

    /** Re-render the graph to fit the current container dimensions. */
    public resize(): void
    {
        this.renderAll();
    }

    /** Tear down event listeners, clear timers, and remove the DOM tree. */
    public destroy(): void
    {
        for (const handlers of this.channelHandlers.values()) { handlers.clear(); }
        this.unbindEvents();
        if (this.hoverCard)
        {
            this.hoverCard.destroy();
            this.hoverCard = null;
        }
        if (this.root?.parentNode)
        {
            this.root.parentNode.removeChild(this.root);
        }
        this.root = null;
        this.svg = null;
        this.defs = null;
        this.iconMasks.clear();
        logInfo("Destroyed.");
    }

    // ====================================================================
    // INTERNAL — LAYOUT
    // ====================================================================

    private computeLayout(): void
    {
        if (!this.svg) { return; }
        const rect = this.svg.getBoundingClientRect();
        const w = rect.width || 800;
        const h = rect.height || 600;
        this.positions = this.dispatchLayout(w, h);
    }

    private dispatchLayout(w: number, h: number): Map<string, NodePos>
    {
        const visible = this.nodes.filter((n) => this.isNodeVisible(n));

        // Optional dagre probe
        if (this.layout === "dagre")
        {
            const dagre = window["dagre"];
            if (!dagre)
            {
                logInfo("dagre not found, falling back to hierarchical.");
                return runHierarchicalLayout(
                    visible, this.edges, w, h, this.layoutDirection
                );
            }
        }

        const box = { w: this.nodeW, h: this.nodeH };
        // A fresh source from the seed on every layout, so a relayout repeats too.
        const seed = this.opts.layoutSeed;
        const random = seed === undefined ? Math.random : seededRandom(seed);

        switch (this.layout)
        {
            case "hierarchical":
            case "dagre":
                return runHierarchicalLayout(
                    visible, this.edges, w, h, this.layoutDirection
                );
            case "radial":
                return runRadialLayout(visible, this.edges, w, h);
            case "group-by-namespace":
                return runGroupByNamespaceLayout(visible, this.edges, w, h, box, random);
            default:
                return runForceLayout(visible, this.edges, w, h, box, random);
        }
    }

    // ====================================================================
    // INTERNAL — RENDER
    // ====================================================================

    private renderAll(): void
    {
        this.renderGroupBackgrounds();
        this.renderEdges();
        this.renderNodes();
        this.applyTransform();
        this.updateSelectionVisuals();
        this.applyHighlightState();
    }

    private renderGroupBackgrounds(): void
    {
        if (!this.groupsG) { return; }
        this.groupsG.innerHTML = "";

        if (this.layout !== "group-by-namespace") { return; }

        const nsGroups = partitionByNamespace(
            this.nodes.filter((n) => this.isNodeVisible(n))
        );
        const colors = [
            resolveThemeColor("--theme-group-bg-1", "#dbeafe"),
            resolveThemeColor("--theme-group-bg-2", "#dcfce7"),
            resolveThemeColor("--theme-group-bg-3", "#fef3c7"),
            resolveThemeColor("--theme-group-bg-4", "#fce7f3"),
            resolveThemeColor("--theme-group-bg-5", "#e0e7ff")
        ];
        let ci = 0;

        for (const [ns, groupNodes] of nsGroups)
        {
            this.renderOneGroupBg(ns, groupNodes, colors[ci % colors.length]);
            ci++;
        }
    }

    private renderOneGroupBg(
        ns: string,
        groupNodes: GraphNode[],
        bgColor: string
    ): void
    {
        let minX = Infinity;
        let minY = Infinity;
        let maxX = -Infinity;
        let maxY = -Infinity;
        for (const n of groupNodes)
        {
            const p = this.positions.get(n.id);
            if (!p) { continue; }
            if (p.x < minX) { minX = p.x; }
            if (p.y < minY) { minY = p.y; }
            if (p.x > maxX) { maxX = p.x; }
            if (p.y > maxY) { maxY = p.y; }
        }
        if (minX === Infinity) { return; }

        const pad = GROUP_BG_PAD;
        const rect = svgCreate("rect", {
            x: String(minX - this.nodeW / 2 - pad),
            y: String(minY - this.nodeH / 2 - pad),
            width: String(maxX - minX + this.nodeW + pad * 2),
            height: String(maxY - minY + this.nodeH + pad * 2),
            fill: bgColor,
            "fill-opacity": "0.3",
            stroke: bgColor,
            "stroke-width": "1"
        });
        this.groupsG!.appendChild(rect);

        const label = svgCreate("text", {
            x: String(minX - this.nodeW / 2 - pad + 8),
            y: String(minY - this.nodeH / 2 - pad + 16),
            fill: resolveThemeColor("--theme-text-secondary", "#475569"),
            "font-size": "12",
            "font-weight": "600"
        });
        label.textContent = ns;
        this.groupsG!.appendChild(label);
    }

    private renderEdges(): void
    {
        if (!this.edgesG) { return; }
        this.edgesG.innerHTML = "";
        this.edgeElements.clear();
        this.placedLabelBoxes = [];

        const pairIndex = this.buildEdgePairIndex();
        const degreeMap = this.buildNodeDegreeMap();
        const density = this.resolveEdgeLabelDensity();
        const hubThr = this.opts.hubDegreeThreshold ?? DEFAULT_HUB_DEGREE_THRESHOLD;

        for (const edge of this.edges)
        {
            if (!this.isEdgeVisible(edge)) { continue; }
            const key = this.canonicalPairKey(edge.sourceId, edge.targetId);
            const group = pairIndex.get(key)!;
            const idx = group.indexOf(edge.id);
            this.renderOneEdge(edge, idx, group.length, density, degreeMap, hubThr);
        }
    }

    /**
     * Count visible incident edges per node. Used to decide which edges are
     * incident on a "hub" and therefore get compact labels when density is
     * "hub-compact".
     */
    private buildNodeDegreeMap(): Map<string, number>
    {
        const m = new Map<string, number>();
        for (const e of this.edges)
        {
            if (!this.isEdgeVisible(e)) { continue; }
            m.set(e.sourceId, (m.get(e.sourceId) ?? 0) + 1);
            m.set(e.targetId, (m.get(e.targetId) ?? 0) + 1);
        }
        return m;
    }

    /**
     * Collapse showEdgeLabels + edgeLabelDensity into a single effective mode.
     * `showEdgeLabels: false` still wins (hard off, backward compat); otherwise
     * density falls back to "hub-compact" — the default chosen to keep hub
     * labels legible out of the box.
     */
    private resolveEdgeLabelDensity(): EdgeLabelDensity
    {
        if (this.opts.showEdgeLabels === false) { return "none"; }
        return this.opts.edgeLabelDensity ?? "hub-compact";
    }

    // ⚓ MultiEdgeRouting — fans parallel edges via perpendicular Bézier offsets

    /** Build index grouping edge IDs by canonical node pair. */
    private buildEdgePairIndex(): Map<string, string[]>
    {
        const index = new Map<string, string[]>();
        for (const edge of this.edges)
        {
            if (!this.isEdgeVisible(edge)) { continue; }
            const key = this.canonicalPairKey(edge.sourceId, edge.targetId);
            if (!index.has(key)) { index.set(key, []); }
            index.get(key)!.push(edge.id);
        }
        return index;
    }

    /** Canonical pair key — sorted so A→B and B→A share the same group. */
    private canonicalPairKey(a: string, b: string): string
    {
        return a < b ? `${a}--${b}` : `${b}--${a}`;
    }

    private renderOneEdge(
        edge: GraphEdge,
        edgeIndex: number,
        edgeCount: number,
        density: EdgeLabelDensity,
        degreeMap: Map<string, number>,
        hubThreshold: number
    ): void
    {
        const sp = this.positions.get(edge.sourceId);
        const tp = this.positions.get(edge.targetId);
        if (!sp || !tp) { return; }

        const perpOffset = this.computePerpOffset(edgeIndex, edgeCount);

        const g = svgCreate("g", {
            class: "gc-edge",
            "data-edge-id": edge.id
        });

        const d = this.computeEdgePath(sp, tp, perpOffset);
        const color = edge.color ?? resolveThemeColor("--theme-text-muted", "#94a3b8");
        const width = edge.width ?? 1.5;

        this.appendEdgeHitbox(g, d);
        this.appendEdgePath(g, d, color, width, edge.style);

        if (density !== "none" && edge.label)
        {
            this.renderEdgeLabelForDensity(
                g, sp, tp, edge, color, perpOffset,
                density, degreeMap, hubThreshold
            );
        }
        if (edge.provenance === "ai_inferred" && edge.confidence != null)
        {
            this.renderEdgeConfidence(g, sp, tp, edge.confidence, perpOffset);
        }

        this.registerEdgeGroup(g, edge);
        this.edgesG!.appendChild(g);
        this.edgeElements.set(edge.id, g);
    }

    /**
     * Pick the effective label text for an edge under the current density
     * mode and render it with collision avoidance. Hub-incident edges get a
     * compact abbreviation so hubs stay legible — the full label is still
     * surfaced via the edge HoverCard on hover.
     */
    private renderEdgeLabelForDensity(
        g: SVGElement,
        sp: NodePos,
        tp: NodePos,
        edge: GraphEdge,
        color: string,
        perpOffset: number,
        density: EdgeLabelDensity,
        degreeMap: Map<string, number>,
        hubThreshold: number
    ): void
    {
        const fullLabel = edge.label!;
        const isHubEdge = this.isHubIncidentEdge(edge, degreeMap, hubThreshold);
        const useCompact = density === "hub-compact" && isHubEdge;
        const text = useCompact ? shortenEdgeLabel(fullLabel) : fullLabel;
        this.renderEdgeLabel(g, sp, tp, text, color, perpOffset, useCompact);
    }

    /** True when either endpoint has visible degree at or above the hub threshold. */
    private isHubIncidentEdge(
        edge: GraphEdge,
        degreeMap: Map<string, number>,
        hubThreshold: number
    ): boolean
    {
        const sDeg = degreeMap.get(edge.sourceId) ?? 0;
        const tDeg = degreeMap.get(edge.targetId) ?? 0;
        return sDeg >= hubThreshold || tDeg >= hubThreshold;
    }

    /** Compute perpendicular offset for edge within a multi-edge group. */
    private computePerpOffset(edgeIndex: number, edgeCount: number): number
    {
        const offsetIndex = edgeIndex - (edgeCount - 1) / 2;
        return offsetIndex * MULTI_EDGE_SPACING;
    }

    /** Append invisible wide hitbox path for edge click detection. */
    private appendEdgeHitbox(g: SVGElement, d: string): void
    {
        g.appendChild(svgCreate("path", {
            d,
            stroke: "transparent",
            "stroke-width": String(EDGE_HIT_WIDTH),
            fill: "none"
        }));
    }

    /** Append the visible edge path with style and arrowhead marker. */
    private appendEdgePath(
        g: SVGElement,
        d: string,
        color: string,
        width: number,
        style?: EdgeStyle
    ): void
    {
        const attrs: Record<string, string> = {
            d,
            stroke: color,
            "stroke-width": String(width),
            fill: "none",
            "marker-end": "url(#gc-arrow)"
        };
        if (style === "dashed") { attrs["stroke-dasharray"] = "6,3"; }
        if (style === "dotted") { attrs["stroke-dasharray"] = "2,3"; }
        g.appendChild(svgCreate("path", attrs));
    }

    /** Register click, hover, and tooltip events on an edge group. */
    private registerEdgeGroup(g: SVGElement, edge: GraphEdge): void
    {
        g.addEventListener("click", (e) =>
        {
            e.stopPropagation();
            this.onEdgeClick(edge);
        });
        // A tap is not a hover. After a tap the browser sends a mouse enter and no leave (#316).
        g.addEventListener("pointerenter", (e) =>
        {
            if (e.pointerType === "touch") { return; }
            this.opts.onEdgeHover?.(edge);
            this.showEdgeHoverCard(edge, g);
        });
        g.addEventListener("pointerleave", (e) =>
        {
            if (e.pointerType === "touch") { return; }
            this.opts.onEdgeHover?.(null);
            this.hideHoverCard();
        });
    }

    private renderEdgeLabel(
        g: SVGElement,
        sp: NodePos,
        tp: NodePos,
        label: string,
        color: string,
        perpOffset: number,
        compact: boolean = false
    ): void
    {
        const anchor = this.pickEdgeLabelAnchor(sp, tp, perpOffset, label);
        const cls = compact ? "gc-edge-label gc-edge-label-compact" : "gc-edge-label";
        const text = svgCreate("text", {
            class: cls,
            x: String(anchor.x),
            y: String(anchor.y),
            fill: color,
            "font-size": String(EDGE_LABEL_FONT_SIZE),
            "text-anchor": "middle"
        });
        text.textContent = label;
        g.appendChild(text);
    }

    /**
     * Greedy label placement along the edge. Steps the parameter t outward
     * from the midpoint until the estimated label bbox does not overlap any
     * previously placed label; falls back to the midpoint if none fits.
     *
     * jsdom has no real text metrics, so bbox width is estimated from char
     * count × font size — imperfect but deterministic and good enough to
     * separate the typical 6–8-label hub case.
     */
    private pickEdgeLabelAnchor(
        sp: NodePos,
        tp: NodePos,
        perpOffset: number,
        label: string
    ): { x: number; y: number }
    {
        const cp = this.bezierControlPoints(sp, tp, perpOffset);
        const bboxW = Math.max(
            LABEL_MIN_BBOX_W,
            label.length * EDGE_LABEL_FONT_SIZE * LABEL_CHAR_WIDTH_RATIO
        );
        const bboxH = EDGE_LABEL_FONT_SIZE * 1.2;

        for (const t of EDGE_LABEL_T_CANDIDATES)
        {
            const pt = this.evalCubicBezier(sp, cp.c1, cp.c2, tp, t);
            const box = this.labelBoxAt(pt, bboxW, bboxH);
            if (!this.labelBoxOverlapsPlaced(box))
            {
                this.placedLabelBoxes.push(box);
                return { x: pt.x, y: pt.y - EDGE_LABEL_Y_OFFSET };
            }
        }

        const fallback = this.evalCubicBezier(sp, cp.c1, cp.c2, tp, 0.5);
        this.placedLabelBoxes.push(this.labelBoxAt(fallback, bboxW, bboxH));
        return { x: fallback.x, y: fallback.y - EDGE_LABEL_Y_OFFSET };
    }

    /** Build an axis-aligned bbox centered on `pt` accounting for Y offset. */
    private labelBoxAt(
        pt: NodePos,
        w: number,
        h: number
    ): { x: number; y: number; w: number; h: number }
    {
        return {
            x: pt.x - w / 2,
            y: pt.y - EDGE_LABEL_Y_OFFSET - h,
            w,
            h
        };
    }

    /** Axis-aligned overlap check against the render pass's placed boxes. */
    private labelBoxOverlapsPlaced(
        box: { x: number; y: number; w: number; h: number }
    ): boolean
    {
        for (const p of this.placedLabelBoxes)
        {
            const overlapsX = box.x < p.x + p.w && box.x + box.w > p.x;
            const overlapsY = box.y < p.y + p.h && box.y + box.h > p.y;
            if (overlapsX && overlapsY) { return true; }
        }
        return false;
    }

    private renderEdgeConfidence(
        g: SVGElement,
        sp: NodePos,
        tp: NodePos,
        confidence: number,
        perpOffset: number
    ): void
    {
        const cp = this.bezierControlPoints(sp, tp, perpOffset);
        const pt = this.evalCubicBezier(sp, cp.c1, cp.c2, tp, 0.5);
        const text = svgCreate("text", {
            x: String(pt.x),
            y: String(pt.y + 10),
            fill: resolveThemeColor("--theme-primary", "#6f42c1"),
            "font-size": "9",
            "text-anchor": "middle"
        });
        text.textContent = `${Math.round(confidence * 100)}%`;
        g.appendChild(text);
    }

    private computeEdgePath(
        sp: NodePos,
        tp: NodePos,
        perpOffset: number
    ): string
    {
        const cp = this.bezierControlPoints(sp, tp, perpOffset);
        return `M ${sp.x} ${sp.y} C ${cp.c1.x} ${cp.c1.y}, ${cp.c2.x} ${cp.c2.y}, ${tp.x} ${tp.y}`;
    }

    /** Compute Bézier control points with perpendicular offset for multi-edges. */
    private bezierControlPoints(
        sp: NodePos,
        tp: NodePos,
        perpOffset: number
    ): { c1: NodePos; c2: NodePos }
    {
        const dx = tp.x - sp.x;
        const dy = tp.y - sp.y;
        const dist = Math.max(Math.sqrt(dx * dx + dy * dy), 1);
        const along = Math.min(dist * 0.3, 80);

        // Unit normal perpendicular to the source→target vector
        const nx = -dy / dist;
        const ny = dx / dist;

        return {
            c1: {
                x: sp.x + along + nx * perpOffset,
                y: sp.y + ny * perpOffset
            },
            c2: {
                x: tp.x - along + nx * perpOffset,
                y: tp.y + ny * perpOffset
            }
        };
    }

    /** Evaluate cubic Bézier at parameter t via De Casteljau. */
    private evalCubicBezier(
        p0: NodePos,
        p1: NodePos,
        p2: NodePos,
        p3: NodePos,
        t: number
    ): NodePos
    {
        const u = 1 - t;
        const tt = t * t;
        const uu = u * u;
        return {
            x: uu * u * p0.x + 3 * uu * t * p1.x + 3 * u * tt * p2.x + tt * t * p3.x,
            y: uu * u * p0.y + 3 * uu * t * p1.y + 3 * u * tt * p2.y + tt * t * p3.y
        };
    }

    private renderNodes(): void
    {
        if (!this.nodesG) { return; }
        this.nodesG.innerHTML = "";
        this.nodeElements.clear();

        for (const node of this.nodes)
        {
            if (!this.isNodeVisible(node)) { continue; }
            this.renderOneNode(node);
        }
    }

    private renderOneNode(node: GraphNode): void
    {
        const pos = this.positions.get(node.id);
        if (!pos) { return; }

        const g = this.buildNodeGroup(node, pos);
        this.nodesG!.appendChild(g);
        this.nodeElements.set(node.id, g);
    }

    private buildNodeGroup(node: GraphNode, pos: NodePos): SVGElement
    {
        const g = svgCreate("g", {
            class: "gc-node",
            "data-node-id": node.id,
            transform: `translate(${pos.x - this.nodeW / 2}, ${pos.y - this.nodeH / 2})`
        });

        g.appendChild(this.buildNodeRect(node));

        let textX = 8;
        if (this.opts.showNodeIcons !== false && node.icon)
        {
            g.appendChild(this.buildNodeIcon(node.icon));
            textX = 26;
        }

        this.buildNodeLabels(g, node, textX);

        if (node.badge)
        {
            g.appendChild(this.buildNodeBadge(node.badge));
        }
        if (node.expandable)
        {
            g.appendChild(this.buildExpandIndicator(node.expanded === true));
        }

        this.registerNodeGroup(g, node);
        return g;
    }

    private buildNodeRect(node: GraphNode): SVGElement
    {
        const color = node.color ?? resolveThemeColor("--theme-border-subtle", "#e2e8f0");
        const attrs: Record<string, string> = {
            width: String(this.nodeW),
            height: String(this.nodeH),
            fill: color,
            "fill-opacity": "0.15",
            stroke: color,
            "stroke-width": "1.5"
        };
        if (node.status === "planned")
        {
            attrs["stroke-dasharray"] = "4,3";
        }
        if (node.status === "deprecated")
        {
            attrs["opacity"] = "0.4";
        }
        if (node.status === "external")
        {
            attrs["stroke-dasharray"] = "2,3";
        }
        return svgCreate("rect", attrs);
    }

    private buildNodeIcon(icon: string): SVGElement
    {
        const drawing = resolveNodeIcon(icon);
        if (!drawing)
        {
            logDebug("Icon not resolved:", icon);
            return svgCreate("g", {});
        }
        const fill = resolveThemeColor("--theme-text-secondary", "#475569");
        if (drawing.kind === "glyph")
        {
            const text = svgCreate("text", {
                x: "14",
                y: String(this.nodeH / 2 + 4),
                "font-family": drawing.fontFamily,
                "font-size": "14",
                fill,
                "text-anchor": "middle"
            });
            if (drawing.fontWeight !== BI_FONT.fontWeight) { text.setAttribute("font-weight", drawing.fontWeight); }
            text.textContent = drawing.char;
            return text;
        }

        const box = { x: "7", y: String(this.nodeH / 2 - 7), width: "14", height: "14" };
        if (drawing.kind === "image")
        {
            return svgCreate("image", { class: "gc-node-icon", ...box, href: drawing.url });
        }
        return svgCreate("rect", {
            class: "gc-node-icon", ...box, fill, mask: `url(#${this.iconMaskId(drawing.url)})`
        });
    }

    /**
     * The id of the alpha mask that cuts a monochrome icon-pack image out of
     * its rect. Pack images are black on transparent, so a luminance mask
     * (the SVG default) would show a filled square with an icon-shaped hole.
     */
    private iconMaskId(url: string): string
    {
        const existing = this.iconMasks.get(url);
        if (existing) { return existing; }

        iconMaskSeq += 1;
        const id = `gc-icon-mask-${iconMaskSeq}`;
        const mask = svgCreate("mask", {
            id, maskUnits: "objectBoundingBox", maskContentUnits: "objectBoundingBox",
            x: "0", y: "0", width: "1", height: "1", style: "mask-type:alpha"
        });
        mask.appendChild(svgCreate("image", {
            x: "0", y: "0", width: "1", height: "1", href: url, preserveAspectRatio: "xMidYMid meet"
        }));
        this.defs!.appendChild(mask);
        this.iconMasks.set(url, id);
        return id;
    }

    private buildNodeLabels(
        g: SVGElement,
        node: GraphNode,
        textX: number
    ): void
    {
        const label = svgCreate("text", {
            x: String(textX),
            y: String(this.nodeH / 2 - (node.sublabel ? 2 : -4)),
            fill: resolveThemeColor("--theme-text-primary", "#0f172a"),
            "font-size": "12",
            "font-weight": "600"
        });
        label.textContent = node.label;
        g.appendChild(label);

        if (node.sublabel)
        {
            const sub = svgCreate("text", {
                x: String(textX),
                y: String(this.nodeH / 2 + 12),
                fill: resolveThemeColor("--theme-text-muted", "#64748b"),
                "font-size": "10"
            });
            sub.textContent = node.sublabel;
            g.appendChild(sub);
        }
    }

    private buildNodeBadge(badge: string): SVGElement
    {
        const g = svgCreate("g");
        const rect = svgCreate("rect", {
            x: String(this.nodeW - 28),
            y: "2",
            width: "26",
            height: "16",
            fill: resolveThemeColor("--theme-text-secondary", "#475569"),
            rx: "0"
        });
        const text = svgCreate("text", {
            x: String(this.nodeW - 15),
            y: "13",
            fill: resolveThemeColor("--theme-text-on-primary", "#f8fafc"),
            "font-size": "9",
            "text-anchor": "middle"
        });
        text.textContent = badge;
        g.appendChild(rect);
        g.appendChild(text);
        return g;
    }

    private buildExpandIndicator(expanded: boolean): SVGElement
    {
        const text = svgCreate("text", {
            x: String(this.nodeW - 12),
            y: String(this.nodeH - 4),
            fill: resolveThemeColor("--theme-primary", "#1c7ed6"),
            "font-size": "14",
            "font-weight": "700",
            "text-anchor": "middle",
            class: "gc-expand-indicator",
            style: "cursor:pointer"
        });
        text.textContent = expanded ? "\u2212" : "+";
        return text;
    }

    private registerNodeGroup(g: SVGElement, node: GraphNode): void
    {
        g.addEventListener("click", (e) =>
        {
            e.stopPropagation();
            this.onNodeClick(node, e as MouseEvent);
        });
        g.addEventListener("dblclick", (e) =>
        {
            e.stopPropagation();
            this.onNodeDblClick(node);
        });
        // A tap is not a hover. After a tap the browser sends a mouse enter and no leave (#316).
        g.addEventListener("pointerenter", (e) =>
        {
            if (e.pointerType === "touch") { return; }
            this.opts.onNodeHover?.(node);
            this.showNodeHoverCard(node, g);
        });
        g.addEventListener("pointerleave", (e) =>
        {
            if (e.pointerType === "touch") { return; }
            this.opts.onNodeHover?.(null);
            this.hideHoverCard();
        });
    }

    // ====================================================================
    // INTERNAL — VIEWPORT
    // ====================================================================

    private applyTransform(): void
    {
        if (!this.transformG) { return; }
        setAttr(
            this.transformG,
            "transform",
            `translate(${this.viewport.tx}, ${this.viewport.ty}) scale(${this.viewport.scale})`
        );
    }

    /**
     * The wheel pans, and `Shift` + wheel pans sideways. A trackpad's
     * two-finger scroll pans both ways. `Ctrl` or `Cmd` + wheel zooms
     * around the pointer, and so does a trackpad pinch in Chrome, Edge
     * and Firefox (TOUCH_EXPERIENCE.md sections 5 and 6.2). With
     * `panEnabled` or `zoomEnabled` false, that input is left to the page.
     */
    private onWheel(e: WheelEvent): void
    {
        logTrace("wheel handler:", { dx: e.deltaX, dy: e.deltaY, ctrl: e.ctrlKey });
        const zoom = e.ctrlKey || e.metaKey;

        if (zoom ? this.opts.zoomEnabled === false : this.opts.panEnabled === false) { return; }
        e.preventDefault();

        const unit = (e.deltaMode === WheelEvent.DOM_DELTA_LINE) ? WHEEL_LINE_PX
            : (e.deltaMode === WheelEvent.DOM_DELTA_PAGE) ? this.root!.getBoundingClientRect().height : 1;

        if (zoom)
        {
            // Safari's own pinch is zooming already.
            if (this.safariPinchScale !== null) { return; }
            const notches = Math.max(-1, Math.min(1, (e.deltaY * unit) / WHEEL_NOTCH_PX));
            this.zoomAtClient(Math.pow(1 + ZOOM_STEP, -notches), e.clientX, e.clientY);
            return;
        }

        // Most browsers swap the axes for `Shift` + wheel. Some do not.
        const swap = e.shiftKey && e.deltaX === 0;
        this.viewport.tx -= (swap ? e.deltaY : e.deltaX) * unit;
        this.viewport.ty -= (swap ? 0 : e.deltaY) * unit;
        this.applyTransform();
    }

    /** Zooms by a factor around a point in client coordinates, within the zoom limits. */
    private zoomAtClient(factor: number, clientX: number, clientY: number): void
    {
        const newScale = Math.max(this.minZoom, Math.min(this.maxZoom, this.viewport.scale * factor));
        const rect = this.root!.getBoundingClientRect();
        const mx = clientX - rect.left;
        const my = clientY - rect.top;
        const ratio = newScale / this.viewport.scale;
        this.viewport.tx = mx - (mx - this.viewport.tx) * ratio;
        this.viewport.ty = my - (my - this.viewport.ty) * ratio;
        this.viewport.scale = newScale;
        this.applyTransform();
    }

    /**
     * A trackpad pinch starts in Safari on macOS (TOUCH_EXPERIENCE.md
     * section 9, item 14). Safari on iOS sends the same events for two
     * fingers on the screen, which GestureRecognizer reads as a pinch
     * already, so these yield while a finger is down or a drag is on.
     */
    private onSafariPinchStart(e: SafariGestureEvent): void
    {
        if (this.opts.zoomEnabled === false || this.touchesDown.size > 0 || this.dragMode !== "none") { return; }
        e.preventDefault();
        this.safariPinchScale = e.scale;
    }

    /** Zooms by the change in the pinch's scale, around the pointer. */
    private onSafariPinchChange(e: SafariGestureEvent): void
    {
        const last = this.safariPinchScale;

        if (last === null) { return; }
        e.preventDefault();
        this.safariPinchScale = e.scale;
        this.zoomAtClient(e.scale / last, e.clientX, e.clientY);
    }

    private startPan(x: number, y: number): void
    {
        this.panStart = { x: x - this.viewport.tx, y: y - this.viewport.ty };
    }

    private doPan(x: number, y: number): void
    {
        this.viewport.tx = x - this.panStart.x;
        this.viewport.ty = y - this.panStart.y;
        this.applyTransform();
    }

    /** The viewport now, for a cancel to put back. */
    private recordGestureViewport(): void
    {
        this.gestureViewport = { ...this.viewport };
    }

    private restoreGestureViewport(): void
    {
        this.viewport.tx = this.gestureViewport.tx;
        this.viewport.ty = this.gestureViewport.ty;
        this.viewport.scale = this.gestureViewport.scale;
        this.applyTransform();
    }

    /**
     * Two fingers pan and zoom at once (TOUCH_EXPERIENCE.md section 6.2). The
     * canvas point under their midpoint at the start stays under the midpoint,
     * and the distance between them scales the zoom. A drag that the second
     * finger ended has put its node or its pan back already.
     */
    private onPinchStart(g: TwoFingerGesture): void
    {
        this.hideContextMenu();
        this.pinching = true;
        this.recordGestureViewport();
        const rect = this.root!.getBoundingClientRect();
        this.pinchAnchor = {
            x: (g.startCenterX - rect.left - this.viewport.tx) / this.viewport.scale,
            y: (g.startCenterY - rect.top - this.viewport.ty) / this.viewport.scale
        };
    }

    /**
     * Measures from the start on every move, not from the last move, so the
     * pinch does not drift. `zoomEnabled` false keeps the scale, and
     * `panEnabled` false holds the midpoint where it began.
     */
    private onPinchMove(g: TwoFingerGesture): void
    {
        logTrace("pinch move:", { scale: g.scale, x: g.centerX, y: g.centerY });
        if (!this.pinching) { return; }

        const start = this.gestureViewport;
        const scale = this.opts.zoomEnabled === false ? start.scale
            : Math.max(this.minZoom, Math.min(this.maxZoom, start.scale * g.scale));
        const pan = this.opts.panEnabled !== false;
        const rect = this.root!.getBoundingClientRect();
        const cx = (pan ? g.centerX : g.startCenterX) - rect.left;
        const cy = (pan ? g.centerY : g.startCenterY) - rect.top;

        this.viewport.scale = scale;
        this.viewport.tx = cx - this.pinchAnchor.x * scale;
        this.viewport.ty = cy - this.pinchAnchor.y * scale;
        this.applyTransform();
    }

    private onPinchCancel(): void
    {
        if (!this.pinching) { return; }
        logDebug("Pinch cancelled; viewport restored");
        this.pinching = false;
        this.restoreGestureViewport();
    }

    private zoomToRect(x: number, y: number, w: number, h: number): void
    {
        if (!this.svg) { return; }
        const svgRect = this.svg.getBoundingClientRect();
        const svgW = svgRect.width;
        const svgH = svgRect.height;
        const scale = Math.min(
            (svgW - FIT_PADDING * 2) / Math.max(w, 1),
            (svgH - FIT_PADDING * 2) / Math.max(h, 1),
            this.maxZoom
        );
        this.viewport.scale = Math.max(this.minZoom, scale);
        this.viewport.tx = svgW / 2 - (x + w / 2) * this.viewport.scale;
        this.viewport.ty = svgH / 2 - (y + h / 2) * this.viewport.scale;
        this.applyTransform();
    }

    private computeBBox(): { x: number; y: number; w: number; h: number } | null
    {
        if (this.positions.size === 0) { return null; }
        let minX = Infinity;
        let minY = Infinity;
        let maxX = -Infinity;
        let maxY = -Infinity;
        this.positions.forEach((p) =>
        {
            if (p.x < minX) { minX = p.x; }
            if (p.y < minY) { minY = p.y; }
            if (p.x > maxX) { maxX = p.x; }
            if (p.y > maxY) { maxY = p.y; }
        });
        return {
            x: minX - this.nodeW / 2,
            y: minY - this.nodeH / 2,
            w: maxX - minX + this.nodeW,
            h: maxY - minY + this.nodeH
        };
    }

    // ====================================================================
    // INTERNAL — SELECTION
    // ====================================================================

    private selectNodeInternal(nodeId: string, multi: boolean): void
    {
        if (!multi) { this.selection.nodeIds.clear(); this.selection.edgeIds.clear(); }
        this.selection.nodeIds.add(nodeId);
        this.updateSelectionVisuals();
        this.fireSelectionChange();
    }

    private selectEdgeInternal(edgeId: string, multi: boolean): void
    {
        if (!multi) { this.selection.nodeIds.clear(); this.selection.edgeIds.clear(); }
        this.selection.edgeIds.add(edgeId);
        this.updateSelectionVisuals();
        this.fireSelectionChange();
    }

    private clearSelectionInternal(): void
    {
        this.selection.nodeIds.clear();
        this.selection.edgeIds.clear();
        this.updateSelectionVisuals();
        this.fireSelectionChange();
    }

    private updateSelectionVisuals(): void
    {
        this.nodeElements.forEach((g, id) =>
        {
            const sel = this.selection.nodeIds.has(id);
            g.classList.toggle("gc-node-selected", sel);
        });
        this.edgeElements.forEach((g, id) =>
        {
            const sel = this.selection.edgeIds.has(id);
            g.classList.toggle("gc-edge-selected", sel);
        });
    }

    private fireSelectionChange(): void
    {
        this.opts.onSelectionChange?.(
            this.getSelectedNodes(),
            this.getSelectedEdges()
        );
        this.emitChannel("selection", () => this.getState().selection);
    }

    // ====================================================================
    // INTERNAL — INTERACTION EVENTS
    // ====================================================================

    /**
     * Every press on the root, before any drag. A press outside the menu closes
     * it. A press inside the menu leaves it open, so its item takes the click
     * (#308).
     */
    private onPointerDown(e: PointerEvent): void
    {
        this.lastPointerType = e.pointerType;
        if (e.pointerType === "touch")
        {
            // The primary touch is the only finger down. A finger that lifted outside the canvas sent no lift here.
            if (e.isPrimary) { this.touchesDown.clear(); }
            this.touchesDown.add(e.pointerId);
        }
        if (!(e.target as Element).closest(".gc-context-menu")) { this.hideContextMenu(); }
    }

    private onPointerLift(e: PointerEvent): void
    {
        this.touchesDown.delete(e.pointerId);
    }

    /** A mouse that moves with its button up draws the edge being created. A drag draws it through the recognizer. */
    private onPointerMove(e: PointerEvent): void
    {
        logTrace("pointermove handler:", { x: e.clientX, y: e.clientY });
        if (this.isCreatingEdge && this.dragMode === "none") { this.doEdgeCreate(e.clientX, e.clientY); }
    }

    /** A tap or a click while an edge is being created ends the edge on what it pressed. */
    private onGestureTap(): void
    {
        if (this.isCreatingEdge) { this.endEdgeCreate(this.pressTarget); }
    }

    /**
     * A long press on a node or an edge opens its menu (TOUCH_EXPERIENCE.md
     * section 6.2). Some browsers also send a contextmenu event for it, which
     * then yields, so one menu opens (section 9, item 8).
     */
    private onGestureLongPress(g: PointerGesture): void
    {
        if (this.isCreatingEdge || !this.pressTarget) { return; }
        this.openContextMenuAt(this.pressTarget, g.x, g.y);
    }

    /**
     * Chooses what the drag does from what it pressed. A node moves, unless
     * `dragEnabled` is false, when a finger pans instead and a mouse does
     * nothing, as before. On the background, `Shift` with a mouse, or a long
     * press first with a finger, draws a selection rectangle, and otherwise the
     * view pans.
     */
    private onGestureDragStart(g: DragGesture): void
    {
        this.hideContextMenu();
        const nodeG = this.pressTarget?.closest(".gc-node");

        if (this.isCreatingEdge)
        {
            this.dragMode = "edge";
        }
        else if (nodeG && this.opts.dragEnabled !== false)
        {
            const multi = this.opts.multiSelectEnabled !== false && (g.event.ctrlKey || g.event.metaKey);
            this.startDrag(nodeG.getAttribute("data-node-id")!, g.startX, g.startY, multi);
        }
        else if (nodeG && g.pointerType !== "touch")
        {
            this.dragMode = "none";
        }
        else if (!nodeG && (g.event.shiftKey || g.afterLongPress))
        {
            this.startRubberBand(g.startX, g.startY);
        }
        else if (this.opts.panEnabled !== false)
        {
            this.dragMode = "pan";
            this.recordGestureViewport();
            this.startPan(g.startX, g.startY);
        }
        logDebug("Drag start:", this.dragMode, g.pointerType);
    }

    private onGestureDragMove(g: DragGesture): void
    {
        switch (this.dragMode)
        {
            case "node": this.doDrag(g.x, g.y); break;
            case "pan": this.doPan(g.x, g.y); break;
            case "rubberBand": this.doRubberBand(g.x, g.y); break;
            case "edge": this.doEdgeCreate(g.x, g.y); break;
            default: break;
        }
    }

    /** A drag captures its pointer, so the lift reports the canvas. The edge ends on the element under the lift. */
    private onGestureDragEnd(g: DragGesture): void
    {
        switch (this.dragMode)
        {
            case "node": this.endDrag(); break;
            case "pan": break;
            case "rubberBand": this.endRubberBand(); break;
            case "edge": this.endEdgeCreate(document.elementFromPoint(g.x, g.y)); break;
            default: break;
        }
        this.dragMode = "none";
    }

    /**
     * A `pointercancel`, or a second finger, stops the drag. It puts back what
     * the drag changed: the node and its pin, the view, or no rectangle and no
     * selection. An edge being drawn stops being drawn (TOUCH_EXPERIENCE.md
     * section 9, item 5).
     */
    private onGestureDragCancel(): void
    {
        logDebug("Drag cancelled:", this.dragMode);
        switch (this.dragMode)
        {
            case "node": this.restoreDraggedNode(); break;
            case "pan": this.restoreGestureViewport(); break;
            case "rubberBand": this.removeRubberBand(); break;
            case "edge": this.cancelEdgeCreate(); break;
            default: break;
        }
        this.dragMode = "none";
    }

    /**
     * A node drag selects the node first, as section 6.2 says, and `Ctrl` or
     * `Cmd` adds it to the selection, as a click does. The drag captures the
     * pointer, so no click reaches the node after it.
     */
    private startDrag(nodeId: string, x: number, y: number, multi: boolean): void
    {
        const pos = this.positions.get(nodeId);
        const node = this.nodes.find((n) => n.id === nodeId);

        if (!pos || !node) { return; }
        this.dragMode = "node";
        this.dragNodeId = nodeId;
        this.dragStart = { x, y };
        this.dragOrigin = { x: pos.x, y: pos.y, pinned: node.pinned };
        if (!this.selection.nodeIds.has(nodeId)) { this.selectNodeInternal(nodeId, multi); }
    }

    private doDrag(x: number, y: number): void
    {
        if (!this.dragNodeId) { return; }
        const pos = this.positions.get(this.dragNodeId);
        if (!pos) { return; }
        const dx = (x - this.dragStart.x) / this.viewport.scale;
        const dy = (y - this.dragStart.y) / this.viewport.scale;
        pos.x += dx;
        pos.y += dy;
        this.dragStart = { x, y };
        // Pin the node
        const node = this.nodes.find((n) => n.id === this.dragNodeId);
        if (node) { node.pinned = true; }
        this.renderAll();
    }

    private endDrag(): void
    {
        this.dragNodeId = null;
        this.dragOrigin = null;
    }

    private restoreDraggedNode(): void
    {
        const id = this.dragNodeId;
        const origin = this.dragOrigin;
        const pos = id ? this.positions.get(id) : undefined;
        const node = id ? this.nodes.find((n) => n.id === id) : undefined;

        this.endDrag();
        if (!pos || !node || !origin) { return; }
        pos.x = origin.x;
        pos.y = origin.y;
        node.pinned = origin.pinned;
        this.renderAll();
    }

    private startRubberBand(clientX: number, clientY: number): void
    {
        this.dragMode = "rubberBand";
        const rect = this.root!.getBoundingClientRect();
        this.rubberBandStart = {
            x: (clientX - rect.left - this.viewport.tx) / this.viewport.scale,
            y: (clientY - rect.top - this.viewport.ty) / this.viewport.scale
        };
        this.rubberBandRect = svgCreate("rect", {
            class: "gc-rubber-band",
            fill: "rgba(29, 126, 214, 0.1)",
            stroke: resolveThemeColor("--theme-primary", "#1c7ed6"),
            "stroke-width": "1",
            "stroke-dasharray": "4,2"
        });
        this.overlayG!.appendChild(this.rubberBandRect);
    }

    private doRubberBand(clientX: number, clientY: number): void
    {
        if (!this.rubberBandRect) { return; }
        const rect = this.root!.getBoundingClientRect();
        const cx = (clientX - rect.left - this.viewport.tx) / this.viewport.scale;
        const cy = (clientY - rect.top - this.viewport.ty) / this.viewport.scale;
        const x = Math.min(this.rubberBandStart.x, cx);
        const y = Math.min(this.rubberBandStart.y, cy);
        const w = Math.abs(cx - this.rubberBandStart.x);
        const h = Math.abs(cy - this.rubberBandStart.y);
        setAttr(this.rubberBandRect, "x", String(x));
        setAttr(this.rubberBandRect, "y", String(y));
        setAttr(this.rubberBandRect, "width", String(w));
        setAttr(this.rubberBandRect, "height", String(h));
    }

    private endRubberBand(): void
    {
        if (!this.rubberBandRect) { return; }
        const rx = parseFloat(this.rubberBandRect.getAttribute("x") ?? "0");
        const ry = parseFloat(this.rubberBandRect.getAttribute("y") ?? "0");
        const rw = parseFloat(this.rubberBandRect.getAttribute("width") ?? "0");
        const rh = parseFloat(this.rubberBandRect.getAttribute("height") ?? "0");
        this.removeRubberBand();

        if (rw < RUBBER_BAND_MIN || rh < RUBBER_BAND_MIN) { return; }

        this.selection.nodeIds.clear();
        this.positions.forEach((p, id) =>
        {
            if (p.x >= rx && p.x <= rx + rw && p.y >= ry && p.y <= ry + rh)
            {
                this.selection.nodeIds.add(id);
            }
        });
        this.updateSelectionVisuals();
        this.fireSelectionChange();
    }

    private removeRubberBand(): void
    {
        this.rubberBandRect?.remove();
        this.rubberBandRect = null;
    }

    private startEdgeCreate(sourceId: string): void
    {
        if (this.opts.edgeCreationEnabled !== true) { return; }
        this.isCreatingEdge = true;
        this.edgeSourceId = sourceId;
        const sp = this.positions.get(sourceId);
        if (!sp) { return; }
        this.tempEdgeLine = svgCreate("line", {
            x1: String(sp.x),
            y1: String(sp.y),
            x2: String(sp.x),
            y2: String(sp.y),
            stroke: resolveThemeColor("--theme-primary", "#1c7ed6"),
            "stroke-width": "2",
            "stroke-dasharray": "4,3"
        });
        this.overlayG!.appendChild(this.tempEdgeLine);
    }

    private doEdgeCreate(clientX: number, clientY: number): void
    {
        if (!this.tempEdgeLine) { return; }
        const rect = this.root!.getBoundingClientRect();
        const x = (clientX - rect.left - this.viewport.tx) / this.viewport.scale;
        const y = (clientY - rect.top - this.viewport.ty) / this.viewport.scale;
        setAttr(this.tempEdgeLine, "x2", String(x));
        setAttr(this.tempEdgeLine, "y2", String(y));
    }

    /** Ends the edge on the node that holds `at`, or drops it when `at` is not on another node. */
    private endEdgeCreate(at: Element | null): void
    {
        const sourceId = this.edgeSourceId;
        const targetId = at?.closest(".gc-node")?.getAttribute("data-node-id");

        this.cancelEdgeCreate();
        if (sourceId && targetId && targetId !== sourceId)
        {
            this.opts.onEdgeCreated?.(sourceId, targetId);
            this.emitChannel("edgeCreated", () => ({ sourceId, targetId }));
        }
    }

    private cancelEdgeCreate(): void
    {
        this.isCreatingEdge = false;
        if (this.tempEdgeLine) { this.tempEdgeLine.remove(); this.tempEdgeLine = null; }
        this.edgeSourceId = null;
    }

    private onNodeClick(node: GraphNode, e: MouseEvent): void
    {
        const multi = this.opts.multiSelectEnabled !== false && (e.ctrlKey || e.metaKey);
        this.selectNodeInternal(node.id, multi);
        this.opts.onNodeClick?.(node);
        this.emitChannel("nodeClick", () => itemPayload(node));

        // Expand indicator click
        if (node.expandable && (e.target as Element).classList.contains("gc-expand-indicator"))
        {
            this.opts.onExpandRequest?.(node.id);
            this.emitChannel("expandRequest", () => node.id);
        }
    }

    private onNodeDblClick(node: GraphNode): void
    {
        this.opts.onNodeDoubleClick?.(node);
        this.emitChannel("nodeDoubleClick", () => itemPayload(node));
    }

    private onEdgeClick(edge: GraphEdge): void
    {
        this.selectEdgeInternal(edge.id, false);
        this.opts.onEdgeClick?.(edge);
        this.emitChannel("edgeClick", () => itemPayload(edge));
    }

    private onKeyDown(e: KeyboardEvent): void
    {
        // Chrome autofill sends a keydown with no key (#283).
        if (typeof e.key !== "string") { return; }
        logTrace("keydown handler:", { key: e.key.length > 1 ? e.key : "(char)", ctrl: e.ctrlKey });
        if (!this.root || document.activeElement !== this.root) { return; }

        switch (e.key)
        {
            case "+":
            case "=":
                this.zoomIn();
                break;
            case "-":
                this.zoomOut();
                break;
            case "0":
                this.zoomToFit();
                break;
            case "Delete":
            case "Backspace":
                this.handleDeleteKey();
                break;
            case "Escape":
                this.clearSelectionInternal();
                this.hideContextMenu();
                break;
            case "a":
                if (e.ctrlKey || e.metaKey)
                {
                    e.preventDefault();
                    this.selectAllNodes();
                }
                break;
            case "f":
            case "F":
                this.focusSelectedNode();
                break;
            case "ArrowUp":
                this.nudgeSelection(0, -NUDGE_PX);
                break;
            case "ArrowDown":
                this.nudgeSelection(0, NUDGE_PX);
                break;
            case "ArrowLeft":
                this.nudgeSelection(-NUDGE_PX, 0);
                break;
            case "ArrowRight":
                this.nudgeSelection(NUDGE_PX, 0);
                break;
        }
    }

    private handleDeleteKey(): void
    {
        for (const edgeId of this.selection.edgeIds)
        {
            this.removeEdge(edgeId);
        }
    }

    private selectAllNodes(): void
    {
        this.selection.nodeIds.clear();
        for (const n of this.nodes)
        {
            if (this.isNodeVisible(n))
            {
                this.selection.nodeIds.add(n.id);
            }
        }
        this.updateSelectionVisuals();
        this.fireSelectionChange();
    }

    private focusSelectedNode(): void
    {
        const first = [...this.selection.nodeIds][0];
        if (first) { this.centerOnNode(first); }
    }

    private nudgeSelection(dx: number, dy: number): void
    {
        for (const id of this.selection.nodeIds)
        {
            const pos = this.positions.get(id);
            if (pos) { pos.x += dx; pos.y += dy; }
        }
        this.renderAll();
    }

    private onContextMenuEvent(e: MouseEvent): void
    {
        e.preventDefault();
        // A finger opens the menu by the long press (TOUCH_EXPERIENCE.md section 9, item 8).
        if (this.lastPointerType === "touch") { return; }
        this.openContextMenuAt(e.target as Element, e.clientX, e.clientY);
    }

    /** Opens the menu of the node or the edge that holds `target`, at a point in client coordinates. */
    private openContextMenuAt(target: Element, clientX: number, clientY: number): void
    {
        const nodeG = target.closest(".gc-node");
        const edgeG = target.closest(".gc-edge");

        if (nodeG)
        {
            const nodeId = nodeG.getAttribute("data-node-id");
            const node = this.nodes.find((n) => n.id === nodeId);
            if (node) { this.showContextMenu(clientX, clientY, this.buildNodeContextMenu(node)); }
        }
        else if (edgeG)
        {
            const edgeId = edgeG.getAttribute("data-edge-id");
            const edge = this.edges.find((ed) => ed.id === edgeId);
            if (edge) { this.showContextMenu(clientX, clientY, this.buildEdgeContextMenu(edge)); }
        }
    }

    // ====================================================================
    // INTERNAL — HOVER CARD (ADR-125)
    // ====================================================================

    /** Show the hover card anchored to a node's SVG group. */
    private showNodeHoverCard(node: GraphNode, anchor: SVGElement): void
    {
        const mode = this.opts.tooltipMode ?? "builtin";
        if (mode === "off") { return; }

        const content = this.resolveNodeHoverContent(node, mode);
        if (content == null) { return; }

        const hc = this.ensureHoverCard();
        if (!hc) { return; }
        hc.show(anchor, content);
    }

    /** Show the hover card anchored to an edge's SVG group. */
    private showEdgeHoverCard(edge: GraphEdge, anchor: SVGElement): void
    {
        const mode = this.opts.tooltipMode ?? "builtin";
        if (mode === "off") { return; }

        const content = this.resolveEdgeHoverContent(edge, mode);
        if (content == null) { return; }

        const hc = this.ensureHoverCard();
        if (!hc) { return; }
        hc.show(anchor, content);
    }

    /** Hide the hover card. Safe no-op if not shown or not instantiated. */
    private hideHoverCard(): void
    {
        if (this.hoverCard) { this.hoverCard.hide(); }
    }

    /** Resolve node content according to tooltipMode. */
    private resolveNodeHoverContent(
        node: GraphNode,
        mode: GraphTooltipMode
    ): GraphTooltipRenderResult
    {
        if (mode === "custom" && this.opts.renderNodeTooltip)
        {
            return this.opts.renderNodeTooltip(node);
        }
        return this.buildNodeHoverContent(node);
    }

    /** Resolve edge content according to tooltipMode. */
    private resolveEdgeHoverContent(
        edge: GraphEdge,
        mode: GraphTooltipMode
    ): GraphTooltipRenderResult
    {
        if (mode === "custom" && this.opts.renderEdgeTooltip)
        {
            return this.opts.renderEdgeTooltip(edge);
        }
        return this.buildEdgeHoverContent(edge);
    }

    /** Default declarative card content for a node. */
    private buildNodeHoverContent(node: GraphNode): GraphHoverCardContent
    {
        return {
            title: node.label,
            subtitle: node.sublabel ?? node.type,
            icon: node.icon,
            iconColor: node.color,
            badge: node.status ? { text: node.status, variant: nodeStatusVariant(node.status) } : undefined,
            properties: propertiesFromRecord(node.properties, node.namespace),
            description: node.description,
        };
    }

    /** Default declarative card content for an edge. */
    private buildEdgeHoverContent(edge: GraphEdge): GraphHoverCardContent
    {
        const props: Array<{ key: string; value: string }> = [
            { key: "source", value: edge.sourceId },
            { key: "target", value: edge.targetId },
        ];
        if (edge.provenance) { props.push({ key: "provenance", value: edge.provenance }); }
        if (typeof edge.confidence === "number") { props.push({ key: "confidence", value: edge.confidence.toFixed(2) }); }
        for (const p of propertiesFromRecord(edge.properties, undefined))
        {
            props.push(p);
        }

        return {
            title: edge.label ?? edge.type,
            subtitle: edge.type,
            icon: "bi-arrow-right",
            iconColor: edge.color,
            properties: props,
            description: edge.description,
        };
    }

    // ====================================================================
    // INTERNAL — CONTEXT MENU
    // ====================================================================

    private showContextMenu(
        clientX: number,
        clientY: number,
        items: { label: string; action: () => void }[]
    ): void
    {
        if (!this.contextMenuEl) { return; }
        this.contextMenuEl.innerHTML = "";
        for (const item of items)
        {
            const btn = htmlEl("button", {
                class: "gc-context-menu-item",
                type: "button"
            }, item.label);
            btn.addEventListener("click", () =>
            {
                item.action();
                this.hideContextMenu();
            });
            this.contextMenuEl.appendChild(btn);
        }
        const rect = this.root!.getBoundingClientRect();
        this.contextMenuEl.style.left = `${clientX - rect.left}px`;
        this.contextMenuEl.style.top = `${clientY - rect.top}px`;
        this.contextMenuEl.style.display = "block";
    }

    private hideContextMenu(): void
    {
        if (this.contextMenuEl) { this.contextMenuEl.style.display = "none"; }
    }

    private buildNodeContextMenu(
        node: GraphNode
    ): { label: string; action: () => void }[]
    {
        const items: { label: string; action: () => void }[] = [
            { label: "Center on node", action: () => { this.centerOnNode(node.id); } },
            { label: "Highlight neighbors", action: () => { this.highlightNeighbors(node.id); } }
        ];
        if (node.expandable)
        {
            items.push({
                label: node.expanded ? "Collapse" : "Expand",
                action: () =>
                {
                    this.opts.onExpandRequest?.(node.id);
                    this.emitChannel("expandRequest", () => node.id);
                }
            });
        }
        if (this.opts.edgeCreationEnabled)
        {
            items.push({
                label: "Create edge from here",
                action: () => { this.startEdgeCreate(node.id); }
            });
        }
        return items;
    }

    private buildEdgeContextMenu(
        edge: GraphEdge
    ): { label: string; action: () => void }[]
    {
        return [
            { label: "Delete edge", action: () => { this.removeEdge(edge.id); } },
            { label: "Highlight path", action: () => { this.highlightPath([edge.sourceId, edge.targetId]); } }
        ];
    }

    // ====================================================================
    // INTERNAL — FILTERING
    // ====================================================================

    private isNodeVisible(node: GraphNode): boolean
    {
        if (this.nodeFilter && !this.nodeFilter.includes(node.type))
        {
            return false;
        }
        return true;
    }

    private isEdgeVisible(edge: GraphEdge): boolean
    {
        if (this.edgeFilter && !this.edgeFilter.includes(edge.type))
        {
            return false;
        }
        // Both endpoints must be visible
        const src = this.nodes.find((n) => n.id === edge.sourceId);
        const tgt = this.nodes.find((n) => n.id === edge.targetId);
        if (src && !this.isNodeVisible(src)) { return false; }
        if (tgt && !this.isNodeVisible(tgt)) { return false; }
        return true;
    }

    // ====================================================================
    // INTERNAL — HIGHLIGHTING
    // ====================================================================

    private applyHighlightState(): void
    {
        const active = this.highlightedIds.size > 0;
        this.nodeElements.forEach((g, id) =>
        {
            if (active)
            {
                g.classList.toggle("gc-dimmed", !this.highlightedIds.has(id));
                g.classList.toggle("gc-highlighted", this.highlightedIds.has(id));
            }
            else
            {
                g.classList.remove("gc-dimmed", "gc-highlighted");
            }
        });
        this.edgeElements.forEach((g, id) =>
        {
            const edge = this.edges.find((e) => e.id === id);
            if (!edge) { return; }
            const highlighted = this.highlightedIds.has(edge.sourceId)
                && this.highlightedIds.has(edge.targetId);
            if (active)
            {
                g.classList.toggle("gc-dimmed", !highlighted);
                g.classList.toggle("gc-highlighted", highlighted);
            }
            else
            {
                g.classList.remove("gc-dimmed", "gc-highlighted");
            }
        });
    }

    /** Collect neighbor IDs via BFS up to given depth. */
    private collectNeighborIds(nodeId: string, depth: number): Set<string>
    {
        const visited = new Set<string>();
        const queue: { id: string; d: number }[] = [{ id: nodeId, d: 0 }];

        while (queue.length > 0)
        {
            const { id, d } = queue.shift()!;
            if (visited.has(id)) { continue; }
            visited.add(id);
            if (d >= depth) { continue; }
            for (const e of this.edges)
            {
                if (e.sourceId === id && !visited.has(e.targetId))
                {
                    queue.push({ id: e.targetId, d: d + 1 });
                }
                if (e.targetId === id && !visited.has(e.sourceId))
                {
                    queue.push({ id: e.sourceId, d: d + 1 });
                }
            }
        }
        return visited;
    }
}

// ============================================================================
// FACTORY
// ============================================================================

/**
 * GraphCanvas reads the pointer on its canvas through GestureRecognizer
 * (TOUCH_EXPERIENCE.md section 9, item 3). Every GraphCanvas needs it, so a
 * page without it fails here, at creation, and not at the first touch.
 *
 * @throws When gesturerecognizer.js is not loaded.
 */
function requireGestureRecognizer(): void
{
    if (typeof window.createGestureRecognizer !== "function")
    {
        throw new Error(`${LOG_PREFIX} GraphCanvas needs GestureRecognizer for touch and the pointer. Load `
            + "components/gesturerecognizer/gesturerecognizer.js before graphcanvas.js.");
    }
}

/** Create a GraphCanvas instance. */
// @entrypoint
export function createGraphCanvas(options: GraphCanvasOptions): GraphCanvas
{
    // ERR-1. A caller that named a container asked for that container.
    // `options.container.appendChild` on a null container used to throw
    // "Cannot read properties of null", which names the line that broke
    // rather than the thing the caller got wrong.
    if (!options.container)
    {
        throw new Error(
            `${LOG_PREFIX} options.container was not an element. `
            + "Pass the element to mount into, and check it for null before you do.");
    }

    return new GraphCanvasImpl(options);
}

// ============================================================================
// GLOBAL EXPORTS
// ============================================================================

window.createGraphCanvas = createGraphCanvas;
