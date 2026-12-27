/**
 * SPDX-FileCopyrightText: 2026 Priya Vijai Kalyan <priyavijai.kalyan2007@proton.me>
 * SPDX-License-Identifier: MIT
 */
/*
 * ⚓ COMPONENT: GraphToolbar
 * 📜 PURPOSE: Factory function that creates a preconfigured Toolbar instance
 *    for graph visualization applications (ADR-030). Assembles standard regions
 *    for graph editing, layout selection, zoom controls, export, and search.
 * 🔗 RELATES: [[EnterpriseTheme]], [[Toolbar]], [[CustomComponents]]
 */

// ============================================================================
// TYPES & INTERFACES
// ============================================================================

export interface GraphToolbarLayout
{
    id: string;
    label: string;
    icon?: string;
}

export interface GraphToolbarOptions
{
    /** The layout algorithms the dropdown offers. Default: six standard layouts. */
    layouts?: GraphToolbarLayout[];
    /** Id of the layout selected at first. Default: "hierarchical". */
    defaultLayout?: string;
    /** Shows the Undo button (gt-undo). Default: true. */
    showUndo?: boolean;
    /** Shows the Redo button (gt-redo). Default: true. */
    showRedo?: boolean;
    /** Shows the Delete button (gt-delete). Default: true. */
    showDelete?: boolean;
    /** Shows the layout dropdown and its Apply button. Default: true. */
    showLayoutSelector?: boolean;
    /** Shows zoom in, zoom out, zoom to fit and the zoom label. Default: true. */
    showZoomControls?: boolean;
    /** Shows the grid snap toggle (gt-grid-snap). Default: true. */
    showGridSnap?: boolean;
    /** Shows the minimap toggle (gt-minimap). Default: true. */
    showMinimap?: boolean;
    /** Shows the export menu (gt-export). Default: true. */
    showExport?: boolean;
    /** Shows the node search box (gt-search). Default: true. */
    showSearch?: boolean;
    /** The formats the export menu offers. Default: png, svg and json. */
    exportFormats?: Array<"png" | "svg" | "json" | "pdf">;
    /** The zoom percentage the label shows at first. Default: 100. */
    initialZoom?: number;
    /** Whether the grid snap toggle starts on. Default: false. */
    gridSnapEnabled?: boolean;
    /** Whether the minimap toggle starts on. Default: false. */
    minimapEnabled?: boolean;
    /** Registers document-wide shortcuts (Ctrl+Z, Delete, zoom keys). Default: true. */
    enableKeyboardShortcuts?: boolean;
    /** Toolbar options passed through to the inner Toolbar. Default: {}. */
    toolbarOptions?: Record<string, unknown>;
    onUndo?: () => void;
    onRedo?: () => void;
    onDelete?: () => void;
    onLayoutChange?: (layoutId: string) => void;
    onApplyLayout?: (layoutId: string) => void;
    onZoomIn?: () => void;
    onZoomOut?: () => void;
    onZoomToFit?: () => void;
    onZoomChange?: (zoom: number) => void;
    onGridSnapToggle?: (enabled: boolean) => void;
    onMinimapToggle?: (enabled: boolean) => void;
    onExport?: (format: string) => void;
    onSearch?: (query: string) => void;
    onSearchSubmit?: (query: string) => void;

    /** Override default key combos. Keys are action names, values are combo strings. */
    keyBindings?: Partial<Record<string, string>>;
}

export interface GraphToolbarHandle
{
    toolbar: unknown;
    setZoomLabel(zoom: number): void;
    setGridSnapState(enabled: boolean): void;
    setMinimapState(enabled: boolean): void;
    setUndoEnabled(enabled: boolean): void;
    setRedoEnabled(enabled: boolean): void;
    setDeleteEnabled(enabled: boolean): void;
    setLayout(layoutId: string): void;
    destroy(): void;
    /**
     * Subscribes to the inner Toolbar's "toolClick": { toolId, value } for
     * each tool (gt-undo, gt-zoom-in, gt-layout-select, ...), after the
     * GraphToolbar callback; returns the unsubscribe (readiness step 5, ADR-245).
     */
    on(channel: string, handler: (payload: unknown) => void): () => void;
    /** Nothing to restore (ADR-245): always {}. */
    getState(): Record<string, unknown>;
    /** Nothing to restore (ADR-245): does nothing. */
    setState(state: Record<string, unknown>): void;
    /** GraphToolbar has no data slots, so this throws. */
    setData(slot: string, value: unknown): void;
}

// ============================================================================
// CONSTANTS
// ============================================================================

const LOG_PREFIX = "[GraphToolbar]";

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

const DEFAULT_LAYOUTS: GraphToolbarLayout[] = [
    { id: "hierarchical", label: "Hierarchical" },
    { id: "force-directed", label: "Force-Directed" },
    { id: "circular", label: "Circular" },
    { id: "tree", label: "Tree" },
    { id: "grid", label: "Grid" },
    { id: "custom", label: "Custom" },
];

const EXPORT_FORMAT_LABELS: Record<string, string> = {
    png: "Export as PNG",
    svg: "Export as SVG",
    json: "Export as JSON",
    pdf: "Export as PDF",
};

/** Default key bindings for graph toolbar keyboard shortcuts. */
const DEFAULT_KEY_BINDINGS: Record<string, string> = {
    undo: "Ctrl+z",
    redo: "Ctrl+y",
    redoAlt: "Ctrl+Shift+z",
    delete: "Delete",
    zoomIn: "Ctrl+=",
    zoomInAlt: "Ctrl++",
    zoomOut: "Ctrl+-",
    zoomToFit: "Ctrl+0",
};

// ============================================================================
// HELPERS
// ============================================================================

function safeCallback<T extends unknown[]>(
    fn: ((...a: T) => void) | undefined,
    ...args: T
): void
{
    if (!fn) { return; }
    try { fn(...args); }
    catch (err) { logError("Callback error:", err); }
}

/**
 * Resolves a key combo string for the given action, checking
 * user overrides first, then falling back to defaults.
 */
function resolveKeyCombo(
    opts: GraphToolbarOptions, action: string
): string
{
    return opts.keyBindings?.[action]
        ?? DEFAULT_KEY_BINDINGS[action] ?? "";
}

/**
 * Tests whether a keyboard event matches the combo for an action.
 */
function matchesKeyCombo(
    e: KeyboardEvent, opts: GraphToolbarOptions, action: string
): boolean
{
    // Chrome autofill sends a keydown with no key (#283).
    if (typeof e.key !== "string") { return false; }
    const combo = resolveKeyCombo(opts, action);
    if (!combo) { return false; }
    // A combo that ends in "+" names the + key itself, as "Ctrl++" does (#298).
    const parts = combo.endsWith("+")
        ? [...combo.slice(0, -1).split("+").filter(Boolean), "+"]
        : combo.split("+");
    const key = parts[parts.length - 1];
    const needCtrl = parts.includes("Ctrl");
    const needShift = parts.includes("Shift");
    const needAlt = parts.includes("Alt");
    // A symbol such as + is typed with Shift on some keyboards and not on others, and the key already names the
    // symbol, so Shift is compared only for a letter or a named key.
    const symbol = key.length === 1 && !/[a-z]/i.test(key);
    return e.key.toLowerCase() === key.toLowerCase()
        && (e.ctrlKey || e.metaKey) === needCtrl
        && (symbol || e.shiftKey === needShift)
        && e.altKey === needAlt;
}

// ============================================================================
// REGION BUILDERS
// ============================================================================

function buildActionsRegion(opts: GraphToolbarOptions): Record<string, unknown> | null
{
    const showUndo = opts.showUndo !== false;
    const showRedo = opts.showRedo !== false;
    const showDelete = opts.showDelete !== false;

    if (!showUndo && !showRedo && !showDelete) { return null; }

    const items: Record<string, unknown>[] = [];

    if (showUndo)
    {
        items.push({
            id: "gt-undo", icon: "bi-arrow-counterclockwise",
            tooltip: "Undo", overflowPriority: "high",
            disabled: false,
            onClick: () => safeCallback(opts.onUndo),
        });
    }

    if (showRedo)
    {
        items.push({
            id: "gt-redo", icon: "bi-arrow-clockwise",
            tooltip: "Redo", overflowPriority: "high",
            disabled: false,
            onClick: () => safeCallback(opts.onRedo),
        });
    }

    if (showDelete)
    {
        items.push({
            id: "gt-delete", icon: "bi-trash",
            tooltip: "Delete selected", overflowPriority: "low",
            disabled: false,
            onClick: () => safeCallback(opts.onDelete),
        });
    }

    return { id: "gt-actions", title: "Graph Actions", items, align: "left" };
}

function buildLayoutRegion(opts: GraphToolbarOptions): Record<string, unknown> | null
{
    if (opts.showLayoutSelector === false) { return null; }

    const layouts = opts.layouts && opts.layouts.length > 0
        ? opts.layouts : DEFAULT_LAYOUTS;

    if (layouts.length === 0)
    {
        logWarn("Empty layouts array; hiding layout region");
        return null;
    }

    const defaultId = resolveDefaultLayout(opts.defaultLayout, layouts);
    let currentLayout = defaultId;

    const items: Record<string, unknown>[] = [
        {
            type: "dropdown", id: "gt-layout-select",
            tooltip: "Layout algorithm",
            options: layouts.map(l => ({ value: l.id, label: l.label })),
            value: defaultId, width: "140px",
            overflowPriority: "low",
            onChange: (value: string) =>
            {
                currentLayout = value;
                safeCallback(opts.onLayoutChange, value);
            },
        },
        {
            id: "gt-layout-apply", icon: "bi-play-fill",
            tooltip: "Apply layout", overflowPriority: "low",
            onClick: () => safeCallback(opts.onApplyLayout, currentLayout),
        },
    ];

    return { id: "gt-layout", title: "Layout", items, align: "left" };
}

function resolveDefaultLayout(
    defaultId: string | undefined,
    layouts: GraphToolbarLayout[]
): string
{
    if (defaultId)
    {
        const found = layouts.find(l => l.id === defaultId);
        if (found) { return found.id; }
        logWarn("defaultLayout not found:", defaultId,
            "- falling back to first");
    }
    return layouts[0].id;
}

function buildViewRegion(opts: GraphToolbarOptions): Record<string, unknown> | null
{
    const showZoom = opts.showZoomControls !== false;
    const showGrid = opts.showGridSnap !== false;
    const showMap = opts.showMinimap !== false;

    if (!showZoom && !showGrid && !showMap) { return null; }

    const items: Record<string, unknown>[] = [];
    const zoom = clampZoom(opts.initialZoom);

    if (showZoom)
    {
        items.push(
            {
                id: "gt-zoom-out", icon: "bi-dash-lg",
                tooltip: "Zoom out", overflowPriority: "high",
                onClick: () => safeCallback(opts.onZoomOut),
            },
            {
                // `live` is what makes §8.2 of the PRD true. The text
                // changes on every zoom step, and until DEBT-TB-1 a
                // Toolbar label had no way to ask to be announced.
                type: "label", id: "gt-zoom-label", live: "polite",
                text: zoom + "%", overflowPriority: "low",
            },
            {
                id: "gt-zoom-in", icon: "bi-plus-lg",
                tooltip: "Zoom in", overflowPriority: "high",
                onClick: () => safeCallback(opts.onZoomIn),
            },
            {
                id: "gt-zoom-fit", icon: "bi-fullscreen",
                tooltip: "Zoom to fit", overflowPriority: "low",
                onClick: () => safeCallback(opts.onZoomToFit),
            }
        );
    }

    if (showGrid)
    {
        items.push({
            id: "gt-grid-snap", icon: "bi-grid-3x3",
            tooltip: "Grid snap", toggle: true,
            active: !!opts.gridSnapEnabled, overflowPriority: "low",
            onClick: (_tool: unknown, active: boolean) =>
                safeCallback(opts.onGridSnapToggle, active),
        });
    }

    if (showMap)
    {
        items.push({
            id: "gt-minimap", icon: "bi-map",
            tooltip: "Minimap", toggle: true,
            active: !!opts.minimapEnabled, overflowPriority: "low",
            onClick: (_tool: unknown, active: boolean) =>
                safeCallback(opts.onMinimapToggle, active),
        });
    }

    return { id: "gt-view", title: "View", items, align: "left" };
}

function clampZoom(val: number | undefined): number
{
    if (val === undefined || val === null) { return 100; }
    if (isNaN(val) || val <= 0)
    {
        logWarn("Invalid initialZoom:", val, "- clamping to 1");
        return 1;
    }
    return Math.round(val);
}

function buildExportRegion(opts: GraphToolbarOptions): Record<string, unknown> | null
{
    if (opts.showExport === false) { return null; }

    const formats = opts.exportFormats && opts.exportFormats.length > 0
        ? opts.exportFormats : ["png", "svg", "json"] as const;

    if (formats.length === 0)
    {
        logWarn("Empty exportFormats; hiding export region");
        return null;
    }

    const dropdownOpts = formats.map(f => ({
        value: f,
        label: EXPORT_FORMAT_LABELS[f] || ("Export as " + f.toUpperCase()),
    }));

    const items: Record<string, unknown>[] = [
        {
            type: "dropdown", id: "gt-export",
            tooltip: "Export", icon: "bi-download",
            options: [{ value: "", label: "Export..." }, ...dropdownOpts],
            value: "", width: "140px",
            overflowPriority: "low",
            onChange: (value: string) =>
            {
                if (value) { safeCallback(opts.onExport, value); }
            },
        },
    ];

    return { id: "gt-export", title: "Export", items, align: "right" };
}

function buildSearchRegion(opts: GraphToolbarOptions): Record<string, unknown> | null
{
    if (opts.showSearch === false) { return null; }

    const items: Record<string, unknown>[] = [
        {
            type: "input", id: "gt-search",
            placeholder: "Search nodes...",
            icon: "bi-search", width: "180px",
            overflowPriority: "low",
            onInput: (value: string) => safeCallback(opts.onSearch, value),
            onSubmit: (value: string) => safeCallback(opts.onSearchSubmit, value),
        },
    ];

    return { id: "gt-search", title: "Search", items, align: "right" };
}

// ============================================================================
// KEYBOARD SHORTCUTS
// ============================================================================

interface ShortcutContext
{
    handler: (e: KeyboardEvent) => void;
    destroyed: boolean;
}

function registerShortcuts(
    opts: GraphToolbarOptions,
    ctx: ShortcutContext
): void
{
    ctx.handler = (e: KeyboardEvent) =>
    {
        // Chrome autofill sends a keydown with no key (#283).
        if (typeof e.key !== "string") { return; }
        logTrace("keydown handler:", { key: e.key.length > 1 ? e.key : "(char)", ctrl: e.ctrlKey });
        if (ctx.destroyed) { return; }
        if (isInputFocused()) { return; }
        if (isModalOpen()) { return; }

        dispatchShortcut(e, opts);
    };

    document.addEventListener("keydown", ctx.handler);
}

/**
 * Dispatches a keyboard event to the appropriate shortcut action.
 */
function dispatchShortcut(
    e: KeyboardEvent, opts: GraphToolbarOptions
): void
{
    if (matchesUndoKey(e, opts)) { return; }
    if (matchesRedoKey(e, opts)) { return; }
    if (matchesDeleteKey(e, opts)) { return; }
    matchesZoomKeys(e, opts);
}

function matchesUndoKey(
    e: KeyboardEvent, opts: GraphToolbarOptions
): boolean
{
    if (matchesKeyCombo(e, opts, "undo")
        && opts.showUndo !== false)
    {
        e.preventDefault();
        safeCallback(opts.onUndo);
        return true;
    }
    return false;
}

function matchesRedoKey(
    e: KeyboardEvent, opts: GraphToolbarOptions
): boolean
{
    if ((matchesKeyCombo(e, opts, "redo")
        || matchesKeyCombo(e, opts, "redoAlt"))
        && opts.showRedo !== false)
    {
        e.preventDefault();
        safeCallback(opts.onRedo);
        return true;
    }
    return false;
}

function matchesDeleteKey(
    e: KeyboardEvent, opts: GraphToolbarOptions
): boolean
{
    if (matchesKeyCombo(e, opts, "delete")
        && opts.showDelete !== false)
    {
        safeCallback(opts.onDelete);
        return true;
    }
    return false;
}

function matchesZoomKeys(
    e: KeyboardEvent, opts: GraphToolbarOptions
): void
{
    if (opts.showZoomControls === false) { return; }

    if (matchesKeyCombo(e, opts, "zoomIn")
        || matchesKeyCombo(e, opts, "zoomInAlt"))
    {
        e.preventDefault();
        safeCallback(opts.onZoomIn);
    }
    else if (matchesKeyCombo(e, opts, "zoomOut"))
    {
        e.preventDefault();
        safeCallback(opts.onZoomOut);
    }
    else if (matchesKeyCombo(e, opts, "zoomToFit"))
    {
        e.preventDefault();
        safeCallback(opts.onZoomToFit);
    }
}

function isInputFocused(): boolean
{
    const el = document.activeElement;
    if (!el) { return false; }
    const tag = el.tagName;
    return tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT"
        || (el as HTMLElement).isContentEditable;
}

function isModalOpen(): boolean
{
    return !!document.querySelector(".modal-backdrop");
}

// ============================================================================
// FACTORY FUNCTION
// ============================================================================

export function createGraphToolbar(
    options: GraphToolbarOptions,
    containerId?: string
): GraphToolbarHandle
{
    logInfo("Creating graph toolbar");

    const regions: Record<string, unknown>[] = [];

    const actionsRegion = buildActionsRegion(options);
    if (actionsRegion) { regions.push(actionsRegion); }

    const layoutRegion = buildLayoutRegion(options);
    if (layoutRegion) { regions.push(layoutRegion); }

    const viewRegion = buildViewRegion(options);
    if (viewRegion) { regions.push(viewRegion); }

    const exportRegion = buildExportRegion(options);
    if (exportRegion) { regions.push(exportRegion); }

    const searchRegion = buildSearchRegion(options);
    if (searchRegion) { regions.push(searchRegion); }

    if (regions.length === 0)
    {
        logWarn("All regions disabled; creating empty toolbar");
    }

    logInfo("Built", regions.length, "regions");

    // Merge with consumer toolbar options
    const consumerOpts = (options.toolbarOptions || {}) as Record<string, unknown>;
    const consumerRegions = (consumerOpts.regions || []) as Record<string, unknown>[];

    const toolbarConfig: Record<string, unknown> = {
        label: "Graph toolbar",
        orientation: "horizontal",
        mode: "docked",
        dockPosition: "top",
        style: "icon",
        overflow: true,
        cssClass: "graphtoolbar",
        ...consumerOpts,
        regions: [...regions, ...consumerRegions],
    };

    // Access the global createToolbar
    const win = window;
    const createToolbarFn = win["createToolbar"] as
        ((opts: Record<string, unknown>, containerId?: string) => unknown)
        | undefined;

    if (!createToolbarFn)
    {
        logError("Toolbar component not loaded.",
            "Ensure toolbar.js is loaded before graphtoolbar.js.");
        throw new Error("Toolbar component not loaded");
    }

    // PAT-1. This used to read `window.Toolbar` and call `new` on it,
    // because the factory showed the toolbar into document.body and
    // `show()` returns early once visible — so there was no way
    // through the factory to say WHERE. `createToolbar` takes the
    // container now, and the class is no longer on `window`.
    //
    // The old code also had a silent branch: when `window.Toolbar` was
    // absent it called the factory and the toolbar mounted to the body
    // instead of the container, with no error. A caller who named a
    // container got a toolbar somewhere else (ADR-200).
    let toolbarInstance: unknown;

    if (containerId)
    {
        toolbarConfig.contained = true;
        toolbarInstance = createToolbarFn(toolbarConfig, containerId);
    }
    else
    {
        toolbarInstance = createToolbarFn(toolbarConfig);
    }

    // Keyboard shortcuts
    const shortcutCtx: ShortcutContext = {
        handler: () => {},
        destroyed: false,
    };

    if (options.enableKeyboardShortcuts !== false)
    {
        registerShortcuts(options, shortcutCtx);
    }

    // Build handle
    const handle = buildHandle(toolbarInstance, options, shortcutCtx);

    logInfo("Graph toolbar created successfully");
    return handle;
}

// ============================================================================
// HANDLE BUILDER
// ============================================================================

function buildHandle(
    toolbar: unknown,
    options: GraphToolbarOptions,
    shortcutCtx: ShortcutContext
): GraphToolbarHandle
{
    const tb = toolbar as {
        setToolState(id: string, state: Record<string, unknown>): void;
        destroy(): void;
        getElement(): HTMLElement | null;
        on(channel: string, handler: (payload: unknown) => void): () => void;
    };

    let destroyed = false;

    return {
        toolbar,

        setZoomLabel(zoom: number): void
        {
            const display = isNaN(zoom) ? "\u2014" : Math.round(zoom) + "%";
            if (isNaN(zoom))
            {
                logWarn("setZoomLabel called with NaN");
            }
            tb.setToolState("gt-zoom-label", { label: display });
            safeCallback(options.onZoomChange, isNaN(zoom) ? 0 : zoom);
        },

        setGridSnapState(enabled: boolean): void
        {
            tb.setToolState("gt-grid-snap", { active: enabled });
        },

        setMinimapState(enabled: boolean): void
        {
            tb.setToolState("gt-minimap", { active: enabled });
        },

        setUndoEnabled(enabled: boolean): void
        {
            tb.setToolState("gt-undo", { disabled: !enabled });
        },

        setRedoEnabled(enabled: boolean): void
        {
            tb.setToolState("gt-redo", { disabled: !enabled });
        },

        setDeleteEnabled(enabled: boolean): void
        {
            tb.setToolState("gt-delete", { disabled: !enabled });
        },

        setLayout(layoutId: string): void
        {
            const layouts = options.layouts && options.layouts.length > 0
                ? options.layouts : DEFAULT_LAYOUTS;
            const found = layouts.find(l => l.id === layoutId);
            if (!found)
            {
                logWarn("setLayout: unknown ID:", layoutId);
                return;
            }
            // Update the dropdown value via setToolState
            tb.setToolState("gt-layout-select", { label: found.label });
        },

        destroy(): void
        {
            if (destroyed) { return; }
            destroyed = true;
            shortcutCtx.destroyed = true;

            if (shortcutCtx.handler)
            {
                document.removeEventListener("keydown", shortcutCtx.handler);
            }

            tb.destroy();
            logInfo("Destroyed");
        },
        on(channel: string, handler: (payload: unknown) => void): () => void
        {
            if (channel !== "toolClick")
            {
                throw new Error(`${LOG_PREFIX} on("${channel}"): the only channel is "toolClick".`);
            }
            return tb.on("toolClick", handler);
        },
        getState(): Record<string, unknown>
        {
            return {};
        },
        setState(): void
        {
            // No state keys (ADR-245).
        },
        setData(slot: string): void
        {
            throw new Error(`${LOG_PREFIX} setData("${slot}"): GraphToolbar has no data slots. Use setZoomLabel(), `
                + "setLayout() and the other setters.");
        },
    };
}

// ============================================================================
// GLOBAL EXPORTS
// ============================================================================

window["createGraphToolbar"] = createGraphToolbar;
