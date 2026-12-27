/**
 * SPDX-FileCopyrightText: 2026 Priya Vijai Kalyan <priyavijai.kalyan2007@proton.me>
 * SPDX-License-Identifier: MIT
 */
/*
 * ----------------------------------------------------------------------------
 * ⚓ COMPONENT: SpineMap
 * 📜 PURPOSE: Interactive SVG capability/feature map with a central spine,
 *    branching sub-nodes, multiple layout algorithms, zoom/pan, status
 *    color coding, cross-branch connections, and integrated editing.
 * 🔗 RELATES: [[EnterpriseTheme]], [[TreeGrid]], [[CustomComponents]]
 * ⚡ FLOW: [Consumer] -> [createSpineMap()] -> [SVG canvas + sidebar + popover]
 * 🔒 SECURITY: Node labels, descriptions and field values are consumer data
 *    and are never trusted. Every label reaches the SVG through `textContent`,
 *    so markup in a label is shown as text. A rich-text or markdown field
 *    value is reduced to plain text by `stripHtmlTags`, which parses in an
 *    inert `<template>` rather than in the live document, so a hostile value
 *    cannot start a request or run a handler (SEC-2, ADR-165).
 * ----------------------------------------------------------------------------
 */

// @entrypoint

// ============================================================================
// TYPES & INTERFACES
// ============================================================================

export type NodeStatus = "available" | "in-progress" | "planned"
    | "not-supported" | "deprecated" | "custom";

export type LayoutMode = "vertical" | "horizontal" | "radial" | "winding";

export type ConnectionType = "depends-on" | "works-with" | "blocks" | "enhances";

export type SpinePopoverFieldType =
    // HTML native
    | "text" | "number" | "email" | "url" | "tel"
    | "textarea" | "select" | "checkbox" | "range"
    // Library pickers
    | "datepicker" | "timepicker" | "durationpicker" | "cronpicker"
    | "timezonepicker" | "periodpicker" | "sprintpicker"
    | "colorpicker" | "symbolpicker" | "fontdropdown"
    // Library text/content
    | "richtextinput" | "maskedentry" | "editablecombobox"
    // Library multi-value
    | "multiselectcombo" | "tagger" | "peoplepicker"
    // Library editors
    | "codeeditor" | "markdowneditor"
    // Built-in special types
    | "status" | "connections" | "link"
    // Fully custom
    | "custom";

export interface SpinePopoverFieldConfig
{
    key: string;
    label: string;
    type: SpinePopoverFieldType;
    source?: "property" | "metadata";
    showInView?: boolean;
    showInEdit?: boolean;
    componentOptions?: Record<string, unknown>;
    selectOptions?: { value: string; label: string }[];
    serialize?: (value: unknown) => string;
    deserialize?: (stored: string) => unknown;
    renderView?: (
        value: unknown,
        node: SpineHub | SpineBranch
    ) => HTMLElement;
    required?: boolean;
    hint?: string;
    cssClass?: string;
    width?: "compact" | "full";
}

export interface SpineBranch
{
    /** Stable id, referenced by connections. */
    id: string;
    /** Display label. */
    label: string;
    /** Status, which colours the node. */
    status?: NodeStatus;
    /** Label for a "custom" status. */
    statusLabel?: string;
    /**
     * Colour for a "custom" status.
     * @pattern ^#([0-9a-fA-F]{3}|[0-9a-fA-F]{6})$
     */
    statusColor?: string;
    /** A link shown in the popover. */
    link?: string;
    /** When, as free text such as "Q3 2026". */
    timeframe?: string;
    /** Description shown in the popover. */
    description?: string;
    /** Extra text fields shown in the popover. */
    metadata?: Record<string, string>;
    children?: SpineBranch[];
}

export interface SpineHub
{
    /** Stable id, referenced by connections. */
    id: string;
    /** Display label. */
    label: string;
    /** Status, which colours the node. */
    status?: NodeStatus;
    /** Label for a "custom" status. */
    statusLabel?: string;
    /**
     * Colour for a "custom" status.
     * @pattern ^#([0-9a-fA-F]{3}|[0-9a-fA-F]{6})$
     */
    statusColor?: string;
    /** A link shown in the popover. */
    link?: string;
    /** When, as free text such as "Q3 2026". */
    timeframe?: string;
    /** Description shown in the popover. */
    description?: string;
    /** Extra text fields shown in the popover. */
    metadata?: Record<string, string>;
    branches: SpineBranch[];
}

export interface SpineConnection
{
    from: string;
    to: string;
    type: ConnectionType;
    label?: string;
}

export interface SpineMapData
{
    hubs: SpineHub[];
    connections?: SpineConnection[];
}

export interface SpineFieldAdapter
{
    mount(container: HTMLElement, value: unknown): void;
    getValue(): unknown;
    renderView(value: unknown): HTMLElement;
    destroy(): void;
}

interface DeferredMount
{
    adapter: SpineFieldAdapter;
    slot: HTMLElement;
    value: unknown;
}

export interface SpineMapOptions
{
    container: HTMLElement;
    /** The map: hubs along a spine, each with branches (and sub-branches), and connections between nodes. */
    data?: SpineMapData;
    /** How the spine runs. Default: "vertical". */
    layout?: LayoutMode;
    /** Distance between hubs in px. */
    hubSpacing?: number;
    /** Distance between sibling branches in px. */
    branchSpacing?: number;
    /** Length of a branch's stem in px. */
    branchLength?: number;
    /** Max hubs per row in winding/serpentine layout. Default: 3. */
    windingHubsPerRow?: number;
    /** Lets the user add, edit, move, reparent and connect nodes. Default: false. */
    editable?: boolean;
    /** Where the outline sidebar sits, or "none". */
    sidebarPosition?: "left" | "right" | "none";
    /** Sidebar width in px. */
    sidebarWidth?: number;
    /** A colour per status, overriding the defaults. */
    statusColors?: Partial<Record<NodeStatus, string>>;
    /** Lowest zoom. */
    minZoom?: number;
    /** Highest zoom. */
    maxZoom?: number;
    /** Zoom to start at. */
    initialZoom?: number;
    /** Shows the zoom and layout toolbar. Default: true. */
    showToolbar?: boolean;
    /** Draws the connections between nodes. Default: true. */
    showConnections?: boolean;
    /** Shows the legend of statuses. Default: true. */
    showStatusLegend?: boolean;
    /** Zooms to fit the map when data loads. Default: true. */
    fitOnLoad?: boolean;
    /** Node size. Default: "md". */
    size?: "sm" | "md" | "lg";
    /** Additional CSS class(es) on the root. */
    cssClass?: string;
    /** The fields a node's popover shows and edits. */
    popoverFields?: SpinePopoverFieldConfig[];
    /** Popover width in px. */
    popoverWidth?: number;
    onNodeClick?: (node: SpineHub | SpineBranch) => void;
    onNodeDoubleClick?: (node: SpineHub | SpineBranch) => void;
    onNodeHover?: (node: SpineHub | SpineBranch | null) => void;
    onNodeAdd?: (node: SpineHub | SpineBranch, parentId: string | null) => void;
    onNodeChange?: (nodeId: string, changes: Partial<SpineHub | SpineBranch>) => void;
    onNodeRemove?: (nodeId: string) => void;
    onNodeReparent?: (nodeId: string, newParentId: string | null) => void;
    onConnectionAdd?: (conn: SpineConnection) => void;
    onConnectionRemove?: (connId: string) => void;
    onLayoutChange?: (layout: string) => void;
    onZoomChange?: (zoom: number) => void;
    /** Custom confirm callback for destructive actions (remove node/connection).
     *  Receives a message string, returns a Promise<boolean>.
     *  Default: uses ConfirmDialog component if available, else browser confirm(). */
    onConfirmRemove?: (message: string) => Promise<boolean>;
}

// Internal position type
interface NodePos
{
    x: number;
    y: number;
}

// Internal node entry for flat lookup
interface NodeEntry
{
    type: "hub" | "branch";
    data: SpineHub | SpineBranch;
    parentId: string | null;
    depth: number;
}

// Layout options subset
interface LayoutOpts
{
    hubSpacing: number;
    branchSpacing: number;
    branchLength: number;
    canvasWidth: number;
    canvasHeight: number;
    windingHubsPerRow: number;
}

// ============================================================================
// CONSTANTS
// ============================================================================

const LOG_PREFIX = "[SpineMap]";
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
// as GraphCanvas and Timeline.
type GestureFactory = NonNullable<Window["createGestureRecognizer"]>;
type GestureRecognizerHandle = ReturnType<GestureFactory>;
type GestureOptions = Parameters<GestureFactory>[1];
type DragGesture = Parameters<NonNullable<GestureOptions["onDragStart"]>>[0];
type TwoFingerGesture = Parameters<NonNullable<GestureOptions["onTwoFingerStart"]>>[0];

/** What a one-pointer drag does, chosen when it starts from what was pressed. */
type DragMode = "none" | "node" | "pan" | "connect";

const DEFAULT_HUB_SPACING = 180;
const DEFAULT_BRANCH_SPACING = 50;
const DEFAULT_BRANCH_LENGTH = 140;
const DEFAULT_SIDEBAR_WIDTH = 320;
const DEFAULT_MIN_ZOOM = 0.1;
const DEFAULT_MAX_ZOOM = 3.0;
const ZOOM_STEP = 0.15;
/** The pixels of one line, for a wheel that reports its delta in lines. */
const WHEEL_LINE_PX = 16;
/** The delta of one mouse wheel notch. `Ctrl` + a notch zooms one step, and a larger delta no more. */
const WHEEL_NOTCH_PX = 100;
const PAN_STEP = 40;
const FIT_PADDING = 60;
const CONN_CURVE_OFFSET = 40;
const COLLISION_ITERATIONS = 4;
const DEFAULT_WINDING_HUBS_PER_ROW = 3;

const NODE_PROPERTY_KEYS = new Set([
    "label", "status", "timeframe", "link",
    "description", "statusLabel", "statusColor"
]);

const DEFAULT_POPOVER_FIELDS: SpinePopoverFieldConfig[] =
[
    {
        key: "status", label: "Status", type: "status",
        showInView: true, showInEdit: true
    },
    {
        key: "timeframe", label: "Timeframe", type: "text",
        showInView: true, showInEdit: true
    },
    {
        key: "link", label: "Link", type: "link",
        showInView: true, showInEdit: true
    },
    {
        key: "description", label: "Description", type: "textarea",
        showInView: true, showInEdit: true
    },
    {
        key: "connections", label: "Connections", type: "connections",
        showInView: true, showInEdit: false
    }
];

const STATUS_COLORS: Record<string, string> =
{
    "available": "#198754",
    "in-progress": "#0d6efd",
    "planned": "#ffc107",
    "not-supported": "#adb5bd",
    "deprecated": "#dc3545",
    "custom": "#6f42c1"
};

const STATUS_LABELS: Record<string, string> =
{
    "available": "Available",
    "in-progress": "In Progress",
    "planned": "Planned",
    "not-supported": "Not Supported",
    "deprecated": "Deprecated"
};

const CONN_COLORS: Record<string, string> =
{
    "depends-on": "#fd7e14",
    "works-with": "#0d6efd",
    "blocks": "#dc3545",
    "enhances": "#198754"
};

const CONN_DASH: Record<string, string> =
{
    "depends-on": "6,3",
    "works-with": "2,4",
    "blocks": "none",
    "enhances": "8,3,2,3"
};

const SIZE_HUB_RADIUS: Record<string, number> =
    { sm: 24, md: 32, lg: 40 };
const SIZE_LEAF_WIDTH: Record<string, number> =
    { sm: 140, md: 180, lg: 220 };
const SIZE_LEAF_HEIGHT: Record<string, number> =
    { sm: 26, md: 30, lg: 36 };
const SIZE_FONT: Record<string, number> =
    { sm: 11, md: 13, lg: 15 };

// ============================================================================
// DOM HELPERS
// ============================================================================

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

function setAttr(
    el: Element,
    key: string,
    val: string
): void
{
    el.setAttribute(key, val);
}

function setAttrs(
    el: Element,
    attrs: Record<string, string>
): void
{
    for (const [k, v] of Object.entries(attrs))
    {
        el.setAttribute(k, v);
    }
}

// ============================================================================
// SVG HELPERS
// ============================================================================

function svgCreate(
    tag: string,
    attrs?: Record<string, string>
): SVGElement
{
    const el = document.createElementNS(SVG_NS, tag);
    if (attrs) { setAttrs(el, attrs); }
    return el;
}

function svgPath(d: string, attrs?: Record<string, string>): SVGElement
{
    const p = svgCreate("path", { d, ...attrs });
    return p;
}

/** Resolve a CSS custom property from :root, with fallback. */
function resolveThemeColor(prop: string, fallback: string): string
{
    const val = getComputedStyle(document.documentElement)
        .getPropertyValue(prop).trim();
    return val || fallback;
}

function resolveStatusColor(
    node: SpineHub | SpineBranch,
    custom?: Partial<Record<NodeStatus, string>>
): string
{
    if (node.statusColor) { return node.statusColor; }
    const s = node.status || "available";
    if (custom && custom[s]) { return custom[s]!; }
    return STATUS_COLORS[s] || STATUS_COLORS["available"];
}

function truncLabel(label: string, maxChars: number): string
{
    if (label.length <= maxChars) { return label; }
    return label.slice(0, maxChars - 1) + "\u2026";
}

function safeCallback<T>(fn: T | undefined, ...args: unknown[]): void
{
    if (typeof fn === "function")
    {
        try { (fn as Function)(...args); }
        catch (e) { logError("callback error", e); }
    }
}

// ============================================================================
// FIELD ADAPTER HELPERS
// ============================================================================

let adapterIdSeq = 0;

function nextAdapterId(): string
{
    adapterIdSeq++;
    return `spine-field-${adapterIdSeq}`;
}

// ── Source auto-detection ──

function resolveSource(
    cfg: SpinePopoverFieldConfig
): "property" | "metadata"
{
    if (cfg.source) { return cfg.source; }
    return NODE_PROPERTY_KEYS.has(cfg.key) ? "property" : "metadata";
}

// ── Read / write field values ──

function readFieldValue(
    node: SpineHub | SpineBranch,
    cfg: SpinePopoverFieldConfig
): string
{
    const src = resolveSource(cfg);
    if (src === "metadata")
    {
        return node.metadata?.[cfg.key] ?? "";
    }
    return ((node as unknown as Record<string, unknown>)[cfg.key] as string) ?? "";
}

function writeFieldValue(
    changes: Record<string, unknown>,
    cfg: SpinePopoverFieldConfig,
    adapter: SpineFieldAdapter
): void
{
    const raw = adapter.getValue();
    const serialized = cfg.serialize
        ? cfg.serialize(raw)
        : defaultSerialize(cfg.type, raw);
    const src = resolveSource(cfg);
    if (src === "metadata")
    {
        if (!changes["metadata"])
        {
            changes["metadata"] = {};
        }
        (changes["metadata"] as Record<string, string>)[cfg.key] =
            serialized;
    }
    else
    {
        changes[cfg.key] = serialized || undefined;
    }
}

// ── Default serializers / deserializers ──

function defaultSerialize(
    type: SpinePopoverFieldType,
    value: unknown
): string
{
    if (value == null) { return ""; }
    if (type === "checkbox")
    {
        return value ? "true" : "false";
    }
    if (type === "datepicker" && value instanceof Date)
    {
        return value.toISOString();
    }
    if (isStructuredType(type))
    {
        return typeof value === "string" ? value : JSON.stringify(value);
    }
    return String(value);
}

function defaultDeserialize(
    type: SpinePopoverFieldType,
    stored: string
): unknown
{
    if (!stored) { return stored; }
    if (type === "checkbox") { return stored === "true"; }
    if (type === "datepicker") { return new Date(stored); }
    if (isStructuredType(type))
    {
        // FALLBACK-4. This used to `catch { return stored; }`, and
        // isRawFallback existed only to route that raw string away from
        // the widget, so a corrupt stored value presented as an EMPTY
        // field and saving the popover overwrote it.
        try { return JSON.parse(stored); }
        catch (e)
        {
            const err = new Error(
                `SpineMap cannot read a stored "${type}" field, because its `
                + "value is not valid JSON. Fix or clear the stored value, "
                + "because editing the field would overwrite it.");
            (err as Error & { cause?: unknown }).cause = e;
            throw err;
        }
    }
    if (type === "number" || type === "range")
    {
        const n = Number(stored);
        return isNaN(n) ? stored : n;
    }
    return stored;
}

function isStructuredType(type: SpinePopoverFieldType): boolean
{
    return [
        "timepicker", "durationpicker", "periodpicker",
        "sprintpicker", "tagger", "peoplepicker",
        "multiselectcombo"
    ].indexOf(type) >= 0;
}

// ============================================================================
// NATIVE HTML ADAPTERS
// ============================================================================

class NativeInputAdapter implements SpineFieldAdapter
{
    private el: HTMLInputElement | null = null;
    private inputType: string;

    constructor(inputType: string)
    {
        this.inputType = inputType;
    }

    mount(container: HTMLElement, value: unknown): void
    {
        this.el = htmlEl("input", {
            type: this.inputType,
            class: "spinemap-edit-input",
            value: String(value ?? "")
        }) as HTMLInputElement;
        if (this.inputType === "checkbox")
        {
            (this.el as HTMLInputElement).checked = !!value;
        }
        container.appendChild(this.el);
    }

    getValue(): unknown
    {
        // ADR-201. `el` exists only after mount(), so "" here is the
        // answer an untouched input gives and the caller cannot tell
        // the two apart. Eleventh adapter of the shape FALLBACK-9
        // swept, and it survived because it returns a scalar rather
        // than an object literal, which is all that gate looks for.
        if (!this.el)
        {
            throw new Error(
                `${LOG_PREFIX} getValue() was called before mount(), so this `
                + "field has no input to read. Mount the adapter first.");
        }

        if (this.inputType === "checkbox")
        {
            return this.el.checked;
        }
        if (this.inputType === "number" || this.inputType === "range")
        {
            return this.el.valueAsNumber;
        }
        return this.el.value;
    }

    renderView(value: unknown): HTMLElement
    {
        if (this.inputType === "checkbox")
        {
            return htmlEl("span", {
                class: "spinemap-popover-value"
            }, value ? "\u2713" : "\u2717");
        }
        return htmlEl("span", {
            class: "spinemap-popover-value"
        }, String(value ?? ""));
    }

    destroy(): void { this.el = null; }
}

class NativeTextareaAdapter implements SpineFieldAdapter
{
    private el: HTMLTextAreaElement | null = null;

    mount(container: HTMLElement, value: unknown): void
    {
        this.el = htmlEl("textarea", {
            class: "spinemap-edit-textarea",
            rows: "2"
        }) as HTMLTextAreaElement;
        this.el.value = String(value ?? "");
        container.appendChild(this.el);
    }

    getValue(): unknown
    {
        return this.el ? this.el.value : "";
    }

    renderView(value: unknown): HTMLElement
    {
        return htmlEl("span", {
            class: "spinemap-popover-value"
        }, String(value ?? ""));
    }

    destroy(): void { this.el = null; }
}

class NativeSelectAdapter implements SpineFieldAdapter
{
    private el: HTMLSelectElement | null = null;
    private options: { value: string; label: string }[];

    constructor(options: { value: string; label: string }[])
    {
        this.options = options;
    }

    mount(container: HTMLElement, value: unknown): void
    {
        this.el = htmlEl("select", {
            class: "spinemap-edit-select"
        }) as HTMLSelectElement;
        for (const opt of this.options)
        {
            const o = htmlEl("option", {
                value: opt.value
            }, opt.label) as HTMLOptionElement;
            if (opt.value === String(value)) { o.selected = true; }
            this.el.appendChild(o);
        }
        container.appendChild(this.el);
    }

    getValue(): unknown
    {
        return this.el ? this.el.value : "";
    }

    renderView(value: unknown): HTMLElement
    {
        const match = this.options.find(o => o.value === String(value));
        return htmlEl("span", {
            class: "spinemap-popover-value"
        }, match ? match.label : String(value ?? ""));
    }

    destroy(): void { this.el = null; }
}

// ============================================================================
// BUILT-IN SPECIAL ADAPTERS
// ============================================================================

class StatusFieldAdapter implements SpineFieldAdapter
{
    private el: HTMLSelectElement | null = null;
    private statusColors: Partial<Record<NodeStatus, string>> | undefined;

    constructor(
        statusColors?: Partial<Record<NodeStatus, string>>
    )
    {
        this.statusColors = statusColors;
    }

    mount(container: HTMLElement, value: unknown): void
    {
        this.el = htmlEl("select", {
            class: "spinemap-edit-select"
        }) as HTMLSelectElement;
        const statuses: NodeStatus[] = [
            "available", "in-progress", "planned",
            "not-supported", "deprecated"
        ];
        for (const s of statuses)
        {
            const o = htmlEl("option", { value: s },
                STATUS_LABELS[s]) as HTMLOptionElement;
            if (s === String(value)) { o.selected = true; }
            this.el.appendChild(o);
        }
        container.appendChild(this.el);
    }

    getValue(): unknown
    {
        return this.el ? this.el.value : "available";
    }

    renderView(value: unknown): HTMLElement
    {
        const s = String(value || "available") as NodeStatus;
        const color = this.statusColors?.[s]
            || STATUS_COLORS[s] || STATUS_COLORS["available"];
        const label = STATUS_LABELS[s] || s;
        return htmlEl("span", {
            class: "spinemap-status-badge",
            style: `background:${color}`
        }, label);
    }

    destroy(): void { this.el = null; }
}

class LinkFieldAdapter implements SpineFieldAdapter
{
    private el: HTMLInputElement | null = null;

    mount(container: HTMLElement, value: unknown): void
    {
        this.el = htmlEl("input", {
            type: "url",
            class: "spinemap-edit-input",
            value: String(value ?? ""),
            placeholder: "https://..."
        }) as HTMLInputElement;
        container.appendChild(this.el);
    }

    getValue(): unknown
    {
        return this.el ? this.el.value : "";
    }

    renderView(value: unknown): HTMLElement
    {
        const url = String(value ?? "");
        if (!url) { return htmlEl("span", {}, ""); }
        return htmlEl("a", {
            class: "spinemap-popover-link",
            href: url,
            target: "_blank",
            rel: "noopener"
        }, truncLabel(url, 30));
    }

    destroy(): void { this.el = null; }
}

class ConnectionsFieldAdapter implements SpineFieldAdapter
{
    mount(): void { /* view-only, no edit mount */ }
    getValue(): unknown { return ""; }

    renderView(): HTMLElement
    {
        return htmlEl("span", {}, "");
    }

    destroy(): void { /* no-op */ }
}

class CustomFieldAdapter implements SpineFieldAdapter
{
    private cfg: SpinePopoverFieldConfig;
    private compOpts: Record<string, unknown>;

    constructor(cfg: SpinePopoverFieldConfig)
    {
        this.cfg = cfg;
        this.compOpts = cfg.componentOptions || {};
    }

    mount(container: HTMLElement, value: unknown): void
    {
        if (typeof this.compOpts["render"] === "function")
        {
            const el = (this.compOpts["render"] as
                (v: unknown) => HTMLElement)(value);
            container.appendChild(el);
        }
    }

    getValue(): unknown
    {
        if (typeof this.compOpts["getValue"] === "function")
        {
            return (this.compOpts["getValue"] as () => unknown)();
        }
        return "";
    }

    renderView(value: unknown): HTMLElement
    {
        if (this.cfg.renderView)
        {
            return this.cfg.renderView(
                value, {} as SpineHub
            );
        }
        return htmlEl("span", {
            class: "spinemap-popover-value"
        }, String(value ?? ""));
    }

    destroy(): void
    {
        if (typeof this.compOpts["destroy"] === "function")
        {
            (this.compOpts["destroy"] as () => void)();
        }
    }
}

// ============================================================================
// STANDARD LIBRARY COMPONENT ADAPTER
// ============================================================================

/**
 * Handles library components with consistent
 * create*(containerId, options?) + getValue()/destroy() API.
 */
const STANDARD_FACTORY_MAP: Record<string, keyof Window> =
{
    "datepicker": "createDatePicker",
    "timepicker": "createTimePicker",
    "durationpicker": "createDurationPicker",
    "cronpicker": "createCronPicker",
    "timezonepicker": "createTimezonePicker",
    "periodpicker": "createPeriodPicker",
    "colorpicker": "createColorPicker",
    "codeeditor": "createCodeEditor",
    "maskedentry": "createMaskedEntry"
};

// ============================================================================
// LIBRARY WIDGET RESOLUTION (FALLBACK-1)
// ============================================================================

/**
 * ⚓ FALLBACK-1
 * 📜 PURPOSE: Resolves a library factory from the global scope, or throws.
 *
 * THERE IS DELIBERATELY NO STAND-IN BELOW THIS POINT. Ten adapters used to
 * answer a missing picker with a bare text input, and the getValue() of that
 * input returned a string no host could tell apart from a real selection. A
 * host that persisted the answer overwrote structured data with free text,
 * and the only trace was a logWarn nobody reads. Throwing is the feature.
 * See AGENTS.md "No Fabricated Reads" and ADR-184.
 */
function requireLibraryFactory(
    factoryName: keyof Window | "",
    fieldType: string
): Function
{
    if (!factoryName)
    {
        throw new Error(
            `SpineMap has no factory mapped for its "${fieldType}" popover `
            + "field. STANDARD_LIBRARY_TYPES and STANDARD_FACTORY_MAP have "
            + "drifted apart. This is a SpineMap bug: report the type above.");
    }
    // Typed `keyof Window` so the global reads without a cast. WIN-2 drove
    // window casts down to six and this is not the place to add a seventh.
    const name = String(factoryName);
    const factory = window[factoryName];
    if (typeof factory !== "function")
    {
        throw new Error(
            `SpineMap cannot build its "${fieldType}" popover field, because `
            + `${name} is not defined. Load the ${fieldType} bundle `
            + "before spinemap.js, or remove that field from popoverFields.");
    }
    return factory as Function;
}

/**
 * Wraps a construction failure so the original error survives as `cause`.
 * The bare `catch` this replaces discarded it.
 */
function libraryBuildFailed(
    factoryName: keyof Window | "",
    fieldType: string,
    cause: unknown
): Error
{
    const err = new Error(
        `${String(factoryName)} threw while building the SpineMap "${fieldType}" `
        + "popover field. Load a version of that bundle which matches this "
        + "SpineMap build.");
    // `cause` is ES2022 and this build targets ES2020, so the second Error
    // argument does not typecheck. Every runtime the bundle ships to
    // supports the property, so it is assigned instead of dropped. Losing
    // it is what made the old bare `catch` undebuggable.
    (err as Error & { cause?: unknown }).cause = cause;
    return err;
}

/** Copies the component options and adds `value` when there is one. */
function widgetOpts(
    compOpts: Record<string, unknown>,
    value: unknown
): Record<string, unknown>
{
    const opts = { ...compOpts };
    if (value != null) { opts["value"] = value; }
    return opts;
}

/**
 * Mounts a `createXxx(id, opts)` style widget, or throws naming what is
 * missing. The wrapper is only appended once the factory is known to exist,
 * so a refused mount leaves no half-built widget in the popover.
 */
function mountFactoryWidget(
    factoryName: keyof Window | "",
    fieldType: string,
    container: HTMLElement,
    opts: Record<string, unknown>
): Record<string, Function>
{
    const factory = requireLibraryFactory(factoryName, fieldType);
    const id = nextAdapterId();
    const wrap = htmlEl("div", { id, class: "spinemap-edit-widget" });
    container.appendChild(wrap);
    try
    {
        const built = factory(id, opts) as Record<string, Function>;
        logTrace("library widget built:",
            { factory: String(factoryName), field: fieldType });
        return built;
    }
    catch (e)
    {
        throw libraryBuildFailed(factoryName, fieldType, e);
    }
}

/**
 * Reads a mounted widget, or refuses. An unmounted adapter used to answer
 * `""`, which a host could not tell from a field the user had cleared.
 */
function readWidgetValue(
    instance: Record<string, Function> | null,
    fieldType: string,
    method: string = "getValue"
): unknown
{
    // The method varies: Tagger exposes getTags, the two combo widgets
    // expose getSelected. The old fallback supplied getValue only, so for
    // those three a stand-in silently answered "" no matter what the user
    // typed. That is the FALLBACK-1 bug in its purest form.
    if (!instance || typeof instance[method] !== "function")
    {
        throw new Error(
            `SpineMap cannot read its "${fieldType}" popover field, because `
            + `the widget does not expose ${method}(). This is a SpineMap `
            + "bug: report it with the field type above.");
    }
    return instance[method]();
}

class StandardComponentAdapter implements SpineFieldAdapter
{
    /**
     * The window global this adapter mounts, or "" when the field type has
     * no standard factory. Typed `keyof Window` rather than `string`, which
     * is what lets `resolveFactory` read the global without an assertion.
     */
    private factoryName: keyof Window | "";
    private instance: Record<string, Function> | null = null;
    private wrapperId: string = "";
    private compOpts: Record<string, unknown>;
    private fieldType: SpinePopoverFieldType;

    constructor(
        type: SpinePopoverFieldType,
        compOpts?: Record<string, unknown>
    )
    {
        this.fieldType = type;
        this.factoryName = STANDARD_FACTORY_MAP[type] || "";
        this.compOpts = compOpts || {};
    }

    mount(container: HTMLElement, value: unknown): void
    {
        // Resolve before touching the DOM, so a refused mount leaves no
        // half-built widget behind in the popover.
        const factory = requireLibraryFactory(
            this.factoryName, this.fieldType);
        this.wrapperId = nextAdapterId();
        const wrap = htmlEl("div", {
            id: this.wrapperId,
            class: "spinemap-edit-widget"
        });
        container.appendChild(wrap);
        this.invokeFactory(factory, value);
    }

    private invokeFactory(
        factory: Function, value: unknown
    ): void
    {
        const opts = { ...this.compOpts };
        if (value != null) { this.refuseRawValue(value); }
        if (value != null && value !== "") { opts["value"] = value; }
        try
        {
            this.instance = factory(
                this.wrapperId, opts
            ) as Record<string, Function>;
        }
        catch (e)
        {
            throw libraryBuildFailed(
                this.factoryName, this.fieldType, e);
        }
    }

    /**
     * FALLBACK-4. A structured field whose value arrived as a non-empty
     * string means a deserializer handed back something the widget cannot
     * take. This used to drop the value silently, so the field opened
     * empty and saving wrote that emptiness over the stored data.
     *
     * An EMPTY string is not a failure. It is a field the user cleared,
     * and `defaultDeserialize` returns it before any parsing happens.
     */
    private refuseRawValue(value: unknown): void
    {
        if (!isStructuredType(this.fieldType)) { return; }
        if (typeof value !== "string" || value === "") { return; }

        throw new Error(
            `SpineMap received a raw string for its "${this.fieldType}" `
            + "popover field, which expects a structured value. A custom "
            + "deserialize for this field returned the wrong shape.");
    }

    getValue(): unknown
    {
        return readWidgetValue(this.instance, this.fieldType);
    }

    renderView(value: unknown): HTMLElement
    {
        return renderViewForType(this.fieldType, value);
    }

    destroy(): void
    {
        // Cleared before the call, for the reason given on the adapters
        // below. A logWarn here was still a swallow.
        const inst = this.instance;
        this.instance = null;
        if (inst && typeof inst["destroy"] === "function")
        {
            inst["destroy"]();
        }
    }
}

// ============================================================================
// NON-STANDARD LIBRARY ADAPTERS
// ============================================================================

class SprintPickerAdapter implements SpineFieldAdapter
{
    private instance: Record<string, Function> | null = null;
    private compOpts: Record<string, unknown>;

    constructor(compOpts?: Record<string, unknown>)
    {
        this.compOpts = compOpts || {};
    }

    mount(container: HTMLElement, value: unknown): void
    {
        this.instance = mountFactoryWidget(
            "createSprintPicker", "sprintpicker", container,
            widgetOpts(this.compOpts, value));
    }

    getValue(): unknown
    {
        return readWidgetValue(this.instance, "sprintpicker");
    }

    renderView(value: unknown): HTMLElement
    {
        return renderViewForType("sprintpicker", value);
    }

    destroy(): void
    {
        // Cleared BEFORE the call, so a throwing destroy cannot leave a
        // dead instance for a second teardown to call again. The throw
        // reaches clearPopoverContent, which finishes the teardown and
        // then reports. This used to be `catch { /* safe */ }`, which
        // made a broken widget destroy invisible forever.
        const inst = this.instance;
        this.instance = null;
        if (inst?.["destroy"]) { inst["destroy"](); }
    }
}

class FontDropdownAdapter implements SpineFieldAdapter
{
    private instance: Record<string, Function> | null = null;
    private compOpts: Record<string, unknown>;

    constructor(compOpts?: Record<string, unknown>)
    {
        this.compOpts = compOpts || {};
    }

    mount(container: HTMLElement, value: unknown): void
    {
        this.instance = mountFactoryWidget(
            "createFontDropdown", "fontdropdown", container,
            widgetOpts(this.compOpts, value));
    }

    getValue(): unknown
    {
        return readWidgetValue(this.instance, "fontdropdown");
    }

    renderView(value: unknown): HTMLElement
    {
        return renderViewForType("fontdropdown", value);
    }

    destroy(): void
    {
        // Cleared BEFORE the call, so a throwing destroy cannot leave a
        // dead instance for a second teardown to call again. The throw
        // reaches clearPopoverContent, which finishes the teardown and
        // then reports. This used to be `catch { /* safe */ }`, which
        // made a broken widget destroy invisible forever.
        const inst = this.instance;
        this.instance = null;
        if (inst?.["destroy"]) { inst["destroy"](); }
    }
}

class EditableComboBoxAdapter implements SpineFieldAdapter
{
    private instance: Record<string, Function> | null = null;
    private compOpts: Record<string, unknown>;

    constructor(compOpts?: Record<string, unknown>)
    {
        this.compOpts = compOpts || {};
    }

    mount(container: HTMLElement, value: unknown): void
    {
        this.instance = mountFactoryWidget(
            "createEditableComboBox", "editablecombobox", container,
            widgetOpts(this.compOpts, value));
    }

    getValue(): unknown
    {
        return readWidgetValue(this.instance, "editablecombobox");
    }

    renderView(value: unknown): HTMLElement
    {
        return renderViewForType("editablecombobox", value);
    }

    destroy(): void
    {
        // Cleared BEFORE the call, so a throwing destroy cannot leave a
        // dead instance for a second teardown to call again. The throw
        // reaches clearPopoverContent, which finishes the teardown and
        // then reports. This used to be `catch { /* safe */ }`, which
        // made a broken widget destroy invisible forever.
        const inst = this.instance;
        this.instance = null;
        if (inst?.["destroy"]) { inst["destroy"](); }
    }
}

class MultiselectComboAdapter implements SpineFieldAdapter
{
    private instance: Record<string, Function> | null = null;
    private compOpts: Record<string, unknown>;

    constructor(compOpts?: Record<string, unknown>)
    {
        this.compOpts = compOpts || {};
    }

    mount(container: HTMLElement, value: unknown): void
    {
        this.instance = mountFactoryWidget(
            "createMultiselectCombo", "multiselectcombo", container,
            widgetOpts(this.compOpts, value));
    }

    getValue(): unknown
    {
        return readWidgetValue(this.instance, "multiselectcombo", "getSelected");
    }

    renderView(value: unknown): HTMLElement
    {
        return renderViewForType("multiselectcombo", value);
    }

    destroy(): void
    {
        // Cleared BEFORE the call, so a throwing destroy cannot leave a
        // dead instance for a second teardown to call again. The throw
        // reaches clearPopoverContent, which finishes the teardown and
        // then reports. This used to be `catch { /* safe */ }`, which
        // made a broken widget destroy invisible forever.
        const inst = this.instance;
        this.instance = null;
        if (inst?.["destroy"]) { inst["destroy"](); }
    }
}

class TaggerAdapter implements SpineFieldAdapter
{
    private instance: Record<string, Function> | null = null;
    private compOpts: Record<string, unknown>;

    constructor(compOpts?: Record<string, unknown>)
    {
        this.compOpts = compOpts || {};
    }

    mount(container: HTMLElement, value: unknown): void
    {
        this.instance = mountFactoryWidget(
            "createTagger", "tagger", container,
            widgetOpts(this.compOpts, value));
    }

    getValue(): unknown
    {
        return readWidgetValue(this.instance, "tagger", "getTags");
    }

    renderView(value: unknown): HTMLElement
    {
        return renderViewForType("tagger", value);
    }

    destroy(): void
    {
        // Cleared BEFORE the call, so a throwing destroy cannot leave a
        // dead instance for a second teardown to call again. The throw
        // reaches clearPopoverContent, which finishes the teardown and
        // then reports. This used to be `catch { /* safe */ }`, which
        // made a broken widget destroy invisible forever.
        const inst = this.instance;
        this.instance = null;
        if (inst?.["destroy"]) { inst["destroy"](); }
    }
}

class PeoplePickerAdapter implements SpineFieldAdapter
{
    private instance: Record<string, Function> | null = null;
    private compOpts: Record<string, unknown>;

    constructor(compOpts?: Record<string, unknown>)
    {
        this.compOpts = compOpts || {};
    }

    mount(container: HTMLElement, value: unknown): void
    {
        this.instance = mountFactoryWidget(
            "createPeoplePicker", "peoplepicker", container,
            widgetOpts(this.compOpts, value));
    }

    getValue(): unknown
    {
        return readWidgetValue(this.instance, "peoplepicker", "getSelected");
    }

    renderView(value: unknown): HTMLElement
    {
        return renderViewForType("peoplepicker", value);
    }

    destroy(): void
    {
        // Cleared BEFORE the call, so a throwing destroy cannot leave a
        // dead instance for a second teardown to call again. The throw
        // reaches clearPopoverContent, which finishes the teardown and
        // then reports. This used to be `catch { /* safe */ }`, which
        // made a broken widget destroy invisible forever.
        const inst = this.instance;
        this.instance = null;
        if (inst?.["destroy"]) { inst["destroy"](); }
    }
}

class RichTextInputAdapter implements SpineFieldAdapter
{
    private instance: Record<string, Function> | null = null;
    private compOpts: Record<string, unknown>;

    constructor(compOpts?: Record<string, unknown>)
    {
        this.compOpts = compOpts || {};
    }

    mount(container: HTMLElement, value: unknown): void
    {
        const Ctor = requireLibraryFactory(
            "createRichTextInput", "richtextinput");
        const wrap = htmlEl("div", {
            class: "spinemap-edit-widget"
        });
        container.appendChild(wrap);
        this.invokeRTI(Ctor, wrap, value);
    }

    private invokeRTI(
        Ctor: unknown,
        wrap: HTMLElement, value: unknown
    ): void
    {
        const opts = { ...this.compOpts };
        if (value != null) { opts["value"] = value; }
        try
        {
            this.instance = new (Ctor as
                new (o: Record<string, unknown>) =>
                    Record<string, Function>)(opts);
            if (typeof this.instance["show"] ===
                "function")
            {
                this.instance["show"](wrap);
            }
        }
        catch (e)
        {
            throw libraryBuildFailed(
                "createRichTextInput", "richtextinput", e);
        }
    }

    getValue(): unknown
    {
        return readWidgetValue(this.instance, "richtextinput");
    }

    renderView(value: unknown): HTMLElement
    {
        const raw = String(value ?? "");
        const plain = stripHtmlTags(raw);
        return htmlEl("span", {
            class: "spinemap-popover-value"
        }, truncLabel(plain, 80));
    }

    destroy(): void
    {
        // Cleared BEFORE the call, so a throwing destroy cannot leave a
        // dead instance for a second teardown to call again. The throw
        // reaches clearPopoverContent, which finishes the teardown and
        // then reports. This used to be `catch { /* safe */ }`, which
        // made a broken widget destroy invisible forever.
        const inst = this.instance;
        this.instance = null;
        if (inst?.["destroy"]) { inst["destroy"](); }
    }
}

class MarkdownEditorAdapter implements SpineFieldAdapter
{
    private instance: Record<string, Function> | null = null;
    private compOpts: Record<string, unknown>;

    constructor(compOpts?: Record<string, unknown>)
    {
        this.compOpts = compOpts || {};
    }

    mount(container: HTMLElement, value: unknown): void
    {
        const make = requireLibraryFactory(
            "createMarkdownEditor", "markdowneditor") as unknown as
                (el: HTMLElement, o: Record<string, unknown>) =>
                    Record<string, Function>;
        const wrap = htmlEl("div", {
            class: "spinemap-edit-widget"
        });
        container.appendChild(wrap);
        try
        {
            // PAT-1. `createMarkdownEditor(element, opts)`. This used
            // to be `new window.MarkdownEditor(...)`, which was the only
            // way to pass an ELEMENT rather than an id. The factory
            // accepts both now and the class is no longer global.
            this.instance = make(
                wrap, widgetOpts(this.compOpts, value));
        }
        catch (e)
        {
            throw libraryBuildFailed(
                "createMarkdownEditor", "markdowneditor", e);
        }
    }

    getValue(): unknown
    {
        return readWidgetValue(this.instance, "markdowneditor");
    }

    renderView(value: unknown): HTMLElement
    {
        const raw = String(value ?? "");
        const plain = stripHtmlTags(raw);
        return htmlEl("span", {
            class: "spinemap-popover-value"
        }, truncLabel(plain, 80));
    }

    destroy(): void
    {
        // Cleared BEFORE the call, so a throwing destroy cannot leave a
        // dead instance for a second teardown to call again. The throw
        // reaches clearPopoverContent, which finishes the teardown and
        // then reports. This used to be `catch { /* safe */ }`, which
        // made a broken widget destroy invisible forever.
        const inst = this.instance;
        this.instance = null;
        if (inst?.["destroy"]) { inst["destroy"](); }
    }
}

class SymbolPickerAdapter implements SpineFieldAdapter
{
    private instance: Record<string, Function> | null = null;
    private selected: string = "";
    private compOpts: Record<string, unknown>;

    constructor(compOpts?: Record<string, unknown>)
    {
        this.compOpts = compOpts || {};
    }

    mount(container: HTMLElement, value: unknown): void
    {
        this.selected = String(value ?? "");
        this.instance = mountFactoryWidget(
            "createSymbolPicker", "symbolpicker", container,
            {
                ...this.compOpts,
                onSelect: (sym: string) => { this.selected = sym; }
            });
    }

    getValue(): unknown { return this.selected; }

    renderView(value: unknown): HTMLElement
    {
        return htmlEl("span", {
            class: "spinemap-popover-value"
        }, String(value ?? ""));
    }

    destroy(): void
    {
        // Cleared BEFORE the call, so a throwing destroy cannot leave a
        // dead instance for a second teardown to call again. The throw
        // reaches clearPopoverContent, which finishes the teardown and
        // then reports. This used to be `catch { /* safe */ }`, which
        // made a broken widget destroy invisible forever.
        const inst = this.instance;
        this.instance = null;
        if (inst?.["destroy"]) { inst["destroy"](); }
    }
}

// ============================================================================
// VIEW RENDERING PER TYPE
// ============================================================================

function viewSpan(text: string): HTMLElement
{
    return htmlEl("span", {
        class: "spinemap-popover-value"
    }, text);
}

function viewLink(str: string): HTMLElement
{
    if (!str) { return htmlEl("span", {}, ""); }
    return htmlEl("a", {
        class: "spinemap-popover-link",
        href: str, target: "_blank", rel: "noopener"
    }, truncLabel(str, 30));
}

function viewColor(str: string): HTMLElement
{
    const wrap = viewSpan("");
    wrap.appendChild(htmlEl("span", {
        class: "spinemap-popover-color-swatch",
        style: `background-color:${str}`
    }));
    wrap.appendChild(
        document.createTextNode(" " + str)
    );
    return wrap;
}

function viewTags(
    value: unknown, str: string
): HTMLElement
{
    const wrap = viewSpan("");
    const items = Array.isArray(value) ? value : [];
    for (const t of items)
    {
        const lbl = extractLabel(t);
        wrap.appendChild(htmlEl("span", {
            class: "spinemap-popover-tag-pill"
        }, String(lbl)));
    }
    if (items.length === 0 && str)
    {
        wrap.textContent = str;
    }
    return wrap;
}

function viewPeople(
    value: unknown, str: string
): HTMLElement
{
    const items = Array.isArray(value) ? value : [];
    const names = items.map(p => extractLabel(p));
    return viewSpan(names.join(", ") || str);
}

function viewDate(
    value: unknown, str: string
): HTMLElement
{
    if (value instanceof Date)
    {
        return viewSpan(value.toLocaleDateString());
    }
    if (typeof value === "string" && value)
    {
        const d = new Date(value);
        if (!isNaN(d.getTime()))
        {
            return viewSpan(d.toLocaleDateString());
        }
    }
    return viewSpan(str);
}

function viewDuration(
    value: unknown, str: string
): HTMLElement
{
    if (typeof value !== "object" || !value)
    {
        return viewSpan(str);
    }
    const v = value as Record<string, number>;
    const parts: string[] = [];
    if (v["hours"]) { parts.push(`${v["hours"]}h`); }
    if (v["minutes"]) { parts.push(`${v["minutes"]}m`); }
    return viewSpan(parts.length > 0 ? parts.join(" ") : str);
}

function viewPeriod(
    value: unknown, str: string
): HTMLElement
{
    if (typeof value !== "object" || !value)
    {
        return viewSpan(str);
    }
    const v = value as Record<string, unknown>;
    if (v["period"] && v["year"])
    {
        return viewSpan(`${v["period"]} ${v["year"]}`);
    }
    return viewSpan(
        String(v["label"] || v["period"] || str)
    );
}

function viewObjectLabel(
    value: unknown, str: string
): HTMLElement
{
    if (typeof value !== "object" || !value)
    {
        return viewSpan(str);
    }
    const v = value as Record<string, unknown>;
    return viewSpan(
        String(v["label"] || v["name"] || str)
    );
}

function extractLabel(item: unknown): string
{
    if (typeof item === "object" && item)
    {
        const r = item as Record<string, unknown>;
        return String(r["label"] || r["name"] || item);
    }
    return String(item);
}

function renderViewForType(
    type: SpinePopoverFieldType,
    value: unknown
): HTMLElement
{
    const str = stringifyForView(value);
    switch (type)
    {
        case "url":
        case "link":
            return viewLink(str);
        case "checkbox":
            return viewSpan(value ? "\u2713" : "\u2717");
        case "colorpicker":
            return viewColor(str);
        case "tagger":
            return viewTags(value, str);
        case "peoplepicker":
            return viewPeople(value, str);
        case "codeeditor":
            return htmlEl("code", {
                class: "spinemap-popover-code"
            }, truncLabel(str, 120));
        case "datepicker":
            return viewDate(value, str);
        case "durationpicker":
            return viewDuration(value, str);
        case "periodpicker":
            return viewPeriod(value, str);
        case "sprintpicker":
            return viewObjectLabel(value, str);
        default:
            return viewSpan(str);
    }
}

function stringifyForView(value: unknown): string
{
    if (value == null) { return ""; }
    if (typeof value === "string") { return value; }
    if (typeof value === "number" || typeof value === "boolean")
    {
        return String(value);
    }
    // FALLBACK-4. `String(value)` here rendered a circular or unstringifiable
    // value as "[object Object]" in the popover, which reads as data rather
    // than as a failure to read it.
    try { return JSON.stringify(value); }
    catch (e)
    {
        const err = new Error(
            "SpineMap cannot render a popover value, because it could not "
            + "be stringified. A circular structure is the usual cause.");
        (err as Error & { cause?: unknown }).cause = e;
        throw err;
    }
}

/**
 * 🔒 SECURITY: Extract the plain text of a markup string without ever
 * parsing it in the live document (SEC-2, ADR-165). A `<template>` parses
 * into its content fragment, which belongs to an inert document with no
 * browsing context, so a browser starts no image load and fires no event
 * handler. A detached `<div>` does not give that guarantee: `innerHTML`
 * attaches event-handler attributes, and `<img src=x onerror=...>` runs.
 * Output is unchanged — see `stripHtmlTags — text extraction` in the test
 * file for the twenty-one inputs that were compared against the old code.
 */
function stripHtmlTags(html: string): string
{
    const inert = document.createElement("template");
    inert.innerHTML = html;
    return inert.content.textContent ?? "";
}

// ============================================================================
// ADAPTER FACTORY
// ============================================================================

const NATIVE_INPUT_TYPES = new Set<string>([
    "text", "number", "email", "tel", "range",
    "url", "checkbox"
]);

const STANDARD_LIBRARY_TYPES = new Set<string>([
    "datepicker", "timepicker", "durationpicker",
    "cronpicker", "timezonepicker", "periodpicker",
    "colorpicker", "codeeditor", "maskedentry"
]);

type AdapterCtor = new (
    opts?: Record<string, unknown>
) => SpineFieldAdapter;

const NON_STANDARD_MAP: Record<string, AdapterCtor> = {
    sprintpicker: SprintPickerAdapter,
    fontdropdown: FontDropdownAdapter,
    editablecombobox: EditableComboBoxAdapter,
    multiselectcombo: MultiselectComboAdapter,
    tagger: TaggerAdapter,
    peoplepicker: PeoplePickerAdapter,
    richtextinput: RichTextInputAdapter,
    markdowneditor: MarkdownEditorAdapter,
    symbolpicker: SymbolPickerAdapter
};

function createFieldAdapter(
    cfg: SpinePopoverFieldConfig,
    statusColors?: Partial<Record<NodeStatus, string>>
): SpineFieldAdapter
{
    if (NATIVE_INPUT_TYPES.has(cfg.type))
    {
        return createNativeAdapter(cfg);
    }
    if (STANDARD_LIBRARY_TYPES.has(cfg.type))
    {
        return new StandardComponentAdapter(
            cfg.type, cfg.componentOptions
        );
    }
    const Ctor = NON_STANDARD_MAP[cfg.type];
    if (Ctor) { return new Ctor(cfg.componentOptions); }
    return createBuiltinAdapter(cfg, statusColors);
}

function createNativeAdapter(
    cfg: SpinePopoverFieldConfig
): SpineFieldAdapter
{
    if (cfg.type === "textarea")
    {
        return new NativeTextareaAdapter();
    }
    if (cfg.type === "select")
    {
        return new NativeSelectAdapter(
            cfg.selectOptions || []
        );
    }
    return new NativeInputAdapter(cfg.type);
}

function createBuiltinAdapter(
    cfg: SpinePopoverFieldConfig,
    statusColors?: Partial<Record<NodeStatus, string>>
): SpineFieldAdapter
{
    switch (cfg.type)
    {
        case "status":
            return new StatusFieldAdapter(statusColors);
        case "link":
            return new LinkFieldAdapter();
        case "connections":
            return new ConnectionsFieldAdapter();
        case "custom":
            return new CustomFieldAdapter(cfg);
        default:
            return new NativeInputAdapter("text");
    }
}

// ── Create field slot in form (no adapter mount yet) ──

function createFieldSlot(
    form: HTMLElement,
    cfg: SpinePopoverFieldConfig
): HTMLElement
{
    const cls = "spinemap-edit-field" +
        (cfg.width === "full"
            ? " spinemap-edit-field-full" : "") +
        (cfg.cssClass ? ` ${cfg.cssClass}` : "");
    const wrap = htmlEl("div", { class: cls });
    wrap.appendChild(htmlEl("label", {}, cfg.label));
    const widgetWrap = htmlEl("div", {
        class: "spinemap-edit-widget"
    });
    wrap.appendChild(widgetWrap);
    if (cfg.hint)
    {
        wrap.appendChild(htmlEl("small", {
            class: "spinemap-edit-hint"
        }, cfg.hint));
    }
    form.appendChild(wrap);
    return widgetWrap;
}

// ============================================================================
// LAYOUT ENGINE
// ============================================================================

/**
 * Collects all node IDs from a hub's branches recursively.
 */
function collectBranchIds(
    branches: SpineBranch[],
    parentId: string,
    out: Map<string, NodeEntry>,
    depth: number
): void
{
    for (const b of branches)
    {
        out.set(b.id, { type: "branch", data: b, parentId, depth });
        if (b.children && b.children.length > 0)
        {
            collectBranchIds(b.children, b.id, out, depth + 1);
        }
    }
}

/**
 * Build flat node map from hubs.
 */
function buildNodeMap(hubs: SpineHub[]): Map<string, NodeEntry>
{
    const map = new Map<string, NodeEntry>();
    for (const h of hubs)
    {
        map.set(h.id, { type: "hub", data: h, parentId: null, depth: 0 });
        collectBranchIds(h.branches, h.id, map, 1);
    }
    return map;
}

// `countBranches` LEFT ON 2026-10-21 (UNUSED-1): a recursive
// branch count with no caller outside its own recursion.

// ── Vertical Layout ──

function layoutVertical(
    hubs: SpineHub[],
    opts: LayoutOpts
): Map<string, NodePos>
{
    const pos = new Map<string, NodePos>();
    const cx = opts.canvasWidth / 2;
    let y = FIT_PADDING + 40;

    for (const hub of hubs)
    {
        pos.set(hub.id, { x: cx, y });
        layoutBranchesVertical(hub, cx, y, opts, pos);
        const clusterH = branchClusterHeight(hub.branches, opts);
        y += Math.max(opts.hubSpacing, clusterH + 40);
    }
    return pos;
}

function layoutBranchesVertical(
    hub: SpineHub,
    cx: number,
    hubY: number,
    opts: LayoutOpts,
    pos: Map<string, NodePos>
): void
{
    const left: SpineBranch[] = [];
    const right: SpineBranch[] = [];
    hub.branches.forEach((b, i) =>
    {
        if (i % 2 === 0) { left.push(b); }
        else
        {
            right.push(b);
        }
    });

    placeSide(left, cx, hubY, -1, opts, pos, 1);
    placeSide(right, cx, hubY, 1, opts, pos, 1);
}

function placeSide(
    branches: SpineBranch[],
    cx: number,
    hubY: number,
    dir: number,
    opts: LayoutOpts,
    pos: Map<string, NodePos>,
    depth: number
): void
{
    const startY = hubY - ((branches.length - 1) * opts.branchSpacing) / 2;
    for (let i = 0; i < branches.length; i++)
    {
        const b = branches[i];
        const bx = cx + dir * (opts.branchLength * depth);
        const by = startY + i * opts.branchSpacing;
        pos.set(b.id, { x: bx, y: by });
        if (b.children && b.children.length > 0)
        {
            placeSide(b.children, bx, by, dir, opts, pos, 1);
        }
    }
}

function branchClusterHeight(
    branches: SpineBranch[],
    opts: LayoutOpts
): number
{
    const leftCount = Math.ceil(branches.length / 2);
    const rightCount = Math.floor(branches.length / 2);
    const maxCount = Math.max(leftCount, rightCount, 1);
    return maxCount * opts.branchSpacing;
}

// ── Horizontal Layout ──

function layoutHorizontal(
    hubs: SpineHub[],
    opts: LayoutOpts
): Map<string, NodePos>
{
    const pos = new Map<string, NodePos>();
    const cy = opts.canvasHeight / 2;
    let x = FIT_PADDING + 40;

    for (const hub of hubs)
    {
        pos.set(hub.id, { x, y: cy });
        layoutBranchesHorizontal(hub, x, cy, opts, pos);
        const clusterH = branchClusterHeight(hub.branches, opts);
        x += Math.max(opts.hubSpacing, clusterH + 40);
    }
    return pos;
}

function layoutBranchesHorizontal(
    hub: SpineHub,
    hubX: number,
    cy: number,
    opts: LayoutOpts,
    pos: Map<string, NodePos>
): void
{
    const up: SpineBranch[] = [];
    const down: SpineBranch[] = [];
    hub.branches.forEach((b, i) =>
    {
        if (i % 2 === 0) { up.push(b); }
        else
        {
            down.push(b);
        }
    });

    placeHorizSide(up, hubX, cy, -1, opts, pos, 1);
    placeHorizSide(down, hubX, cy, 1, opts, pos, 1);
}

function placeHorizSide(
    branches: SpineBranch[],
    hubX: number,
    cy: number,
    dir: number,
    opts: LayoutOpts,
    pos: Map<string, NodePos>,
    depth: number
): void
{
    const startX = hubX - ((branches.length - 1) * opts.branchSpacing) / 2;
    for (let i = 0; i < branches.length; i++)
    {
        const b = branches[i];
        const bx = startX + i * opts.branchSpacing;
        const by = cy + dir * (opts.branchLength * depth);
        pos.set(b.id, { x: bx, y: by });
        if (b.children && b.children.length > 0)
        {
            placeHorizSide(b.children, bx, by, dir, opts, pos, 1);
        }
    }
}

// ── Radial Layout ──

function layoutRadial(
    hubs: SpineHub[],
    opts: LayoutOpts
): Map<string, NodePos>
{
    const pos = new Map<string, NodePos>();
    const n = Math.max(hubs.length, 1);
    const radius = Math.max(200, n * opts.hubSpacing / (2 * Math.PI));
    const cx = opts.canvasWidth / 2;
    const cy = radius + FIT_PADDING + 60;

    for (let i = 0; i < hubs.length; i++)
    {
        const angle = (i * 2 * Math.PI / n) - Math.PI / 2;
        const hx = cx + radius * Math.cos(angle);
        const hy = cy + radius * Math.sin(angle);
        pos.set(hubs[i].id, { x: hx, y: hy });
        layoutBranchesRadial(hubs[i], hx, hy, angle, cx, cy, opts, pos);
    }
    return pos;
}

function layoutBranchesRadial(
    hub: SpineHub,
    hx: number,
    hy: number,
    hubAngle: number,
    _cx: number,
    _cy: number,
    opts: LayoutOpts,
    pos: Map<string, NodePos>
): void
{
    const nb = hub.branches.length;
    if (nb === 0) { return; }
    const sector = (2 * Math.PI / Math.max(1, nb)) * 0.6;

    for (let j = 0; j < nb; j++)
    {
        const off = (j - (nb - 1) / 2) * (sector / Math.max(nb - 1, 1));
        const a = hubAngle + off;
        const bx = hx + opts.branchLength * Math.cos(a);
        const by = hy + opts.branchLength * Math.sin(a);
        pos.set(hub.branches[j].id, { x: bx, y: by });
        placeRadialChildren(hub.branches[j], bx, by, a, opts, pos);
    }
}

function placeRadialChildren(
    branch: SpineBranch,
    px: number,
    py: number,
    angle: number,
    opts: LayoutOpts,
    pos: Map<string, NodePos>
): void
{
    if (!branch.children || branch.children.length === 0) { return; }
    const nc = branch.children.length;
    const fan = 0.4;

    for (let k = 0; k < nc; k++)
    {
        const off = (k - (nc - 1) / 2) * (fan / Math.max(nc - 1, 1));
        const a = angle + off;
        const cx = px + opts.branchSpacing * Math.cos(a);
        const cy = py + opts.branchSpacing * Math.sin(a);
        pos.set(branch.children[k].id, { x: cx, y: cy });
    }
}

// ── Winding (Serpentine) Layout ──

function layoutWinding(
    hubs: SpineHub[],
    opts: LayoutOpts
): Map<string, NodePos>
{
    const pos = new Map<string, NodePos>();
    const fitPerRow = Math.floor(
        (opts.canvasWidth - FIT_PADDING * 2) / opts.hubSpacing
    );
    const hubsPerRow = Math.max(2,
        Math.min(fitPerRow, opts.windingHubsPerRow));
    const rowHeight = opts.hubSpacing * 1.4;
    const pad = FIT_PADDING + 60;

    for (let i = 0; i < hubs.length; i++)
    {
        const row = Math.floor(i / hubsPerRow);
        const col = i % hubsPerRow;
        const ltr = row % 2 === 0;
        const x = ltr
            ? pad + col * opts.hubSpacing
            : pad + (hubsPerRow - 1 - col) * opts.hubSpacing;
        const y = pad + row * rowHeight;
        pos.set(hubs[i].id, { x, y });
        layoutBranchesVertical(hubs[i], x, y, opts, pos);
    }
    return pos;
}

// ── Collision Resolution ──

function resolveCollisions(
    pos: Map<string, NodePos>,
    nodeMap: Map<string, NodeEntry>,
    leafW: number,
    leafH: number,
    hubR: number
): void
{
    const ids = Array.from(pos.keys());
    for (let iter = 0; iter < COLLISION_ITERATIONS; iter++)
    {
        for (let a = 0; a < ids.length; a++)
        {
            for (let b = a + 1; b < ids.length; b++)
            {
                nudgeIfOverlapping(
                    ids[a], ids[b], pos, nodeMap, leafW, leafH, hubR
                );
            }
        }
    }
}

function nudgeIfOverlapping(
    idA: string,
    idB: string,
    pos: Map<string, NodePos>,
    nodeMap: Map<string, NodeEntry>,
    leafW: number,
    leafH: number,
    hubR: number
): void
{
    const pa = pos.get(idA)!;
    const pb = pos.get(idB)!;
    const ea = nodeMap.get(idA);
    const eb = nodeMap.get(idB);
    const wa = ea?.type === "hub" ? hubR * 2 : leafW;
    const ha = ea?.type === "hub" ? hubR * 2 : leafH;
    const wb = eb?.type === "hub" ? hubR * 2 : leafW;
    const hb = eb?.type === "hub" ? hubR * 2 : leafH;

    const ox = (wa / 2 + wb / 2 + 8) - Math.abs(pa.x - pb.x);
    const oy = (ha / 2 + hb / 2 + 4) - Math.abs(pa.y - pb.y);
    if (ox <= 0 || oy <= 0) { return; }

    const moveB = eb?.type !== "hub";
    const target = moveB ? pb : pa;
    if (oy < ox)
    {
        target.y += (target.y >= (moveB ? pa : pb).y ? 1 : -1) * oy * 0.5;
    }
    else
    {
        target.x += (target.x >= (moveB ? pa : pb).x ? 1 : -1) * ox * 0.5;
    }
}

// ============================================================================
// CLASS: SpineMap
// ============================================================================

type ResolvedOptions = Required<Pick<SpineMapOptions,
    "layout" | "hubSpacing" | "branchSpacing"
    | "branchLength" | "editable" | "sidebarWidth"
    | "minZoom" | "maxZoom" | "showToolbar"
    | "showConnections" | "showStatusLegend"
    | "fitOnLoad" | "size"
>> & SpineMapOptions;

function normalizeOptions(
    o: SpineMapOptions
): ResolvedOptions
{
    return {
        ...o,
        layout: o.layout || "vertical",
        hubSpacing: o.hubSpacing || DEFAULT_HUB_SPACING,
        branchSpacing: o.branchSpacing || DEFAULT_BRANCH_SPACING,
        branchLength: o.branchLength || DEFAULT_BRANCH_LENGTH,
        editable: o.editable ?? false,
        sidebarWidth: o.sidebarWidth || DEFAULT_SIDEBAR_WIDTH,
        minZoom: o.minZoom ?? DEFAULT_MIN_ZOOM,
        maxZoom: o.maxZoom ?? DEFAULT_MAX_ZOOM,
        showToolbar: o.showToolbar ?? true,
        showConnections: o.showConnections ?? true,
        showStatusLegend: o.showStatusLegend ?? true,
        fitOnLoad: o.fitOnLoad ?? true,
        size: o.size || "md"
    };
}

/**
 * The SpineMap surface a factory caller receives.
 *
 * PAT-1. `implements` below is what keeps this in step with the
 * class: remove a member there and the typecheck fails here. Adding
 * one to the class does NOT add it here, which is the point — a new
 * method is API when somebody writes it into this interface.
 */
export interface SpineMapHandle
{
    loadData(data: SpineMapData): void;
    getData(): SpineMapData;
    addHub(hub: SpineHub, index?: number): void;
    addBranch(branch: SpineBranch, parentId: string): void;
    updateNode(nodeId: string, changes: Partial<SpineHub | SpineBranch>): void;
    removeNode(nodeId: string): void;
    reparentNode(nodeId: string, newParentId: string | null): void;
    getNode(nodeId: string): SpineHub | SpineBranch | null;
    addConnection(conn: SpineConnection): void;
    removeConnection(fromId: string, toId: string): void;
    getConnections(): SpineConnection[];
    setLayout(layout: LayoutMode): void;
    getLayout(): LayoutMode;
    relayout(): void;
    zoomIn(): void;
    zoomOut(): void;
    zoomTo(level: number): void;
    fitToView(): void;
    panTo(nodeId: string): void;
    getZoom(): number;
    selectNode(nodeId: string): void;
    clearSelection(): void;
    getSelectedNode(): string | null;
    exportSVG(): string;
    exportPNG(): Promise<Blob>;
    exportJSON(): string;
    importJSON(json: string): void;
    refresh(): void;
    destroy(): void;
    getElement(): HTMLElement;

    /**
     * The surface contract (additive, B9): replaces the map from the "data"
     * slot as loadData() does, silently, keeping the zoom and the selected
     * node if it remains (no fit). Any other slot, or a value without hubs,
     * throws.
     */
    setData(slot: string, value: unknown): void;
    /**
     * Subscribes to "nodeClick" or "nodeDoubleClick" (the node), "nodeAdd"
     * ({ node, parentId }), "nodeChange" ({ nodeId, changes }), "nodeRemove"
     * (the id), "nodeReparent" ({ nodeId, newParentId }), "connectionAdd" (the
     * connection) or "connectionRemove" ("from-to"). Each fires after its
     * callback. Returns the unsubscribe.
     */
    on(channel: string, handler: (payload: unknown) => void): () => void;
    /** { layout, zoom: { scale, tx, ty }, selectedNode }. */
    getState(): Record<string, unknown>;
    /** Restores getState()'s keys silently: no onLayoutChange, no onZoomChange, no fit. */
    setState(state: Record<string, unknown>): void;
}

/** The surface contract's channels (B9). */
const SPINE_CHANNELS = ["nodeClick", "nodeDoubleClick", "nodeAdd", "nodeChange", "nodeRemove", "nodeReparent",
    "connectionAdd", "connectionRemove"] as const;
type SpineChannel = typeof SPINE_CHANNELS[number];

export class SpineMap implements SpineMapHandle
{
    private readonly channelHandlers = new Map<SpineChannel, Set<(payload: unknown) => void>>(
        SPINE_CHANNELS.map((c) => [c, new Set()]));

    // ── Fields ──

    /**
     * Whether `destroy()` has run (ADR-081 — `destroy()` is idempotent).
     *
     * There was no guard, and nothing in the body is conditional on
     * having run before: `unbindEvents()` and `rootEl.remove()` both
     * repeat. A second `destroy()` performed four more teardown
     * primitives. `destroy_CalledTwice_NoThrow` asserted
     * `.not.toThrow()` and could not see them (DEBT-TEST-1b).
     */
    private destroyed: boolean = false;

    private opts: ResolvedOptions;

    private rootEl!: HTMLElement;
    private toolbarEl!: HTMLElement;
    private canvasWrapEl!: HTMLElement;
    private svgEl!: SVGSVGElement;
    private transformG!: SVGGElement;
    private spineG!: SVGGElement;
    private branchG!: SVGGElement;
    private nodeG!: SVGGElement;
    private connG!: SVGGElement;
    private defsEl!: SVGDefsElement;
    private popoverEl!: HTMLElement;
    private sidebarEl: HTMLElement | null = null;
    private legendEl: HTMLElement | null = null;

    private hubs: SpineHub[] = [];
    private connections: SpineConnection[] = [];
    private nodeMap = new Map<string, NodeEntry>();
    private positions = new Map<string, NodePos>();
    private manualOffsets = new Map<string, NodePos>();
    private svgNodes = new Map<string, SVGGElement>();
    private svgConns = new Map<string, SVGElement>();

    private zoom = { tx: 0, ty: 0, scale: 1 };
    /** What the drag in progress does. */
    private dragMode: DragMode = "none";
    private panStartTx = 0;
    private panStartTy = 0;
    private dragNodeId: string | null = null;
    private connectFromId: string | null = null;
    /** Reads the pointer on the canvas: taps, drags and two fingers (TOUCH_EXPERIENCE.md section 9, item 3). */
    private gestures: GestureRecognizerHandle | null = null;
    /** The element the press in progress went down on. */
    private pressTarget: Element | null = null;
    /** Each touch pointer down on the canvas, so Safari's own pinch events yield to the recognizer's. */
    private touchesDown = new Set<number>();
    /** The view when two fingers went down, which a cancel puts back. */
    private pinchStart: { tx: number; ty: number; scale: number } | null = null;
    /** The canvas point under the fingers' midpoint when they went down. */
    private pinchAnchor = { x: 0, y: 0 };
    private tempConnLine: SVGElement | null = null;

    private selectedId: string | null = null;
    private popoverNodeId: string | null = null;
    private activeFieldAdapters: SpineFieldAdapter[] = [];
    private resolvedPopoverFields: SpinePopoverFieldConfig[] = [];
    private treeGridInstance: Record<string, Function> | null = null;
    private idCounter = 0;
    private liveRegion!: HTMLElement;
    private sidebarResizing = false;
    private sidebarResizeStartX = 0;
    private sidebarResizeStartW = 0;

    // Bound handlers for cleanup
    private boundWheel!: (e: WheelEvent) => void;
    private boundPinchStart!: (e: Event) => void;
    private boundPinchChange!: (e: Event) => void;
    private boundPinchEnd!: () => void;

    /** The scale of Safari's trackpad pinch at its last change, or null when none is in progress. */
    private safariPinchScale: number | null = null;
    private boundPointerDown!: (e: PointerEvent) => void;
    private boundPointerLift!: (e: PointerEvent) => void;
    private boundKeyDown!: (e: KeyboardEvent) => void;
    private themeObserver: MutationObserver | null = null;

    // ========================================================================
    // CONSTRUCTOR
    // ========================================================================

    constructor(options: SpineMapOptions)
    {
        requireGestureRecognizer();
        this.opts = normalizeOptions(options);
        this.resolvedPopoverFields =
            options.popoverFields
                ? options.popoverFields
                : DEFAULT_POPOVER_FIELDS;
        this.buildRoot();
        this.bindEvents();
        this.observeThemeChanges();
        if (options.popoverWidth)
        {
            this.popoverEl.style.setProperty(
                "--spinemap-popover-width",
                `${options.popoverWidth}px`
            );
        }
        if (options.data)
        {
            this.loadData(options.data);
        }
    }

    // ========================================================================
    // PUBLIC API — DATA
    // ========================================================================

    public loadData(data: SpineMapData): void
    {
        this.hubs = JSON.parse(JSON.stringify(data.hubs || []));
        this.connections = JSON.parse(
            JSON.stringify(data.connections || [])
        );
        this.nodeMap = buildNodeMap(this.hubs);
        this.computeLayout();
        this.renderAll();
        this.syncSidebar();
        if (this.opts.fitOnLoad) { this.fitToView(); }
    }

    // ========================================================================
    // PUBLIC API — SURFACE CONTRACT (additive, readiness step 2 B9)
    // ========================================================================

    /** Replaces the map silently, keeping the zoom and the selected node if it remains. */
    public setData(slot: string, value: unknown): void
    {
        if (slot !== "data")
        {
            throw new Error(`${LOG_PREFIX} setData("${slot}"): SpineMap declares one slot, "data".`);
        }

        const data = value as Partial<SpineMapData> | null;

        if (!data || typeof data !== "object" || !Array.isArray(data.hubs))
        {
            throw new Error(`${LOG_PREFIX} setData("data"): expected { hubs, connections? }.`);
        }

        const selected = this.selectedId;
        this.hubs = JSON.parse(JSON.stringify(data.hubs));
        this.connections = JSON.parse(JSON.stringify(data.connections ?? []));
        this.nodeMap = buildNodeMap(this.hubs);
        this.computeLayout();
        this.renderAll();
        this.syncSidebar();
        this.applyTransform();

        if (selected && this.nodeMap.has(selected)) { this.selectNode(selected); }
        else { this.selectedId = null; }
    }

    /** Subscribes to a declared channel; returns the unsubscribe. */
    public on(channel: string, handler: (payload: unknown) => void): () => void
    {
        const handlers = this.channelHandlers.get(channel as SpineChannel);

        if (!handlers)
        {
            throw new Error(`${LOG_PREFIX} on("${channel}"): the valid channels are `
                + `${SPINE_CHANNELS.map((c) => `"${c}"`).join(", ")}.`);
        }

        handlers.add(handler);

        return () => { handlers.delete(handler); };
    }

    /** The layout, the zoom and pan, and the selected node. */
    public getState(): Record<string, unknown>
    {
        return { layout: this.opts.layout, zoom: { ...this.zoom }, selectedNode: this.selectedId };
    }

    /** Restores layout, zoom and selection without onLayoutChange, onZoomChange or a fit. */
    public setState(state: Record<string, unknown>): void
    {
        const layout = state.layout as LayoutMode | undefined;
        const zoom = state.zoom as { scale?: unknown; tx?: unknown; ty?: unknown } | undefined;

        if (typeof layout === "string" && layout !== this.opts.layout)
        {
            this.opts.layout = layout;
            this.manualOffsets.clear();
            this.computeLayout();
            this.renderAll();
        }

        if (zoom && typeof zoom.scale === "number")
        {
            this.zoom = { scale: zoom.scale, tx: Number(zoom.tx) || 0, ty: Number(zoom.ty) || 0 };
            this.applyTransform();
        }

        if (typeof state.selectedNode === "string") { this.selectNode(state.selectedNode); }
        else if (state.selectedNode === null) { this.clearSelection(); }
    }

    /** Delivers a payload to each subscriber, isolated so one throw cannot starve the rest. */
    private emitChannel(channel: SpineChannel, payload: () => unknown): void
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

    public getData(): SpineMapData
    {
        return {
            hubs: JSON.parse(JSON.stringify(this.hubs)),
            connections: JSON.parse(JSON.stringify(this.connections))
        };
    }

    // ========================================================================
    // PUBLIC API — NODES
    // ========================================================================

    public addHub(hub: SpineHub, index?: number): void
    {
        const h = JSON.parse(JSON.stringify(hub));
        if (!h.id) { h.id = this.genId(); }
        if (index !== undefined && index < this.hubs.length)
        {
            this.hubs.splice(index, 0, h);
        }
        else
        {
            this.hubs.push(h);
        }
        this.refreshAfterEdit();
        safeCallback(this.opts.onNodeAdd, h, null);
        this.emitChannel("nodeAdd", () => ({ node: JSON.parse(JSON.stringify(h)), parentId: null }));
        this.announce(`Hub "${h.label}" added`);
    }

    public addBranch(branch: SpineBranch, parentId: string): void
    {
        const b = JSON.parse(JSON.stringify(branch));
        if (!b.id) { b.id = this.genId(); }
        const parent = this.findNodeData(parentId);
        if (!parent) { logWarn("Parent not found"); return; }

        if ("branches" in parent) { parent.branches.push(b); }
        else
        {
            if (!parent.children) { parent.children = []; }
            parent.children.push(b);
        }
        this.refreshAfterEdit();
        safeCallback(this.opts.onNodeAdd, b, parentId);
        this.emitChannel("nodeAdd", () => ({ node: JSON.parse(JSON.stringify(b)), parentId }));
        this.announce(`Branch "${b.label}" added`);
    }

    public updateNode(
        nodeId: string,
        changes: Partial<SpineHub | SpineBranch>
    ): void
    {
        const node = this.findNodeData(nodeId);
        if (!node) { return; }
        Object.assign(node, changes);
        this.refreshAfterEdit();
        safeCallback(this.opts.onNodeChange, nodeId, changes);
        this.emitChannel("nodeChange", () => ({ nodeId, changes: JSON.parse(JSON.stringify(changes)) }));
    }

    public removeNode(nodeId: string): void
    {
        const entry = this.nodeMap.get(nodeId);
        if (!entry) { return; }
        if (entry.type === "hub")
        {
            this.hubs = this.hubs.filter(h => h.id !== nodeId);
        }
        else
        {
            this.removeBranchFromParent(nodeId, entry.parentId);
        }
        this.connections = this.connections.filter(
            c => c.from !== nodeId && c.to !== nodeId
        );
        this.refreshAfterEdit();
        safeCallback(this.opts.onNodeRemove, nodeId);
        this.emitChannel("nodeRemove", () => nodeId);
        this.announce(`Node removed`);
    }

    public reparentNode(nodeId: string, newParentId: string | null): void
    {
        const entry = this.nodeMap.get(nodeId);
        if (!entry || entry.type === "hub") { return; }
        const branchData = JSON.parse(JSON.stringify(entry.data));
        this.removeBranchFromParent(nodeId, entry.parentId);
        if (newParentId)
        {
            this.addBranch(branchData, newParentId);
        }
        safeCallback(this.opts.onNodeReparent, nodeId, newParentId);
        this.emitChannel("nodeReparent", () => ({ nodeId, newParentId }));
    }

    public getNode(nodeId: string): SpineHub | SpineBranch | null
    {
        return this.findNodeData(nodeId) || null;
    }

    // ========================================================================
    // PUBLIC API — CONNECTIONS
    // ========================================================================

    public addConnection(conn: SpineConnection): void
    {
        this.connections.push({ ...conn });
        this.renderConnections();
        safeCallback(this.opts.onConnectionAdd, conn);
        this.emitChannel("connectionAdd", () => JSON.parse(JSON.stringify(conn)));
    }

    public removeConnection(fromId: string, toId: string): void
    {
        const idx = this.connections.findIndex(
            c => c.from === fromId && c.to === toId
        );
        if (idx >= 0)
        {
            const removed = this.connections.splice(idx, 1)[0];
            this.renderConnections();
            safeCallback(this.opts.onConnectionRemove,
                `${removed.from}-${removed.to}`);
            this.emitChannel("connectionRemove", () => `${removed.from}-${removed.to}`);
        }
    }

    public getConnections(): SpineConnection[]
    {
        return JSON.parse(JSON.stringify(this.connections));
    }

    // ========================================================================
    // PUBLIC API — LAYOUT
    // ========================================================================

    public setLayout(layout: LayoutMode): void
    {
        this.opts.layout = layout;
        this.manualOffsets.clear();
        this.computeLayout();
        this.renderAll();
        this.fitToView();
        safeCallback(this.opts.onLayoutChange, layout);
    }

    public getLayout(): LayoutMode { return this.opts.layout; }

    public relayout(): void
    {
        this.computeLayout();
        this.renderAll();
    }

    // ========================================================================
    // PUBLIC API — ZOOM & PAN
    // ========================================================================

    public zoomIn(): void
    {
        this.zoomTo(this.zoom.scale * (1 + ZOOM_STEP));
    }

    public zoomOut(): void
    {
        this.zoomTo(this.zoom.scale * (1 - ZOOM_STEP));
    }

    public zoomTo(level: number): void
    {
        this.zoom.scale = Math.max(this.opts.minZoom,
            Math.min(this.opts.maxZoom, level));
        this.applyTransform();
        safeCallback(this.opts.onZoomChange, this.zoom.scale);
    }

    public fitToView(): void
    {
        const bbox = this.computeBBox();
        const cw = this.canvasWrapEl.clientWidth || 800;
        const ch = this.canvasWrapEl.clientHeight || 600;
        const sx = (cw - FIT_PADDING * 2) / (bbox.w || 1);
        const sy = (ch - FIT_PADDING * 2) / (bbox.h || 1);
        const s = Math.min(sx, sy, this.opts.maxZoom);

        this.zoom.scale = Math.max(this.opts.minZoom, s);
        this.zoom.tx = (cw - bbox.w * this.zoom.scale) / 2
            - bbox.x * this.zoom.scale;
        this.zoom.ty = (ch - bbox.h * this.zoom.scale) / 2
            - bbox.y * this.zoom.scale;
        this.applyTransform();
    }

    public panTo(nodeId: string): void
    {
        const p = this.positions.get(nodeId);
        if (!p) { return; }
        const cw = this.canvasWrapEl.clientWidth || 800;
        const ch = this.canvasWrapEl.clientHeight || 600;
        this.zoom.tx = cw / 2 - p.x * this.zoom.scale;
        this.zoom.ty = ch / 2 - p.y * this.zoom.scale;
        this.applyTransform();
    }

    public getZoom(): number { return this.zoom.scale; }

    // ========================================================================
    // PUBLIC API — SELECTION
    // ========================================================================

    public selectNode(nodeId: string): void
    {
        this.clearSelection();
        this.selectedId = nodeId;
        const g = this.svgNodes.get(nodeId);
        if (g) { g.classList.add("spinemap-node-selected"); }
    }

    public clearSelection(): void
    {
        if (this.selectedId)
        {
            const g = this.svgNodes.get(this.selectedId);
            if (g) { g.classList.remove("spinemap-node-selected"); }
        }
        this.selectedId = null;
    }

    public getSelectedNode(): string | null { return this.selectedId; }

    // ========================================================================
    // PUBLIC API — EXPORT / IMPORT
    // ========================================================================

    public exportSVG(): string
    {
        const clone = this.svgEl.cloneNode(true) as SVGSVGElement;
        const tg = clone.querySelector(".spinemap-transform") as SVGGElement;
        if (tg) { tg.removeAttribute("transform"); }
        const bbox = this.computeBBox();
        setAttrs(clone, {
            width: String(bbox.w + FIT_PADDING * 2),
            height: String(bbox.h + FIT_PADDING * 2),
            viewBox: `${bbox.x - FIT_PADDING} ${bbox.y - FIT_PADDING} `
                + `${bbox.w + FIT_PADDING * 2} ${bbox.h + FIT_PADDING * 2}`
        });
        return new XMLSerializer().serializeToString(clone);
    }

    public exportPNG(): Promise<Blob>
    {
        return new Promise((resolve, reject) =>
        {
            const svgStr = this.exportSVG();
            const img = new Image();
            img.onload = () =>
            {
                const c = document.createElement("canvas");
                c.width = img.naturalWidth * 2;
                c.height = img.naturalHeight * 2;
                const ctx = c.getContext("2d")!;
                ctx.scale(2, 2);
                ctx.drawImage(img, 0, 0);
                c.toBlob(b => b ? resolve(b) : reject(
                    new Error("toBlob failed")), "image/png");
            };
            img.onerror = reject;
            img.src = "data:image/svg+xml;charset=utf-8,"
                + encodeURIComponent(svgStr);
        });
    }

    public exportJSON(): string
    {
        return JSON.stringify(this.getData(), null, 2);
    }

    public importJSON(json: string): void
    {
        try
        {
            const data = JSON.parse(json) as SpineMapData;
            this.loadData(data);
        }
        catch (e)
        {
            logError("Import failed", e);
        }
    }

    // ========================================================================
    // PUBLIC API — LIFECYCLE
    // ========================================================================

    public refresh(): void
    {
        this.nodeMap = buildNodeMap(this.hubs);
        this.computeLayout();
        this.renderAll();
    }

    /** Watch for data-bs-theme changes and re-render SVG with new colors. */
    private observeThemeChanges(): void
    {
        this.themeObserver = new MutationObserver(() =>
        {
            logInfo("Theme changed, re-rendering.");
            this.buildMarkers();
            this.renderAll();
        });
        this.themeObserver.observe(document.documentElement, {
            attributes: true,
            attributeFilter: ["data-bs-theme"]
        });
    }

    public destroy(): void
    {
        if (this.destroyed)
        {
            return;
        }
        for (const handlers of this.channelHandlers.values()) { handlers.clear(); }

        this.destroyed = true;

        if (this.themeObserver)
        {
            this.themeObserver.disconnect();
            this.themeObserver = null;
        }
        this.unbindEvents();
        this.clearPopoverContent();
        if (this.popoverEl.parentNode)
        {
            this.popoverEl.parentNode.removeChild(this.popoverEl);
        }
        if (this.treeGridInstance && this.treeGridInstance["destroy"])
        {
            this.treeGridInstance["destroy"]();
        }
        this.rootEl.remove();
    }

    public getElement(): HTMLElement { return this.rootEl; }

    // ========================================================================
    // PRIVATE — BUILD DOM
    // ========================================================================

    private buildRoot(): void
    {
        const sz = this.opts.size;
        const cls = ["spinemap", `spinemap-${sz}`];
        if (this.opts.cssClass) { cls.push(this.opts.cssClass); }
        if (this.opts.editable) { cls.push("spinemap-editable"); }

        this.rootEl = htmlEl("div", { class: cls.join(" ") });
        this.liveRegion = htmlEl("div", {
            class: "spinemap-live",
            "aria-live": "polite",
            "aria-atomic": "true"
        });
        this.rootEl.appendChild(this.liveRegion);

        if (this.opts.showToolbar) { this.buildToolbar(); }
        this.buildBody();
        if (this.opts.showStatusLegend) { this.buildLegend(); }
        this.opts.container.appendChild(this.rootEl);
    }

    private buildToolbar(): void
    {
        this.toolbarEl = htmlEl("div", { class: "spinemap-toolbar" });
        this.buildLayoutSelect();
        this.buildZoomButtons();
        this.buildExportMenu();
        if (this.opts.editable) { this.buildSidebarToggle(); }
        this.rootEl.appendChild(this.toolbarEl);
    }

    private buildLayoutSelect(): void
    {
        const grp = htmlEl("div", { class: "spinemap-toolbar-group" });
        const sel = htmlEl("select", {
            class: "spinemap-layout-select",
            "aria-label": "Layout mode"
        }) as HTMLSelectElement;

        const modes: LayoutMode[] =
            ["vertical", "horizontal", "radial", "winding"];
        for (const m of modes)
        {
            const opt = htmlEl("option", { value: m },
                m.charAt(0).toUpperCase() + m.slice(1));
            if (m === this.opts.layout) { setAttr(opt, "selected", ""); }
            sel.appendChild(opt);
        }
        sel.addEventListener("change", () =>
        {
            this.setLayout(sel.value as LayoutMode);
        });
        grp.appendChild(sel);
        this.toolbarEl.appendChild(grp);
    }

    private buildZoomButtons(): void
    {
        const grp = htmlEl("div", { class: "spinemap-toolbar-group" });
        const btnIn = this.toolbarBtn("+", "Zoom in", () => this.zoomIn());
        const btnOut = this.toolbarBtn("\u2212", "Zoom out",
            () => this.zoomOut());
        const btnFit = this.toolbarBtn("\u2922", "Fit to view",
            () => this.fitToView());
        grp.append(btnIn, btnOut, btnFit);
        this.toolbarEl.appendChild(grp);
    }

    private buildExportMenu(): void
    {
        const grp = htmlEl("div", { class: "spinemap-toolbar-group" });
        const wrap = htmlEl("div", { class: "spinemap-export-wrap" });
        const btn = this.toolbarBtn("\u21E9", "Export", () =>
        {
            menu.style.display =
                menu.style.display === "none" ? "" : "none";
        });
        const menu = htmlEl("div", {
            class: "spinemap-export-menu",
            style: "display:none"
        });

        this.appendExportItems(menu);
        wrap.append(btn, menu);
        grp.appendChild(wrap);
        this.toolbarEl.appendChild(grp);
    }

    private appendExportItems(menu: HTMLElement): void
    {
        const items: [string, () => void][] = [
            ["SVG", () => this.downloadExport("svg")],
            ["PNG", () => this.downloadExport("png")],
            ["JSON", () => this.downloadExport("json")]
        ];
        for (const [label, handler] of items)
        {
            const b = htmlEl("button", {
                class: "spinemap-export-item",
                type: "button"
            }, `Export ${label}`);
            b.addEventListener("click", handler);
            menu.appendChild(b);
        }
    }

    private buildSidebarToggle(): void
    {
        const grp = htmlEl("div", { class: "spinemap-toolbar-group" });
        const btn = this.toolbarBtn("\u2630", "Toggle sidebar", () =>
        {
            if (this.sidebarEl)
            {
                const vis = this.sidebarEl.style.display !== "none";
                this.sidebarEl.style.display = vis ? "none" : "";
            }
        });
        grp.appendChild(btn);
        this.toolbarEl.appendChild(grp);
    }

    private toolbarBtn(
        text: string,
        label: string,
        handler: () => void
    ): HTMLElement
    {
        const b = htmlEl("button", {
            class: "spinemap-toolbar-btn",
            type: "button",
            "aria-label": label,
            title: label
        }, text);
        b.addEventListener("click", handler);
        return b;
    }

    private buildBody(): void
    {
        const body = htmlEl("div", { class: "spinemap-body" });
        const pos = this.opts.sidebarPosition ?? "right";

        this.buildCanvas();
        if (this.opts.editable && pos !== "none") { this.buildSidebar(); }

        if (pos === "left" && this.sidebarEl)
        {
            body.append(this.sidebarEl, this.canvasWrapEl);
        }
        else
        {
            body.appendChild(this.canvasWrapEl);
            if (this.sidebarEl) { body.appendChild(this.sidebarEl); }
        }
        this.rootEl.appendChild(body);
    }

    private buildCanvas(): void
    {
        this.canvasWrapEl = htmlEl("div", {
            class: "spinemap-canvas-wrap"
        });
        this.svgEl = svgCreate("svg", {
            class: "spinemap-canvas",
            width: "100%", height: "100%",
            "aria-label": "Capability map"
        }) as unknown as SVGSVGElement;

        this.defsEl = svgCreate("defs") as SVGDefsElement;
        this.buildMarkers();
        this.svgEl.appendChild(this.defsEl);
        this.buildSvgLayers();

        this.popoverEl = htmlEl("div", {
            class: "spinemap-popover",
            style: "display:none", role: "dialog"
        });
        // Canvas anchors name this region rather than counting it (ADR-162).
        this.popoverEl.setAttribute("data-dui-region", "spinemap:popover");
        this.canvasWrapEl.appendChild(this.svgEl);
        document.body.appendChild(this.popoverEl);
    }

    private buildSvgLayers(): void
    {
        this.transformG = svgCreate("g", {
            class: "spinemap-transform"
        }) as SVGGElement;
        this.connG = svgCreate("g", {
            class: "spinemap-connections"
        }) as SVGGElement;
        this.spineG = svgCreate("g", {
            class: "spinemap-spine"
        }) as SVGGElement;
        this.branchG = svgCreate("g", {
            class: "spinemap-branches"
        }) as SVGGElement;
        this.nodeG = svgCreate("g", {
            class: "spinemap-nodes"
        }) as SVGGElement;
        this.transformG.append(
            this.connG, this.spineG,
            this.branchG, this.nodeG
        );
        this.svgEl.appendChild(this.transformG);
    }

    private buildMarkers(): void
    {
        const makeArrow = (id: string, color: string): void =>
        {
            const m = svgCreate("marker", {
                id,
                viewBox: "0 0 10 10",
                refX: "10",
                refY: "5",
                markerWidth: "8",
                markerHeight: "8",
                orient: "auto-start-reverse"
            });
            m.appendChild(svgCreate("path", {
                d: "M 0 0 L 10 5 L 0 10 z",
                fill: color
            }));
            this.defsEl.appendChild(m);
        };

        makeArrow("sm-arrow",
            resolveThemeColor("--theme-border-color", "#cbd5e1"));
        for (const [type, color] of Object.entries(CONN_COLORS))
        {
            makeArrow(`sm-arrow-${type}`, color);
        }
    }

    private buildSidebar(): void
    {
        const w = this.opts.sidebarWidth;
        this.sidebarEl = htmlEl("div", {
            class: "spinemap-sidebar",
            style: `width:${w}px`
        });
        const hdr = htmlEl("div", {
            class: "spinemap-sidebar-header"
        });
        hdr.appendChild(htmlEl("span", {
            class: "spinemap-sidebar-title"
        }, "Map Structure"));
        const treeWrap = htmlEl("div", {
            class: "spinemap-sidebar-tree",
            id: `spinemap-tree-${Date.now()}`
        });
        treeWrap.setAttribute("data-dui-region", "spinemap:sidebar-tree");
        this.sidebarEl.append(
            this.buildSidebarResizeHandle(),
            hdr,
            this.buildSidebarToolbar(),
            treeWrap
        );
    }

    private buildSidebarToolbar(): HTMLElement
    {
        const tb = htmlEl("div", {
            class: "spinemap-sidebar-toolbar"
        });
        const addBtn = htmlEl("button", {
            class: "spinemap-sidebar-add " +
                "btn btn-sm btn-primary",
            type: "button"
        }, "+ Add Hub");
        addBtn.addEventListener("click", () =>
            this.addHubFromSidebar()
        );
        const childBtn = htmlEl("button", {
            class: "spinemap-sidebar-add " +
                "btn btn-sm btn-outline-primary",
            type: "button",
            title: "Select a node first, " +
                "then click to add a child"
        }, "+ Add Child");
        childBtn.addEventListener("click", () =>
            this.addChildFromSidebar()
        );
        tb.append(addBtn, childBtn);
        return tb;
    }

    private buildSidebarResizeHandle(): HTMLElement
    {
        const pos = this.opts.sidebarPosition ?? "right";
        const handle = htmlEl("div", {
            class: `spinemap-sidebar-resize ${
                pos === "left"
                    ? "spinemap-sidebar-resize-right"
                    : "spinemap-sidebar-resize-left"
            }`,
            role: "separator",
            "aria-orientation": "vertical",
            "aria-label": "Resize sidebar",
            "aria-valuenow": String(this.opts.sidebarWidth),
            "aria-valuemin": "180",
            "aria-valuemax": "600",
            tabindex: "0"
        });

        this.bindResizePointerEvents(handle, pos);
        this.bindResizeKeyEvents(handle);
        return handle;
    }

    private bindResizePointerEvents(
        handle: HTMLElement, pos: string
    ): void
    {
        handle.addEventListener(
            "pointerdown",
            (e) => this.onResizeDown(handle, e)
        );
        handle.addEventListener(
            "pointermove",
            (e) => this.onResizeMove(e, pos, handle)
        );
        const stop = (): void =>
        {
            this.sidebarResizing = false;
        };
        handle.addEventListener("pointerup", stop);
        handle.addEventListener("pointercancel", stop);
    }

    private onResizeDown(
        handle: HTMLElement, e: PointerEvent
    ): void
    {
        e.preventDefault();
        e.stopPropagation();
        this.sidebarResizing = true;
        this.sidebarResizeStartX = e.clientX;
        this.sidebarResizeStartW = this.sidebarEl
            ? this.sidebarEl.offsetWidth
            : this.opts.sidebarWidth;
        handle.setPointerCapture(e.pointerId);
    }

    private onResizeMove(
        e: PointerEvent, pos: string, handle: HTMLElement
    ): void
    {
        logTrace("pointermove handler:", { x: e.clientX, y: e.clientY });
        if (!this.sidebarResizing || !this.sidebarEl)
        {
            return;
        }
        const dx = e.clientX - this.sidebarResizeStartX;
        const dir = pos === "left" ? 1 : -1;
        const newW = Math.max(180, Math.min(
            600, this.sidebarResizeStartW + dx * dir
        ));
        this.sidebarEl.style.width = `${newW}px`;
        handle.setAttribute("aria-valuenow", String(newW));
    }

    private bindResizeKeyEvents(handle: HTMLElement): void
    {
        handle.addEventListener("keydown", (e: KeyboardEvent) =>
        {
            // Chrome autofill sends a keydown with no key (#283).
            if (typeof e.key !== "string") { return; }
            logTrace("keydown handler:", { key: e.key.length > 1 ? e.key : "(char)", ctrl: e.ctrlKey });
            if (!this.sidebarEl) { return; }
            const step = 10;
            const cur = this.sidebarEl.offsetWidth;
            let newW = cur;
            if (e.key === "ArrowLeft")
            {
                newW = Math.max(180, cur - step);
                this.sidebarEl.style.width = `${newW}px`;
            }
            else if (e.key === "ArrowRight")
            {
                newW = Math.min(600, cur + step);
                this.sidebarEl.style.width = `${newW}px`;
            }
            handle.setAttribute(
                "aria-valuenow", String(newW)
            );
        });
    }

    private buildLegend(): void
    {
        this.legendEl = htmlEl("div", { class: "spinemap-legend" });
        const statuses: NodeStatus[] = [
            "available", "in-progress", "planned",
            "not-supported", "deprecated"
        ];
        for (const s of statuses)
        {
            const item = htmlEl("div", { class: "spinemap-legend-item" });
            const dot = htmlEl("span", {
                class: "spinemap-legend-dot",
                style: `background:${
                    this.opts.statusColors?.[s] || STATUS_COLORS[s]
                }`
            });
            const lbl = htmlEl("span", {
                class: "spinemap-legend-label"
            }, STATUS_LABELS[s]);
            item.append(dot, lbl);
            this.legendEl.appendChild(item);
        }
        this.rootEl.appendChild(this.legendEl);
    }

    // ========================================================================
    // PRIVATE — SVG RENDERING
    // ========================================================================

    private renderAll(): void
    {
        this.clearSvgGroups();
        this.renderSpinePath();
        this.renderBranchPaths();
        this.renderNodes();
        if (this.opts.showConnections) { this.renderConnections(); }
    }

    private clearSvgGroups(): void
    {
        this.spineG.innerHTML = "";
        this.branchG.innerHTML = "";
        this.nodeG.innerHTML = "";
        this.connG.innerHTML = "";
        this.svgNodes.clear();
        this.svgConns.clear();
    }

    private renderSpinePath(): void
    {
        if (this.hubs.length < 2) { return; }
        const pts = this.hubs.map(h => this.positions.get(h.id)!);
        const d = this.buildSpinePathD(pts);
        const path = svgPath(d, {
            class: "spinemap-spine-path",
            fill: "none",
            stroke: resolveThemeColor("--theme-border-color", "#cbd5e1"),
            "stroke-width": "3"
        });
        this.spineG.appendChild(path);
    }

    private buildSpinePathD(pts: NodePos[]): string
    {
        if (pts.length === 0) { return ""; }
        let d = `M ${pts[0].x},${pts[0].y}`;
        for (let i = 1; i < pts.length; i++)
        {
            d += ` L ${pts[i].x},${pts[i].y}`;
        }
        return d;
    }

    private renderBranchPaths(): void
    {
        for (const hub of this.hubs)
        {
            const hp = this.positions.get(hub.id);
            if (!hp) { continue; }
            this.renderBranchPathsForNode(hub.branches, hp);
        }
    }

    private renderBranchPathsForNode(
        branches: SpineBranch[],
        parentPos: NodePos
    ): void
    {
        for (const b of branches)
        {
            const bp = this.positions.get(b.id);
            if (!bp) { continue; }
            const d = this.orthogonalPath(
                parentPos.x, parentPos.y, bp.x, bp.y
            );
            const path = svgPath(d, {
                class: "spinemap-branch-path",
                fill: "none",
                stroke: resolveThemeColor("--theme-border-subtle", "#e2e8f0"),
                "stroke-width": "1.5",
                "marker-end": "url(#sm-arrow)"
            });
            this.branchG.appendChild(path);
            if (b.children && b.children.length > 0)
            {
                this.renderBranchPathsForNode(b.children, bp);
            }
        }
    }

    private orthogonalPath(
        x1: number, y1: number,
        x2: number, y2: number
    ): string
    {
        const mx = (x1 + x2) / 2;
        return `M ${x1},${y1} L ${mx},${y1} L ${mx},${y2} L ${x2},${y2}`;
    }

    private renderNodes(): void
    {
        for (const hub of this.hubs)
        {
            this.renderHubNode(hub);
            this.renderBranchNodes(hub.branches);
        }
    }

    private renderHubNode(hub: SpineHub): void
    {
        const p = this.positions.get(hub.id);
        if (!p) { return; }
        const r = SIZE_HUB_RADIUS[this.opts.size];
        const fs = SIZE_FONT[this.opts.size];
        const color = resolveStatusColor(
            hub, this.opts.statusColors
        );
        const g = this.createNodeGroup(
            "spinemap-hub", hub.id, hub.label,
            hub.status, p
        );
        this.appendHubCircles(g, r, color);
        const maxChars = Math.floor(
            (r * 2 - 8) / (fs * 0.6)
        );
        this.appendSvgLabel(
            g, "spinemap-hub-label",
            hub.label, maxChars, fs, { anchor: "middle" }
        );
        this.registerNode(g, hub.id);
    }

    private appendHubCircles(
        g: SVGGElement, r: number, color: string
    ): void
    {
        g.appendChild(svgCreate("circle", {
            class: "spinemap-hub-ring",
            r: String(r),
            fill: resolveThemeColor("--theme-surface-bg", "#f8fafc"),
            stroke: resolveThemeColor("--theme-border-color", "#cbd5e1"),
            "stroke-width": "2"
        }));
        g.appendChild(svgCreate("circle", {
            class: "spinemap-hub-ring-inner",
            r: String(r - 5), fill: "none",
            stroke: color, "stroke-width": "2.5"
        }));
    }

    private renderBranchNodes(branches: SpineBranch[]): void
    {
        for (const b of branches)
        {
            this.renderLeafNode(b);
            if (b.children && b.children.length > 0)
            {
                this.renderBranchNodes(b.children);
            }
        }
    }

    private renderLeafNode(branch: SpineBranch): void
    {
        const p = this.positions.get(branch.id);
        if (!p) { return; }
        const w = SIZE_LEAF_WIDTH[this.opts.size];
        const h = SIZE_LEAF_HEIGHT[this.opts.size];
        const fs = SIZE_FONT[this.opts.size];
        const color = resolveStatusColor(
            branch, this.opts.statusColors
        );
        const g = this.createNodeGroup(
            "spinemap-leaf", branch.id,
            branch.label, branch.status, p
        );
        this.appendLeafShape(g, w, h, color);
        const maxChars = Math.floor(
            (w - 28) / (fs * 0.6)
        );
        this.appendSvgLabel(
            g, "spinemap-leaf-label",
            branch.label, maxChars, fs,
            { x: String(-w / 2 + 20) }
        );
        this.registerNode(g, branch.id);
    }

    private appendLeafShape(
        g: SVGGElement,
        w: number, h: number, color: string
    ): void
    {
        g.appendChild(svgCreate("rect", {
            class: "spinemap-leaf-rect",
            x: String(-w / 2), y: String(-h / 2),
            width: String(w), height: String(h),
            rx: "4",
            fill: resolveThemeColor("--theme-surface-bg", "#f8fafc"),
            stroke: resolveThemeColor("--theme-border-color", "#cbd5e1"),
            "stroke-width": "1"
        }));
        g.appendChild(svgCreate("circle", {
            class: "spinemap-leaf-status",
            cx: String(-w / 2 + 10), cy: "0",
            r: String(
                SIZE_FONT[this.opts.size] * 0.3
            ),
            fill: color
        }));
    }

    private createNodeGroup(
        cls: string, id: string, label: string,
        status: string | undefined, p: NodePos
    ): SVGGElement
    {
        return svgCreate("g", {
            class: cls, "data-id": id,
            tabindex: "0", role: "button",
            "aria-label": `${label}, ${status || "available"}`,
            transform: `translate(${p.x},${p.y})`
        }) as SVGGElement;
    }

    private appendSvgLabel(
        g: SVGGElement, cls: string,
        label: string, maxChars: number,
        fs: number,
        extra?: { anchor?: string; x?: string }
    ): void
    {
        const attrs: Record<string, string> = {
            class: cls,
            "dominant-baseline": "central",
            "font-size": `${fs}px`,
            fill: resolveThemeColor("--theme-text-primary", "#0f172a")
        };
        if (extra?.anchor)
        {
            attrs["text-anchor"] = extra.anchor;
        }
        if (extra?.x) { attrs["x"] = extra.x; }
        const txt = svgCreate("text", attrs);
        txt.textContent = truncLabel(label, maxChars);
        g.appendChild(txt);
    }

    private registerNode(
        g: SVGGElement, nodeId: string
    ): void
    {
        this.attachNodeEvents(g, nodeId);
        this.nodeG.appendChild(g);
        this.svgNodes.set(nodeId, g);
    }

    private renderConnections(): void
    {
        this.connG.innerHTML = "";
        this.svgConns.clear();
        for (const c of this.connections)
        {
            this.renderOneConnection(c);
        }
    }

    private renderOneConnection(
        conn: SpineConnection
    ): void
    {
        const pa = this.positions.get(conn.from);
        const pb = this.positions.get(conn.to);
        if (!pa || !pb) { return; }
        const d = this.curvedConnPath(
            pa.x, pa.y, pb.x, pb.y
        );
        const attrs = this.connAttrs(conn, d);
        const path = svgPath("", attrs);
        setAttr(path, "d", d);
        this.addConnClickHandler(path, conn);
        this.connG.appendChild(path);
        this.svgConns.set(
            `${conn.from}-${conn.to}`, path
        );
        if (conn.label)
        {
            this.renderConnLabel(conn, pa, pb);
        }
    }

    private connAttrs(
        conn: SpineConnection, d: string
    ): Record<string, string>
    {
        const color = CONN_COLORS[conn.type]
            || resolveThemeColor("--theme-text-muted", "#64748b");
        const dash = CONN_DASH[conn.type] || "none";
        const a: Record<string, string> = {
            class: "spinemap-conn " +
                `spinemap-conn-${conn.type}`,
            "data-from": conn.from,
            "data-to": conn.to,
            d, fill: "none",
            stroke: color, "stroke-width": "2"
        };
        if (dash !== "none")
        {
            a["stroke-dasharray"] = dash;
        }
        if (conn.type !== "works-with")
        {
            a["marker-end"] =
                `url(#sm-arrow-${conn.type})`;
        }
        return a;
    }

    private curvedConnPath(
        x1: number, y1: number,
        x2: number, y2: number
    ): string
    {
        const mx = (x1 + x2) / 2;
        const my = (y1 + y2) / 2;
        const dy = Math.abs(y2 - y1);
        const offset = Math.max(CONN_CURVE_OFFSET, dy * 0.3);
        return `M ${x1},${y1} Q ${mx},${my - offset} ${x2},${y2}`;
    }

    private renderConnLabel(
        conn: SpineConnection,
        pa: NodePos,
        pb: NodePos
    ): void
    {
        const mx = (pa.x + pb.x) / 2;
        const my = (pa.y + pb.y) / 2 - 12;
        const bg = svgCreate("rect", {
            x: String(mx - 30), y: String(my - 8),
            width: "60", height: "16", rx: "3",
            fill: resolveThemeColor("--theme-surface-bg", "#f8fafc"),
            stroke: resolveThemeColor("--theme-border-subtle", "#e2e8f0"),
            "stroke-width": "0.5"
        });
        const txt = svgCreate("text", {
            x: String(mx), y: String(my + 3),
            "text-anchor": "middle",
            "font-size": "10",
            fill: resolveThemeColor("--theme-text-muted", "#64748b")
        });
        txt.textContent = conn.label || "";
        this.connG.append(bg, txt);
    }

    private addConnClickHandler(
        path: SVGElement,
        conn: SpineConnection
    ): void
    {
        path.style.cursor = "pointer";
        path.addEventListener("click", (e) =>
        {
            e.stopPropagation();
            if (this.opts.editable)
            {
                this.confirmRemove(
                    `Remove "${conn.type}" connection?`
                ).then((ok) =>
                {
                    if (ok) { this.removeConnection(conn.from, conn.to); }
                });
            }
        });
    }

    // ========================================================================
    // PRIVATE — LAYOUT COMPUTATION
    // ========================================================================

    private computeLayout(): void
    {
        this.nodeMap = buildNodeMap(this.hubs);
        const cw = this.canvasWrapEl?.clientWidth || 800;
        const ch = this.canvasWrapEl?.clientHeight || 600;
        const lo: LayoutOpts = {
            hubSpacing: this.opts.hubSpacing,
            branchSpacing: this.opts.branchSpacing,
            branchLength: this.opts.branchLength,
            canvasWidth: Math.max(cw, 600),
            canvasHeight: Math.max(ch, 400),
            windingHubsPerRow: this.opts.windingHubsPerRow
                ?? DEFAULT_WINDING_HUBS_PER_ROW
        };

        this.positions = this.dispatchLayout(lo);
        this.applyManualOffsets();
        this.runCollisionPass();
    }

    private dispatchLayout(lo: LayoutOpts): Map<string, NodePos>
    {
        switch (this.opts.layout)
        {
            case "horizontal": return layoutHorizontal(this.hubs, lo);
            case "radial": return layoutRadial(this.hubs, lo);
            case "winding": return layoutWinding(this.hubs, lo);
            default: return layoutVertical(this.hubs, lo);
        }
    }

    private applyManualOffsets(): void
    {
        for (const [id, off] of this.manualOffsets)
        {
            const p = this.positions.get(id);
            if (p) { p.x += off.x; p.y += off.y; }
        }
    }

    private runCollisionPass(): void
    {
        resolveCollisions(
            this.positions,
            this.nodeMap,
            SIZE_LEAF_WIDTH[this.opts.size],
            SIZE_LEAF_HEIGHT[this.opts.size],
            SIZE_HUB_RADIUS[this.opts.size]
        );
    }

    // ========================================================================
    // PRIVATE — ZOOM / PAN HANDLERS
    // ========================================================================

    private applyTransform(): void
    {
        const { tx, ty, scale } = this.zoom;
        setAttr(this.transformG,
            "transform", `translate(${tx},${ty}) scale(${scale})`);

        // AN OPEN POPOVER USED TO STAY WHERE IT WAS. `positionPopover`
        // places it `position: fixed` against the node's viewport
        // rect, and panning or zooming moves the node without moving
        // the popover, so it ended up pointing at empty canvas.
        //
        // `popoverNodeId` is the state that was missing its reader:
        // written by `showPopover`, cleared by `hidePopover` and read
        // nowhere, which the compiler had been reporting since it was
        // declared (UNUSED-1).
        if (this.popoverNodeId)
        {
            this.positionPopover(this.popoverNodeId);
        }
    }

    /**
     * The wheel pans, and `Shift` + wheel pans sideways. A trackpad's
     * two-finger scroll pans both ways. `Ctrl` or `Cmd` + wheel zooms
     * around the pointer, and so does a trackpad pinch in Chrome, Edge
     * and Firefox (TOUCH_EXPERIENCE.md sections 5 and 6.2).
     */
    private onWheel(e: WheelEvent): void
    {
        logTrace("wheel handler:", { dx: e.deltaX, dy: e.deltaY, ctrl: e.ctrlKey });
        e.preventDefault();

        const unit = (e.deltaMode === WheelEvent.DOM_DELTA_LINE) ? WHEEL_LINE_PX
            : (e.deltaMode === WheelEvent.DOM_DELTA_PAGE) ? this.svgEl.getBoundingClientRect().height : 1;

        if (e.ctrlKey || e.metaKey)
        {
            // Safari's own pinch is zooming already.
            if (this.safariPinchScale !== null) { return; }
            const notches = Math.max(-1, Math.min(1, (e.deltaY * unit) / WHEEL_NOTCH_PX));
            this.zoomAtClient(Math.pow(1 + ZOOM_STEP, -notches), e.clientX, e.clientY);
            return;
        }

        // Most browsers swap the axes for `Shift` + wheel. Some do not.
        const swap = e.shiftKey && e.deltaX === 0;
        this.zoom.tx -= (swap ? e.deltaY : e.deltaX) * unit;
        this.zoom.ty -= (swap ? 0 : e.deltaY) * unit;
        this.applyTransform();
    }

    /**
     * A trackpad pinch starts in Safari on macOS (TOUCH_EXPERIENCE.md
     * section 9, item 14). Safari on iOS sends the same events for two
     * fingers, so a pinch during a press is not taken as a zoom.
     */
    private onSafariPinchStart(e: SafariGestureEvent): void
    {
        // A finger is down, so the recognizer has the pinch.
        if (this.touchesDown.size > 0 || this.dragMode !== "none") { return; }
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

    /** Zooms by a factor around a point in client coordinates, within the zoom limits. */
    private zoomAtClient(factor: number, clientX: number, clientY: number): void
    {
        const rect = this.svgEl.getBoundingClientRect();
        const mx = clientX - rect.left;
        const my = clientY - rect.top;

        const oldScale = this.zoom.scale;
        const newScale = Math.max(this.opts.minZoom,
            Math.min(this.opts.maxZoom, oldScale * factor));

        this.zoom.tx = mx - (mx - this.zoom.tx) * (newScale / oldScale);
        this.zoom.ty = my - (my - this.zoom.ty) * (newScale / oldScale);
        this.zoom.scale = newScale;
        this.applyTransform();
        safeCallback(this.opts.onZoomChange, newScale);
    }

    /** Every press on the canvas, before any gesture. It keeps the touch pointers that are down. */
    private onPointerDown(e: PointerEvent): void
    {
        if (e.pointerType !== "touch") { return; }
        // The primary touch is the only finger down. A finger that lifted outside the canvas sent no lift here.
        if (e.isPrimary) { this.touchesDown.clear(); }
        this.touchesDown.add(e.pointerId);
    }

    private onPointerLift(e: PointerEvent): void
    {
        this.touchesDown.delete(e.pointerId);
    }

    /**
     * Reads the canvas through GestureRecognizer: one pointer pans, moves a
     * node or draws a connection, and two fingers zoom and pan at once
     * (TOUCH_EXPERIENCE.md section 6.2). The recognizer captures each drag,
     * so a drag that leaves the canvas keeps going.
     */
    private attachGestures(svg: SVGSVGElement): void
    {
        this.gestures = window.createGestureRecognizer!(svg, {
            accept: (e) => e.button === 0,
            onPress: (g) => { this.pressTarget = g.event.target as Element; },
            onTap: () => this.onGestureTap(),
            onDragStart: (g) => this.onGestureDragStart(g),
            onDragMove: (g) => this.onGestureDragMove(g),
            onDragEnd: (g) => this.onGestureDragEnd(g),
            onDragCancel: () => this.onGestureDragCancel(),
            onTwoFingerStart: (g) => this.onPinchStart(g),
            onTwoFingerMove: (g) => this.onPinchMove(g),
            onTwoFingerEnd: () => { this.pinchStart = null; },
            onTwoFingerCancel: () => this.onPinchCancel(),
        });
    }

    /** A tap on the background clears the selection. A tap on a node reaches the node's click. */
    private onGestureTap(): void
    {
        const t = this.pressTarget;

        if (t === this.svgEl || t === this.transformG)
        {
            this.clearSelection();
            this.hidePopover();
        }
    }

    /**
     * A drag on a node of an editable map moves it, and with `Shift` draws a
     * connection from it. Any other drag pans.
     */
    private onGestureDragStart(g: DragGesture): void
    {
        const node = this.pressTarget?.closest("[data-id]") ?? null;
        const id = node?.getAttribute("data-id") ?? null;

        if (id && this.opts.editable && g.event.shiftKey)
        {
            this.dragMode = "connect";
            this.startConnection(id);
        }
        else if (id && this.opts.editable)
        {
            this.dragMode = "node";
            this.startDrag(id);
        }
        else
        {
            this.dragMode = "pan";
            this.startPan();
        }
    }

    private onGestureDragMove(g: DragGesture): void
    {
        logTrace("drag move:", { x: g.x, y: g.y });
        if (this.dragMode === "pan") { this.doPan(g); }
        else if (this.dragMode === "node") { this.doDrag(g); }
        else if (this.dragMode === "connect") { this.doConnection(g); }
    }

    private onGestureDragEnd(g: DragGesture): void
    {
        const mode = this.dragMode;

        this.dragMode = "none";
        if (mode === "pan") { this.endPan(); }
        else if (mode === "node") { this.endDrag(g); }
        else if (mode === "connect") { this.endConnection(document.elementFromPoint(g.x, g.y)); }
    }

    /** A cancel puts back what the drag changed (TOUCH_EXPERIENCE.md section 9, item 5). */
    private onGestureDragCancel(): void
    {
        const mode = this.dragMode;

        this.dragMode = "none";
        if (mode === "pan")
        {
            this.zoom.tx = this.panStartTx;
            this.zoom.ty = this.panStartTy;
            this.applyTransform();
            this.endPan();
        }
        else if (mode === "node") { this.restoreDraggedNode(); }
        else if (mode === "connect") { this.endConnection(null); }
        logDebug("Drag cancelled; put back");
    }

    private startPan(): void
    {
        this.panStartTx = this.zoom.tx;
        this.panStartTy = this.zoom.ty;
        this.svgEl.style.cursor = "grabbing";
    }

    private doPan(g: DragGesture): void
    {
        this.zoom.tx = this.panStartTx + (g.x - g.startX);
        this.zoom.ty = this.panStartTy + (g.y - g.startY);
        this.applyTransform();
    }

    private endPan(): void
    {
        this.svgEl.style.cursor = "";
    }

    // ========================================================================
    // PRIVATE — TWO FINGERS
    // ========================================================================

    /**
     * Two fingers pan and zoom at once (TOUCH_EXPERIENCE.md section 6.2). The
     * canvas point under their midpoint at the start stays under the midpoint,
     * and the distance between them scales the zoom. A drag that the second
     * finger ended has put its node or its pan back already.
     */
    private onPinchStart(g: TwoFingerGesture): void
    {
        const rect = this.svgEl.getBoundingClientRect();

        this.pinchStart = { ...this.zoom };
        this.pinchAnchor = {
            x: (g.startCenterX - rect.left - this.zoom.tx) / this.zoom.scale,
            y: (g.startCenterY - rect.top - this.zoom.ty) / this.zoom.scale,
        };
    }

    /** Measures from the start on every move, not from the last move, so the pinch does not drift. */
    private onPinchMove(g: TwoFingerGesture): void
    {
        logTrace("pinch move:", { scale: g.scale, x: g.centerX, y: g.centerY });
        const start = this.pinchStart;

        if (!start) { return; }
        const scale = Math.max(this.opts.minZoom, Math.min(this.opts.maxZoom, start.scale * g.scale));
        const rect = this.svgEl.getBoundingClientRect();

        this.zoom.scale = scale;
        this.zoom.tx = g.centerX - rect.left - this.pinchAnchor.x * scale;
        this.zoom.ty = g.centerY - rect.top - this.pinchAnchor.y * scale;
        this.applyTransform();
        safeCallback(this.opts.onZoomChange, scale);
    }

    private onPinchCancel(): void
    {
        const start = this.pinchStart;

        if (!start) { return; }
        logDebug("Pinch cancelled; view put back");
        this.pinchStart = null;
        this.zoom = { ...start };
        this.applyTransform();
        safeCallback(this.opts.onZoomChange, start.scale);
    }

    // ========================================================================
    // PRIVATE — VISUAL EDITING (DRAG)
    // ========================================================================

    private startDrag(nodeId: string): void
    {
        this.dragNodeId = nodeId;
        this.selectNode(nodeId);
    }

    private doDrag(d: DragGesture): void
    {
        if (!this.dragNodeId) { return; }
        const dx = (d.x - d.startX) / this.zoom.scale;
        const dy = (d.y - d.startY) / this.zoom.scale;
        const g = this.svgNodes.get(this.dragNodeId);
        const p = this.positions.get(this.dragNodeId);
        if (!g || !p) { return; }

        setAttr(g, "transform",
            `translate(${p.x + dx},${p.y + dy})`);
    }

    /** A drag moved past the recognizer's tolerance, so it moves the node. Below it, the node's click ran. */
    private endDrag(d: DragGesture): void
    {
        if (!this.dragNodeId) { return; }
        this.applyDragOffset((d.x - d.startX) / this.zoom.scale, (d.y - d.startY) / this.zoom.scale);
        this.dragNodeId = null;
    }

    /** Draws the dragged node back where its layout puts it. Only the end of a drag commits a move. */
    private restoreDraggedNode(): void
    {
        const id = this.dragNodeId;

        this.dragNodeId = null;
        if (!id) { return; }
        const g = this.svgNodes.get(id);
        const p = this.positions.get(id);
        if (g && p) { setAttr(g, "transform", `translate(${p.x},${p.y})`); }
    }

    private applyDragOffset(dx: number, dy: number): void
    {
        const id = this.dragNodeId!;
        const existing = this.manualOffsets.get(id) || { x: 0, y: 0 };
        this.manualOffsets.set(id,
            { x: existing.x + dx, y: existing.y + dy });
        this.computeLayout();
        this.renderAll();
    }

    // ========================================================================
    // PRIVATE — VISUAL EDITING (CONNECTIONS)
    // ========================================================================

    private startConnection(nodeId: string): void
    {
        this.connectFromId = nodeId;
        const p = this.positions.get(nodeId);
        if (!p) { return; }
        this.tempConnLine = svgPath(
            `M ${p.x},${p.y} L ${p.x},${p.y}`,
            { stroke: resolveThemeColor("--theme-text-muted", "#64748b"),
              "stroke-width": "2",
              "stroke-dasharray": "4,4", fill: "none" }
        );
        this.connG.appendChild(this.tempConnLine);
    }

    private doConnection(g: DragGesture): void
    {
        if (!this.tempConnLine || !this.connectFromId) { return; }
        const rect = this.svgEl.getBoundingClientRect();
        const sx = (g.x - rect.left - this.zoom.tx) / this.zoom.scale;
        const sy = (g.y - rect.top - this.zoom.ty) / this.zoom.scale;
        const fp = this.positions.get(this.connectFromId)!;
        setAttr(this.tempConnLine, "d",
            `M ${fp.x},${fp.y} L ${sx},${sy}`);
    }

    /** Ends a connection on the node at `at`. With no node there, or on a cancel, it draws none. */
    private endConnection(at: Element | null): void
    {
        if (this.tempConnLine)
        {
            this.tempConnLine.remove();
            this.tempConnLine = null;
        }

        const target = at?.closest("[data-id]");
        if (target && this.connectFromId)
        {
            const toId = target.getAttribute("data-id")!;
            if (toId !== this.connectFromId)
            {
                this.promptConnectionType(this.connectFromId, toId);
            }
        }
        this.connectFromId = null;
    }

    private promptConnectionType(fromId: string, toId: string): void
    {
        const types: ConnectionType[] =
            ["depends-on", "works-with", "blocks", "enhances"];
        const choice = prompt(
            "Connection type:\n1) depends-on\n2) works-with\n"
            + "3) blocks\n4) enhances\nEnter number (1-4):"
        );
        const idx = parseInt(choice || "", 10) - 1;
        if (idx >= 0 && idx < types.length)
        {
            this.addConnection({ from: fromId, to: toId, type: types[idx] });
        }
    }

    // ========================================================================
    // PRIVATE — NODE EVENTS
    // ========================================================================

    private attachNodeEvents(g: SVGGElement, nodeId: string): void
    {
        g.addEventListener("click", (e) =>
        {
            e.stopPropagation();
            if (this.dragMode === "none")
            {
                this.handleNodeClick(nodeId);
            }
        });
        g.addEventListener("dblclick", (e) =>
        {
            e.stopPropagation();
            this.handleNodeDblClick(nodeId);
        });
        // A tap is not a hover. After a tap the browser sends a mouse enter and no leave (#316).
        g.addEventListener("pointerenter", (e) =>
        {
            if (e.pointerType === "touch") { return; }
            const node = this.findNodeData(nodeId);
            safeCallback(this.opts.onNodeHover, node);
        });
        g.addEventListener("pointerleave", (e) =>
        {
            if (e.pointerType === "touch") { return; }
            safeCallback(this.opts.onNodeHover, null);
        });
    }

    private handleNodeClick(nodeId: string): void
    {
        this.selectNode(nodeId);
        this.showPopover(nodeId);
        const node = this.findNodeData(nodeId);
        safeCallback(this.opts.onNodeClick, node);
        this.emitChannel("nodeClick", () => JSON.parse(JSON.stringify(node ?? null)));
    }

    private handleNodeDblClick(nodeId: string): void
    {
        if (this.opts.editable)
        {
            this.showPopover(nodeId, true);
        }
        const node = this.findNodeData(nodeId);
        safeCallback(this.opts.onNodeDoubleClick, node);
        this.emitChannel("nodeDoubleClick", () => JSON.parse(JSON.stringify(node ?? null)));
    }

    // ========================================================================
    // PRIVATE — POPOVER
    // ========================================================================

    private clearPopoverContent(): void
    {
        // Every adapter is torn down even when one throws, because a
        // half-released popover leaks widgets. The failures are reported
        // after the last one rather than swallowed per adapter.
        const failures: unknown[] = [];
        for (const adapter of this.activeFieldAdapters)
        {
            try { adapter.destroy(); }
            catch (e) { failures.push(e); }
        }
        this.activeFieldAdapters = [];
        this.popoverEl.replaceChildren();

        if (failures.length > 0)
        {
            const err = new Error(
                `${failures.length} SpineMap field adapter(s) failed to `
                + "destroy. The popover is cleared, but a widget may have "
                + "leaked. The first failure is attached as cause.");
            (err as Error & { cause?: unknown }).cause = failures[0];
            throw err;
        }
    }

    private showPopover(nodeId: string, editMode = false): void
    {
        this.hidePopover();
        this.popoverNodeId = nodeId;
        const node = this.findNodeData(nodeId);
        if (!node) { return; }

        this.clearPopoverContent();
        this.popoverEl.style.display = "";

        if (editMode && this.opts.editable)
        {
            this.buildPopoverEdit(node, nodeId);
        }
        else
        {
            this.buildPopoverView(node, nodeId);
        }
        this.positionPopover(nodeId);
    }

    private hidePopover(): void
    {
        this.popoverEl.style.display = "none";
        this.clearPopoverContent();
        this.popoverNodeId = null;
    }

    private buildPopoverView(
        node: SpineHub | SpineBranch,
        nodeId: string
    ): void
    {
        const hdr = this.buildPopoverHeader(
            node.label
        );
        const body = htmlEl("div", {
            class: "spinemap-popover-body"
        });
        this.renderViewFields(body, node, nodeId);
        this.popoverEl.append(hdr, body);
        if (this.opts.editable)
        {
            this.appendPopoverActions(nodeId);
        }
    }

    private renderViewFields(
        body: HTMLElement,
        node: SpineHub | SpineBranch,
        nodeId: string
    ): void
    {
        for (const cfg of this.resolvedPopoverFields)
        {
            if (cfg.showInView === false) { continue; }
            if (cfg.type === "connections")
            {
                this.appendPopoverDeps(body, nodeId);
                continue;
            }
            this.renderOneViewField(body, node, cfg);
        }
    }

    private renderOneViewField(
        body: HTMLElement,
        node: SpineHub | SpineBranch,
        cfg: SpinePopoverFieldConfig
    ): void
    {
        const stored = readFieldValue(node, cfg);
        if (!stored && cfg.key !== "status") { return; }
        const deser = cfg.deserialize
            ? cfg.deserialize(stored)
            : defaultDeserialize(cfg.type, stored);
        const adapter = createFieldAdapter(
            cfg, this.opts.statusColors
        );
        const viewEl = cfg.renderView
            ? cfg.renderView(deser, node)
            : adapter.renderView(deser);
        this.appendPopoverField(
            body, cfg.label, viewEl
        );
    }

    private buildPopoverHeader(title: string): HTMLElement
    {
        const hdr = htmlEl("div", {
            class: "spinemap-popover-header"
        });
        hdr.appendChild(htmlEl("span", {
            class: "spinemap-popover-title"
        }, title));
        const closeBtn = htmlEl("button", {
            class: "spinemap-popover-close",
            type: "button",
            "aria-label": "Close"
        }, "\u00D7");
        closeBtn.addEventListener("click",
            () => this.hidePopover());
        hdr.appendChild(closeBtn);
        return hdr;
    }

    private appendPopoverField(
        body: HTMLElement,
        label: string,
        value: string | HTMLElement
    ): void
    {
        const row = htmlEl("div", {
            class: "spinemap-popover-field"
        });
        row.appendChild(htmlEl("span", {
            class: "spinemap-popover-label"
        }, label + ":"));
        if (typeof value === "string")
        {
            row.appendChild(htmlEl("span", {
                class: "spinemap-popover-value"
            }, value));
        }
        else
        {
            row.appendChild(value);
        }
        body.appendChild(row);
    }

    private appendPopoverDeps(
        body: HTMLElement,
        nodeId: string
    ): void
    {
        const deps = this.connections.filter(
            c => c.from === nodeId || c.to === nodeId
        );
        if (deps.length === 0) { return; }
        const wrap = htmlEl("div", {
            class: "spinemap-popover-deps"
        });
        wrap.appendChild(htmlEl("span", {
            class: "spinemap-popover-label"
        }, "Connections:"));
        for (const d of deps)
        {
            const otherId =
                d.from === nodeId ? d.to : d.from;
            const other = this.findNodeData(otherId);
            const txt =
                `${d.type}: ${other?.label || otherId}`;
            wrap.appendChild(htmlEl("div", {
                class: "spinemap-popover-dep"
            }, txt));
        }
        body.appendChild(wrap);
    }

    private appendPopoverActions(nodeId: string): void
    {
        const acts = htmlEl("div", {
            class: "spinemap-popover-actions"
        });
        acts.append(
            this.popoverBtn("Edit", () =>
                this.showPopover(nodeId, true)),
            this.popoverBtn("Add Child", () =>
                this.addChildFromPopover(nodeId)),
            this.popoverRemoveBtn(nodeId)
        );
        this.popoverEl.appendChild(acts);
    }

    private popoverBtn(
        label: string, handler: () => void
    ): HTMLElement
    {
        const btn = htmlEl("button", {
            class: "spinemap-popover-btn",
            type: "button"
        }, label);
        btn.addEventListener("click", handler);
        return btn;
    }

    private popoverRemoveBtn(
        nodeId: string
    ): HTMLElement
    {
        const btn = htmlEl("button", {
            class: "spinemap-popover-btn " +
                "spinemap-popover-btn-danger",
            type: "button"
        }, "Remove");
        btn.addEventListener("click", () =>
        {
            this.confirmRemove(
                "Remove this node and all children?"
            ).then((ok) =>
            {
                if (ok)
                {
                    this.removeNode(nodeId);
                    this.hidePopover();
                }
            });
        });
        return btn;
    }

    private buildPopoverEdit(
        node: SpineHub | SpineBranch,
        nodeId: string
    ): void
    {
        const hdr = this.buildPopoverHeader(
            "Edit: " + node.label
        );
        const form = htmlEl("div", {
            class: "spinemap-popover-form"
        });
        const adapterMap =
            new Map<string, SpineFieldAdapter>();
        const deferred = this.collectEditFields(
            node, form, adapterMap
        );
        const body = htmlEl("div", {
            class: "spinemap-popover-body"
        });
        body.appendChild(form);
        const foot = this.buildEditFooter(
            nodeId, adapterMap
        );
        this.popoverEl.append(hdr, body, foot);
        this.mountDeferredAdapters(deferred);
    }

    private collectEditFields(
        node: SpineHub | SpineBranch,
        form: HTMLElement,
        adapterMap: Map<string, SpineFieldAdapter>
    ): DeferredMount[]
    {
        const deferred: DeferredMount[] = [];
        const labelAdapter = new NativeInputAdapter("text");
        const labelSlot = createFieldSlot(form, {
            key: "label", label: "Label", type: "text"
        });
        deferred.push({
            adapter: labelAdapter,
            slot: labelSlot,
            value: node.label
        });
        adapterMap.set("label", labelAdapter);
        this.activeFieldAdapters.push(labelAdapter);

        for (const cfg of this.resolvedPopoverFields)
        {
            if (cfg.showInEdit === false) { continue; }
            if (cfg.type === "connections") { continue; }
            this.pushFieldDeferred(
                node, cfg, form, deferred, adapterMap
            );
        }
        return deferred;
    }

    private pushFieldDeferred(
        node: SpineHub | SpineBranch,
        cfg: SpinePopoverFieldConfig,
        form: HTMLElement,
        deferred: DeferredMount[],
        adapterMap: Map<string, SpineFieldAdapter>
    ): void
    {
        const adapter = createFieldAdapter(
            cfg, this.opts.statusColors
        );
        const stored = readFieldValue(node, cfg);
        const deser = cfg.deserialize
            ? cfg.deserialize(stored)
            : defaultDeserialize(cfg.type, stored);
        const slot = createFieldSlot(form, cfg);
        deferred.push({ adapter, slot, value: deser });
        adapterMap.set(cfg.key, adapter);
        this.activeFieldAdapters.push(adapter);
    }

    private mountDeferredAdapters(
        deferred: DeferredMount[]
    ): void
    {
        for (const d of deferred)
        {
            d.adapter.mount(d.slot, d.value);
        }
    }

    private buildEditFooter(
        nodeId: string,
        adapterMap: Map<string, SpineFieldAdapter>
    ): HTMLElement
    {
        const foot = htmlEl("div", {
            class: "spinemap-popover-actions"
        });
        const saveBtn = htmlEl("button", {
            class: "spinemap-popover-btn " +
                "spinemap-popover-btn-primary",
            type: "button"
        }, "Save");
        saveBtn.addEventListener("click", () =>
        {
            this.savePopoverEdit(nodeId, adapterMap);
        });
        const cancelBtn = htmlEl("button", {
            class: "spinemap-popover-btn",
            type: "button"
        }, "Cancel");
        cancelBtn.addEventListener("click", () =>
            this.showPopover(nodeId, false));
        foot.append(saveBtn, cancelBtn);
        return foot;
    }

    private savePopoverEdit(
        nodeId: string,
        adapterMap: Map<string, SpineFieldAdapter>
    ): void
    {
        const changes: Record<string, unknown> = {};
        const labelAdapter = adapterMap.get("label");
        if (labelAdapter)
        {
            changes["label"] = labelAdapter.getValue();
        }

        for (const cfg of this.resolvedPopoverFields)
        {
            if (cfg.showInEdit === false) { continue; }
            if (cfg.type === "connections") { continue; }
            const adapter = adapterMap.get(cfg.key);
            if (!adapter) { continue; }
            writeFieldValue(changes, cfg, adapter);
        }

        this.updateNode(
            nodeId,
            changes as Partial<SpineHub | SpineBranch>
        );
        this.showPopover(nodeId, false);
    }

    private addChildFromPopover(parentId: string): void
    {
        const newId = this.genId();
        const child: SpineBranch = {
            id: newId,
            label: "New Item",
            status: "planned",
            children: []
        };
        this.addBranch(child, parentId);
        this.hidePopover();
        requestAnimationFrame(
            () => this.showPopover(newId, true)
        );
    }

    private positionPopover(nodeId: string): void
    {
        const g = this.svgNodes.get(nodeId);
        if (!g) { return; }
        const gRect = g.getBoundingClientRect();
        const popW = this.opts.popoverWidth
            || this.popoverEl.offsetWidth || 300;
        const ddH = this.popoverEl.offsetHeight || 320;
        const below = window.innerHeight - gRect.bottom;
        const above = below < ddH && gRect.top > below;
        this.popoverEl.style.position = "fixed";
        this.popoverEl.style.left =
            `${gRect.left + gRect.width / 2 - popW / 2}px`;
        this.setPopoverVertical(gRect, above);
        this.clampPopover();
    }

    private setPopoverVertical(
        gRect: DOMRect, above: boolean
    ): void
    {
        if (above)
        {
            this.popoverEl.style.top = "";
            this.popoverEl.style.bottom =
                `${window.innerHeight - gRect.top + 4}px`;
        }
        else
        {
            this.popoverEl.style.bottom = "";
            this.popoverEl.style.top =
                `${gRect.bottom + 4}px`;
        }
    }

    private clampPopover(): void
    {
        requestAnimationFrame(() =>
        {
            if (!this.popoverEl) { return; }
            const pr =
                this.popoverEl.getBoundingClientRect();
            if (pr.right > window.innerWidth)
            {
                this.popoverEl.style.left =
                    `${window.innerWidth - pr.width - 4}px`;
            }
            if (pr.left < 0)
            {
                this.popoverEl.style.left = "4px";
            }
            if (pr.bottom > window.innerHeight)
            {
                this.popoverEl.style.maxHeight =
                    `${window.innerHeight - pr.top - 4}px`;
            }
        });
    }

    // ========================================================================
    // PRIVATE — SIDEBAR (TreeGrid Bridge)
    // ========================================================================

    private syncSidebar(): void
    {
        if (!this.sidebarEl) { return; }
        const treeWrap = this.sidebarEl.querySelector(
            ".spinemap-sidebar-tree"
        ) as HTMLElement;
        if (!treeWrap) { return; }

        if (this.treeGridInstance)
        {
            this.updateTreeGridData();
            return;
        }

        const createFn = (
            window
        ).createTreeGrid;
        if (createFn)
        {
            this.initTreeGrid(treeWrap);
        }
        else
        {
            this.buildFallbackTree(treeWrap);
        }
    }

    private initTreeGrid(container: HTMLElement): void
    {
        const createFn = (
            window
        ).createTreeGrid as
            ((o: Record<string, unknown>) => Record<string, Function>)
            | undefined;

        if (!createFn)
        {
            this.buildFallbackTree(container);
            return;
        }
        const cfg = this.treeGridConfig(container.id);
        this.treeGridInstance = createFn(cfg);
    }

    private treeGridConfig(
        containerId: string
    ): Record<string, unknown>
    {
        return {
            containerId,
            label: "SpineMap structure",
            nodes: this.buildTreeGridNodes(),
            columns: this.treeGridColumns(),
            treeColumnLabel: "Name",
            treeColumnWidth: 160,
            selectionMode: "single",
            enableDragDrop: true,
            enableContextMenu: true,
            contextMenuItems:
                this.treeGridContextItems(),
            ...this.treeGridCallbacks()
        };
    }

    private treeGridCallbacks(): Record<string, Function>
    {
        const id = (n: Record<string, unknown>) =>
            n["id"] as string;
        return {
            onRowSelect: (n: Record<string, unknown>) =>
            {
                this.selectNode(id(n));
                this.panTo(id(n));
            },
            onEditCommit: (
                n: Record<string, unknown>,
                col: Record<string, unknown>,
                _old: unknown, val: unknown
            ) => this.handleTreeEdit(
                id(n), id(col), val as string
            ),
            onDrop: (
                src: Record<string, unknown>,
                tgt: Record<string, unknown>
            ) => this.reparentNode(id(src), id(tgt)),
            onContextMenuAction: (
                actionId: string,
                n: Record<string, unknown>
            ) => this.handleTreeContextAction(
                actionId, id(n)
            )
        };
    }

    private treeGridContextItems(): Record<string, unknown>[]
    {
        return [
            {
                id: "add-child", label: "Add Child",
                icon: "bi-plus-circle"
            },
            { id: "sep1", label: "", separator: true },
            { id: "remove", label: "Remove", icon: "bi-trash" }
        ];
    }

    private treeGridColumns(): Record<string, unknown>[]
    {
        return [
            {
                id: "status", label: "Status", width: 100,
                editable: true, editorType: "select",
                editorOptions: [
                    { value: "available", label: "Available" },
                    { value: "in-progress", label: "In Progress" },
                    { value: "planned", label: "Planned" },
                    { value: "not-supported", label: "Not Supported" },
                    { value: "deprecated", label: "Deprecated" }
                ]
            },
            {
                id: "timeframe", label: "Timeframe", width: 90,
                editable: true, editorType: "text"
            }
        ];
    }

    private buildTreeGridNodes(): Record<string, unknown>[]
    {
        return this.hubs.map(h => ({
            id: h.id,
            label: h.label,
            data: {
                status: h.status || "available",
                timeframe: h.timeframe || ""
            },
            children: this.branchesToTreeNodes(h.branches)
        }));
    }

    private branchesToTreeNodes(
        branches: SpineBranch[]
    ): Record<string, unknown>[]
    {
        return branches.map(b => ({
            id: b.id,
            label: b.label,
            data: {
                status: b.status || "available",
                timeframe: b.timeframe || ""
            },
            children: b.children
                ? this.branchesToTreeNodes(b.children)
                : []
        }));
    }

    private updateTreeGridData(): void
    {
        if (!this.treeGridInstance) { return; }
        if (this.treeGridInstance["destroy"])
        {
            this.treeGridInstance["destroy"]();
        }
        this.treeGridInstance = null;
        const treeWrap = this.sidebarEl?.querySelector(
            ".spinemap-sidebar-tree"
        ) as HTMLElement;
        if (treeWrap)
        {
            treeWrap.innerHTML = "";
            this.initTreeGrid(treeWrap);
        }
    }

    private handleTreeContextAction(
        actionId: string,
        nodeId: string
    ): void
    {
        if (actionId === "add-child")
        {
            this.addChildFromPopover(nodeId);
        }
        else if (actionId === "remove")
        {
            this.confirmRemove(
                "Remove this node and all children?"
            ).then((ok) =>
            {
                if (ok)
                {
                    this.removeNode(nodeId);
                    this.hidePopover();
                }
            });
        }
    }

    private handleTreeEdit(
        nodeId: string,
        colId: string,
        value: string
    ): void
    {
        const changes: Record<string, unknown> = {};
        changes[colId] = value;
        this.updateNode(nodeId, changes as Partial<SpineHub | SpineBranch>);
    }

    private buildFallbackTree(container: HTMLElement): void
    {
        container.innerHTML = "";
        const list = htmlEl("div", { class: "spinemap-fallback-tree" });
        for (const hub of this.hubs)
        {
            this.buildFallbackHubRow(list, hub);
        }
        container.appendChild(list);
    }

    private buildFallbackHubRow(
        list: HTMLElement,
        hub: SpineHub
    ): void
    {
        const row = htmlEl("div", {
            class: "spinemap-fallback-row spinemap-fallback-hub"
        });
        row.appendChild(htmlEl("span", {}, hub.label));
        row.addEventListener("click", () =>
        {
            this.selectNode(hub.id);
            this.panTo(hub.id);
        });
        list.appendChild(row);

        for (const b of hub.branches)
        {
            this.buildFallbackBranchRow(list, b, 1);
        }
    }

    private buildFallbackBranchRow(
        list: HTMLElement,
        branch: SpineBranch,
        depth: number
    ): void
    {
        const row = htmlEl("div", {
            class: "spinemap-fallback-row",
            style: `padding-left:${depth * 16}px`
        });
        row.appendChild(htmlEl("span", {}, branch.label));
        row.addEventListener("click", () =>
        {
            this.selectNode(branch.id);
            this.panTo(branch.id);
        });
        list.appendChild(row);

        if (branch.children)
        {
            for (const c of branch.children)
            {
                this.buildFallbackBranchRow(list, c, depth + 1);
            }
        }
    }

    private addHubFromSidebar(): void
    {
        const newHub: SpineHub = {
            id: this.genId(),
            label: "New Hub",
            status: "planned",
            branches: []
        };
        this.addHub(newHub);
        requestAnimationFrame(() =>
            this.showPopover(newHub.id, true));
    }

    private addChildFromSidebar(): void
    {
        if (!this.selectedId)
        {
            this.announce("Select a node first");
            return;
        }
        this.addChildFromPopover(this.selectedId);
    }

    // ========================================================================
    // PRIVATE — EVENTS
    // ========================================================================

    private bindEvents(): void
    {
        this.boundWheel = (e) => this.onWheel(e);
        this.boundPinchStart = (e) => this.onSafariPinchStart(e as SafariGestureEvent);
        this.boundPinchChange = (e) => this.onSafariPinchChange(e as SafariGestureEvent);
        this.boundPinchEnd = () => { this.safariPinchScale = null; };
        this.boundPointerDown = (e) => this.onPointerDown(e);
        this.boundPointerLift = (e) => this.onPointerLift(e);
        this.boundKeyDown = (e) => this.onKeyDown(e);

        // Not passive, only so that `Ctrl` + wheel does not zoom the page
        // (TOUCH_EXPERIENCE.md section 9, item 13).
        this.svgEl.addEventListener("wheel", this.boundWheel,
            { passive: false });
        this.svgEl.addEventListener("gesturestart", this.boundPinchStart);
        this.svgEl.addEventListener("gesturechange", this.boundPinchChange);
        this.svgEl.addEventListener("gestureend", this.boundPinchEnd);
        this.svgEl.addEventListener("pointerdown", this.boundPointerDown);
        this.svgEl.addEventListener("pointerup", this.boundPointerLift);
        this.svgEl.addEventListener("pointercancel", this.boundPointerLift);
        this.rootEl.addEventListener("keydown", this.boundKeyDown);
        this.attachGestures(this.svgEl);
    }

    private unbindEvents(): void
    {
        this.svgEl.removeEventListener("wheel", this.boundWheel);
        this.svgEl.removeEventListener("gesturestart", this.boundPinchStart);
        this.svgEl.removeEventListener("gesturechange", this.boundPinchChange);
        this.svgEl.removeEventListener("gestureend", this.boundPinchEnd);
        this.svgEl.removeEventListener("pointerdown",
            this.boundPointerDown);
        this.svgEl.removeEventListener("pointerup", this.boundPointerLift);
        this.svgEl.removeEventListener("pointercancel", this.boundPointerLift);
        this.gestures?.destroy();
        this.gestures = null;
        this.rootEl.removeEventListener("keydown", this.boundKeyDown);
    }

    private onKeyDown(e: KeyboardEvent): void
    {
        // Chrome autofill sends a keydown with no key (#283).
        if (typeof e.key !== "string") { return; }
        logTrace("keydown handler:", { key: e.key.length > 1 ? e.key : "(char)", ctrl: e.ctrlKey });
        if (e.key === "Escape") { this.hidePopover(); return; }
        if (e.key === "+" || e.key === "=") { this.zoomIn(); return; }
        if (e.key === "-") { this.zoomOut(); return; }
        if (e.key === "0") { this.fitToView(); return; }
        this.handleArrowPan(e);
    }

    private handleArrowPan(e: KeyboardEvent): void
    {
        const step = e.shiftKey ? PAN_STEP * 3 : PAN_STEP;
        let handled = true;
        switch (e.key)
        {
            case "ArrowLeft": this.zoom.tx += step; break;
            case "ArrowRight": this.zoom.tx -= step; break;
            case "ArrowUp": this.zoom.ty += step; break;
            case "ArrowDown": this.zoom.ty -= step; break;
            default: handled = false;
        }
        if (handled) { e.preventDefault(); this.applyTransform(); }
    }

    // ========================================================================
    // PRIVATE — UTILITIES
    // ========================================================================

    private findNodeData(
        nodeId: string
    ): (SpineHub | SpineBranch) | undefined
    {
        for (const h of this.hubs)
        {
            if (h.id === nodeId) { return h; }
            const found = this.findInBranches(h.branches, nodeId);
            if (found) { return found; }
        }
        return undefined;
    }

    private findInBranches(
        branches: SpineBranch[],
        nodeId: string
    ): SpineBranch | undefined
    {
        for (const b of branches)
        {
            if (b.id === nodeId) { return b; }
            if (b.children)
            {
                const found = this.findInBranches(b.children, nodeId);
                if (found) { return found; }
            }
        }
        return undefined;
    }

    private removeBranchFromParent(
        nodeId: string,
        parentId: string | null
    ): void
    {
        if (!parentId) { return; }
        const parent = this.findNodeData(parentId);
        if (!parent) { return; }

        if ("branches" in parent)
        {
            parent.branches = parent.branches.filter(b => b.id !== nodeId);
        }
        if ("children" in parent && parent.children)
        {
            parent.children = parent.children.filter(
                (c: SpineBranch) => c.id !== nodeId
            );
        }
    }

    private computeBBox(): { x: number; y: number; w: number; h: number }
    {
        let minX = Infinity, minY = Infinity;
        let maxX = -Infinity, maxY = -Infinity;
        for (const p of this.positions.values())
        {
            if (p.x < minX) { minX = p.x; }
            if (p.y < minY) { minY = p.y; }
            if (p.x > maxX) { maxX = p.x; }
            if (p.y > maxY) { maxY = p.y; }
        }
        if (!isFinite(minX)) { return { x: 0, y: 0, w: 400, h: 300 }; }
        return {
            x: minX - 80,
            y: minY - 80,
            w: maxX - minX + 160,
            h: maxY - minY + 160
        };
    }

    private genId(): string
    {
        return `sm-node-${++this.idCounter}-${Date.now().toString(36)}`;
    }

    private refreshAfterEdit(): void
    {
        this.nodeMap = buildNodeMap(this.hubs);
        this.computeLayout();
        this.renderAll();
        this.syncSidebar();
    }

    private downloadExport(format: string): void
    {
        if (format === "svg")
        {
            this.downloadBlob(
                new Blob([this.exportSVG()], { type: "image/svg+xml" }),
                "spinemap.svg"
            );
        }
        else if (format === "json")
        {
            this.downloadBlob(
                new Blob([this.exportJSON()],
                    { type: "application/json" }),
                "spinemap.json"
            );
        }
        else if (format === "png")
        {
            this.exportPNG().then(blob =>
                this.downloadBlob(blob, "spinemap.png"));
        }
    }

    private downloadBlob(blob: Blob, name: string): void
    {
        const url = URL.createObjectURL(blob);
        const a = htmlEl("a", { href: url, download: name });
        document.body.appendChild(a);
        (a as HTMLAnchorElement).click();
        document.body.removeChild(a);
        URL.revokeObjectURL(url);
    }

    /** Route destructive confirmations through configurable callback,
     *  ConfirmDialog component, or browser confirm() as fallback. */
    private confirmRemove(message: string): Promise<boolean>
    {
        if (this.opts.onConfirmRemove)
        {
            return this.opts.onConfirmRemove(message);
        }

        const win = window;

        // FALLBACK-4. This used to fall through to the browser's confirm(),
        // so a host that configured neither path got a different dialog
        // from the one this library documents, with nothing to say so.
        if (typeof win["showDangerConfirmDialog"] !== "function")
        {
            throw new Error(
                "SpineMap cannot confirm a destructive action. Load the "
                + "confirmdialog bundle, which defines "
                + "showDangerConfirmDialog, or pass onConfirmRemove.");
        }

        return (win["showDangerConfirmDialog"] as
            (msg: string) => Promise<boolean>)(message);
    }

    private announce(msg: string): void
    {
        this.liveRegion.textContent = msg;
        setTimeout(() => { this.liveRegion.textContent = ""; }, 3000);
    }
}

// ============================================================================
// FACTORY
// ============================================================================

/**
 * SpineMap reads its pointer through GestureRecognizer
 * (TOUCH_EXPERIENCE.md section 9, item 3). Every SpineMap needs it, so a
 * page without it fails here, at creation, and not at the first touch.
 *
 * @throws When gesturerecognizer.js is not loaded.
 */
function requireGestureRecognizer(): void
{
    if (typeof window.createGestureRecognizer !== "function")
    {
        throw new Error(`${LOG_PREFIX} SpineMap needs GestureRecognizer for touch and the pointer. Load `
            + "components/gesturerecognizer/gesturerecognizer.js before spinemap.js.");
    }
}

export function createSpineMap(options: SpineMapOptions): SpineMapHandle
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

    return new SpineMap(options);
}

window.createSpineMap = createSpineMap;
