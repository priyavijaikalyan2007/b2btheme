/**
 * SPDX-FileCopyrightText: 2026 Priya Vijai Kalyan <priyavijai.kalyan2007@proton.me>
 * SPDX-License-Identifier: MIT
 */
/*
 * ----------------------------------------------------------------------------
 * ⚓ COMPONENT: FileExplorer
 * 📜 PURPOSE: File navigation with tree sidebar (tree mode) or host-driven
 *    flat items (flat mode). Breadcrumbs, grid/list/detail views, sortable
 *    custom columns, grouping, multi-selection, context menu, inline rename,
 *    drag-and-drop, skeleton loading, and configurable empty state —
 *    all callback-driven.
 * 🔗 RELATES: [[SplitLayout]], [[TreeView]], [[EnterpriseTheme]]
 * ⚡ FLOW: [Consumer] -> [new FileExplorer()] -> [show()] -> [DOM explorer]
 *    FLAT: [Host] -> [setItems()] + [setBreadcrumb()] -> [renders content]
 * ----------------------------------------------------------------------------
 */

// @entrypoint

// ============================================================================
// INTERFACES
// ============================================================================

/** Represents a file or folder node. */
export interface FileNode
{
    id: string;
    name: string;
    type: "file" | "folder";
    /** The icon's whole class, of any family the theme serves, or a single bi- class (#458). */
    icon?: string;
    size?: number;
    modified?: Date;
    mimeType?: string;
    parentId?: string;
    children?: FileNode[];
    data?: Record<string, unknown>;
    /** Icon color (CSS color value). */
    iconColor?: string;
    /** Type label for display (e.g. "Diagram", "Checklist"). */
    typeLabel?: string;
    /** Display name of the item owner. */
    owner?: string;
    /** Whether the item is read-only (disables rename/delete). */
    readOnly?: boolean;
    /** Whether the item is a system item (disables most actions). */
    isSystem?: boolean;
}

/** One move, by a drag or Move to: what onDrop heard, and what undoMove receives. */
export interface FileMove
{
    /** The folder the items went into. */
    target: FileNode;
    /** The ids of the items that moved. */
    ids: string[];
}

/** A context menu item. */
export interface FileContextMenuItem
{
    id: string;
    label: string;
    /** The icon's whole class, of any family the theme serves, or a single bi- class (#462). */
    icon?: string;
    action: (files: FileNode[]) => void;
    disabled?: boolean;
    separatorAfter?: boolean;
    shortcut?: string;
}

/** A breadcrumb path segment for flat mode. */
export interface BreadcrumbSegment
{
    /** Segment ID. null = root. */
    id: string | null;
    /** Display label. */
    label: string;
}

/** A column definition for detail view. */
export interface FileExplorerColumn
{
    /** Column identifier used in sort callbacks. */
    id: string;
    /** Column header label. */
    label: string;
    /** Fixed width (CSS value). If omitted, column flexes. */
    width?: string;
    /** Whether clicking the header sorts by this column. Default: true. */
    sortable?: boolean;
    /** Custom cell renderer. It applies to the Name column too (#458). */
    render?: (node: FileNode) => string | HTMLElement;
}

/** Configuration options for FileExplorer. */
export interface FileExplorerOptions
{
    /** The folder tree shown in the tree pane and the listing. */
    roots?: FileNode[];
    /** Initial flat items (alternative to roots — enables flat mode). */
    items?: FileNode[];
    /** Initial breadcrumb path for flat mode. */
    breadcrumb?: BreadcrumbSegment[];
    /** Listing layout. Default: "detail". */
    viewMode?: "grid" | "list" | "detail";
    /** Column definitions for detail view. Uses defaults if omitted. */
    columns?: FileExplorerColumn[];
    /** Shows the breadcrumb path above the listing. Default: true. */
    showBreadcrumbs?: boolean;
    /** Shows the toolbar with the view-mode buttons. Default: true. */
    showToolbar?: boolean;
    /** Shows the folder tree beside the listing. Default: true. */
    showTreePane?: boolean;
    /** Tree pane width in pixels. Default: 250. */
    treePaneWidth?: number;
    /** Narrowest the user can drag the tree pane, in pixels. Default: 150. */
    treePaneMinWidth?: number;
    /** Widest the user can drag the tree pane, in pixels. Default: 500. */
    treePaneMaxWidth?: number;
    /** Whether the user selects one item or several. Default: "multi". */
    selectable?: "single" | "multi";
    /** Sugar for selectable: "multi". */
    multiSelect?: boolean;
    /** Right-click menu items, or a function returning them for the node clicked. */
    contextMenuItems?: FileContextMenuItem[]
        | ((node: FileNode | null) => FileContextMenuItem[]);
    /**
     * A touch long press on an item opens the context menu, as a secondary click does (TOUCH_EXPERIENCE.md rule 3).
     * It needs gesturerecognizer.js, and the explorer throws at creation without it. Without it, each item's More
     * button, Shift+F10 and the Menu key still open the menu. Default: false.
     */
    longPressMenu?: boolean;
    /**
     * A touch long press lifts an item, with the rest of the selection when it is selected, and a finger that then
     * moves drags it onto a folder, as a mouse drag does (TOUCH_EXPERIENCE.md section 6.4). It applies when onDrop
     * is set, and a mouse keeps the HTML drag. With longPressMenu on too, one long press serves both: a finger that
     * lets go without moving opens the menu. It needs gesturerecognizer.js, and the explorer throws at creation
     * without it. Default: false.
     */
    touchDrag?: boolean;
    /** CSS height of the component. Default: "500px". */
    height?: string;
    /** Additional CSS class(es) on the root. */
    cssClass?: string;
    /** Shows the item and selection count under the listing. Default: true. */
    showStatusLine?: boolean;
    /** The field the listing is sorted by. Default: "name". */
    sortField?: "name" | "modified" | "size" | "type";
    /** Sort direction. Default: "asc". */
    sortDirection?: "asc" | "desc";
    /**
     * Grouping strategy:
     * - 'type-first': folders first, then files grouped by typeLabel
     * - 'none': flat list, no visual grouping
     * - function: custom grouper
     */
    groupBy?: "type-first" | "none"
        | ((items: FileNode[]) => Array<{ label: string; items: FileNode[] }>);
    /** Empty state configuration. Its icon is a whole class of any family the theme serves, or a single bi- class. */
    emptyState?: { icon?: string; title?: string; description?: string };
    onNavigate?: (folder: FileNode) => void;
    onSelect?: (files: FileNode[]) => void;
    onOpen?: (file: FileNode) => void;
    onRename?: (file: FileNode, newName: string) => Promise<boolean>;
    onDelete?: (files: FileNode[]) => Promise<boolean>;
    onMove?: (files: FileNode[], targetFolder: FileNode) => Promise<boolean>;
    onCreateFolder?: (parent: FileNode, name: string) => Promise<FileNode | null>;
    /** Loads the contents of a tree folder opened without `children`; called once per folder. */
    onLoadChildren?: (folder: FileNode) => Promise<FileNode[]>;
    onUpload?: (folder: FileNode, files: FileList) => Promise<void>;
    /** Fired when sort changes. */
    onSort?: (field: string, direction: "asc" | "desc") => void;
    /** Fired when view mode changes. */
    onViewModeChange?: (mode: "grid" | "list" | "detail") => void;
    /** Fired when selection changes (supports multi-select). */
    onSelectionChange?: (nodes: FileNode[]) => void;
    /** Fired when a breadcrumb segment is clicked (flat mode). */
    onBreadcrumbNavigate?: (segmentId: string | null) => void;
    /** Fired when a context menu action is selected. */
    onContextMenuAction?: (actionId: string, node: FileNode | null) => void;
    /** Fired when items start being dragged. */
    onDragStart?: (nodes: FileNode[]) => void;
    /** Fired when items are dropped on a folder, and when Move to moves them. */
    onDrop?: (target: FileNode, ids: string[]) => void;
    /**
     * Undoes a move. When set, the explorer shows a Toast with Undo after each move by a drag or Move to, and calls
     * this on a tap. Resolve true when the move was undone; the host then draws the explorer again, as after a drop.
     * It needs toast.js, and the explorer throws at creation without it (TOUCH_EXPERIENCE.md section 6.4).
     */
    undoMove?: (move: FileMove) => Promise<boolean>;
    /** Fired when external items are dropped on a folder. */
    onExternalDrop?: (target: FileNode, dataTransfer: DataTransfer) => void;
    /** Override default key combos. Keys are action names, values are combo strings. */
    keyBindings?: Partial<Record<string, string>>;
}

// ============================================================================
// CONSTANTS & TYPES
// ============================================================================

const LOG_PREFIX = "[FileExplorer]";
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

let instanceCounter = 0;

/** The action id of the built-in Move to item, which onContextMenuAction never hears. */
const MOVE_TO_ACTION = "__fileexplorer-move-to__";

const DEFAULT_KEY_BINDINGS: Record<string, string> = {
    "moveUp": "ArrowUp",
    "moveDown": "ArrowDown",
    "expand": "ArrowRight",
    "collapse": "ArrowLeft",
    "open": "Enter",
    "rename": "F2",
    "delete": "Delete",
    "escape": "Escape",
    "selectAll": "Ctrl+a",
    "openMenu": "Shift+F10",
};

type SortField = "name" | "modified" | "size" | "type";

/** The surface channels (readiness step 3; navigate and breadcrumb, #68). */
type ExplorerChannel = "select" | "open" | "navigate" | "breadcrumb";
const EXPLORER_CHANNELS: readonly ExplorerChannel[] = ["select", "open", "navigate", "breadcrumb"];
type ViewMode = "grid" | "list" | "detail";
const DND_MIME = "application/x-fileexplorer";

/** File extension → Bootstrap Icons class mapping. */
const ICON_MAP: Record<string, string> = {
    ".pdf": "bi-file-earmark-pdf",
    ".doc": "bi-file-earmark-word", ".docx": "bi-file-earmark-word",
    ".xls": "bi-file-earmark-spreadsheet", ".xlsx": "bi-file-earmark-spreadsheet",
    ".csv": "bi-file-earmark-spreadsheet",
    ".ppt": "bi-file-earmark-slides", ".pptx": "bi-file-earmark-slides",
    ".png": "bi-file-earmark-image", ".jpg": "bi-file-earmark-image",
    ".jpeg": "bi-file-earmark-image", ".gif": "bi-file-earmark-image",
    ".svg": "bi-file-earmark-image", ".webp": "bi-file-earmark-image",
    ".mp4": "bi-file-earmark-play", ".avi": "bi-file-earmark-play",
    ".mov": "bi-file-earmark-play", ".webm": "bi-file-earmark-play",
    ".mp3": "bi-file-earmark-music", ".wav": "bi-file-earmark-music",
    ".ogg": "bi-file-earmark-music", ".flac": "bi-file-earmark-music",
    ".js": "bi-file-earmark-code", ".ts": "bi-file-earmark-code",
    ".py": "bi-file-earmark-code", ".java": "bi-file-earmark-code",
    ".go": "bi-file-earmark-code", ".rs": "bi-file-earmark-code",
    ".c": "bi-file-earmark-code", ".cpp": "bi-file-earmark-code",
    ".html": "bi-file-earmark-code", ".css": "bi-file-earmark-code",
    ".txt": "bi-file-earmark-text", ".log": "bi-file-earmark-text",
    ".md": "bi-file-earmark-richtext",
    ".zip": "bi-file-earmark-zip", ".tar": "bi-file-earmark-zip",
    ".gz": "bi-file-earmark-zip", ".rar": "bi-file-earmark-zip",
    ".7z": "bi-file-earmark-zip",
    ".json": "bi-file-earmark-code",
    ".xml": "bi-file-earmark-code", ".yaml": "bi-file-earmark-code",
    ".yml": "bi-file-earmark-code"
};

// ============================================================================
// HELPERS
// ============================================================================

function createElement(
    tag: string, classes: string[], text?: string): HTMLElement
{
    const el = document.createElement(tag);
    if (classes.length > 0) { el.classList.add(...classes); }
    if (text) { el.textContent = text; }
    return el;
}

/**
 * The long-press menu and the touch drag take their long press from GestureRecognizer (TOUCH_EXPERIENCE.md
 * section 9, item 3). An explorer that asks for one without the script fails here, at creation, and not at the
 * first long press.
 *
 * @param option - The option that needs it.
 * @throws When gesturerecognizer.js is not loaded.
 */
function requireGestureRecognizer(option: string): void
{
    if (typeof window.createGestureRecognizer !== "function" || typeof window.createLiftDrag !== "function")
    {
        throw new Error(`${LOG_PREFIX} ${option} needs GestureRecognizer. Load `
            + `components/gesturerecognizer/gesturerecognizer.js before fileexplorer.js, or leave ${option} off.`);
    }
}

function setAttr(el: HTMLElement, name: string, value: string): void
{
    el.setAttribute(name, value);
}

/** Get icon class for a file node. */
function getFileIcon(node: FileNode): string
{
    if (node.icon) { return node.icon; }
    if (node.type === "folder") { return "bi-folder-fill"; }
    const ext = getExtension(node.name);
    return ICON_MAP[ext] || "bi-file-earmark";
}

/**
 * The classes of an icon a page passes: a whole class of any family the theme serves, such as "bi bi-building" or
 * "fluent-ui-folder-16-color" (#458, #462). A single bi- class, as pages passed before, gets bi beside it.
 */
function iconClassList(icon: string): string[]
{
    const parts = icon.trim().split(/\s+/);
    return parts.length === 1 && parts[0].startsWith("bi-") ? ["bi", parts[0]] : parts;
}

/** The classes of an item's icon: FileNode.icon, or one that its name or type picks. */
function fileIconClasses(node: FileNode): string[]
{
    return iconClassList(getFileIcon(node));
}

/** Extract lowercase extension from filename. */
function getExtension(name: string): string
{
    const dot = name.lastIndexOf(".");
    return dot >= 0 ? name.substring(dot).toLowerCase() : "";
}

/** Format bytes to human-readable string. */
function formatSize(bytes: number | undefined): string
{
    if (bytes === undefined || bytes === null) { return "--"; }
    if (bytes < 1024) { return bytes + " B"; }
    if (bytes < 1024 * 1024)
    {
        return (bytes / 1024).toFixed(1) + " KB";
    }
    if (bytes < 1024 * 1024 * 1024)
    {
        return (bytes / (1024 * 1024)).toFixed(1) + " MB";
    }
    return (bytes / (1024 * 1024 * 1024)).toFixed(1) + " GB";
}

/** Get human-readable file type string. */
function getFileType(node: FileNode): string
{
    if (node.typeLabel) { return node.typeLabel; }
    if (node.type === "folder") { return "Folder"; }
    if (node.mimeType)
    {
        const parts = node.mimeType.split("/");
        return parts[1] ? parts[1].toUpperCase() : parts[0];
    }
    const ext = getExtension(node.name);
    return ext ? ext.substring(1).toUpperCase() : "File";
}

/** Format a Date to YYYY-MM-DD HH:mm. */
/**
 * A node as an agent receives it: a JSON copy without its children or the
 * host's data (readiness step 3). Dates become ISO strings.
 */
function agentNode(node: FileNode): Record<string, unknown>
{
    const { children: _children, data: _data, ...rest } = node;

    return JSON.parse(JSON.stringify(rest)) as Record<string, unknown>;
}

function formatDate(d: Date | undefined): string
{
    if (!d) { return "--"; }
    const dt = d instanceof Date ? d : new Date(d);
    const pad = (n: number): string => n < 10 ? "0" + n : "" + n;
    return dt.getFullYear() + "-" + pad(dt.getMonth() + 1) + "-" +
        pad(dt.getDate()) + " " + pad(dt.getHours()) + ":" +
        pad(dt.getMinutes());
}

// ============================================================================
// CLASS: FileExplorer
// ============================================================================

/**
 * The FileExplorer surface a factory caller receives.
 *
 * PAT-1. `implements` below is what keeps this in step with the
 * class: remove a member there and the typecheck fails here. Adding
 * one to the class does NOT add it here, which is the point — a new
 * method is API when somebody writes it into this interface.
 */
export interface FileExplorerHandle
{
    show(containerOrId: HTMLElement | string): void;
    hide(): void;
    destroy(): void;
    getElement(): HTMLElement | null;
    navigate(folderId: string): void;
    getSelectedFiles(): FileNode[];
    refresh(): void;
    setViewMode(mode: ViewMode): void;
    getViewMode(): string;
    getCurrentFolder(): FileNode;
    getPath(): FileNode[];
    addFile(file: FileNode, parentId: string): void;
    removeFile(fileId: string): void;
    updateFile(fileId: string, changes: Partial<FileNode>): void;
    setSort(field: SortField, direction: "asc" | "desc"): void;
    setItems(items: FileNode[]): void;
    getItems(): FileNode[];
    setBreadcrumb(segments: BreadcrumbSegment[]): void;
    showLoading(): void;
    showEmpty(config?: { icon?: string; title?: string; description?: string }): void;
    selectItem(id: string): void;
    selectItems(ids: string[]): void;
    deselectAll(): void;
    getSelectedIds(): string[];
    startRenamePublic(nodeId?: string): void;
    focus(): void;
    setData(slot: string, value: unknown): void;
    on(channel: string, handler: (payload: unknown) => void): () => void;
    getState(): Record<string, unknown>;
    setState(state: Record<string, unknown>): void;
}

export class FileExplorer implements FileExplorerHandle
{
    private opts: FileExplorerOptions;
    // THE ID IS IN THE LOG LINES NOW (2026-10-21, UNUSED-1). It was
    // assigned `fileexplorer-<n>` in the constructor and read
    // nowhere, so two explorers on one page produced
    // indistinguishable lifecycle lines. Every sibling component
    // logs its instance id -- ExplorerPicker's `logInfo("Mounted",
    // this.instanceId)` is the pattern -- and this one computed one
    // and threw it away.
    private id: string;
    private destroyed = false;

    // Data
    private nodeMap = new Map<string, FileNode>();
    private parentMap = new Map<string, string>();
    private currentFolderId: string = "";
    private selection = new Set<string>();
    private lastClickedId: string | null = null;

    // Sort
    private sortField: SortField = "name";
    private sortDir: "asc" | "desc" = "asc";
    private viewMode: ViewMode = "detail";

    // DOM
    private root: HTMLElement | null = null;
    private toolbar: HTMLElement | null = null;
    private splitEl: HTMLElement | null = null;
    private treeContainer: HTMLElement | null = null;
    private contentPane: HTMLElement | null = null;
    private breadcrumbsEl: HTMLElement | null = null;
    private listingEl: HTMLElement | null = null;
    private statusEl: HTMLElement | null = null;
    private liveRegion: HTMLElement | null = null;
    private contextMenu: HTMLElement | null = null;

    // Virtual root folder for multi-root support
    private virtualRoot: FileNode;

    // Flat mode
    private flatItems: FileNode[] | null = null;

    // -- Surface channels (additive, readiness step 3) --
    /** Folders whose onLoadChildren answer is pending (#69). */
    private readonly loadingFolders = new Set<string>();
    private readonly handlers: Record<ExplorerChannel, Set<(payload: unknown) => void>> =
        { select: new Set(), open: new Set(), navigate: new Set(), breadcrumb: new Set() };
    /** True while setState restores state, which fires no callback. */
    private restoring = false;
    private breadcrumbSegments: BreadcrumbSegment[] | null = null;

    // Custom columns
    private columns: FileExplorerColumn[];

    // DnD
    private dragSourceIds: string[] = [];

    // Rename state
    private renameNodeId: string | null = null;

    // Bound handlers for cleanup
    private boundContentClick: ((e: MouseEvent) => void) | null = null;
    private boundContentDblClick: ((e: MouseEvent) => void) | null = null;
    private boundContentKeydown: ((e: KeyboardEvent) => void) | null = null;
    private boundContentContext: ((e: MouseEvent) => void) | null = null;
    private boundDocClick: ((e: MouseEvent) => void) | null = null;
    /** Where focus goes back when the menu closes on Escape: the More button, or what had focus when it opened. */
    private contextMenuReturnFocus: HTMLElement | null = null;
    /** A key opened the open menu, so the contextmenu event the browser may send after the key is not a second one. */
    private contextMenuFromKey = false;
    /** The pointer that pressed the listing last, so a touch contextmenu event can yield to the long press. */
    private lastPointerType = "";
    private boundContentPointerDown: ((e: PointerEvent) => void) | null = null;
    /** The long press on an item, when longPressMenu or touchDrag is on. */
    private itemGestures: { destroy(): void } | null = null;

    /** The folder a touch drag marks as its drop target. */
    private touchDropMark: { el: HTMLElement; node: FileNode } | null = null;
    /** The open Move to dialog, or null. */
    private moveDialogEl: HTMLElement | null = null;

    constructor(options: FileExplorerOptions)
    {
        if (options.longPressMenu)
        {
            requireGestureRecognizer("longPressMenu");
        }
        if (options.touchDrag)
        {
            requireGestureRecognizer("touchDrag");
        }

        if (options.undoMove && typeof window.showToast !== "function")
        {
            throw new Error(`${LOG_PREFIX} undoMove needs Toast to offer Undo. Load `
                + "components/toast/toast.js before fileexplorer.js, or leave undoMove off.");
        }

        // multiSelect sugar
        if (options.multiSelect && !options.selectable)
        {
            options.selectable = "multi";
        }

        this.opts = Object.assign(
        {
            roots: [] as FileNode[],
            viewMode: "detail" as ViewMode,
            showBreadcrumbs: true,
            showToolbar: true,
            showTreePane: true,
            treePaneWidth: 250,
            treePaneMinWidth: 150,
            treePaneMaxWidth: 500,
            selectable: "multi",
            height: "500px",
            showStatusLine: true,
            sortField: "name" as SortField,
            sortDirection: "asc"
        }, options);

        this.id = "fileexplorer-" + (++instanceCounter);
        this.viewMode = this.opts.viewMode as ViewMode;
        this.sortField = this.opts.sortField as SortField;
        this.sortDir = this.opts.sortDirection as "asc" | "desc";
        this.columns = this.opts.columns || this.getDefaultColumns();

        // Flat mode init
        if (this.opts.items)
        {
            this.flatItems = this.opts.items;
        }
        if (this.opts.breadcrumb)
        {
            this.breadcrumbSegments = this.opts.breadcrumb;
        }

        // Build virtual root
        this.virtualRoot = {
            id: "__root__",
            name: "Home",
            type: "folder",
            children: this.opts.roots ?? []
        };

        this.indexNodes(this.virtualRoot);
        if (this.flatItems) { this.indexFlatItems(this.flatItems); }
        this.currentFolderId = this.virtualRoot.id;
        this.buildDOM();

        logInfo("Initialized with",
            (this.opts.roots ?? []).length, "roots");
    }

    // ====================================================================
    // INDEX MANAGEMENT
    // ====================================================================

    /** Recursively index all nodes for O(1) lookup. */
    private indexNodes(node: FileNode, parentId?: string): void
    {
        this.nodeMap.set(node.id, node);
        if (parentId) { this.parentMap.set(node.id, parentId); }
        if (node.children)
        {
            for (const child of node.children)
            {
                this.indexNodes(child, node.id);
            }
        }
    }

    /** Index flat items into nodeMap for selection/rename lookups. */
    private indexFlatItems(items: FileNode[]): void
    {
        for (const item of items)
        {
            this.nodeMap.set(item.id, item);
        }
    }

    /** Return the default four columns for detail view. */
    private getDefaultColumns(): FileExplorerColumn[]
    {
        return [
            { id: "name", label: "Name", sortable: true },
            { id: "modified", label: "Modified",
              width: "150px", sortable: true },
            { id: "size", label: "Size",
              width: "80px", sortable: true },
            { id: "type", label: "Type",
              width: "100px", sortable: true }
        ];
    }

    // ====================================================================
    // LIFECYCLE
    // ====================================================================

    show(containerOrId: HTMLElement | string): void
    {
        if (this.destroyed) { return; }
        const container = typeof containerOrId === "string"
            ? document.getElementById(containerOrId)
            : containerOrId;
        if (!container)
        {
            // ERR-1. This logged and carried on, so the caller got a
            // handle to a component that was never mounted.
            throw new Error(
                `${LOG_PREFIX} Container "${containerOrId}" was not found. `
                + "Insert the element before showing it.");
        }
        container.appendChild(this.root!);
        this.attachListeners();
        this.renderContent();
        logInfo("Shown in container", this.id);
    }

    hide(): void
    {
        if (this.destroyed || !this.root) { return; }
        this.closeContextMenu();
        this.detachListeners();
        if (this.root.parentElement)
        {
            this.root.parentElement.removeChild(this.root);
        }
    }

    destroy(): void
    {
        if (this.destroyed) { return; }
        this.hide();
        this.destroyed = true;
        this.root = null;
        this.nodeMap.clear();
        this.parentMap.clear();
        this.selection.clear();
        EXPLORER_CHANNELS.forEach((channel) => this.handlers[channel].clear());
        logInfo("Destroyed", this.id);
    }

    getElement(): HTMLElement | null { return this.root; }

    // ====================================================================
    // PUBLIC API
    // ====================================================================

    navigate(folderId: string): void
    {
        if (this.destroyed) { return; }
        const folder = this.nodeMap.get(folderId);
        if (!folder || folder.type !== "folder")
        {
            logWarn("Folder ID not found:", folderId);
            return;
        }
        this.currentFolderId = folderId;
        this.selection.clear();
        this.lastClickedId = null;
        if (this.needsChildren(folder)) { this.loadChildren(folder); }
        else { this.renderContent(); }
        this.updateTreeSelection(folderId);
        const items = this.getCurrentChildren();
        this.announce("Navigated to " + folder.name +
            ", " + items.length + " items");
        logInfo("Navigated to", folder.name,
            "(id:", folderId + ")");
        if (this.opts.onNavigate && !this.restoring) { this.opts.onNavigate(folder); }
        if (!this.restoring) { this.emit("navigate", agentNode(folder)); }
    }

    getSelectedFiles(): FileNode[]
    {
        return Array.from(this.selection)
            .map(id => this.nodeMap.get(id))
            .filter(Boolean) as FileNode[];
    }

    refresh(): void
    {
        if (this.destroyed) { return; }
        this.renderContent();
    }

    setViewMode(mode: ViewMode): void
    {
        if (this.destroyed) { return; }
        this.viewMode = mode;
        this.renderContent();
        this.updateToolbarViewButtons();
        this.announce("Switched to " + mode + " view");
        logInfo("View mode changed to", mode);
        if (this.opts.onViewModeChange && !this.restoring)
        {
            this.opts.onViewModeChange(mode);
        }
    }

    getViewMode(): string { return this.viewMode; }

    getCurrentFolder(): FileNode
    {
        return this.nodeMap.get(this.currentFolderId) || this.virtualRoot;
    }

    getPath(): FileNode[]
    {
        const path: FileNode[] = [];
        let id: string | undefined = this.currentFolderId;
        while (id)
        {
            const node = this.nodeMap.get(id);
            if (node) { path.unshift(node); }
            id = this.parentMap.get(id);
        }
        return path;
    }

    addFile(file: FileNode, parentId: string): void
    {
        if (this.destroyed) { return; }
        const parent = this.nodeMap.get(parentId);
        if (!parent) { return; }
        if (!parent.children) { parent.children = []; }
        parent.children.push(file);
        file.parentId = parentId;
        this.indexNodes(file, parentId);
        if (parentId === this.currentFolderId) { this.renderContent(); }
    }

    removeFile(fileId: string): void
    {
        if (this.destroyed) { return; }
        this.selection.delete(fileId);
        const parentId = this.parentMap.get(fileId);
        if (parentId)
        {
            const parent = this.nodeMap.get(parentId);
            if (parent && parent.children)
            {
                parent.children = parent.children.filter(
                    c => c.id !== fileId);
            }
        }
        this.nodeMap.delete(fileId);
        this.parentMap.delete(fileId);
        if (parentId === this.currentFolderId) { this.renderContent(); }
    }

    updateFile(fileId: string, changes: Partial<FileNode>): void
    {
        if (this.destroyed) { return; }
        const node = this.nodeMap.get(fileId);
        if (!node) { return; }
        Object.assign(node, changes);
        const parentId = this.parentMap.get(fileId);
        if (parentId === this.currentFolderId) { this.renderContent(); }
    }

    setSort(field: SortField, direction: "asc" | "desc"): void
    {
        if (this.destroyed) { return; }
        this.sortField = field;
        this.sortDir = direction;
        this.renderContent();
        this.announce("Sorted by " + field + ", " + direction);
        if (this.opts.onSort && !this.restoring)
        {
            this.opts.onSort(field, direction);
        }
    }

    /** Replace displayed items (flat mode). */
    setItems(items: FileNode[]): void
    {
        if (this.destroyed) { return; }
        this.flatItems = items;
        this.indexFlatItems(items);
        this.selection.clear();
        this.lastClickedId = null;
        this.renderContent();
        logInfo("setItems:", items.length, "items");
    }

    /** Return a copy of the current items. */
    getItems(): FileNode[]
    {
        return [...this.getCurrentChildren()];
    }

    /** Update the breadcrumb path (flat mode). */
    setBreadcrumb(segments: BreadcrumbSegment[]): void
    {
        if (this.destroyed) { return; }
        this.breadcrumbSegments = segments;
        this.renderBreadcrumbs();
    }

    /** Show inline skeleton loading state. */
    showLoading(): void
    {
        if (this.destroyed || !this.listingEl) { return; }
        this.listingEl.innerHTML = "";
        const count = this.viewMode === "grid" ? 6 : 5;
        if (this.viewMode === "grid")
        {
            this.renderGridSkeleton(count);
        }
        else
        {
            this.renderRowSkeleton(count);
        }
    }

    /** Show configurable empty state. */
    showEmpty(
        config?: { icon?: string; title?: string; description?: string }
    ): void
    {
        if (this.destroyed || !this.listingEl) { return; }
        this.listingEl.innerHTML = "";
        this.renderConfiguredEmpty(config);
    }

    /** Select a single item by ID. */
    selectItem(id: string): void
    {
        if (this.destroyed) { return; }
        this.selection.clear();
        this.selection.add(id);
        this.lastClickedId = id;
        this.updateSelectionVisuals();
        this.renderStatusLine();
        this.fireSelectionCallbacks();
    }

    /** Select multiple items by IDs. */
    selectItems(ids: string[]): void
    {
        if (this.destroyed) { return; }
        this.selection.clear();
        for (const id of ids) { this.selection.add(id); }
        this.lastClickedId = ids.length > 0
            ? ids[ids.length - 1] : null;
        this.updateSelectionVisuals();
        this.renderStatusLine();
        this.fireSelectionCallbacks();
    }

    /** Clear all selection. */
    deselectAll(): void
    {
        if (this.destroyed) { return; }
        this.selection.clear();
        this.lastClickedId = null;
        this.updateSelectionVisuals();
        this.renderStatusLine();
        this.fireSelectionCallbacks();
    }

    /** Get selected item IDs. */
    getSelectedIds(): string[]
    {
        return Array.from(this.selection);
    }

    /** Start inline rename on selected or specified item. */
    startRenamePublic(nodeId?: string): void
    {
        if (this.destroyed) { return; }
        const id = nodeId || (this.selection.size > 0
            ? Array.from(this.selection)[0] : null);
        if (!id) { return; }
        const node = this.nodeMap.get(id);
        if (node && (node.readOnly || node.isSystem))
        {
            logWarn("Cannot rename read-only/system item:", id);
            return;
        }
        this.startRename(id);
    }

    /** Focus the listing element for keyboard navigation. */
    focus(): void
    {
        this.listingEl?.focus();
    }

    // ====================================================================
    // DOM BUILDING
    // ====================================================================

    private buildDOM(): void
    {
        this.root = createElement("div", ["fileexplorer"]);
        if (this.opts.touchDrag)
        {
            // A long press lifts an item, so the browser's own callout and text selection must not answer it.
            this.root.classList.add("fileexplorer-touch-drag");
        }
        setAttr(this.root, "role", "region");
        setAttr(this.root, "aria-label", "File Explorer");
        if (this.opts.height)
        {
            this.root.style.height = this.opts.height;
        }
        if (this.opts.cssClass)
        {
            this.root.classList.add(this.opts.cssClass);
        }

        if (this.opts.showToolbar) { this.buildToolbar(); }
        this.buildSplitLayout();
        this.buildLiveRegion();
    }

    private buildToolbar(): void
    {
        this.toolbar = createElement("div", ["fileexplorer-toolbar"]);
        setAttr(this.toolbar, "role", "toolbar");
        setAttr(this.toolbar, "aria-label", "File explorer actions");

        // View mode buttons
        const views: Array<{mode: ViewMode; icon: string; label: string}> = [
            { mode: "grid", icon: "bi-grid-3x3-gap", label: "Grid view" },
            { mode: "list", icon: "bi-list-ul", label: "List view" },
            { mode: "detail", icon: "bi-list-columns-reverse",
              label: "Detail view" }
        ];
        for (const v of views)
        {
            const btn = this.buildToolbarBtn(v.icon, v.label);
            setAttr(btn, "data-view-mode", v.mode);
            if (v.mode === this.viewMode)
            {
                btn.classList.add("fileexplorer-toolbar-btn-active");
            }
            btn.addEventListener("click", () => this.setViewMode(v.mode));
            this.toolbar.appendChild(btn);
        }

        // Separator
        this.toolbar.appendChild(
            createElement("span", ["fileexplorer-toolbar-separator"]));

        // Sort dropdown
        this.buildSortDropdown();

        // Spacer
        const spacer = createElement("span", ["fileexplorer-toolbar-spacer"]);
        this.toolbar.appendChild(spacer);

        // New folder button
        if (this.opts.onCreateFolder)
        {
            const newBtn = this.buildToolbarBtn(
                "bi-folder-plus", "New Folder");
            newBtn.addEventListener("click", () => this.handleCreateFolder());
            this.toolbar.appendChild(newBtn);
        }

        // Upload button
        if (this.opts.onUpload)
        {
            const upBtn = this.buildToolbarBtn("bi-upload", "Upload");
            upBtn.addEventListener("click", () => this.handleUpload());
            this.toolbar.appendChild(upBtn);
        }

        this.root!.appendChild(this.toolbar);
    }

    private buildToolbarBtn(
        iconClass: string, label: string): HTMLElement
    {
        const btn = createElement("button", ["fileexplorer-toolbar-btn"]);
        setAttr(btn, "type", "button");
        setAttr(btn, "title", label);
        setAttr(btn, "aria-label", label);
        const icon = createElement("i", ["bi", iconClass]);
        setAttr(icon, "aria-hidden", "true");
        btn.appendChild(icon);
        return btn;
    }

    private buildSortDropdown(): void
    {
        if (!this.toolbar) { return; }
        const fields: Array<{f: SortField; l: string}> = [
            { f: "name", l: "Name" },
            { f: "modified", l: "Modified" },
            { f: "size", l: "Size" },
            { f: "type", l: "Type" }
        ];

        const select = document.createElement("select");
        select.classList.add("fileexplorer-sort-select");
        setAttr(select, "aria-label", "Sort by");
        for (const f of fields)
        {
            const opt = document.createElement("option");
            opt.value = f.f;
            opt.textContent = f.l;
            if (f.f === this.sortField) { opt.selected = true; }
            select.appendChild(opt);
        }
        select.addEventListener("change", () =>
        {
            this.sortField = select.value as SortField;
            this.renderContent();
        });
        this.toolbar.appendChild(select);

        // Direction toggle
        const dirBtn = this.buildToolbarBtn(
            this.sortDir === "asc" ? "bi-sort-alpha-down" :
                "bi-sort-alpha-up", "Toggle sort direction");
        setAttr(dirBtn, "data-sort-dir", "true");
        dirBtn.addEventListener("click", () =>
        {
            this.sortDir = this.sortDir === "asc" ? "desc" : "asc";
            const icon = dirBtn.querySelector("i");
            if (icon)
            {
                icon.className = "bi " + (this.sortDir === "asc" ?
                    "bi-sort-alpha-down" : "bi-sort-alpha-up");
            }
            this.renderContent();
        });
        this.toolbar.appendChild(dirBtn);
    }

    private buildSplitLayout(): void
    {
        // Build a simple two-pane layout inline (avoids hard dependency)
        this.splitEl = createElement("div", ["fileexplorer-split"]);

        if (this.opts.showTreePane)
        {
            this.treeContainer = createElement("div",
                ["fileexplorer-tree-pane"]);
            this.treeContainer.setAttribute("data-dui-region", "fileexplorer:tree-pane");
            this.treeContainer.style.width =
                (this.opts.treePaneWidth || 250) + "px";
            this.treeContainer.style.minWidth =
                (this.opts.treePaneMinWidth || 150) + "px";
            this.treeContainer.style.maxWidth =
                (this.opts.treePaneMaxWidth || 500) + "px";
            this.splitEl.appendChild(this.treeContainer);

            // Divider
            const divider = createElement("div",
                ["fileexplorer-divider"]);
            this.buildDividerDrag(divider);
            this.splitEl.appendChild(divider);

            this.buildTreeContent();
        }

        this.contentPane = createElement("div",
            ["fileexplorer-content-pane"]);

        if (this.opts.showBreadcrumbs)
        {
            this.breadcrumbsEl = createElement("nav",
                ["fileexplorer-breadcrumbs"]);
            this.breadcrumbsEl.setAttribute("data-dui-region", "fileexplorer:breadcrumbs");
            setAttr(this.breadcrumbsEl, "role", "navigation");
            setAttr(this.breadcrumbsEl, "aria-label", "Breadcrumb");
            this.contentPane.appendChild(this.breadcrumbsEl);
        }

        this.listingEl = createElement("div", ["fileexplorer-listing"]);
        // Canvas anchors name this region rather than counting it (ADR-162).
        this.listingEl.setAttribute("data-dui-region", "fileexplorer:listing");
        setAttr(this.listingEl, "tabindex", "0");
        this.contentPane.appendChild(this.listingEl);

        if (this.opts.showStatusLine)
        {
            this.statusEl = createElement("div", ["fileexplorer-status"]);
            setAttr(this.statusEl, "role", "status");
            this.contentPane.appendChild(this.statusEl);
        }

        this.splitEl.appendChild(this.contentPane);
        this.root!.appendChild(this.splitEl);
    }

    private buildDividerDrag(divider: HTMLElement): void
    {
        let startX = 0;
        let startWidth = 0;

        const onMove = (e: PointerEvent): void =>
        {
            logTrace("pointermove handler:", { x: e.clientX, y: e.clientY });
            if (!this.treeContainer) { return; }
            const delta = e.clientX - startX;
            const newW = Math.max(
                this.opts.treePaneMinWidth || 150,
                Math.min(
                    this.opts.treePaneMaxWidth || 500,
                    startWidth + delta));
            this.treeContainer.style.width = newW + "px";
        };

        // The listeners go first, then the pointer the event names is released. It released pointer 0, which a
        // mouse is not, so the call threw and the pane went on following the mouse (#258).
        const end = (e: PointerEvent): void =>
        {
            document.removeEventListener(
                "pointermove", onMove as EventListener);
            document.removeEventListener("pointerup", onUp as EventListener);
            document.removeEventListener("pointercancel", onCancel as EventListener);
            if (divider.hasPointerCapture(e.pointerId))
            {
                divider.releasePointerCapture(e.pointerId);
            }
        };

        const onUp = (e: PointerEvent): void => end(e);

        // The browser canceled the drag, when it took the gesture for a scroll or a call arrived: the width goes
        // back (TOUCH_EXPERIENCE.md section 9, item 5).
        const onCancel = (e: PointerEvent): void =>
        {
            end(e);
            if (this.treeContainer) { this.treeContainer.style.width = startWidth + "px"; }
            logDebug("Divider drag canceled; the width is back");
        };

        divider.addEventListener("pointerdown", (e: PointerEvent) =>
        {
            e.preventDefault();
            startX = e.clientX;
            startWidth = this.treeContainer
                ? this.treeContainer.offsetWidth : 250;
            divider.setPointerCapture(e.pointerId);
            document.addEventListener(
                "pointermove", onMove as EventListener);
            document.addEventListener("pointerup", onUp as EventListener);
            document.addEventListener("pointercancel", onCancel as EventListener);
        });
    }

    private buildTreeContent(): void
    {
        if (!this.treeContainer) { return; }

        const buildItem = (
            node: FileNode, depth: number): HTMLElement =>
        {
            const row = createElement("div", ["fileexplorer-tree-item"]);
            row.style.paddingLeft = (depth * 16 + 4) + "px";
            setAttr(row, "data-id", node.id);
            setAttr(row, "role", "treeitem");

            const hasSubfolders = node.children
                && node.children.some(c => c.type === "folder");
            if (hasSubfolders)
            {
                const chevron = createElement("i",
                    ["bi", "bi-chevron-right",
                     "fileexplorer-tree-chevron"]);
                setAttr(chevron, "aria-hidden", "true");
                row.appendChild(chevron);
            }
            else
            {
                const sp = createElement("span",
                    ["fileexplorer-tree-spacer"]);
                row.appendChild(sp);
            }

            const icon = createElement("i",
                ["bi", "bi-folder-fill", "fileexplorer-tree-icon"]);
            setAttr(icon, "aria-hidden", "true");
            row.appendChild(icon);

            const label = createElement("span",
                ["fileexplorer-tree-label"], node.name);
            row.appendChild(label);

            row.addEventListener("click", (e) =>
            {
                e.stopPropagation();
                this.navigate(node.id);
                this.highlightTreeItem(node.id);
                this.toggleTreeExpand(row, node);
            });

            return row;
        };

        const buildSubtree = (
            node: FileNode, depth: number, container: HTMLElement): void =>
        {
            const folders = (node.children || []).filter(
                c => c.type === "folder");
            for (const f of folders)
            {
                const item = buildItem(f, depth);
                container.appendChild(item);

                if (f.children && f.children.some(
                    c => c.type === "folder"))
                {
                    const sub = createElement("div",
                        ["fileexplorer-tree-children"]);
                    sub.style.display = "none";
                    buildSubtree(f, depth + 1, sub);
                    container.appendChild(sub);
                }
            }
        };

        const tree = createElement("div", ["fileexplorer-tree"]);
        setAttr(tree, "role", "tree");
        setAttr(tree, "aria-label", "Folder tree");

        // Add root folders
        buildSubtree(this.virtualRoot, 0, tree);
        this.treeContainer.appendChild(tree);
    }

    private toggleTreeExpand(row: HTMLElement, _node: FileNode): void
    {
        const chevron = row.querySelector(".fileexplorer-tree-chevron");
        const next = row.nextElementSibling;
        if (!next || !next.classList.contains(
            "fileexplorer-tree-children")) { return; }

        const isOpen = next.getAttribute("style")?.includes(
            "display: none") ?? true;
        (next as HTMLElement).style.display = isOpen ? "" : "none";
        if (chevron)
        {
            chevron.classList.toggle("bi-chevron-right", !isOpen);
            chevron.classList.toggle("bi-chevron-down", isOpen);
        }
    }

    private highlightTreeItem(id: string): void
    {
        if (!this.treeContainer) { return; }
        const items = this.treeContainer.querySelectorAll(
            ".fileexplorer-tree-item");
        for (const item of items)
        {
            item.classList.toggle("fileexplorer-tree-item-active",
                item.getAttribute("data-id") === id);
        }
    }

    private updateTreeSelection(folderId: string): void
    {
        this.highlightTreeItem(folderId);
    }

    private buildLiveRegion(): void
    {
        this.liveRegion = createElement("div", ["visually-hidden"]);
        setAttr(this.liveRegion, "role", "status");
        setAttr(this.liveRegion, "aria-live", "polite");
        setAttr(this.liveRegion, "aria-atomic", "true");
        this.root!.appendChild(this.liveRegion);
    }

    private updateToolbarViewButtons(): void
    {
        if (!this.toolbar) { return; }
        const btns = this.toolbar.querySelectorAll(
            "[data-view-mode]");
        for (const btn of btns)
        {
            btn.classList.toggle("fileexplorer-toolbar-btn-active",
                btn.getAttribute("data-view-mode") === this.viewMode);
        }
    }

    // ====================================================================
    // CONTENT RENDERING
    // ====================================================================

    private renderContent(): void
    {
        if (!this.listingEl) { return; }
        this.renderBreadcrumbs();
        this.renderListing();
        this.renderStatusLine();
    }

    private renderBreadcrumbs(): void
    {
        if (!this.breadcrumbsEl) { return; }
        this.breadcrumbsEl.innerHTML = "";
        if (this.breadcrumbSegments)
        {
            this.renderFlatBreadcrumbs();
        }
        else
        {
            this.renderTreeBreadcrumbs();
        }
    }

    /** Render breadcrumbs from flat BreadcrumbSegment array. */
    private renderFlatBreadcrumbs(): void
    {
        if (!this.breadcrumbsEl || !this.breadcrumbSegments) { return; }
        const segs = this.breadcrumbSegments;
        for (let i = 0; i < segs.length; i++)
        {
            const seg = segs[i];
            const isLast = i === segs.length - 1;
            if (isLast)
            {
                const span = createElement("span",
                    ["fileexplorer-breadcrumb-current"], seg.label);
                this.breadcrumbsEl.appendChild(span);
            }
            else
            {
                const link = createElement("a",
                    ["fileexplorer-breadcrumb-item"], seg.label);
                setAttr(link, "href", "#");
                link.addEventListener("click", (e) =>
                {
                    e.preventDefault();
                    if (this.opts.onBreadcrumbNavigate)
                    {
                        this.opts.onBreadcrumbNavigate(seg.id);
                    }
                    this.emit("breadcrumb", seg.id);
                });
                this.breadcrumbsEl.appendChild(link);
                this.appendBreadcrumbSep();
            }
        }
    }

    /** Render breadcrumbs from tree path. */
    private renderTreeBreadcrumbs(): void
    {
        if (!this.breadcrumbsEl) { return; }
        const path = this.getPath();
        for (let i = 0; i < path.length; i++)
        {
            const node = path[i];
            const isLast = i === path.length - 1;
            if (i === 0)
            {
                this.renderHomeBreadcrumb(node, isLast);
            }
            else if (isLast)
            {
                const span = createElement("span",
                    ["fileexplorer-breadcrumb-current"], node.name);
                this.breadcrumbsEl.appendChild(span);
            }
            else
            {
                this.appendTreeBreadcrumbLink(node);
            }
            if (!isLast) { this.appendBreadcrumbSep(); }
        }
    }

    /** Append a clickable breadcrumb link for a tree node. */
    private appendTreeBreadcrumbLink(node: FileNode): void
    {
        if (!this.breadcrumbsEl) { return; }
        const link = createElement("a",
            ["fileexplorer-breadcrumb-item"], node.name);
        setAttr(link, "href", "#");
        link.addEventListener("click", (e) =>
        {
            e.preventDefault();
            this.navigate(node.id);
        });
        this.breadcrumbsEl.appendChild(link);
    }

    /** Render the home breadcrumb segment. */
    private renderHomeBreadcrumb(
        node: FileNode, isLast: boolean): void
    {
        if (!this.breadcrumbsEl) { return; }
        const homeIcon = createElement("i",
            ["bi", "bi-house", "fileexplorer-breadcrumb-home"]);
        setAttr(homeIcon, "aria-hidden", "true");
        if (!isLast)
        {
            const link = createElement("a",
                ["fileexplorer-breadcrumb-item"]);
            setAttr(link, "href", "#");
            link.appendChild(homeIcon);
            link.addEventListener("click", (e) =>
            {
                e.preventDefault();
                this.navigate(node.id);
            });
            this.breadcrumbsEl.appendChild(link);
        }
        else
        {
            const span = createElement("span",
                ["fileexplorer-breadcrumb-current"]);
            span.appendChild(homeIcon);
            span.appendChild(createElement("span", [], " Home"));
            this.breadcrumbsEl.appendChild(span);
        }
    }

    /** Append a breadcrumb separator chevron. */
    private appendBreadcrumbSep(): void
    {
        if (!this.breadcrumbsEl) { return; }
        const sep = createElement("i",
            ["bi", "bi-chevron-right",
             "fileexplorer-breadcrumb-separator"]);
        setAttr(sep, "aria-hidden", "true");
        this.breadcrumbsEl.appendChild(sep);
    }

    private renderListing(): void
    {
        if (!this.listingEl) { return; }
        this.listingEl.innerHTML = "";

        const items = this.getSortedItems();
        if (items.length === 0)
        {
            this.renderEmptyState();
            return;
        }

        logDebug("Rendering", items.length,
            "items in", this.viewMode, "view");

        const groups = this.getGroupedItems(items);
        this.renderViewWithGroups(groups);
    }

    /** Get grouped items based on groupBy option. */
    private getGroupedItems(
        items: FileNode[]
    ): Array<{ label: string; items: FileNode[] }>
    {
        const groupBy = this.opts.groupBy;
        if (!groupBy || groupBy === "none")
        {
            return [{ label: "", items }];
        }
        if (typeof groupBy === "function")
        {
            return groupBy(items);
        }
        // 'type-first' — folders, then files by typeLabel
        return this.groupByTypeFirst(items);
    }

    /** Group items: folders first, then files by typeLabel. */
    private groupByTypeFirst(
        items: FileNode[]
    ): Array<{ label: string; items: FileNode[] }>
    {
        const folders = items.filter(i => i.type === "folder");
        const files = items.filter(i => i.type !== "folder");
        const groups: Array<{ label: string; items: FileNode[] }> = [];
        if (folders.length > 0)
        {
            groups.push({
                label: "Folders (" + folders.length + ")",
                items: folders
            });
        }
        const byType = new Map<string, FileNode[]>();
        for (const f of files)
        {
            const tl = f.typeLabel || getFileType(f);
            if (!byType.has(tl)) { byType.set(tl, []); }
            byType.get(tl)!.push(f);
        }
        for (const [tl, items] of byType)
        {
            groups.push({
                label: tl + " (" + items.length + ")",
                items
            });
        }
        return groups;
    }

    /** Render groups dispatching to the active view mode. */
    private renderViewWithGroups(
        groups: Array<{ label: string; items: FileNode[] }>
    ): void
    {
        switch (this.viewMode)
        {
            case "grid":
                this.renderGridWithGroups(groups);
                break;
            case "list":
                this.renderListWithGroups(groups);
                break;
            case "detail":
                this.renderDetailWithGroups(groups);
                break;
        }
    }

    /** Build a group header element. */
    private buildGroupHeader(label: string): HTMLElement
    {
        const h = createElement("div",
            ["fileexplorer-group-header"], label);
        setAttr(h, "role", "heading");
        setAttr(h, "aria-level", "3");
        return h;
    }

    private renderEmptyState(): void
    {
        if (!this.listingEl) { return; }
        this.renderConfiguredEmpty();
    }

    /** Render configurable empty state with optional overrides. */
    private renderConfiguredEmpty(
        config?: { icon?: string; title?: string; description?: string }
    ): void
    {
        if (!this.listingEl) { return; }
        const cfg = Object.assign(
            {},
            this.opts.emptyState || {},
            config || {}
        );
        const empty = createElement("div", ["fileexplorer-empty"]);
        const icon = createElement("i", [...iconClassList(cfg.icon || "bi-folder2-open"), "fileexplorer-empty-icon"]);
        setAttr(icon, "aria-hidden", "true");
        empty.appendChild(icon);

        const title = cfg.title || "This folder is empty";
        const msg = createElement("div",
            ["fileexplorer-empty-message"], title);
        empty.appendChild(msg);

        if (cfg.description)
        {
            const desc = createElement("div",
                ["fileexplorer-empty-description"], cfg.description);
            empty.appendChild(desc);
        }

        if (this.opts.onCreateFolder && !config)
        {
            const link = createElement("a",
                ["fileexplorer-empty-action"], "Create a folder");
            setAttr(link, "href", "#");
            link.addEventListener("click", (e) =>
            {
                e.preventDefault();
                this.handleCreateFolder();
            });
            empty.appendChild(link);
        }

        this.listingEl.appendChild(empty);
        this.announce(title);
    }

    /** Render skeleton shimmer rows for loading state. */
    private renderRowSkeleton(count: number): void
    {
        if (!this.listingEl) { return; }
        for (let i = 0; i < count; i++)
        {
            const row = createElement("div",
                ["fileexplorer-skeleton-row"]);
            row.appendChild(createElement("div",
                ["fileexplorer-skeleton-bar",
                 "fileexplorer-skeleton-bar-icon"]));
            row.appendChild(createElement("div",
                ["fileexplorer-skeleton-bar",
                 "fileexplorer-skeleton-bar-name"]));
            row.appendChild(createElement("div",
                ["fileexplorer-skeleton-bar",
                 "fileexplorer-skeleton-bar-meta"]));
            this.listingEl.appendChild(row);
        }
    }

    /** Render skeleton shimmer cards for grid loading state. */
    private renderGridSkeleton(count: number): void
    {
        if (!this.listingEl) { return; }
        const grid = createElement("div", ["fileexplorer-grid"]);
        for (let i = 0; i < count; i++)
        {
            grid.appendChild(createElement("div",
                ["fileexplorer-skeleton-card"]));
        }
        this.listingEl.appendChild(grid);
    }

    /** Fire both onSelect and onSelectionChange callbacks. */
    private fireSelectionCallbacks(): void
    {
        if (this.restoring) { return; }
        const selected = this.getSelectedFiles();
        if (this.opts.onSelect)
        {
            this.opts.onSelect(selected);
        }
        if (this.opts.onSelectionChange)
        {
            this.opts.onSelectionChange(selected);
        }
        this.emit("select", selected.map(agentNode));
    }

    /** Fires onOpen and then the "open" channel for a file. */
    private openFile(node: FileNode): void
    {
        if (this.opts.onOpen) { this.opts.onOpen(node); }
        this.emit("open", agentNode(node));
    }

    // ====================================================================
    // SURFACE CONTRACT (additive, readiness step 3)
    // ====================================================================

    /**
     * Replaces the folder tree ("roots") or the flat listing ("items") in
     * place. A current folder that is gone goes back to Home, and a selected
     * item that is gone is deselected. Fires nothing.
     */
    setData(slot: string, value: unknown): void
    {
        if (slot === "items")
        {
            this.flatItems = value as FileNode[];
            this.reindex();
        }
        else if (slot === "roots")
        {
            this.virtualRoot.children = value as FileNode[];
            this.reindex();
            this.treeContainer?.replaceChildren();
            this.buildTreeContent();
        }
        else
        {
            throw new Error(`${LOG_PREFIX} setData("${slot}"): the slots are "roots" and "items".`);
        }

        if (!this.nodeMap.has(this.currentFolderId)) { this.currentFolderId = this.virtualRoot.id; }

        [...this.selection].filter((id) => !this.nodeMap.has(id)).forEach((id) => this.selection.delete(id));
        this.renderContent();
        this.updateTreeSelection(this.currentFolderId);
    }

    // ====================================================================
    // LAZY FOLDERS (#69)
    // ====================================================================

    /** True for a tree folder whose children were never given, when onLoadChildren can supply them. */
    private needsChildren(folder: FileNode): boolean
    {
        return !this.flatItems && folder.children === undefined && this.opts.onLoadChildren !== undefined;
    }

    /**
     * Asks onLoadChildren for a folder's contents, shows them, and adds its
     * subfolders to the tree. onLoadChildren was declared and documented as
     * the lazy-load callback but never called (#69). A failure is shown in
     * the listing; opening the folder again asks again.
     */
    private async loadChildren(folder: FileNode): Promise<void>
    {
        this.showLoading();

        if (this.loadingFolders.has(folder.id)) { return; }

        this.loadingFolders.add(folder.id);

        try
        {
            const children = await this.opts.onLoadChildren!(folder);

            if (this.destroyed) { return; }

            folder.children = children;
            children.forEach((child) => this.indexNodes(child, folder.id));
            this.rebuildTree([folder.id]);
            if (this.currentFolderId === folder.id) { this.renderContent(); }
        }
        catch (err)
        {
            logError("onLoadChildren failed for", folder.id, err);
            if (!this.destroyed && this.currentFolderId === folder.id)
            {
                this.showEmpty({ icon: "bi-exclamation-triangle", title: "This folder could not be loaded",
                    description: "Open it again to retry." });
            }
        }
        finally
        {
            this.loadingFolders.delete(folder.id);
        }
    }

    /** Rebuilds the tree pane, keeping the folders that were expanded and expanding `expand`. */
    private rebuildTree(expand: string[]): void
    {
        if (!this.treeContainer) { return; }

        const open = new Set(expand);

        this.treeContainer.querySelectorAll<HTMLElement>(".fileexplorer-tree-children").forEach((sub) =>
        {
            const id = sub.previousElementSibling?.getAttribute("data-id");

            if (id && sub.style.display !== "none") { open.add(id); }
        });
        this.treeContainer.replaceChildren();
        this.buildTreeContent();
        this.treeContainer.querySelectorAll<HTMLElement>(".fileexplorer-tree-item").forEach((row) =>
        {
            const node = this.nodeMap.get(row.getAttribute("data-id") ?? "");

            if (node && open.has(node.id)) { this.toggleTreeExpand(row, node); }
        });
        this.highlightTreeItem(this.currentFolderId);
    }

    /** Rebuilds the lookup maps from the tree and the flat listing. */
    private reindex(): void
    {
        this.nodeMap.clear();
        this.parentMap.clear();
        this.indexNodes(this.virtualRoot);
        if (this.flatItems) { this.indexFlatItems(this.flatItems); }
    }

    /** Subscribes to "select", "open", "navigate" or "breadcrumb"; returns the unsubscribe. */
    on(channel: string, handler: (payload: unknown) => void): () => void
    {
        if (!(EXPLORER_CHANNELS as readonly string[]).includes(channel))
        {
            throw new Error(`${LOG_PREFIX} on("${channel}"): the valid channels are `
                + `${EXPLORER_CHANNELS.map((c) => `"${c}"`).join(", ")}.`);
        }

        const handlers = this.handlers[channel as ExplorerChannel];
        handlers.add(handler);

        return () => { handlers.delete(handler); };
    }

    /** The current folder, the selection, the view mode and the sort. */
    getState(): Record<string, unknown>
    {
        return {
            currentFolderId: this.currentFolderId,
            selectedIds: this.getSelectedIds(),
            viewMode: this.viewMode,
            sortField: this.sortField,
            sortDirection: this.sortDir,
        };
    }

    /** Restores state captured by getState(), or any subset of it, firing no callback. */
    setState(state: Record<string, unknown>): void
    {
        this.restoring = true;

        try
        {
            if (typeof state.currentFolderId === "string") { this.navigate(state.currentFolderId); }

            if (typeof state.viewMode === "string") { this.setViewMode(state.viewMode as ViewMode); }

            if (typeof state.sortField === "string" || typeof state.sortDirection === "string")
            {
                this.setSort((state.sortField ?? this.sortField) as SortField,
                    (state.sortDirection ?? this.sortDir) as "asc" | "desc");
            }

            if (Array.isArray(state.selectedIds)) { this.selectItems(state.selectedIds as string[]); }
        }
        finally
        {
            this.restoring = false;
        }
    }

    /** Calls every handler on a channel, isolating each so one throw cannot starve the rest. */
    private emit(channel: ExplorerChannel, payload: unknown): void
    {
        for (const handler of this.handlers[channel])
        {
            try
            {
                handler(payload);
            }
            catch (err)
            {
                logError(`Channel "${channel}" handler threw:`, err);
            }
        }
    }

    // ====================================================================
    // GRID VIEW
    // ====================================================================

    private renderGridView(items: FileNode[]): void
    {
        if (!this.listingEl) { return; }
        const grid = createElement("div", ["fileexplorer-grid"]);
        setAttr(grid, "role", "grid");
        setAttr(grid, "aria-label", "Files and folders");
        if (this.opts.selectable === "multi")
        {
            setAttr(grid, "aria-multiselectable", "true");
        }

        for (const item of items)
        {
            const card = this.buildGridItem(item);
            grid.appendChild(card);
        }
        this.listingEl.appendChild(grid);
    }

    private buildGridItem(node: FileNode): HTMLElement
    {
        const card = createElement("div", ["fileexplorer-grid-item"]);
        setAttr(card, "data-id", node.id);
        setAttr(card, "role", "gridcell");
        setAttr(card, "tabindex", "-1");
        setAttr(card, "aria-selected",
            this.selection.has(node.id) ? "true" : "false");

        if (this.selection.has(node.id))
        {
            card.classList.add("fileexplorer-grid-item-selected");
        }

        const icon = createElement("i", [...fileIconClasses(node), "fileexplorer-grid-icon"]);
        if (node.type === "folder")
        {
            icon.classList.add("fileexplorer-icon-folder");
        }
        if (node.iconColor) { icon.style.color = node.iconColor; }
        setAttr(icon, "aria-hidden", "true");
        card.appendChild(icon);

        const name = createElement("span",
            ["fileexplorer-grid-name"], node.name);
        setAttr(name, "title", node.name);
        card.appendChild(name);

        this.attachDragListeners(card, node);
        if (this.hasItemMenu())
        {
            card.appendChild(this.buildItemMoreButton());
        }
        return card;
    }

    /** Render grid view with group headers. */
    private renderGridWithGroups(
        groups: Array<{ label: string; items: FileNode[] }>
    ): void
    {
        if (!this.listingEl) { return; }
        for (const group of groups)
        {
            if (group.label)
            {
                this.listingEl.appendChild(
                    this.buildGroupHeader(group.label));
            }
            this.renderGridView(group.items);
        }
    }

    // ====================================================================
    // LIST VIEW
    // ====================================================================

    private renderListView(items: FileNode[]): void
    {
        if (!this.listingEl) { return; }
        const list = createElement("div", ["fileexplorer-list"]);
        setAttr(list, "role", "listbox");
        setAttr(list, "aria-label", "Files and folders");
        if (this.opts.selectable === "multi")
        {
            setAttr(list, "aria-multiselectable", "true");
        }

        for (const item of items)
        {
            const row = this.buildListRow(item);
            list.appendChild(row);
        }
        this.listingEl.appendChild(list);
    }

    private buildListRow(node: FileNode): HTMLElement
    {
        const row = createElement("div", ["fileexplorer-list-row"]);
        setAttr(row, "data-id", node.id);
        setAttr(row, "role", "option");
        setAttr(row, "tabindex", "-1");
        setAttr(row, "aria-selected",
            this.selection.has(node.id) ? "true" : "false");

        if (this.selection.has(node.id))
        {
            row.classList.add("fileexplorer-list-row-selected");
        }

        const icon = createElement("i", [...fileIconClasses(node), "fileexplorer-icon"]);
        if (node.type === "folder")
        {
            icon.classList.add("fileexplorer-icon-folder");
        }
        if (node.iconColor) { icon.style.color = node.iconColor; }
        setAttr(icon, "aria-hidden", "true");
        row.appendChild(icon);

        const name = createElement("span",
            ["fileexplorer-name"], node.name);
        setAttr(name, "title", node.name);
        row.appendChild(name);

        if (node.type === "file")
        {
            const size = createElement("span",
                ["fileexplorer-size"], formatSize(node.size));
            row.appendChild(size);
        }

        this.attachDragListeners(row, node);
        if (this.hasItemMenu())
        {
            row.appendChild(this.buildItemMoreButton());
        }
        return row;
    }

    /** Render list view with group headers. */
    private renderListWithGroups(
        groups: Array<{ label: string; items: FileNode[] }>
    ): void
    {
        if (!this.listingEl) { return; }
        for (const group of groups)
        {
            if (group.label)
            {
                this.listingEl.appendChild(
                    this.buildGroupHeader(group.label));
            }
            this.renderListView(group.items);
        }
    }

    // ====================================================================
    // DETAIL VIEW
    // ====================================================================

    private buildDetailHeader(): HTMLElement
    {
        const header = createElement("div",
            ["fileexplorer-detail-header"]);

        for (const col of this.columns)
        {
            header.appendChild(
                this.buildDetailHeaderCell(col));
        }

        return header;
    }

    /** Build a single header cell for a column. */
    private buildDetailHeaderCell(
        col: FileExplorerColumn): HTMLElement
    {
        const cls = this.getColumnCellClass(col.id);
        const cell = createElement("div",
            ["fileexplorer-detail-header-cell", cls]);
        setAttr(cell, "role", "columnheader");
        if (col.width) { cell.style.width = col.width; }

        const sortable = col.sortable !== false;
        if (sortable)
        {
            const sortState = col.id === this.sortField
                ? (this.sortDir === "asc"
                    ? "ascending" : "descending")
                : "none";
            setAttr(cell, "aria-sort", sortState);
        }

        cell.appendChild(
            createElement("span", [], col.label));
        this.appendSortArrow(cell, col.id);

        if (sortable)
        {
            cell.style.cursor = "pointer";
            cell.addEventListener("click", () =>
            {
                this.handleColumnSort(
                    col.id as SortField);
            });
        }
        return cell;
    }

    /** Append sort arrow icon if column is currently sorted. */
    private appendSortArrow(
        cell: HTMLElement, colId: string): void
    {
        if (colId !== this.sortField) { return; }
        const arrow = createElement("i",
            ["bi", this.sortDir === "asc"
                ? "bi-caret-up-fill" : "bi-caret-down-fill",
             "fileexplorer-detail-header-sort"]);
        setAttr(arrow, "aria-hidden", "true");
        cell.appendChild(arrow);
    }

    /** Map column ID to CSS class for width/alignment. */
    private getColumnCellClass(colId: string): string
    {
        const map: Record<string, string> = {
            name: "fileexplorer-detail-cell-name",
            modified: "fileexplorer-detail-cell-date",
            size: "fileexplorer-detail-cell-size",
            type: "fileexplorer-detail-cell-type"
        };
        return map[colId] || "fileexplorer-detail-cell-custom";
    }

    private buildDetailRow(node: FileNode): HTMLElement
    {
        const row = createElement("div", ["fileexplorer-detail-row"]);
        setAttr(row, "data-id", node.id);
        setAttr(row, "role", "option");
        setAttr(row, "tabindex", "-1");
        setAttr(row, "aria-selected",
            this.selection.has(node.id) ? "true" : "false");

        if (this.selection.has(node.id))
        {
            row.classList.add("fileexplorer-detail-row-selected");
        }

        for (const col of this.columns)
        {
            row.appendChild(
                this.buildDetailCell(col, node));
        }

        this.attachDragListeners(row, node);
        if (this.hasItemMenu())
        {
            row.appendChild(this.buildItemMoreButton());
        }
        return row;
    }

    /** Build a single detail cell from a column definition. */
    private buildDetailCell(
        col: FileExplorerColumn, node: FileNode): HTMLElement
    {
        const cls = this.getColumnCellClass(col.id);
        // A render function wins, on the Name column too (#458)
        if (col.render)
        {
            return this.buildCustomCell(col, node);
        }
        if (col.id === "name")
        {
            return this.buildNameCell(node);
        }
        // Built-in renderers for known columns
        const text = this.getBuiltInCellText(col.id, node);
        const cell = createElement("div",
            ["fileexplorer-detail-cell", cls], text);
        if (col.width)
        {
            cell.style.width = col.width;
            cell.style.flexShrink = "0";
        }
        return cell;
    }

    /** Build the name cell with icon and label. */
    private buildNameCell(node: FileNode): HTMLElement
    {
        const nameCell = createElement("div",
            ["fileexplorer-detail-cell",
             "fileexplorer-detail-cell-name"]);
        const icon = createElement("i", [...fileIconClasses(node), "fileexplorer-icon"]);
        if (node.type === "folder")
        {
            icon.classList.add("fileexplorer-icon-folder");
        }
        if (node.iconColor) { icon.style.color = node.iconColor; }
        setAttr(icon, "aria-hidden", "true");
        nameCell.appendChild(icon);
        const name = createElement("span",
            ["fileexplorer-name"], node.name);
        setAttr(name, "title", node.name);
        nameCell.appendChild(name);
        return nameCell;
    }

    /** Build a cell using a custom render function. */
    private buildCustomCell(
        col: FileExplorerColumn, node: FileNode): HTMLElement
    {
        const cls = this.getColumnCellClass(col.id);
        const cell = createElement("div",
            ["fileexplorer-detail-cell", cls]);
        if (col.width)
        {
            cell.style.width = col.width;
            cell.style.flexShrink = "0";
        }
        const result = col.render!(node);
        if (typeof result === "string")
        {
            cell.textContent = result;
        }
        else
        {
            cell.appendChild(result);
        }
        return cell;
    }

    /** Get text for a built-in column ID. */
    private getBuiltInCellText(
        colId: string, node: FileNode): string
    {
        switch (colId)
        {
            case "modified":
                return formatDate(node.modified);
            case "size":
                return node.type === "folder"
                    ? "--" : formatSize(node.size);
            case "type":
                return getFileType(node);
            case "owner":
                return node.owner || "--";
            default:
                return "--";
        }
    }

    /** Render detail view with group headers. */
    private renderDetailWithGroups(
        groups: Array<{ label: string; items: FileNode[] }>
    ): void
    {
        if (!this.listingEl) { return; }
        const detail = createElement("div", ["fileexplorer-detail"]);
        setAttr(detail, "role", "listbox");
        setAttr(detail, "aria-label", "Files and folders");
        if (this.opts.selectable === "multi")
        {
            setAttr(detail, "aria-multiselectable", "true");
        }
        detail.appendChild(this.buildDetailHeader());
        for (const group of groups)
        {
            if (group.label)
            {
                detail.appendChild(
                    this.buildGroupHeader(group.label));
            }
            for (const item of group.items)
            {
                detail.appendChild(this.buildDetailRow(item));
            }
        }
        this.listingEl.appendChild(detail);
    }

    // ====================================================================
    // SORTING
    // ====================================================================

    private getCurrentChildren(): FileNode[]
    {
        if (this.flatItems) { return this.flatItems; }
        const folder = this.nodeMap.get(this.currentFolderId);
        return folder ? (folder.children || []) : [];
    }

    private getSortedItems(): FileNode[]
    {
        const children = this.getCurrentChildren();
        const folders = children.filter(c => c.type === "folder");
        const files = children.filter(c => c.type === "file");

        const cmp = this.buildSortComparator();
        folders.sort(cmp);
        files.sort(cmp);

        return folders.concat(files);
    }

    private buildSortComparator():
        (a: FileNode, b: FileNode) => number
    {
        const dir = this.sortDir === "asc" ? 1 : -1;
        const field = this.sortField;

        return (a: FileNode, b: FileNode): number =>
        {
            switch (field)
            {
                case "name":
                    return dir * a.name.localeCompare(
                        b.name, undefined, { sensitivity: "base" });
                case "modified":
                {
                    const at = a.modified
                        ? a.modified.getTime() : 0;
                    const bt = b.modified
                        ? b.modified.getTime() : 0;
                    return dir * (at - bt);
                }
                case "size":
                    return dir * ((a.size || 0) - (b.size || 0));
                case "type":
                    return dir * getFileType(a).localeCompare(
                        getFileType(b));
                default:
                    return 0;
            }
        };
    }

    private handleColumnSort(field: SortField): void
    {
        if (field === this.sortField)
        {
            if (this.sortDir === "asc")
            {
                this.sortDir = "desc";
            }
            else
            {
                // Reset
                this.sortField = "name";
                this.sortDir = "asc";
            }
        }
        else
        {
            this.sortField = field;
            this.sortDir = "asc";
        }
        this.renderContent();
        if (this.opts.onSort)
        {
            this.opts.onSort(this.sortField, this.sortDir);
        }
    }

    // ====================================================================
    // STATUS LINE
    // ====================================================================

    private renderStatusLine(): void
    {
        if (!this.statusEl) { return; }
        const items = this.getCurrentChildren();
        const folders = items.filter(c => c.type === "folder").length;
        const files = items.filter(c => c.type === "file").length;
        const parts: string[] = [];
        if (folders > 0) { parts.push(folders + " folder" +
            (folders > 1 ? "s" : "")); }
        if (files > 0) { parts.push(files + " file" +
            (files > 1 ? "s" : "")); }
        const total = parts.join(", ") || "Empty";

        const selCount = this.selection.size;
        const selText = selCount > 0
            ? " | " + selCount + " selected" : "";
        this.statusEl.textContent = total + selText;
    }

    // ====================================================================
    // SELECTION
    // ====================================================================

    private handleItemClick(id: string, e: MouseEvent): void
    {
        const multiMode = this.opts.selectable === "multi";

        if (multiMode && e.ctrlKey)
        {
            // Toggle selection
            if (this.selection.has(id))
            {
                this.selection.delete(id);
            }
            else
            {
                this.selection.add(id);
            }
        }
        else if (multiMode && e.shiftKey && this.lastClickedId)
        {
            // Range selection
            this.selectRange(this.lastClickedId, id);
        }
        else
        {
            // Single selection
            this.selection.clear();
            this.selection.add(id);
        }

        this.lastClickedId = id;
        this.updateSelectionVisuals();
        this.renderStatusLine();
        this.fireSelectionCallbacks();
    }

    private selectRange(fromId: string, toId: string): void
    {
        const items = this.getSortedItems();
        const fromIdx = items.findIndex(i => i.id === fromId);
        const toIdx = items.findIndex(i => i.id === toId);
        if (fromIdx < 0 || toIdx < 0) { return; }

        const start = Math.min(fromIdx, toIdx);
        const end = Math.max(fromIdx, toIdx);
        this.selection.clear();
        for (let i = start; i <= end; i++)
        {
            this.selection.add(items[i].id);
        }
    }

    private updateSelectionVisuals(): void
    {
        if (!this.listingEl) { return; }

        // Grid items
        const gridItems = this.listingEl.querySelectorAll(
            ".fileexplorer-grid-item");
        for (const el of gridItems)
        {
            const id = el.getAttribute("data-id") || "";
            el.classList.toggle(
                "fileexplorer-grid-item-selected",
                this.selection.has(id));
            setAttr(el as HTMLElement, "aria-selected",
                this.selection.has(id) ? "true" : "false");
        }

        // List rows
        const listRows = this.listingEl.querySelectorAll(
            ".fileexplorer-list-row");
        for (const el of listRows)
        {
            const id = el.getAttribute("data-id") || "";
            el.classList.toggle(
                "fileexplorer-list-row-selected",
                this.selection.has(id));
            setAttr(el as HTMLElement, "aria-selected",
                this.selection.has(id) ? "true" : "false");
        }

        // Detail rows
        const detailRows = this.listingEl.querySelectorAll(
            ".fileexplorer-detail-row");
        for (const el of detailRows)
        {
            const id = el.getAttribute("data-id") || "";
            el.classList.toggle(
                "fileexplorer-detail-row-selected",
                this.selection.has(id));
            setAttr(el as HTMLElement, "aria-selected",
                this.selection.has(id) ? "true" : "false");
        }
    }

    // ====================================================================
    // CONTEXT MENU
    // ====================================================================

    /** Resolve context menu items (supports array or function). */
    private resolveContextMenuItems(): FileContextMenuItem[]
    {
        if (!this.opts.contextMenuItems) { return []; }
        if (typeof this.opts.contextMenuItems === "function")
        {
            const sel = this.getSelectedFiles();
            return this.opts.contextMenuItems(
                sel.length > 0 ? sel[0] : null);
        }
        return this.opts.contextMenuItems;
    }

    private showContextMenu(x: number, y: number): void
    {
        const menuItems = [...this.resolveContextMenuItems(), ...this.moveMenuItems()];
        if (menuItems.length === 0) { return; }

        this.closeContextMenu();

        this.contextMenu = createElement("div",
            ["fileexplorer-context-menu"]);
        setAttr(this.contextMenu, "role", "menu");

        for (const item of menuItems)
        {
            const btn = createElement("button",
                ["fileexplorer-context-item"]);
            setAttr(btn, "type", "button");
            setAttr(btn, "role", "menuitem");
            if (item.disabled) { btn.setAttribute("disabled", ""); }

            if (item.icon)
            {
                const icon = createElement("i", [...iconClassList(item.icon), "fileexplorer-context-item-icon"]);
                setAttr(icon, "aria-hidden", "true");
                btn.appendChild(icon);
            }

            const label = createElement("span",
                ["fileexplorer-context-item-label"], item.label);
            btn.appendChild(label);

            if (item.shortcut)
            {
                const hint = createElement("span",
                    ["fileexplorer-context-item-shortcut"],
                    item.shortcut);
                btn.appendChild(hint);
            }

            btn.addEventListener("click", () =>
            {
                this.closeContextMenu();
                item.action(this.getSelectedFiles());
                if (this.opts.onContextMenuAction && item.id !== MOVE_TO_ACTION)
                {
                    const sel = this.getSelectedFiles();
                    this.opts.onContextMenuAction(
                        item.id,
                        sel.length > 0 ? sel[0] : null);
                }
            });

            this.contextMenu.appendChild(btn);

            if (item.separatorAfter)
            {
                this.contextMenu.appendChild(
                    createElement("div",
                        ["fileexplorer-context-separator"]));
            }
        }

        this.contextMenu.style.left = x + "px";
        this.contextMenu.style.top = y + "px";
        this.root!.appendChild(this.contextMenu);
        this.keepMenuInView(this.contextMenu, x, y);
        this.contextMenu.addEventListener("keydown", (e) => this.onContextMenuKeydown(e));
        this.contextMenu.querySelector<HTMLElement>(".fileexplorer-context-item:not([disabled])")?.focus();

        // A press outside closes, for a mouse, a pen and a finger alike: iOS sends no mousedown for a tap
        // (TOUCH_EXPERIENCE.md section 9, item 1).
        setTimeout(() =>
        {
            this.boundDocClick = (e: MouseEvent) =>
            {
                if (this.contextMenu &&
                    !this.contextMenu.contains(e.target as Node))
                {
                    this.closeContextMenu();
                }
            };
            document.addEventListener("pointerdown", this.boundDocClick);
        }, 0);
    }

    /** Moves the menu, placed at (x, y) in the root, back inside the viewport when it runs past an edge. */
    private keepMenuInView(menu: HTMLElement, x: number, y: number): void
    {
        const r = menu.getBoundingClientRect();
        const over = Math.max(0, r.right - window.innerWidth + 4);
        const under = Math.max(0, r.bottom - window.innerHeight + 4);
        menu.style.left = (x - over) + "px";
        menu.style.top = (y - under) + "px";
    }

    /** Arrow keys, Home and End move through the menu. Escape closes it and gives focus back. */
    private onContextMenuKeydown(e: KeyboardEvent): void
    {
        // Chrome autofill sends a keydown with no key (#283).
        if (typeof e.key !== "string") { return; }
        logTrace("keydown handler:", { key: e.key.length > 1 ? e.key : "(char)", ctrl: e.ctrlKey });
        const items = Array.from(this.contextMenu?.querySelectorAll<HTMLElement>(
            ".fileexplorer-context-item:not([disabled])") ?? []);
        const at = items.indexOf(document.activeElement as HTMLElement);
        const go = (i: number): void => { e.preventDefault(); items[(i + items.length) % items.length]?.focus(); };
        switch (e.key)
        {
            case "ArrowDown": go(at + 1); break;
            case "ArrowUp": go(at - 1); break;
            case "Home": go(0); break;
            case "End": go(items.length - 1); break;
            case "Escape":
            {
                e.preventDefault();
                e.stopPropagation();
                const back = this.contextMenuReturnFocus;
                this.closeContextMenu();
                back?.focus();
                break;
            }
        }
    }

    private closeContextMenu(): void
    {
        if (this.contextMenu)
        {
            this.contextMenu.remove();
            this.contextMenu = null;
        }
        if (this.boundDocClick)
        {
            document.removeEventListener("pointerdown", this.boundDocClick);
            this.boundDocClick = null;
        }
        this.contextMenuFromKey = false;
    }

    // ====================================================================
    // INLINE RENAME
    // ====================================================================

    private startRename(nodeId: string): void
    {
        if (!this.opts.onRename || !this.listingEl) { return; }
        const node = this.nodeMap.get(nodeId);
        if (!node) { return; }

        this.renameNodeId = nodeId;

        // Find the name element
        const row = this.listingEl.querySelector(
            `[data-id="${nodeId}"]`);
        if (!row) { return; }

        const nameEl = row.querySelector(
            ".fileexplorer-name, .fileexplorer-grid-name") as
            HTMLElement | null;
        if (!nameEl) { return; }

        const input = document.createElement("input");
        input.type = "text";
        input.classList.add("fileexplorer-rename-input");
        input.value = node.name;
        setAttr(input, "aria-label", "Rename file");

        nameEl.textContent = "";
        nameEl.appendChild(input);
        input.focus();
        input.select();

        const commit = async (): Promise<void> =>
        {
            const newName = input.value.trim();
            if (!newName || newName === node.name)
            {
                this.cancelRename(nodeId);
                return;
            }
            // A rejected answer keeps the old name, as a refusal does (#68). Before, the rejection went unhandled
            // and the rename box stayed open.
            let ok = false;
            try { ok = await this.opts.onRename!(node, newName); }
            catch (err) { logError("onRename failed for", node.id, err); }
            if (ok)
            {
                node.name = newName;
                this.announce("Renamed to " + newName);
            }
            this.renameNodeId = null;
            this.renderContent();
        };

        input.addEventListener("keydown", (e) =>
        {
            logTrace("keydown handler");
            if (e.key === "Enter") { e.preventDefault(); commit(); }
            if (e.key === "Escape")
            {
                e.preventDefault();
                this.cancelRename(nodeId);
            }
        });
        input.addEventListener("blur", () => commit());
    }

    private cancelRename(_nodeId: string): void
    {
        this.renameNodeId = null;
        this.renderContent();
    }

    // ====================================================================
    // TOOLBAR ACTIONS
    // ====================================================================

    private async handleCreateFolder(): Promise<void>
    {
        if (!this.opts.onCreateFolder) { return; }
        const folder = this.getCurrentFolder();
        let newFolder: FileNode | null = null;
        // A rejected answer adds nothing, as null does (#68). Before, the rejection went unhandled.
        try { newFolder = await this.opts.onCreateFolder(folder, "New Folder"); }
        catch (err) { logError("onCreateFolder failed in", folder.id, err); }
        if (newFolder)
        {
            this.addFile(newFolder, folder.id);
            this.startRename(newFolder.id);
        }
    }

    private handleUpload(): void
    {
        if (!this.opts.onUpload) { return; }
        const input = document.createElement("input");
        input.type = "file";
        input.multiple = true;
        input.addEventListener("change", () =>
        {
            if (input.files && input.files.length > 0)
            {
                this.opts.onUpload!(
                    this.getCurrentFolder(), input.files);
            }
        });
        input.click();
    }

    // ====================================================================
    // EVENT LISTENERS
    // ====================================================================

    private attachListeners(): void
    {
        if (!this.listingEl) { return; }

        this.boundContentClick = (e) => this.onContentClick(e);
        this.boundContentDblClick = (e) => this.onContentDblClick(e);
        this.boundContentKeydown = (e) => this.onContentKeydown(e);
        this.boundContentContext = (e) => this.onContentContext(e);

        this.listingEl.addEventListener("click", this.boundContentClick);
        this.listingEl.addEventListener(
            "dblclick", this.boundContentDblClick);
        this.listingEl.addEventListener(
            "keydown", this.boundContentKeydown);
        this.listingEl.addEventListener(
            "contextmenu", this.boundContentContext);

        const listing = this.listingEl;
        this.boundContentPointerDown = (e) => { this.lastPointerType = e.pointerType; };
        listing.addEventListener("pointerdown", this.boundContentPointerDown);
        this.attachItemGestures(listing);
    }

    // ── The long press: the menu, and the touch drag (TOUCH_EXPERIENCE.md section 6.4) ──

    /**
     * Attaches the long press to the listing. With touchDrag, GestureRecognizer's lift drag lifts an item, and a
     * finger that then moves drags it onto a folder; with longPressMenu too, a lift that lets go without moving opens
     * the menu. With longPressMenu alone, a long press opens the menu.
     */
    private attachItemGestures(listing: HTMLElement): void
    {
        this.itemGestures?.destroy();
        this.itemGestures = null;
        const menu = !!this.opts.longPressMenu;
        const drag = !!this.opts.touchDrag && !!this.opts.onDrop;
        const openMenu = menu ? (node: FileNode, x: number, y: number) =>
            this.openItemMenu(this.itemElementFor(node.id), x, y, document.activeElement as HTMLElement | null, false)
            : undefined;
        const nodeAt = (target: EventTarget | null): FileNode | null =>
        {
            const id = target instanceof HTMLElement ? this.findItemElement(target)?.getAttribute("data-id") : null;
            return (id && this.nodeMap.get(id)) || null;
        };
        if (!drag && menu)
        {
            this.itemGestures = window.createGestureRecognizer!(listing, {
                accept: (e: PointerEvent) => e.pointerType === "touch" && nodeAt(e.target) !== null,
                onLongPress: (g) =>
                {
                    const node = nodeAt(g.event.target);
                    if (node)
                    {
                        openMenu!(node, g.x, g.y);
                    }
                },
            });
            return;
        }
        if (!drag)
        {
            return;
        }
        this.itemGestures = window.createLiftDrag!<FileNode>(listing, {
            itemAt: nodeAt,
            canLift: () => true,
            // As a mouse drag does: an item outside the selection becomes the selection, and the selection moves.
            sourcesOf: (node) =>
            {
                if (!this.selection.has(node.id))
                {
                    this.selection.clear();
                    this.selection.add(node.id);
                    this.updateSelectionVisuals();
                }
                return this.getSelectedFiles();
            },
            labelOf: (sources) => (sources.length === 1 ? sources[0].name : `${sources.length} items`),
            setLifted: (sources, lifted) =>
            {
                for (const source of sources)
                {
                    this.itemElementFor(source.id)?.classList.toggle("fileexplorer-lifted", lifted);
                }
            },
            start: (sources) => this.opts.onDragStart?.(sources),
            mark: (x, y, sources) => this.markDropAt(x, y, sources),
            clearMark: () => this.clearTouchDropMark(),
            drop: (sources) => this.dropOnMark(sources),
            onMenu: openMenu,
            scrollElement: () => this.listingEl,
            draggableSelector: ".fileexplorer-grid-item, .fileexplorer-list-row, .fileexplorer-detail-row",
        });
    }

    /** The listing's element for an item, when it is drawn. */
    private itemElementFor(id: string): HTMLElement | null
    {
        return this.listingEl?.querySelector<HTMLElement>(`[data-id="${CSS.escape(id)}"]`) ?? null;
    }

    /** Marks the folder under a point for a touch drag, by the mouse drop's rule: a folder not among the items. */
    private markDropAt(x: number, y: number, sources: FileNode[]): void
    {
        this.clearTouchDropMark();
        const hit = document.elementFromPoint(x, y);
        const el = hit instanceof HTMLElement && this.listingEl?.contains(hit) ? this.findItemElement(hit) : null;
        const id = el?.getAttribute("data-id");
        const node = id ? this.nodeMap.get(id) : undefined;
        if (el && node?.type === "folder" && !sources.some((s) => s.id === node.id))
        {
            el.classList.add("fileexplorer-drop-target");
            this.touchDropMark = { el, node };
        }
    }

    /** Clears a touch drag's drop mark. */
    private clearTouchDropMark(): void
    {
        this.touchDropMark?.el.classList.remove("fileexplorer-drop-target");
        this.touchDropMark = null;
    }

    /** Drops a touch drag's items on the marked folder, through the commit a mouse drop uses. */
    private dropOnMark(sources: FileNode[]): void
    {
        const mark = this.touchDropMark;
        if (mark)
        {
            this.commitMove(mark.node, sources.map((s) => s.id));
            logInfo("Touch drop:", sources.length, "item(s) into", mark.node.name);
        }
    }

    private detachListeners(): void
    {
        if (this.listingEl)
        {
            if (this.boundContentClick)
            {
                this.listingEl.removeEventListener(
                    "click", this.boundContentClick);
            }
            if (this.boundContentDblClick)
            {
                this.listingEl.removeEventListener(
                    "dblclick", this.boundContentDblClick);
            }
            if (this.boundContentKeydown)
            {
                this.listingEl.removeEventListener(
                    "keydown", this.boundContentKeydown);
            }
            if (this.boundContentContext)
            {
                this.listingEl.removeEventListener(
                    "contextmenu", this.boundContentContext);
            }
            if (this.boundContentPointerDown)
            {
                this.listingEl.removeEventListener("pointerdown", this.boundContentPointerDown);
            }
        }
        this.itemGestures?.destroy();
        this.itemGestures = null;
        this.closeContextMenu();
        this.closeMoveDialog();
    }

    // ====================================================================
    // KEY BINDING HELPERS
    // ====================================================================

    private resolveKeyCombo(action: string): string
    {
        return this.opts.keyBindings?.[action]
            ?? DEFAULT_KEY_BINDINGS[action] ?? "";
    }

    private matchesKeyCombo(
        e: KeyboardEvent, action: string
    ): boolean
    {
        const combo = this.resolveKeyCombo(action);
        if (!combo) { return false; }
        const parts = combo.split("+");
        const key = parts[parts.length - 1];
        const needCtrl = parts.includes("Ctrl");
        const needShift = parts.includes("Shift");
        const needAlt = parts.includes("Alt");
        return e.key === key
            && e.ctrlKey === needCtrl
            && e.shiftKey === needShift
            && e.altKey === needAlt;
    }

    // ====================================================================
    // EVENT HANDLERS
    // ====================================================================

    private onContentClick(e: MouseEvent): void
    {
        const target = this.findItemElement(e.target as HTMLElement);
        if (target)
        {
            const id = target.getAttribute("data-id");
            if (id) { this.handleItemClick(id, e); }
        }
        else
        {
            // Click on empty area
            this.selection.clear();
            this.updateSelectionVisuals();
            this.renderStatusLine();
            this.fireSelectionCallbacks();
        }
    }

    private onContentDblClick(e: MouseEvent): void
    {
        const target = this.findItemElement(e.target as HTMLElement);
        if (!target) { return; }
        const id = target.getAttribute("data-id");
        if (!id) { return; }

        const node = this.nodeMap.get(id);
        if (!node) { return; }

        if (node.type === "folder")
        {
            this.navigate(node.id);
        }
        else
        {
            this.openFile(node);
        }
    }

    private onContentKeydown(e: KeyboardEvent): void
    {
        // Chrome autofill sends a keydown with no key (#283).
        if (typeof e.key !== "string") { return; }
        logTrace("keydown handler:", { key: e.key.length > 1 ? e.key : "(char)", ctrl: e.ctrlKey });
        if (this.handleKeyMenu(e)) { return; }
        if (this.handleKeyOpen(e)) { return; }
        if (this.handleKeyRename(e)) { return; }
        if (this.handleKeyDelete(e)) { return; }
        if (this.handleKeyEscape(e)) { return; }
        if (this.handleKeySelectAll(e)) { return; }
        if (this.handleKeyNav(e)) { return; }
        this.handleKeyBackspace(e);
    }

    private handleKeyOpen(e: KeyboardEvent): boolean
    {
        if (!this.matchesKeyCombo(e, "open")) { return false; }
        const selected = this.getSelectedFiles();
        if (selected.length !== 1) { return true; }
        const node = selected[0];
        if (node.type === "folder") { this.navigate(node.id); }
        else { this.openFile(node); }
        return true;
    }

    private handleKeyRename(e: KeyboardEvent): boolean
    {
        if (!this.matchesKeyCombo(e, "rename")) { return false; }
        e.preventDefault();
        const sel = this.getSelectedFiles();
        if (sel.length === 1)
        {
            const node = sel[0];
            if (node.readOnly || node.isSystem) { return true; }
            this.startRename(node.id);
        }
        return true;
    }

    private handleKeyDelete(e: KeyboardEvent): boolean
    {
        if (!this.matchesKeyCombo(e, "delete")) { return false; }
        const sel = this.getSelectedFiles().filter(
            n => !n.readOnly && !n.isSystem);
        if (sel.length > 0 && this.opts.onDelete)
        {
            // A rejected answer deletes nothing, as false does (#68). Before, the rejection went unhandled.
            this.opts.onDelete(sel).then(ok =>
            {
                if (!ok) { return; }
                for (const f of sel) { this.removeFile(f.id); }
                this.announce(sel.length + " items deleted");
            }, (err: unknown) => { logError("onDelete failed for", sel.map((f) => f.id), err); });
        }
        return true;
    }

    private handleKeyEscape(e: KeyboardEvent): boolean
    {
        if (!this.matchesKeyCombo(e, "escape")) { return false; }
        if (this.renameNodeId)
        {
            this.cancelRename(this.renameNodeId);
        }
        else
        {
            this.closeContextMenu();
            this.selection.clear();
            this.updateSelectionVisuals();
            this.renderStatusLine();
        }
        return true;
    }

    private handleKeySelectAll(e: KeyboardEvent): boolean
    {
        if (!this.matchesKeyCombo(e, "selectAll")) { return false; }
        if (this.opts.selectable !== "multi") { return false; }
        e.preventDefault();
        const items = this.getCurrentChildren();
        this.selection.clear();
        for (const item of items) { this.selection.add(item.id); }
        this.updateSelectionVisuals();
        this.renderStatusLine();
        this.fireSelectionCallbacks();
        return true;
    }

    private handleKeyNav(e: KeyboardEvent): boolean
    {
        if (this.matchesKeyCombo(e, "moveDown"))
        {
            e.preventDefault();
            this.navigateItemFocus(1);
            return true;
        }
        if (this.matchesKeyCombo(e, "moveUp"))
        {
            e.preventDefault();
            this.navigateItemFocus(-1);
            return true;
        }
        return false;
    }

    private handleKeyBackspace(e: KeyboardEvent): void
    {
        if (e.key !== "Backspace") { return; }
        // Flat mode: fire onBreadcrumbNavigate with parent segment
        if (this.breadcrumbSegments && this.breadcrumbSegments.length > 1)
        {
            e.preventDefault();
            const parentSeg = this.breadcrumbSegments[
                this.breadcrumbSegments.length - 2];
            if (this.opts.onBreadcrumbNavigate)
            {
                this.opts.onBreadcrumbNavigate(parentSeg.id);
            }
            return;
        }
        const parentId = this.parentMap.get(this.currentFolderId);
        if (parentId)
        {
            e.preventDefault();
            this.navigate(parentId);
        }
    }

    /**
     * Handles a secondary click. With longPressMenu on, a touch opens the menu by the long press, and the contextmenu
     * event some browsers also send for it is ignored, so one menu opens (TOUCH_EXPERIENCE.md section 9, item 8). A
     * key that opened the menu may be followed by a contextmenu event, which is ignored too.
     */
    private onContentContext(e: MouseEvent): void
    {
        e.preventDefault();
        // With touchDrag, the long press lifts an item, and opens no menu on its own either.
        const pressOwnsTouch = this.opts.longPressMenu || (this.opts.touchDrag && !!this.opts.onDrop);
        if ((this.contextMenuFromKey && this.contextMenu) || (pressOwnsTouch && this.lastPointerType === "touch"))
        {
            return;
        }
        const target = this.findItemElement(e.target as HTMLElement);
        this.openItemMenu(target, e.clientX, e.clientY, document.activeElement as HTMLElement | null, false);
    }

    /**
     * Selects an item, unless it is already in the selection, and opens the context menu at a viewport point. Every
     * way in comes here: a secondary click, the More button, a key and a long press. With no item, the menu acts on
     * the selection as it is.
     */
    private openItemMenu(item: HTMLElement | null, x: number, y: number, returnFocus: HTMLElement | null,
        fromKey: boolean): void
    {
        const id = item?.getAttribute("data-id");
        if (id && !this.selection.has(id))
        {
            this.selection.clear();
            this.selection.add(id);
            this.lastClickedId = id;
            this.updateSelectionVisuals();
            this.renderStatusLine();
        }

        const rect = this.root!.getBoundingClientRect();
        this.showContextMenu(x - rect.left, y - rect.top);
        this.contextMenuReturnFocus = returnFocus;
        this.contextMenuFromKey = fromKey;
    }

    /**
     * The More button on an item opens its context menu, so a finger and a mouse reach the commands without a
     * secondary click (TOUCH_EXPERIENCE.md section 8). It is out of the tab order: a key opens the menu for the
     * focused item.
     */
    private buildItemMoreButton(): HTMLElement
    {
        const btn = createElement("button", ["fileexplorer-item-more"]);
        setAttr(btn, "type", "button");
        setAttr(btn, "tabindex", "-1");
        setAttr(btn, "aria-label", "More actions");
        setAttr(btn, "aria-haspopup", "menu");
        btn.appendChild(createElement("i", ["bi", "bi-three-dots"]));
        btn.addEventListener("click", (e) =>
        {
            e.stopPropagation();
            const r = btn.getBoundingClientRect();
            this.openItemMenu(this.findItemElement(btn), r.left, r.bottom, btn, false);
        });
        btn.addEventListener("dblclick", (e) => e.stopPropagation());
        return btn;
    }

    /** Opens the context menu for the focused item, or the first selected one, from Shift+F10 or the Menu key. */
    private handleKeyMenu(e: KeyboardEvent): boolean
    {
        if (!this.matchesKeyCombo(e, "openMenu") && e.key !== "ContextMenu") { return false; }
        e.preventDefault();
        if (!this.hasItemMenu()) { return true; }
        const focused = this.findItemElement(document.activeElement as HTMLElement);
        const first = this.listingEl?.querySelector<HTMLElement>("[data-id][aria-selected='true']") ?? null;
        const item = focused ?? first;
        const r = (item ?? this.listingEl!).getBoundingClientRect();
        this.openItemMenu(item, r.left + 16, item ? r.bottom : r.top + 16,
            document.activeElement as HTMLElement | null, true);
        return true;
    }

    /** Find the closest item element from an event target. */
    private findItemElement(el: HTMLElement): HTMLElement | null
    {
        return el.closest(
            ".fileexplorer-grid-item, " +
            ".fileexplorer-list-row, " +
            ".fileexplorer-detail-row") as HTMLElement | null;
    }

    /** Navigate focus between items in the listing. */
    private navigateItemFocus(direction: number): void
    {
        if (!this.listingEl) { return; }
        const items = this.listingEl.querySelectorAll(
            "[data-id]");
        if (items.length === 0) { return; }

        const currentId = this.lastClickedId ||
            (this.selection.size > 0
                ? Array.from(this.selection)[0] : null);

        let idx = -1;
        if (currentId)
        {
            for (let i = 0; i < items.length; i++)
            {
                if (items[i].getAttribute("data-id") === currentId)
                {
                    idx = i;
                    break;
                }
            }
        }

        let nextIdx = idx + direction;
        if (nextIdx < 0) { nextIdx = 0; }
        if (nextIdx >= items.length) { nextIdx = items.length - 1; }

        const nextId = items[nextIdx].getAttribute("data-id");
        if (nextId)
        {
            this.selection.clear();
            this.selection.add(nextId);
            this.lastClickedId = nextId;
            this.updateSelectionVisuals();
            this.renderStatusLine();
            (items[nextIdx] as HTMLElement).scrollIntoView(
                { block: "nearest" });
            this.fireSelectionCallbacks();
        }
    }

    // ====================================================================
    // DRAG AND DROP
    // ====================================================================

    /** Attach drag-and-drop listeners to an item element. */
    private attachDragListeners(
        el: HTMLElement, node: FileNode): void
    {
        const hasDnd = this.opts.onDragStart
            || this.opts.onDrop || this.opts.onExternalDrop;
        if (!hasDnd) { return; }

        el.setAttribute("draggable", "true");

        el.addEventListener("dragstart", (e: DragEvent) =>
        {
            this.handleDragStart(e, node);
        });
        el.addEventListener("dragend", () =>
        {
            this.dragSourceIds = [];
            el.classList.remove("fileexplorer-dragging");
        });

        if (node.type === "folder")
        {
            this.attachFolderDropListeners(el, node);
        }
    }

    /** Handle drag start: serialize selected IDs. */
    private handleDragStart(
        e: DragEvent, node: FileNode): void
    {
        if (!e.dataTransfer) { return; }
        // Ensure dragged item is selected
        if (!this.selection.has(node.id))
        {
            this.selection.clear();
            this.selection.add(node.id);
            this.updateSelectionVisuals();
        }
        this.dragSourceIds = Array.from(this.selection);
        e.dataTransfer.setData(DND_MIME,
            JSON.stringify(this.dragSourceIds));
        e.dataTransfer.effectAllowed = "move";
        const el = e.target as HTMLElement;
        el.classList.add("fileexplorer-dragging");
        if (this.opts.onDragStart)
        {
            this.opts.onDragStart(this.getSelectedFiles());
        }
    }

    /** Attach dragover/drop listeners to a folder element. */
    private attachFolderDropListeners(
        el: HTMLElement, node: FileNode): void
    {
        el.addEventListener("dragover", (e: DragEvent) =>
        {
            logTrace("dragover handler:", { x: e.clientX, y: e.clientY });
            e.preventDefault();
            el.classList.add("fileexplorer-drop-target");
        });
        el.addEventListener("dragleave", () =>
        {
            el.classList.remove("fileexplorer-drop-target");
        });
        el.addEventListener("drop", (e: DragEvent) =>
        {
            e.preventDefault();
            el.classList.remove("fileexplorer-drop-target");
            this.handleDrop(e, node);
        });
    }

    /** Handle drop event on a folder. */
    // ── Moving without a drag (TOUCH_EXPERIENCE.md section 6.4 and section 8) ──

    /** Whether an item has a context menu to open: the host's items, or Move to when the host hears drops. */
    private hasItemMenu(): boolean
    {
        return !!this.opts.contextMenuItems || !!this.opts.onDrop;
    }

    /** The Move to item, after a line below the host's items, when every selected item may move. */
    private moveMenuItems(): FileContextMenuItem[]
    {
        const sel = this.getSelectedFiles();
        if (!this.opts.onDrop || sel.length === 0 || sel.some((f) => f.readOnly || f.isSystem))
        {
            return [];
        }
        return [{ id: MOVE_TO_ACTION, label: "Move to\u2026", icon: "bi-folder-symlink",
            action: (files) => this.openMoveDialog(files) }];
    }

    /** Hands a move to the host by the callback a drop calls, then offers Undo when undoMove is set. */
    private commitMove(target: FileNode, ids: string[]): void
    {
        if (!this.opts.onDrop)
        {
            return;
        }
        this.opts.onDrop(target, ids);
        const undo = this.opts.undoMove;
        if (!undo)
        {
            return;
        }
        const move: FileMove = { target, ids };
        const one = ids.length === 1 ? this.nodeMap.get(ids[0]) : undefined;
        const what = one ? `\u201c${one.name}\u201d` : `${ids.length} items`;
        window.showToast!({
            message: `Moved ${what} to ${target.name}`,
            actionLabel: "Undo",
            onAction: () =>
            {
                undo(move).then(
                    (ok) => logInfo(ok ? "Move undone" : "The host did not undo the move"),
                    (err: unknown) => logError("undoMove failed", err));
            },
        });
    }

    /**
     * The folders the items may move into: not one of them, not inside one of them, not where they are, not read-only,
     * and not the virtual root.
     */
    private moveTargets(files: FileNode[]): { node: FileNode; depth: number }[]
    {
        const ids = new Set(files.map((f) => f.id));
        const here = new Set(files.map((f) => this.parentMap.get(f.id) ?? ""));
        const depthOf = (id: string): number =>
        {
            let depth = 0;
            for (let p = this.parentMap.get(id); p; p = this.parentMap.get(p)) { depth++; }
            return depth;
        };
        const inside = (id: string): boolean =>
        {
            for (let p: string | undefined = id; p; p = this.parentMap.get(p))
            {
                if (ids.has(p)) { return true; }
            }
            return false;
        };
        const out: { node: FileNode; depth: number }[] = [];
        for (const node of this.nodeMap.values())
        {
            // The virtual root is the tree's frame, not a folder a drop lands on.
            if (node.type === "folder" && node.id !== this.virtualRoot?.id && !inside(node.id) && !here.has(node.id)
                && !node.readOnly)
            {
                out.push({ node, depth: depthOf(node.id) });
            }
        }
        return out;
    }

    /**
     * Opens the Move to dialog: the folders the items may go into, as an indented list. Arrow keys move, Enter or a
     * tap chooses, and Escape or a tap outside cancels. Focus goes back to where it was.
     */
    private openMoveDialog(files: FileNode[]): void
    {
        this.closeMoveDialog();
        const returnFocus = this.contextMenuReturnFocus ?? (document.activeElement as HTMLElement | null);
        const backdrop = createElement("div", ["fileexplorer-moveto-backdrop"]);
        const dialog = createElement("div", ["fileexplorer-moveto"]);
        const titleId = `${this.id}-moveto-title`;
        setAttr(dialog, "role", "dialog");
        setAttr(dialog, "aria-modal", "true");
        setAttr(dialog, "aria-labelledby", titleId);
        const what = files.length === 1 ? `\u201c${files[0].name}\u201d` : `${files.length} items`;
        const title = createElement("div", ["fileexplorer-moveto-title"], `Move ${what} to`);
        title.id = titleId;
        dialog.appendChild(title);

        const list = createElement("div", ["fileexplorer-moveto-list"]);
        setAttr(list, "data-dui-region", "fileexplorer:moveto-list");
        setAttr(list, "role", "listbox");
        setAttr(list, "aria-labelledby", titleId);
        const targets = this.moveTargets(files);
        for (const t of targets)
        {
            const opt = createElement("button", ["fileexplorer-moveto-option"]);
            setAttr(opt, "type", "button");
            setAttr(opt, "role", "option");
            opt.style.paddingLeft = `${8 + t.depth * 16}px`;
            const icon = createElement("i", ["bi", "bi-folder-fill", "fileexplorer-icon-folder"]);
            setAttr(icon, "aria-hidden", "true");
            opt.appendChild(icon);
            opt.appendChild(createElement("span", ["fileexplorer-moveto-label"], t.node.name));
            opt.addEventListener("click", () =>
            {
                this.closeMoveDialog();
                this.commitMove(t.node, files.map((f) => f.id));
                returnFocus?.focus();
            });
            list.appendChild(opt);
        }
        if (targets.length === 0)
        {
            list.appendChild(createElement("div", ["fileexplorer-moveto-empty"],
                "There is no other folder to move to."));
        }
        dialog.appendChild(list);

        const footer = createElement("div", ["fileexplorer-moveto-footer"]);
        const cancel = createElement("button", ["btn", "btn-sm", "btn-outline-secondary", "fileexplorer-moveto-cancel"],
            "Cancel");
        setAttr(cancel, "type", "button");
        const back = (): void =>
        {
            this.closeMoveDialog();
            returnFocus?.focus();
        };
        cancel.addEventListener("click", back);
        footer.appendChild(cancel);
        dialog.appendChild(footer);

        dialog.addEventListener("keydown", (e) =>
        {
            // Chrome autofill sends a keydown with no key (#283).
            if (typeof e.key !== "string") { return; }
            logTrace("keydown handler:", { key: e.key.length > 1 ? e.key : "(char)", ctrl: e.ctrlKey });
            const opts = Array.from(list.querySelectorAll<HTMLElement>(".fileexplorer-moveto-option"));
            const at = opts.indexOf(document.activeElement as HTMLElement);
            if (e.key === "Escape")
            {
                e.preventDefault();
                e.stopPropagation();
                back();
            }
            else if ((e.key === "ArrowDown" || e.key === "ArrowUp") && opts.length > 0)
            {
                e.preventDefault();
                const next = at < 0 ? 0 : (at + (e.key === "ArrowDown" ? 1 : -1) + opts.length) % opts.length;
                opts[next].focus();
            }
        });
        backdrop.addEventListener("pointerdown", (e) =>
        {
            if (e.target === backdrop)
            {
                back();
            }
        });

        backdrop.appendChild(dialog);
        document.body.appendChild(backdrop);
        this.moveDialogEl = backdrop;
        (list.querySelector<HTMLElement>(".fileexplorer-moveto-option") ?? cancel).focus();
    }

    /** Removes the Move to dialog, if open. */
    private closeMoveDialog(): void
    {
        this.moveDialogEl?.remove();
        this.moveDialogEl = null;
    }

    private handleDrop(e: DragEvent, target: FileNode): void
    {
        if (!e.dataTransfer) { return; }
        const raw = e.dataTransfer.getData(DND_MIME);
        if (raw)
        {
            const ids: string[] = JSON.parse(raw);
            // No self-drop
            if (ids.includes(target.id)) { return; }
            this.commitMove(target, ids);
        }
        else if (this.opts.onExternalDrop)
        {
            this.opts.onExternalDrop(target, e.dataTransfer);
        }
    }

    // ====================================================================
    // HELPERS
    // ====================================================================

    private announce(msg: string): void
    {
        if (!this.liveRegion) { return; }
        this.liveRegion.textContent = "";
        requestAnimationFrame(() =>
        {
            if (this.liveRegion)
            {
                this.liveRegion.textContent = msg;
            }
        });
    }
}

// ============================================================================
// FACTORY + GLOBAL EXPORTS
// ============================================================================

/** Create and return a FileExplorer instance. */
export function createFileExplorer(
    containerOrId: HTMLElement | string,
    options: FileExplorerOptions): FileExplorerHandle
{
    const fe = new FileExplorer(options);
    fe.show(containerOrId);
    return fe;
}

window["createFileExplorer"] =
    createFileExplorer;
