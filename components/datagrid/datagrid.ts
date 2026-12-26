/**
 * SPDX-FileCopyrightText: 2026 Priya Vijai Kalyan <priyavijai.kalyan2007@proton.me>
 * SPDX-License-Identifier: MIT
 */
/*
 * ----------------------------------------------------------------------------
 * ⚓ COMPONENT: DataGrid
 * 📜 PURPOSE: High-performance flat data table with sorting, filtering,
 *    pagination, column resize, row selection, inline editing, aggregation,
 *    virtual scrolling, and CSV export.
 * 🔗 RELATES: [[EnterpriseTheme]], [[CustomComponents]]
 * ⚡ FLOW: [Consumer] -> [new DataGrid()] -> [show()] -> [DOM grid]
 * ----------------------------------------------------------------------------
 */

// @entrypoint

// ============================================================================
// INTERFACES
// ============================================================================

/** Describes a single column in the DataGrid. */
export interface DataGridColumn
{
    id: string;
    label: string;
    width?: number;
    minWidth?: number;
    maxWidth?: number;
    sizeHint?: "xs" | "s" | "m" | "l" | "xl";
    resizable?: boolean;
    sortable?: boolean;
    filterable?: boolean;
    filterType?: "text" | "select" | "number-range" | "date-range";
    filterOptions?: Array<{ value: string; label: string }>;
    editable?: boolean;
    editorType?: "text" | "number" | "select" | "date";
    editorOptions?: Array<{ value: string; label: string }>;
    align?: "left" | "center" | "right";
    renderer?: (cell: HTMLElement, row: DataGridRow, value: unknown) => void;
    comparator?: (a: unknown, b: unknown) => number;
    aggregate?: "sum" | "avg" | "count" | "min" | "max"
        | ((values: unknown[]) => string);
    cssClass?: string;
    pinned?: "left" | "right";
    hidden?: boolean;
}

/** Represents a single row in the DataGrid. */
/**
 * ⚓ FUNCTION: toGridRow
 * Normalises an arbitrary record into a DataGridRow.
 *
 * The manifest declares that this component accepts a `collection`, so
 * `setData` must genuinely accept plain records rather than requiring callers
 * to already know the internal `{ id, data }` envelope. A value that is
 * already a DataGridRow passes through untouched, so existing callers of
 * setRows() are unaffected.
 *
 * @param item  - A plain record, or an existing DataGridRow.
 * @param index - Position, used as a fallback id.
 * @returns A DataGridRow.
 */
function toGridRow(item: unknown, index: number): DataGridRow
{
    if (item && typeof item === "object" && "data" in item)
    {
        return item as DataGridRow;
    }

    const record = (item ?? {}) as Record<string, unknown>;
    const id = record.id !== undefined ? String(record.id) : `row-${index}`;

    return { id, data: record };
}

export interface DataGridRow
{
    /** Unique row id. */
    id: string;
    /** The row's cell values, keyed by column id. */
    data: Record<string, unknown>;
    /** Extra CSS classes on the row. */
    cssClass?: string;
    /** Shows the row greyed out, not selectable or editable. */
    disabled?: boolean;
}

/** Sort state entry. */
interface SortEntry
{
    columnId: string;
    direction: "asc" | "desc";
}

/** Configuration options for the DataGrid component. */
export interface DataGridOptions
{
    /** Column definitions, in display order. Required unless adopting; the grid throws without it. */
    columns?: DataGridColumn[];
    /** Initial rows, each { id, data }. Default: none (the empty state shows). Replace later with setRows(). */
    rows?: DataGridRow[];
    /** Rows per page; 0 or less turns paging off and shows every row. Default: 50. */
    pageSize?: number;
    /** Choices offered in the rows-per-page selector. Default: [25, 50, 100, 250]. */
    pageSizeOptions?: number[];
    /** True when the rows are one page loaded by the host; set the total with setTotalRowCount(). Default: false. */
    serverSide?: boolean;
    /** Windowed rendering: "enabled" always, "disabled" never, "auto" above 5000 rows on a page. Default: "auto". */
    virtualScrolling?: "auto" | "enabled" | "disabled";
    /**
     * Row selection on click: "single", "multi" or "checkbox" (multi plus a checkbox column). Default: off.
     * Under a coarse pointer "multi" shows the checkbox column too, because a finger has no Shift or Ctrl.
     */
    selectable?: boolean | "single" | "multi" | "checkbox";
    /** Adds a leading # column of row numbers. Default: false. */
    showRowNumbers?: boolean;
    /** Adds a footer row showing each column's aggregate (see the column's aggregate setting). Default: false. */
    showFooter?: boolean;
    /** Alternating row shading. Default: true; only an explicit false turns it off. */
    striped?: boolean;
    /** Compact rows (24px instead of 32px). Default: false. */
    dense?: boolean;
    /** Lets the user drag column headers to reorder them. Default: true; only an explicit false turns it off. */
    enableColumnReorder?: boolean;
    /**
     * A touch long press on a column header lifts the column, and a finger that then moves drags it onto another
     * header, as a mouse drag does (TOUCH_EXPERIENCE.md section 6.4). It applies where enableColumnReorder is on,
     * and a mouse keeps the HTML drag. The grid scrolls sideways near its left and right edges. It needs
     * gesturerecognizer.js, and the grid throws at creation without it. Default: false.
     */
    touchDrag?: boolean;
    /** True when the host sorts the rows: the grid reports sorts but does not reorder them itself. Default: false. */
    externalSort?: boolean;
    /** True when the host filters the rows: the grid reports filters but does not hide rows itself. Default: false. */
    externalFilter?: boolean;
    /** CSS height of the scrolling area, such as "300px" or "50vh". Default: "400px". */
    height?: string;
    emptyStateOptions?: object;
    /** Extra CSS classes for the grid's root element, space-separated. Default: none. */
    cssClass?: string;
    onSort?: (sorts: SortEntry[]) => void;
    onFilter?: (filters: Record<string, unknown>) => void;
    onPageChange?: (page: number, pageSize: number) => void;
    onCellEdit?: (
        rowId: string, columnId: string,
        oldValue: unknown, newValue: unknown
    ) => boolean | void;
    onRowSelect?: (selectedIds: string[]) => void;
    onRowClick?: (row: DataGridRow) => void;
    onRowDoubleClick?: (row: DataGridRow) => void;
    onColumnResize?: (columnId: string, width: number) => void;
    onColumnReorder?: (columnId: string, newIndex: number) => void;
    onExport?: (format: "csv") => void;
    /** Override default key combos. Keys are action names, values are combo strings. */
    keyBindings?: Partial<Record<string, string>>;
    /**
     * Adopts the read-only table a static page wrote in the container, in place
     * of rendering a grid, and adds sorting, resizing and the grid keyboard
     * model to it. The columns and rows are read from the table, so the data
     * options are ignored. Needs the containerId. Default: false.
     */
    adopt?: boolean;
}

// ============================================================================
// CONSTANTS
// ============================================================================

const LOG_PREFIX = "[DataGrid]";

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

/** Copies an object value so a channel handler cannot mutate the grid's own row data; primitives pass through. */
function cloneJson(value: unknown): unknown
{
    return value !== null && typeof value === "object" ? structuredClone(value) : value;
}

const DEFAULT_COL_WIDTH = 120;
const MIN_COL_WIDTH = 60;
/** The focused row index of the header row, above the first body row (#396). */
const HEADER_ROW = -1;
const SIZE_HINT_WIDTHS: Record<string, number> =
    { xs: 60, s: 100, m: 160, l: 240, xl: 360 };
const DEFAULT_PAGE_SIZE = 50;
const DEFAULT_PAGE_OPTIONS = [25, 50, 100, 250];
// The height the stylesheet draws a row at ($control-height-md). At 32 a virtual row covered 2 px of the next (#270).
const ROW_HEIGHT = 34;
const ROW_HEIGHT_DENSE = 24;
// A finger needs a 44 px target (TOUCH_EXPERIENCE.md section 7). The stylesheet draws rows and the checkbox column at
// this size under the same query coarsePointer() reads, so the virtual rows and the drawn rows agree.
const COARSE_ROW_HEIGHT = 44;
const COARSE_CHECKBOX_COL_WIDTH = 44;
const VIRTUAL_THRESHOLD = 5000;
const VIRTUAL_BUFFER = 20;
const FILTER_DEBOUNCE_MS = 250;
const CHECKBOX_COL_WIDTH = 40;
const ROWNUM_COL_WIDTH = 50;
let instanceCounter = 0;

/** Whether any pointer is coarse, the query the stylesheet sizes rows and the checkbox column by. */
function coarsePointer(): boolean
{
    return typeof window.matchMedia === "function" && window.matchMedia("(any-pointer: coarse)").matches;
}

const DEFAULT_KEY_BINDINGS: Record<string, string> = {
    "moveUp": "ArrowUp",
    "moveDown": "ArrowDown",
    "moveLeft": "ArrowLeft",
    "moveRight": "ArrowRight",
    "editCell": "Enter",
    "home": "Home",
    "end": "End",
    "pageUp": "PageUp",
    "pageDown": "PageDown",
    "selectAll": "Ctrl+a",
    "delete": "Delete",
    "escape": "Escape",
};

// ============================================================================
// PRIVATE HELPERS
// ============================================================================

function createElement(
    tag: string, classes: string[], text?: string): HTMLElement
{
    const el = document.createElement(tag);
    if (classes.length > 0) { el.classList.add(...classes); }
    if (text) { el.textContent = text; }
    return el;
}

function setAttr(el: HTMLElement, name: string, value: string): void
{
    el.setAttribute(name, value);
}

function escapeCSV(value: unknown): string
{
    const str = (value == null) ? "" : String(value);

    if (str.includes(",") || str.includes('"') || str.includes("\n"))
    {
        return '"' + str.replace(/"/g, '""') + '"';
    }

    return str;
}

function defaultCompare(a: unknown, b: unknown): number
{
    if (a == null && b == null) { return 0; }
    if (a == null) { return 1; }
    if (b == null) { return -1; }

    if (typeof a === "number" && typeof b === "number")
    {
        return a - b;
    }

    return String(a).localeCompare(String(b), undefined, { sensitivity: "base" });
}

function formatNumber(n: number): string
{
    return n.toLocaleString();
}

// ============================================================================
// PUBLIC API
// ============================================================================

// @entrypoint

/**
 * The DataGrid surface a factory caller receives.
 *
 * PAT-1. `implements` below is what keeps this in step with the
 * class: remove a member there and the typecheck fails here. Adding
 * one to the class does NOT add it here, which is the point — a new
 * method is API when somebody writes it into this interface.
 */
export interface DataGridHandle
{
    show(containerId: string): void;
    hide(): void;
    destroy(): void;
    getElement(): HTMLElement;
    /**
     * Subscribes to "selection", "sort", "page", "activate" or "cellEdit" ({ rowId, columnId, oldValue, newValue },
     * fired for an applied edit, after onCellEdit). Throws on any other channel. Returns the unsubscribe.
     */
    on(channel: string, handler: (payload: unknown) => void): () => void;
    /** Fills the "rows" slot with plain records or DataGridRows; any other slot throws. */
    setData(slot: string, value: unknown): void;
    /** { sort, page, pageSize, selection }: the view state needed to restore the grid. */
    getState(): Record<string, unknown>;
    /** Restores the keys present in state; partial input is allowed. */
    setState(state: Record<string, unknown>): void;
    setRows(rows: DataGridRow[]): void;
    addRow(row: DataGridRow, index?: number): void;
    removeRow(rowId: string): void;
    updateRow(rowId: string, data: Partial<Record<string, unknown>>): void;
    getRow(rowId: string): DataGridRow | null;
    setTotalRowCount(count: number): void;
    getSelectedRows(): DataGridRow[];
    selectRow(rowId: string): void;
    deselectRow(rowId: string): void;
    selectAll(): void;
    deselectAll(): void;
    setPage(page: number): void;
    getPage(): number;
    getPageCount(): number;
    setPageSize(size: number): void;
    sort(columnId: string, direction?: "asc" | "desc"): void;
    clearSort(): void;
    setFilter(columnId: string, value: unknown): void;
    clearFilters(): void;
    refresh(): void;
    exportCSV(filename?: string): void;
    getColumns(): DataGridColumn[];
    showColumn(columnId: string): void;
    hideColumn(columnId: string): void;
    setColumnWidth(columnId: string, width: number): void;
    scrollToRow(rowId: string): void;
}

export class DataGrid implements DataGridHandle
{
    // -- Configuration
    private readonly instanceId: string;
    // "checkbox" shows the column. So does "multi" under a coarse pointer, where a finger has no Shift or Ctrl to add a
    // row (TOUCH_EXPERIENCE.md section 6.4). Read once, at creation.
    private readonly checkboxColumn: boolean;
    private readonly checkboxColWidth: number;
    // Whether any pointer was coarse at creation. A finger then takes the whole checkbox cell as the box's target.
    private readonly coarse: boolean;
    private options: DataGridOptions;

    // -- Column state
    private columns: DataGridColumn[] = [];

    // -- Data
    private allRows: DataGridRow[] = [];
    private filteredRows: DataGridRow[] = [];
    private sortedRows: DataGridRow[] = [];
    private rowMap = new Map<string, DataGridRow>();

    // -- Sort
    private sortState: SortEntry[] = [];

    // -- Filter
    private filterState: Record<string, unknown> = {};
    private filterTimers: Record<string, ReturnType<typeof setTimeout>> = {};

    // -- Pagination
    private currentPage = 1;
    private pageSize: number;
    private totalRowCount = 0;

    // -- Selection
    private selectedIds = new Set<string>();
    private lastClickedRowId: string | null = null;

    // -- Focus (grid navigation)
    /** The focused row on the page: HEADER_ROW is the header row, which sorts from the keyboard (#396). */
    private focusedRow = 0;
    private focusedCol = 0;

    // -- Editing
    private editState: {
        rowId: string; columnId: string;
        editorEl: HTMLElement; oldValue: unknown;
    } | null = null;

    // -- Virtual scrolling
    private virtualActive = false;
    private renderedVRows = new Map<number, HTMLElement>();
    private rafId: number | null = null;

    // -- DOM
    private rootEl!: HTMLElement;
    private scrollContainerEl!: HTMLElement;
    private headerRowEl!: HTMLElement;
    /** The long-press drag of the column headers, when touchDrag is on. */
    private columnLift: { destroy(): void } | null = null;
    /** The header a touch drag marks as its drop target. */
    private touchDropColumn: DataGridColumn | null = null;
    private filterRowEl: HTMLElement | null = null;
    private bodyEl!: HTMLElement;
    private footerRowEl: HTMLElement | null = null;
    private paginationEl: HTMLElement | null = null;
    private emptyEl: HTMLElement | null = null;
    private liveRegionEl!: HTMLElement;
    private headerCheckboxEl: HTMLInputElement | null = null;

    // -- State
    private destroyed = false;

    // -- Surface contract channel subscribers (ADR-141)
    private readonly channelHandlers =
        new Map<string, Set<(payload: unknown) => void>>();

    // -- Bound handlers
    private readonly boundOnDocClick: (e: MouseEvent) => void;
    private readonly boundOnScroll: () => void;

    constructor(options: DataGridOptions)
    {
        if (options.touchDrag
            && (typeof window.createGestureRecognizer !== "function" || typeof window.createLiftDrag !== "function"))
        {
            // The touch drag takes its long press from GestureRecognizer (TOUCH_EXPERIENCE.md section 9, item 3).
            throw new Error(`${LOG_PREFIX} touchDrag needs GestureRecognizer. Load `
                + "components/gesturerecognizer/gesturerecognizer.js before datagrid.js, or leave touchDrag off.");
        }
        instanceCounter++;
        this.instanceId = `dg-${instanceCounter}`;
        this.options = { ...options };
        this.coarse = coarsePointer();
        this.checkboxColumn = options.selectable === "checkbox" || (options.selectable === "multi" && this.coarse);
        this.checkboxColWidth = this.coarse ? COARSE_CHECKBOX_COL_WIDTH : CHECKBOX_COL_WIDTH;
        if (options.columns === undefined)
        {
            throw new Error(`${LOG_PREFIX} options.columns is required. Pass it when creating the DataGrid.`);
        }
        this.columns = options.columns.map(c => this.resolveColumn(c));
        this.pageSize = options.pageSize ?? DEFAULT_PAGE_SIZE;

        this.initRows(options.rows || []);
        this.processData();

        this.boundOnDocClick = (e) => this.onDocClick(e);
        this.boundOnScroll = () => this.onViewportScroll();
        this.rootEl = this.buildRoot();

        logInfo(`Initialised: ${this.instanceId}`);
        logDebug({
            cols: this.columns.length,
            rows: this.allRows.length,
            pageSize: this.pageSize
        });
    }

    // ========================================================================
    // PUBLIC — LIFECYCLE
    // ========================================================================

    public show(containerId: string): void
    {
        if (this.guardDestroyed("show")) { return; }

        const c = document.getElementById(containerId);

        if (!c)
        {
            // ERR-1. This logged and carried on, so the caller got a
            // handle to a component that was never mounted.
            throw new Error(
                `${LOG_PREFIX} Container "${containerId}" was not found. `
                + "Insert the element before showing it.");
        }

        c.appendChild(this.rootEl);

        // UNUSED-1. `boundOnDocClick` was built in the constructor and
        // never registered, so `onDocClick` — which cancels an open
        // cell editor when the user clicks outside the grid — had never
        // run. The compiler had been reporting the handler as unused
        // since the method was written, and the report was the bug.
        document.addEventListener("click", this.boundOnDocClick);

        this.checkVirtual();
        this.renderBody();
        this.renderFooter();
        this.renderPagination();
    }

    public hide(): void
    {
        if (this.guardDestroyed("hide")) { return; }
        this.cancelEdit();
        document.removeEventListener("click", this.boundOnDocClick);
        this.rootEl.remove();
    }

    public destroy(): void
    {
        if (this.destroyed) { return; }
        this.cancelEdit();
        this.hide();
        this.clearFilterTimers();

        if (this.rafId !== null)
        {
            cancelAnimationFrame(this.rafId);
        }

        this.columnLift?.destroy();
        this.columnLift = null;
        this.channelHandlers.clear();
        this.destroyed = true;
        logDebug(`Destroyed: ${this.instanceId}`);
    }

    public getElement(): HTMLElement { return this.rootEl; }

    // ========================================================================
    // PUBLIC — SURFACE CONTRACT (ADR-141)
    // ========================================================================

    /**
     * ⚓ METHOD: on
     * Subscribes to a declared channel: "selection", "sort", "page",
     * "activate", or "cellEdit".
     *
     * Purely additive. The pre-existing constructor callbacks (onRowSelect,
     * onSort, onPageChange, onRowDoubleClick) keep working exactly as before
     * and still fire FIRST — this adds a surface that can be rebound at
     * runtime, which a callback fixed at construction cannot.
     *
     * @param channel - Channel name.
     * "cellEdit" has no legacy callback of its own: it follows onCellEdit,
     * fires only for an edit that was applied, and carries
     * { rowId, columnId, oldValue, newValue }.
     *
     * @param channel - Channel name.
     * @param handler - Called with the channel payload.
     * @returns An unsubscribe function. Idempotent.
     */
    public on(
        channel: string,
        handler: (payload: unknown) => void): () => void
    {
        let subscribers = this.channelHandlers.get(channel);

        if (!subscribers)
        {
            subscribers = new Set();
            this.channelHandlers.set(channel, subscribers);
        }

        subscribers.add(handler);

        return (): void =>
        {
            this.channelHandlers.get(channel)?.delete(handler);
        };
    }

    /**
     * ⚓ METHOD: setData
     * Fills a declared slot. The grid declares one slot, "rows".
     *
     * @param slot  - Slot name.
     * @param value - Rows to display.
     */
    public setData(slot: string, value: unknown): void
    {
        if (slot !== "rows")
        {
            throw new Error(
                `${LOG_PREFIX} setData: unknown slot "${slot}". `
                + 'This component declares one slot, "rows".');
        }

        this.setRows(
            Array.isArray(value) ? value.map(toGridRow) : []);
    }

    /**
     * ⚓ METHOD: getState
     * Returns the view state needed to restore this grid, limited to the keys
     * declared in its manifest.
     *
     * @returns JSON-serialisable view state.
     */
    public getState(): Record<string, unknown>
    {
        return {
            sort: this.sortState.map(entry => ({ ...entry })),
            page: this.currentPage,
            pageSize: this.pageSize,
            selection: Array.from(this.selectedIds),
        };
    }

    /**
     * ⚓ METHOD: setState
     * Restores view state produced by getState(). Partial input is allowed,
     * so a caller may restore only the keys it cares about.
     *
     * @param state - Previously captured view state.
     */
    public setState(state: Record<string, unknown>): void
    {
        if (Array.isArray(state.sort))
        {
            this.sortState = (state.sort as SortEntry[]).map(e => ({ ...e }));
        }

        if (typeof state.pageSize === "number" && state.pageSize > 0)
        {
            this.pageSize = state.pageSize;
        }

        if (Array.isArray(state.selection))
        {
            this.selectedIds = new Set(state.selection as string[]);
        }

        if (typeof state.page === "number" && state.page > 0)
        {
            this.currentPage = state.page;
        }

        this.processData();
        this.refresh();
    }

    /**
     * ⚓ METHOD: emitChannel
     * Delivers a channel payload.
     *
     * The legacy constructor callback runs FIRST and unguarded — existing
     * consumers registered before this component had channels, and their
     * ordering must not change. Subscribers run afterwards, each isolated so
     * one throwing handler cannot starve the rest.
     *
     * @param channel - Channel name.
     * @param legacy  - Invokes the pre-existing constructor callback.
     * @param payload - Value delivered to channel subscribers.
     */
    private emitChannel(
        channel: string,
        legacy: () => void,
        payload: unknown): void
    {
        legacy();
        this.notifySubscribers(channel, payload);
    }

    /**
     * ⚓ METHOD: notifySubscribers
     * Delivers a channel payload to its subscribers, each isolated so one
     * throwing handler cannot starve the rest.
     *
     * @param channel - Channel name.
     * @param payload - Value delivered to channel subscribers.
     */
    private notifySubscribers(channel: string, payload: unknown): void
    {
        for (const handler of this.channelHandlers.get(channel) ?? [])
        {
            try
            {
                handler(payload);
            }
            catch (err)
            {
                logError(`Channel "${channel}" handler threw`, err);
            }
        }
    }

    // ========================================================================
    // PUBLIC — DATA
    // ========================================================================

    public setRows(rows: DataGridRow[]): void
    {
        if (this.guardDestroyed("setRows")) { return; }
        this.cancelEdit();
        this.initRows(rows);
        this.currentPage = 1;
        this.processData();
        this.fullRender();
    }

    public addRow(row: DataGridRow, index?: number): void
    {
        if (this.guardDestroyed("addRow")) { return; }

        if (index !== undefined)
        {
            this.allRows.splice(index, 0, row);
        }
        else
        {
            this.allRows.push(row);
        }

        this.rowMap.set(row.id, row);
        this.processData();
        this.fullRender();
    }

    public removeRow(rowId: string): void
    {
        if (this.guardDestroyed("removeRow")) { return; }
        this.allRows = this.allRows.filter(r => r.id !== rowId);
        this.rowMap.delete(rowId);
        this.selectedIds.delete(rowId);
        this.processData();
        this.fullRender();
    }

    public updateRow(
        rowId: string, data: Partial<Record<string, unknown>>): void
    {
        if (this.guardDestroyed("updateRow")) { return; }
        const row = this.rowMap.get(rowId);

        if (!row)
        {
            logWarn(`Row not found: ${rowId}`);
            return;
        }

        Object.assign(row.data, data);
        this.processData();
        this.fullRender();
    }

    public getRow(rowId: string): DataGridRow | null
    {
        return this.rowMap.get(rowId) ?? null;
    }

    public setTotalRowCount(count: number): void
    {
        this.totalRowCount = count;
        this.renderPagination();
    }

    // ========================================================================
    // PUBLIC — SELECTION
    // ========================================================================

    public getSelectedRows(): DataGridRow[]
    {
        return Array.from(this.selectedIds)
            .map(id => this.rowMap.get(id))
            .filter((r): r is DataGridRow => r !== undefined);
    }

    public selectRow(rowId: string): void
    {
        if (this.guardDestroyed("selectRow")) { return; }
        const row = this.rowMap.get(rowId);

        if (!row || row.disabled) { return; }

        this.selectedIds.add(rowId);
        this.onSelectionChange();
    }

    public deselectRow(rowId: string): void
    {
        if (this.guardDestroyed("deselectRow")) { return; }
        this.selectedIds.delete(rowId);
        this.onSelectionChange();
    }

    public selectAll(): void
    {
        if (this.guardDestroyed("selectAll")) { return; }
        const pageRows = this.getCurrentPageRows();

        for (const r of pageRows)
        {
            if (!r.disabled) { this.selectedIds.add(r.id); }
        }

        this.onSelectionChange();
    }

    public deselectAll(): void
    {
        if (this.guardDestroyed("deselectAll")) { return; }
        this.selectedIds.clear();
        this.onSelectionChange();
    }

    // ========================================================================
    // PUBLIC — PAGINATION
    // ========================================================================

    public setPage(page: number): void
    {
        if (this.guardDestroyed("setPage")) { return; }
        this.goToPage(page);
    }

    public getPage(): number { return this.currentPage; }

    public getPageCount(): number
    {
        const total = this.options.serverSide
            ? this.totalRowCount
            : this.sortedRows.length;

        return this.pageSize > 0 ? Math.max(1, Math.ceil(total / this.pageSize)) : 1;
    }

    public setPageSize(size: number): void
    {
        if (this.guardDestroyed("setPageSize")) { return; }
        this.pageSize = size;
        this.currentPage = 1;
        this.renderBody();
        this.renderPagination();
        this.emitChannel(
            "page",
            () => this.options.onPageChange?.(1, size),
            { page: 1, pageSize: size });
    }

    // ========================================================================
    // PUBLIC — SORT / FILTER
    // ========================================================================

    public sort(columnId: string, direction?: "asc" | "desc"): void
    {
        if (this.guardDestroyed("sort")) { return; }
        const existing = this.sortState.find(s => s.columnId === columnId);

        if (existing)
        {
            existing.direction = direction || (existing.direction === "asc" ? "desc" : "asc");
        }
        else
        {
            this.sortState = [{ columnId, direction: direction || "asc" }];
        }

        this.afterSort();
    }

    public clearSort(): void
    {
        if (this.guardDestroyed("clearSort")) { return; }
        this.sortState = [];
        this.afterSort();
    }

    public setFilter(columnId: string, value: unknown): void
    {
        if (this.guardDestroyed("setFilter")) { return; }
        this.filterState[columnId] = value;
        this.afterFilter();
    }

    public clearFilters(): void
    {
        if (this.guardDestroyed("clearFilters")) { return; }
        this.filterState = {};
        this.clearFilterInputs();
        this.afterFilter();
        this.announce(`Filters cleared, showing ${this.filteredRows.length} rows`);
    }

    // ========================================================================
    // PUBLIC — VIEW
    // ========================================================================

    public refresh(): void
    {
        if (this.guardDestroyed("refresh")) { return; }
        this.processData();
        this.fullRender();
    }

    public exportCSV(filename?: string): void
    {
        if (this.guardDestroyed("exportCSV")) { return; }
        const csv = this.buildCSVContent();
        this.downloadBlob(csv, filename || "export.csv");
        this.options.onExport?.("csv");
        this.announce("CSV exported");
    }

    public getColumns(): DataGridColumn[]
    {
        return this.columns.map(c => ({ ...c }));
    }

    public showColumn(columnId: string): void
    {
        const col = this.findCol(columnId);
        if (col) { col.hidden = false; this.fullRender(); }
    }

    public hideColumn(columnId: string): void
    {
        const col = this.findCol(columnId);
        if (col) { col.hidden = true; this.fullRender(); }
    }

    public setColumnWidth(columnId: string, width: number): void
    {
        const col = this.findCol(columnId);

        if (col)
        {
            col.width = this.clampWidth(col, width);
            this.updateAllColumnWidths();
        }
    }

    public scrollToRow(rowId: string): void
    {
        if (this.guardDestroyed("scrollToRow")) { return; }
        const el = this.bodyEl.querySelector(`[data-row-id="${rowId}"]`);

        if (el)
        {
            el.scrollIntoView({ block: "nearest" });
        }
        else
        {
            logWarn(`Row not in view: ${rowId}`);
        }
    }

    // ========================================================================
    // BUILDING — ROOT
    // ========================================================================

    private buildRoot(): HTMLElement
    {
        const root = createElement("div", ["datagrid"]);
        setAttr(root, "id", this.instanceId);
        setAttr(root, "role", "grid");
        setAttr(root, "aria-label", "Data grid");

        if (this.options.dense) { root.classList.add("datagrid-dense"); }
        if (this.options.striped !== false) { root.classList.add("datagrid-striped"); }
        if (this.options.cssClass) { root.classList.add(...this.options.cssClass.split(" ")); }

        this.scrollContainerEl = this.buildScrollContainer();
        root.appendChild(this.scrollContainerEl);

        if (this.pageSize > 0)
        {
            this.paginationEl = this.buildPaginationBar();
            root.appendChild(this.paginationEl);
        }

        this.liveRegionEl = createElement("div", ["visually-hidden"]);
        setAttr(this.liveRegionEl, "aria-live", "polite");
        setAttr(this.liveRegionEl, "aria-atomic", "true");
        root.appendChild(this.liveRegionEl);

        return root;
    }

    private buildScrollContainer(): HTMLElement
    {
        const sc = createElement("div", ["datagrid-scroll-container"]);
        // Canvas anchors name this region rather than counting it (ADR-162).
        sc.setAttribute("data-dui-region", "datagrid:scroll-container");
        sc.style.height = this.options.height || "400px";

        this.headerRowEl = this.buildHeaderRow();
        sc.appendChild(this.headerRowEl);
        this.attachColumnLift(this.headerRowEl, sc);

        if (this.hasFilterableColumns())
        {
            this.filterRowEl = this.buildFilterRow();
            sc.appendChild(this.filterRowEl);
        }

        this.bodyEl = createElement("div", ["datagrid-body"]);
        sc.appendChild(this.bodyEl);

        this.emptyEl = createElement("div", ["datagrid-empty"]);
        this.emptyEl.style.display = "none";
        this.emptyEl.textContent = "No data to display";
        sc.appendChild(this.emptyEl);

        if (this.options.showFooter)
        {
            this.footerRowEl = this.buildFooterRow();
            sc.appendChild(this.footerRowEl);
        }

        sc.addEventListener("scroll", this.boundOnScroll);
        sc.addEventListener("keydown", (e) => this.handleKeydown(e));

        return sc;
    }

    // ========================================================================
    // BUILDING — HEADER
    // ========================================================================

    private buildHeaderRow(): HTMLElement
    {
        const row = createElement("div", ["datagrid-header-row"]);
        setAttr(row, "role", "row");

        if (this.checkboxColumn)
        {
            row.appendChild(this.buildHeaderCheckboxCell());
        }

        if (this.options.showRowNumbers)
        {
            row.appendChild(this.buildHeaderCell({
                id: "__rownum__", label: "#",
                width: ROWNUM_COL_WIDTH, sortable: false, resizable: false
            }));
        }

        for (const col of this.getVisibleColumns())
        {
            row.appendChild(this.buildHeaderCell(col));
        }

        return row;
    }

    private buildHeaderCell(col: DataGridColumn): HTMLElement
    {
        const cell = createElement("div", ["datagrid-header-cell"]);
        setAttr(cell, "role", "columnheader");
        setAttr(cell, "data-col-id", col.id);
        this.applyColWidth(cell, col);

        const label = createElement("span", ["datagrid-header-label"], col.label);
        cell.appendChild(label);

        if (col.sortable !== false && col.id !== "__rownum__")
        {
            cell.classList.add("datagrid-header-cell-sortable");
            cell.appendChild(this.buildSortIndicator());
            cell.addEventListener("click", (e) =>
                this.handleHeaderClick(col.id, e.shiftKey));
        }

        if (col.resizable !== false && col.id !== "__rownum__")
        {
            cell.appendChild(this.buildResizeHandle(col));
        }

        if (this.options.enableColumnReorder !== false
            && col.id !== "__rownum__" && col.id !== "__checkbox__")
        {
            this.setupColumnDrag(cell, col);
        }

        return cell;
    }

    private buildHeaderCheckboxCell(): HTMLElement
    {
        const cell = createElement("div", ["datagrid-header-cell", "datagrid-checkbox-cell"]);
        setAttr(cell, "role", "columnheader");
        cell.style.width = `${this.checkboxColWidth}px`;
        cell.style.minWidth = `${this.checkboxColWidth}px`;

        this.headerCheckboxEl = document.createElement("input");
        this.headerCheckboxEl.type = "checkbox";
        this.headerCheckboxEl.classList.add("datagrid-checkbox", "form-check-input");
        setAttr(this.headerCheckboxEl, "aria-label", "Select all");
        this.headerCheckboxEl.addEventListener("change",
            () => this.handleHeaderCheckbox());

        cell.appendChild(this.headerCheckboxEl);
        this.forwardCellClick(cell, this.headerCheckboxEl);
        return cell;
    }

    private buildSortIndicator(): HTMLElement
    {
        const ind = createElement("span", ["datagrid-sort-indicator"]);
        return ind;
    }

    private buildResizeHandle(col: DataGridColumn): HTMLElement
    {
        const handle = createElement("div", ["datagrid-resize-handle"]);

        handle.addEventListener("pointerdown", (e) =>
        {
            e.stopPropagation();
            e.preventDefault();
            this.onResizeStart(e, col);
        });

        return handle;
    }

    // ========================================================================
    // BUILDING — FILTER ROW
    // ========================================================================

    private buildFilterRow(): HTMLElement
    {
        const row = createElement("div", ["datagrid-filter-row"]);

        if (this.checkboxColumn)
        {
            const spacer = createElement("div", ["datagrid-filter-cell"]);
            spacer.style.width = `${this.checkboxColWidth}px`;
            row.appendChild(spacer);
        }

        if (this.options.showRowNumbers)
        {
            const spacer = createElement("div", ["datagrid-filter-cell"]);
            spacer.style.width = `${ROWNUM_COL_WIDTH}px`;
            row.appendChild(spacer);
        }

        for (const col of this.getVisibleColumns())
        {
            row.appendChild(this.buildFilterCell(col));
        }

        return row;
    }

    private buildFilterCell(col: DataGridColumn): HTMLElement
    {
        const cell = createElement("div", ["datagrid-filter-cell"]);
        this.applyColWidth(cell, col);

        if (!col.filterable) { return cell; }

        const type = col.filterType || "text";

        if (type === "text") { cell.appendChild(this.buildTextFilter(col)); }
        else if (type === "select") { cell.appendChild(this.buildSelectFilter(col)); }
        else if (type === "number-range") { this.buildRangeFilter(cell, col, "number"); }
        else if (type === "date-range") { this.buildRangeFilter(cell, col, "date"); }

        return cell;
    }

    private buildTextFilter(col: DataGridColumn): HTMLElement
    {
        const input = document.createElement("input");
        input.type = "text";
        input.classList.add("datagrid-filter-input", "form-control", "form-control-sm");
        input.placeholder = "Filter...";
        setAttr(input, "aria-label", `Filter ${col.label}`);

        input.addEventListener("input", () =>
        {
            logTrace("input handler:", { column: col.id });
            this.debouncedFilter(col.id, input.value);
        });

        return input;
    }

    private buildSelectFilter(col: DataGridColumn): HTMLElement
    {
        const sel = document.createElement("select");
        sel.classList.add("datagrid-filter-select", "form-select", "form-select-sm");
        setAttr(sel, "aria-label", `Filter ${col.label}`);

        const allOpt = document.createElement("option");
        allOpt.value = "";
        allOpt.textContent = "All";
        sel.appendChild(allOpt);

        for (const opt of (col.filterOptions || []))
        {
            const o = document.createElement("option");
            o.value = opt.value;
            o.textContent = opt.label;
            sel.appendChild(o);
        }

        sel.addEventListener("change", () =>
        {
            this.filterState[col.id] = sel.value || undefined;
            this.afterFilter();
        });

        return sel;
    }

    private buildRangeFilter(
        cell: HTMLElement, col: DataGridColumn, inputType: string): void
    {
        const wrap = createElement("div", ["datagrid-filter-range"]);

        const min = document.createElement("input");
        min.type = inputType;
        min.classList.add("datagrid-filter-input", "form-control", "form-control-sm");
        min.placeholder = inputType === "number" ? "Min" : "From";
        setAttr(min, "aria-label", `${col.label} minimum`);

        const max = document.createElement("input");
        max.type = inputType;
        max.classList.add("datagrid-filter-input", "form-control", "form-control-sm");
        max.placeholder = inputType === "number" ? "Max" : "To";
        setAttr(max, "aria-label", `${col.label} maximum`);

        const update = () =>
        {
            logTrace("input handler");
            const val: Record<string, string> = {};
            if (min.value) { val[inputType === "number" ? "min" : "from"] = min.value; }
            if (max.value) { val[inputType === "number" ? "max" : "to"] = max.value; }
            this.debouncedFilter(col.id, Object.keys(val).length > 0 ? val : undefined);
        };

        min.addEventListener("input", update);
        max.addEventListener("input", update);

        wrap.appendChild(min);
        wrap.appendChild(max);
        cell.appendChild(wrap);
    }

    // ========================================================================
    // BUILDING — FOOTER
    // ========================================================================

    private buildFooterRow(): HTMLElement
    {
        const row = createElement("div", ["datagrid-footer-row"]);
        setAttr(row, "role", "row");

        if (this.checkboxColumn)
        {
            const spacer = createElement("div", ["datagrid-footer-cell"]);
            spacer.style.width = `${this.checkboxColWidth}px`;
            row.appendChild(spacer);
        }

        if (this.options.showRowNumbers)
        {
            const spacer = createElement("div", ["datagrid-footer-cell"]);
            spacer.style.width = `${ROWNUM_COL_WIDTH}px`;
            row.appendChild(spacer);
        }

        for (const col of this.getVisibleColumns())
        {
            const cell = createElement("div", ["datagrid-footer-cell"]);
            setAttr(cell, "role", "gridcell");
            setAttr(cell, "data-col-id", col.id);
            this.applyColWidth(cell, col);
            row.appendChild(cell);
        }

        return row;
    }

    // ========================================================================
    // BUILDING — PAGINATION
    // ========================================================================

    private buildPaginationBar(): HTMLElement
    {
        const bar = createElement("div", ["datagrid-pagination"]);
        const nav = createElement("nav", []);
        setAttr(nav, "role", "navigation");
        setAttr(nav, "aria-label", "Pagination");
        bar.appendChild(nav);

        return bar;
    }

    // ========================================================================
    // BUILDING — ROWS & CELLS
    // ========================================================================

    private buildRow(row: DataGridRow, displayIndex: number): HTMLElement
    {
        const el = createElement("div", ["datagrid-row"]);
        setAttr(el, "role", "row");
        setAttr(el, "data-row-id", row.id);
        setAttr(el, "aria-rowindex", String(displayIndex + 2));

        if (row.disabled) { el.classList.add("datagrid-row-disabled"); el.setAttribute("aria-disabled", "true"); }
        if (row.cssClass) { el.classList.add(...row.cssClass.split(" ")); }
        if (this.selectedIds.has(row.id)) { el.classList.add("datagrid-row-selected"); }

        this.applyRowStriping(el, displayIndex);
        this.appendRowCells(el, row, displayIndex);
        this.attachRowEvents(el, row);

        return el;
    }

    private applyRowStriping(el: HTMLElement, index: number): void
    {
        if (this.options.striped !== false)
        {
            el.classList.add(index % 2 === 0 ? "datagrid-row-even" : "datagrid-row-odd");
        }
    }

    private appendRowCells(
        el: HTMLElement, row: DataGridRow, displayIndex: number): void
    {
        if (this.checkboxColumn)
        {
            el.appendChild(this.buildCheckboxCell(row));
        }

        if (this.options.showRowNumbers)
        {
            el.appendChild(this.buildRowNumCell(displayIndex));
        }

        for (const col of this.getVisibleColumns())
        {
            el.appendChild(this.buildCell(row, col));
        }
    }

    private buildCheckboxCell(row: DataGridRow): HTMLElement
    {
        const cell = createElement("div", ["datagrid-cell", "datagrid-checkbox-cell"]);
        setAttr(cell, "role", "gridcell");
        cell.style.width = `${this.checkboxColWidth}px`;
        cell.style.minWidth = `${this.checkboxColWidth}px`;

        const cb = document.createElement("input");
        cb.type = "checkbox";
        cb.classList.add("datagrid-checkbox", "form-check-input");
        cb.checked = this.selectedIds.has(row.id);
        cb.disabled = !!row.disabled;
        setAttr(cb, "aria-label", "Select row");
        setAttr(cb, "role", "checkbox");
        setAttr(cb, "aria-checked", String(cb.checked));

        cb.addEventListener("change", (e) =>
        {
            e.stopPropagation();
            this.handleRowCheckbox(row.id, cb.checked);
        });

        cell.appendChild(cb);
        this.forwardCellClick(cell, cb);
        return cell;
    }

    /**
     * Under a coarse pointer the whole cell is the checkbox's target, so a finger that lands beside the box still
     * toggles it. A mouse click beside the box selects the row, as before.
     */
    private forwardCellClick(cell: HTMLElement, cb: HTMLInputElement): void
    {
        if (!this.coarse)
        {
            return;
        }
        cell.addEventListener("click", (e) =>
        {
            if (e.target === cell) { cb.click(); }
        });
    }

    private buildRowNumCell(index: number): HTMLElement
    {
        const cell = createElement("div", [
            "datagrid-cell", "datagrid-row-number"
        ], String(this.getAbsoluteRowIndex(index) + 1));
        setAttr(cell, "role", "gridcell");
        cell.style.width = `${ROWNUM_COL_WIDTH}px`;
        cell.style.minWidth = `${ROWNUM_COL_WIDTH}px`;
        return cell;
    }

    private buildCell(row: DataGridRow, col: DataGridColumn): HTMLElement
    {
        const cell = createElement("div", ["datagrid-cell"]);
        setAttr(cell, "role", "gridcell");
        setAttr(cell, "data-col-id", col.id);
        setAttr(cell, "tabindex", "-1");
        this.applyColWidth(cell, col);
        this.applyCellAlign(cell, col);

        if (col.cssClass) { cell.classList.add(...col.cssClass.split(" ")); }
        if (col.pinned) { cell.classList.add(`datagrid-cell-pinned-${col.pinned}`); }

        const value = row.data[col.id];

        if (col.renderer)
        {
            col.renderer(cell, row, value);
        }
        else
        {
            cell.textContent = value != null ? String(value) : "";
        }

        if (col.editable && !row.disabled)
        {
            cell.addEventListener("dblclick", () =>
                this.startEdit(row.id, col.id));
        }

        return cell;
    }

    private applyCellAlign(cell: HTMLElement, col: DataGridColumn): void
    {
        if (col.align)
        {
            cell.classList.add(`datagrid-cell-align-${col.align}`);
        }
    }

    // ========================================================================
    // BUILDING — COLUMN DRAG (REORDER)
    // ========================================================================

    private setupColumnDrag(cell: HTMLElement, col: DataGridColumn): void
    {
        setAttr(cell, "draggable", "true");

        cell.addEventListener("dragstart", (e) =>
        {
            if ((e.target as HTMLElement).closest(".datagrid-resize-handle"))
            {
                e.preventDefault();
                return;
            }
            if (!e.dataTransfer) { return; }
            e.dataTransfer.setData("text/plain", col.id);
            cell.classList.add("datagrid-dragging-column");
        });

        cell.addEventListener("dragend", () =>
        {
            cell.classList.remove("datagrid-dragging-column");
            this.removeDropIndicators();
        });

        cell.addEventListener("dragover", (e) =>
        {
            logTrace("dragover handler");
            e.preventDefault();
            this.showDropIndicator(cell);
        });

        cell.addEventListener("drop", (e) =>
        {
            e.preventDefault();
            const sourceId = e.dataTransfer?.getData("text/plain");
            if (sourceId) { this.reorderColumn(sourceId, col.id); }
            this.removeDropIndicators();
        });
    }

    // ========================================================================
    // DATA PROCESSING
    // ========================================================================

    private initRows(rows: DataGridRow[]): void
    {
        this.allRows = [...rows];
        this.rowMap.clear();

        for (const r of this.allRows)
        {
            this.rowMap.set(r.id, r);
        }
    }

    private processData(): void
    {
        this.applyFilters();
        this.applySorts();
        this.updateRowCountAttr();
    }

    private applyFilters(): void
    {
        if (this.options.externalFilter)
        {
            this.filteredRows = [...this.allRows];
            return;
        }

        const activeFilters = Object.entries(this.filterState)
            .filter(([, v]) => v !== undefined && v !== "");

        if (activeFilters.length === 0)
        {
            this.filteredRows = [...this.allRows];
            return;
        }

        this.filteredRows = this.allRows.filter(
            row => this.rowMatchesAllFilters(row, activeFilters)
        );
    }

    private rowMatchesAllFilters(
        row: DataGridRow,
        filters: Array<[string, unknown]>): boolean
    {
        return filters.every(([colId, filterVal]) =>
        {
            const col = this.findCol(colId);
            if (!col) { return true; }

            const cellVal = row.data[colId];
            return this.cellMatchesFilter(cellVal, filterVal, col);
        });
    }

    private cellMatchesFilter(
        cellVal: unknown, filterVal: unknown, col: DataGridColumn): boolean
    {
        const type = col.filterType || "text";

        if (type === "text")
        {
            return String(cellVal ?? "").toLowerCase()
                .includes(String(filterVal).toLowerCase());
        }

        if (type === "select")
        {
            return String(cellVal) === String(filterVal);
        }

        if (type === "number-range")
        {
            return this.matchNumberRange(cellVal, filterVal as Record<string, string>);
        }

        if (type === "date-range")
        {
            return this.matchDateRange(cellVal, filterVal as Record<string, string>);
        }

        return true;
    }

    private matchNumberRange(
        cellVal: unknown, range: Record<string, string>): boolean
    {
        const num = Number(cellVal);
        if (isNaN(num)) { return false; }
        if (range.min && num < Number(range.min)) { return false; }
        if (range.max && num > Number(range.max)) { return false; }
        return true;
    }

    private matchDateRange(
        cellVal: unknown, range: Record<string, string>): boolean
    {
        const str = String(cellVal ?? "");
        if (!str) { return false; }
        if (range.from && str < range.from) { return false; }
        if (range.to && str > range.to) { return false; }
        return true;
    }

    private applySorts(): void
    {
        if (this.options.externalSort || this.sortState.length === 0)
        {
            this.sortedRows = [...this.filteredRows];
            return;
        }

        this.sortedRows = [...this.filteredRows].sort(
            (a, b) => this.chainedComparator(a, b)
        );
    }

    private chainedComparator(a: DataGridRow, b: DataGridRow): number
    {
        for (const s of this.sortState)
        {
            const col = this.findCol(s.columnId);
            const cmp = col?.comparator
                ? col.comparator(a.data[s.columnId], b.data[s.columnId])
                : defaultCompare(a.data[s.columnId], b.data[s.columnId]);

            if (cmp !== 0)
            {
                return s.direction === "asc" ? cmp : -cmp;
            }
        }

        return 0;
    }

    private getCurrentPageRows(): DataGridRow[]
    {
        if (this.pageSize <= 0) { return this.sortedRows; }
        const start = (this.currentPage - 1) * this.pageSize;
        return this.sortedRows.slice(start, start + this.pageSize);
    }

    // ========================================================================
    // RENDERING — BODY
    // ========================================================================

    private renderBody(): void
    {
        this.clearBody();
        const rows = this.getCurrentPageRows();

        if (rows.length === 0)
        {
            this.showEmptyState();
            this.syncTabStop();
            return;
        }

        this.hideEmptyState();
        this.checkVirtual();

        if (this.virtualActive)
        {
            this.setupVirtual(rows);
            this.renderVirtualRows();
        }
        else
        {
            this.renderAllRows(rows);
        }

        this.updateAllColumnWidths();
        this.syncTabStop();
    }

    /**
     * Keeps one tab stop in the grid, so Tab reaches it (#396): the focused cell, or the header of its column when
     * the page has no rows. A render replaces the cells, so it runs after each one. It moves no focus.
     */
    private syncTabStop(): void
    {
        if (this.bodyEl.querySelector("[tabindex=\"0\"]") || this.headerRowEl.querySelector("[tabindex=\"0\"]"))
        {
            return;
        }
        const rows = this.bodyEl.querySelectorAll(".datagrid-row");
        const row = rows[Math.min(Math.max(this.focusedRow, 0), rows.length - 1)];
        const cells = this.focusedRow === HEADER_ROW || !row
            ? this.headerFocusCells()
            : Array.from(row.querySelectorAll<HTMLElement>(".datagrid-cell[data-col-id]"));
        const cell = cells[Math.min(this.focusedCol, cells.length - 1)];
        if (cell) { setAttr(cell, "tabindex", "0"); }
    }

    private clearBody(): void
    {
        while (this.bodyEl.firstChild)
        {
            this.bodyEl.removeChild(this.bodyEl.firstChild);
        }

        this.bodyEl.style.height = "";
        this.bodyEl.style.position = "";
        this.renderedVRows.clear();
    }

    private renderAllRows(rows: DataGridRow[]): void
    {
        for (let i = 0; i < rows.length; i++)
        {
            this.bodyEl.appendChild(this.buildRow(rows[i], i));
        }
    }

    private showEmptyState(): void
    {
        if (this.emptyEl) { this.emptyEl.style.display = ""; }
    }

    private hideEmptyState(): void
    {
        if (this.emptyEl) { this.emptyEl.style.display = "none"; }
    }

    // ========================================================================
    // RENDERING — FOOTER
    // ========================================================================

    private renderFooter(): void
    {
        if (!this.footerRowEl) { return; }

        const aggs = this.calculateAggregates();
        const cells = this.footerRowEl.querySelectorAll(
            ".datagrid-footer-cell[data-col-id]"
        );

        cells.forEach(cell =>
        {
            const colId = cell.getAttribute("data-col-id") || "";
            cell.textContent = aggs[colId] ?? "";
        });
    }

    // ========================================================================
    // RENDERING — PAGINATION
    // ========================================================================

    private renderPagination(): void
    {
        if (!this.paginationEl) { return; }

        const nav = this.paginationEl.querySelector("nav");
        if (!nav) { return; }

        while (nav.firstChild) { nav.removeChild(nav.firstChild); }

        const total = this.options.serverSide
            ? this.totalRowCount : this.sortedRows.length;
        const pageCount = this.getPageCount();

        nav.appendChild(this.buildPageInfo(total));
        nav.appendChild(this.buildPageButtons(pageCount));

        const actions = createElement("div", ["datagrid-pagination-actions"]);
        actions.appendChild(this.buildPageSizeSelect());
        actions.appendChild(this.buildExportBtn());
        nav.appendChild(actions);
    }

    private buildPageInfo(total: number): HTMLElement
    {
        const info = createElement("span", ["datagrid-pagination-info"]);

        if (total === 0)
        {
            info.textContent = "No rows";
        }
        else
        {
            const start = (this.currentPage - 1) * this.pageSize + 1;
            const end = Math.min(this.currentPage * this.pageSize, total);
            info.textContent = `Showing ${formatNumber(start)}-${formatNumber(end)} of ${formatNumber(total)}`;
        }

        return info;
    }

    private buildPageButtons(pageCount: number): HTMLElement
    {
        const wrap = createElement("div", ["datagrid-pagination-pages"]);

        this.addPageBtn(wrap, "<", this.currentPage - 1, this.currentPage <= 1);
        this.addPageNumbers(wrap, pageCount);
        this.addPageBtn(wrap, ">", this.currentPage + 1, this.currentPage >= pageCount);

        return wrap;
    }

    private addPageBtn(
        wrap: HTMLElement, label: string, page: number, disabled: boolean): void
    {
        const btn = createElement("button", [
            "datagrid-pagination-btn", "btn", "btn-outline-secondary", "btn-sm"
        ], label);
        setAttr(btn, "type", "button");

        if (label === "<") { setAttr(btn, "aria-label", "Previous page"); }
        if (label === ">") { setAttr(btn, "aria-label", "Next page"); }

        if (disabled) { btn.setAttribute("disabled", ""); }
        else { btn.addEventListener("click", () => this.goToPage(page)); }

        wrap.appendChild(btn);
    }

    private addPageNumbers(wrap: HTMLElement, pageCount: number): void
    {
        const pages = this.getPageRange(pageCount);

        for (const p of pages)
        {
            if (p === -1)
            {
                wrap.appendChild(createElement("span", ["datagrid-pagination-ellipsis"], "..."));
                continue;
            }

            const btn = createElement("button", [
                "datagrid-pagination-btn", "btn", "btn-sm",
                p === this.currentPage ? "btn-primary" : "btn-outline-secondary"
            ], String(p));

            setAttr(btn, "type", "button");
            setAttr(btn, "aria-label", `Page ${p}`);

            if (p === this.currentPage)
            {
                btn.classList.add("datagrid-pagination-btn-active");
                setAttr(btn, "aria-current", "page");
            }
            else
            {
                btn.addEventListener("click", () => this.goToPage(p));
            }

            wrap.appendChild(btn);
        }
    }

    private getPageRange(total: number): number[]
    {
        if (total <= 7) { return Array.from({ length: total }, (_, i) => i + 1); }

        const c = this.currentPage;
        const pages: number[] = [1];

        if (c > 3) { pages.push(-1); }

        const start = Math.max(2, c - 1);
        const end = Math.min(total - 1, c + 1);

        for (let i = start; i <= end; i++) { pages.push(i); }

        if (c < total - 2) { pages.push(-1); }
        pages.push(total);

        return pages;
    }

    private buildPageSizeSelect(): HTMLElement
    {
        const sel = document.createElement("select");
        sel.classList.add("datagrid-pagination-size", "form-select", "form-select-sm");
        setAttr(sel, "aria-label", "Rows per page");

        const opts = this.options.pageSizeOptions || DEFAULT_PAGE_OPTIONS;

        for (const size of opts)
        {
            const o = document.createElement("option");
            o.value = String(size);
            o.textContent = String(size);
            if (size === this.pageSize) { o.selected = true; }
            sel.appendChild(o);
        }

        sel.addEventListener("change", () => this.setPageSize(Number(sel.value)));
        return sel;
    }

    private buildExportBtn(): HTMLElement
    {
        const btn = createElement("button", [
            "datagrid-pagination-export", "btn", "btn-outline-secondary", "btn-sm"
        ]);
        setAttr(btn, "type", "button");

        const icon = createElement("i", ["bi", "bi-download"]);
        btn.appendChild(icon);
        btn.appendChild(document.createTextNode(" Export"));
        btn.addEventListener("click", () => this.exportCSV());

        return btn;
    }

    // ========================================================================
    // RENDERING — COLUMN WIDTHS
    // ========================================================================

    /** Resolve sizeHint into explicit width/minWidth on a column copy. */
    private resolveColumn(src: DataGridColumn): DataGridColumn
    {
        const col = { ...src };
        if (col.sizeHint && !col.width)
        {
            col.width = SIZE_HINT_WIDTHS[col.sizeHint] ?? DEFAULT_COL_WIDTH;
        }
        if (col.sizeHint && col.minWidth == null)
        {
            col.minWidth = SIZE_HINT_WIDTHS[col.sizeHint] ?? MIN_COL_WIDTH;
        }
        return col;
    }

    private updateAllColumnWidths(): void
    {
        for (const col of this.getVisibleColumns())
        {
            const cells = this.rootEl.querySelectorAll(
                `[data-col-id="${col.id}"]`
            );
            cells.forEach(c => this.applyColWidth(c as HTMLElement, col));
        }
    }

    private applyColWidth(el: HTMLElement, col: DataGridColumn): void
    {
        const w = col.width || DEFAULT_COL_WIDTH;
        el.style.width = `${w}px`;
        el.style.minWidth = `${w}px`;
        el.style.maxWidth = `${w}px`;
    }

    private updateRowCountAttr(): void
    {
        if (!this.rootEl) { return; }
        setAttr(this.rootEl, "aria-rowcount", String(this.sortedRows.length));
        setAttr(this.rootEl, "aria-colcount",
            String(this.getVisibleColumns().length));
    }

    // ========================================================================
    // RENDERING — HEADER SORT STATE
    // ========================================================================

    private updateHeaderSort(): void
    {
        const cells = this.headerRowEl.querySelectorAll(".datagrid-header-cell");

        cells.forEach(cell =>
        {
            const colId = cell.getAttribute("data-col-id");
            const ind = cell.querySelector(".datagrid-sort-indicator");
            if (!ind || !colId) { return; }

            const entry = this.sortState.find(s => s.columnId === colId);
            this.applySortStyle(cell as HTMLElement, ind as HTMLElement, entry);
        });
    }

    private applySortStyle(
        cell: HTMLElement, ind: HTMLElement, entry?: SortEntry): void
    {
        cell.classList.toggle("datagrid-header-cell-sorted", !!entry);

        if (entry)
        {
            ind.textContent = entry.direction === "asc" ? "\u25B2" : "\u25BC";
            setAttr(cell, "aria-sort", entry.direction === "asc" ? "ascending" : "descending");
        }
        else
        {
            ind.textContent = "";
            setAttr(cell, "aria-sort", "none");
        }
    }

    // ========================================================================
    // SORTING
    // ========================================================================

    private handleHeaderClick(colId: string, shiftKey: boolean): void
    {
        if (shiftKey)
        {
            this.toggleMultiSort(colId);
        }
        else
        {
            this.toggleSingleSort(colId);
        }

        this.afterSort();
    }

    private toggleSingleSort(colId: string): void
    {
        const existing = this.sortState.length === 1
            && this.sortState[0].columnId === colId
            ? this.sortState[0] : null;

        if (!existing)
        {
            this.sortState = [{ columnId: colId, direction: "asc" }];
        }
        else if (existing.direction === "asc")
        {
            existing.direction = "desc";
        }
        else
        {
            this.sortState = [];
        }
    }

    private toggleMultiSort(colId: string): void
    {
        const idx = this.sortState.findIndex(s => s.columnId === colId);

        if (idx === -1)
        {
            this.sortState.push({ columnId: colId, direction: "asc" });
        }
        else if (this.sortState[idx].direction === "asc")
        {
            this.sortState[idx].direction = "desc";
        }
        else
        {
            this.sortState.splice(idx, 1);
        }
    }

    private afterSort(): void
    {
        this.applySorts();
        this.currentPage = 1;
        this.renderBody();
        this.renderFooter();
        this.renderPagination();
        this.updateHeaderSort();
        this.emitChannel(
            "sort",
            () => this.options.onSort?.(this.sortState),
            this.sortState.map(entry => ({ ...entry })));
        this.announceSortState();
    }

    private announceSortState(): void
    {
        if (this.sortState.length === 0)
        {
            this.announce("Sort cleared");
            return;
        }

        const desc = this.sortState.map(s =>
        {
            const col = this.findCol(s.columnId);
            return `${col?.label || s.columnId} ${s.direction}`;
        }).join(", ");

        this.announce(`Sorted by ${desc}`);
    }

    // ========================================================================
    // FILTERING
    // ========================================================================

    private debouncedFilter(colId: string, value: unknown): void
    {
        if (this.filterTimers[colId])
        {
            clearTimeout(this.filterTimers[colId]);
        }

        this.filterTimers[colId] = setTimeout(() =>
        {
            this.filterState[colId] = value || undefined;
            this.afterFilter();
        }, FILTER_DEBOUNCE_MS);
    }

    private afterFilter(): void
    {
        this.processData();
        this.currentPage = 1;
        this.renderBody();
        this.renderFooter();
        this.renderPagination();
        this.options.onFilter?.(this.filterState);
        this.announce(`${this.filteredRows.length} rows match filter`);
    }

    private clearFilterInputs(): void
    {
        if (!this.filterRowEl) { return; }

        this.filterRowEl.querySelectorAll("input").forEach(
            (el) => { (el as HTMLInputElement).value = ""; });
        this.filterRowEl.querySelectorAll("select").forEach(
            (el) => { (el as HTMLSelectElement).selectedIndex = 0; });
    }

    private clearFilterTimers(): void
    {
        for (const key of Object.keys(this.filterTimers))
        {
            clearTimeout(this.filterTimers[key]);
        }

        this.filterTimers = {};
    }

    // ========================================================================
    // PAGINATION
    // ========================================================================

    private goToPage(page: number): void
    {
        const clamped = Math.max(1, Math.min(page, this.getPageCount()));

        if (clamped === this.currentPage) { return; }

        this.currentPage = clamped;
        this.cancelEdit();
        this.renderBody();
        this.renderPagination();
        this.emitChannel(
            "page",
            () => this.options.onPageChange?.(clamped, this.pageSize),
            { page: clamped, pageSize: this.pageSize });
        this.announce(`Page ${clamped} of ${this.getPageCount()}`);
    }

    // ========================================================================
    // SELECTION
    // ========================================================================

    private attachRowEvents(el: HTMLElement, row: DataGridRow): void
    {
        el.addEventListener("click", (e) =>
        {
            if ((e.target as HTMLElement).closest(this.coarse ? ".datagrid-checkbox-cell" : ".datagrid-checkbox"))
            {
                return;
            }

            this.handleRowClick(row, e);
        });

        el.addEventListener("dblclick", () =>
        {
            this.emitChannel(
                "activate",
                () => this.options.onRowDoubleClick?.(row),
                row);
        });
    }

    private handleRowClick(row: DataGridRow, e: MouseEvent): void
    {
        this.options.onRowClick?.(row);

        if (!this.options.selectable || row.disabled) { return; }

        const mode = this.options.selectable;

        if (mode === "single")
        {
            this.selectedIds.clear();
            this.selectedIds.add(row.id);
        }
        else if (mode === "multi" || mode === "checkbox")
        {
            this.handleMultiSelect(row, e);
        }

        this.lastClickedRowId = row.id;
        this.onSelectionChange();
    }

    private handleMultiSelect(row: DataGridRow, e: MouseEvent): void
    {
        if (e.shiftKey && this.lastClickedRowId)
        {
            this.selectRange(this.lastClickedRowId, row.id);
        }
        else if (e.ctrlKey || e.metaKey)
        {
            this.toggleSelection(row.id);
        }
        else
        {
            this.selectedIds.clear();
            this.selectedIds.add(row.id);
        }
    }

    private selectRange(fromId: string, toId: string): void
    {
        const pageRows = this.getCurrentPageRows();
        const fromIdx = pageRows.findIndex(r => r.id === fromId);
        const toIdx = pageRows.findIndex(r => r.id === toId);
        const start = Math.min(fromIdx, toIdx);
        const end = Math.max(fromIdx, toIdx);

        for (let i = start; i <= end; i++)
        {
            if (i >= 0 && i < pageRows.length && !pageRows[i].disabled)
            {
                this.selectedIds.add(pageRows[i].id);
            }
        }
    }

    private toggleSelection(rowId: string): void
    {
        if (this.selectedIds.has(rowId))
        {
            this.selectedIds.delete(rowId);
        }
        else
        {
            this.selectedIds.add(rowId);
        }
    }

    private handleRowCheckbox(rowId: string, checked: boolean): void
    {
        if (checked) { this.selectedIds.add(rowId); }
        else { this.selectedIds.delete(rowId); }
        this.onSelectionChange();
    }

    private handleHeaderCheckbox(): void
    {
        if (!this.headerCheckboxEl) { return; }

        if (this.headerCheckboxEl.checked) { this.selectAll(); }
        else { this.deselectAll(); }
    }

    private onSelectionChange(): void
    {
        this.updateRowSelectionStyles();
        this.updateHeaderCheckboxState();
        this.emitChannel(
            "selection",
            () => this.options.onRowSelect?.(Array.from(this.selectedIds)),
            this.getSelectedRows());
        this.announce(`${this.selectedIds.size} rows selected`);
    }

    private updateRowSelectionStyles(): void
    {
        this.bodyEl.querySelectorAll(".datagrid-row").forEach(row =>
        {
            const id = row.getAttribute("data-row-id") || "";
            row.classList.toggle("datagrid-row-selected", this.selectedIds.has(id));

            const cb = row.querySelector<HTMLInputElement>(".datagrid-checkbox");
            if (cb) { cb.checked = this.selectedIds.has(id); }
        });
    }

    private updateHeaderCheckboxState(): void
    {
        if (!this.headerCheckboxEl) { return; }

        const pageRows = this.getCurrentPageRows().filter(r => !r.disabled);
        const selectedCount = pageRows.filter(
            r => this.selectedIds.has(r.id)).length;

        this.headerCheckboxEl.checked = selectedCount === pageRows.length
            && pageRows.length > 0;
        this.headerCheckboxEl.indeterminate = selectedCount > 0
            && selectedCount < pageRows.length;
    }

    // ========================================================================
    // INLINE EDITING
    // ========================================================================

    private startEdit(rowId: string, colId: string): void
    {
        this.cancelEdit();
        const col = this.findCol(colId);
        const row = this.rowMap.get(rowId);

        if (!col || !row || !col.editable || row.disabled) { return; }

        const cellEl = this.bodyEl.querySelector(
            `[data-row-id="${rowId}"] [data-col-id="${colId}"]`
        ) as HTMLElement | null;

        if (!cellEl) { return; }

        const oldValue = row.data[colId];
        const editor = this.createEditor(col, oldValue);
        cellEl.textContent = "";
        cellEl.appendChild(editor);
        cellEl.classList.add("datagrid-cell-editing");

        this.editState = { rowId, columnId: colId, editorEl: editor, oldValue };
        this.focusEditor(editor);
    }

    private createEditor(col: DataGridColumn, value: unknown): HTMLElement
    {
        const type = col.editorType || "text";

        if (type === "select")
        {
            return this.createSelectEditor(col, value);
        }

        const input = document.createElement("input");
        input.type = type;
        input.classList.add("datagrid-editor", "form-control", "form-control-sm");
        input.value = value != null ? String(value) : "";

        input.addEventListener("keydown", (e) => this.handleEditorKey(e));
        input.addEventListener("blur", () => this.commitEdit());

        return input;
    }

    private createSelectEditor(
        col: DataGridColumn, value: unknown): HTMLElement
    {
        const sel = document.createElement("select");
        sel.classList.add("datagrid-editor", "form-select", "form-select-sm");

        for (const opt of (col.editorOptions || []))
        {
            const o = document.createElement("option");
            o.value = opt.value;
            o.textContent = opt.label;
            if (String(value) === opt.value) { o.selected = true; }
            sel.appendChild(o);
        }

        sel.addEventListener("keydown", (e) => this.handleEditorKey(e));
        sel.addEventListener("blur", () => this.commitEdit());
        sel.addEventListener("change", () => this.commitEdit());

        return sel;
    }

    private focusEditor(editor: HTMLElement): void
    {
        requestAnimationFrame(() =>
        {
            (editor as HTMLInputElement).focus();

            if (editor instanceof HTMLInputElement && editor.type !== "date")
            {
                editor.select();
            }
        });
    }

    private commitEdit(): void
    {
        if (!this.editState) { return; }

        const { rowId, columnId, editorEl, oldValue } = this.editState;
        const newValue = (editorEl as HTMLInputElement).value;
        this.editState = null;

        const result = this.options.onCellEdit?.(
            rowId, columnId, oldValue, newValue);

        if (result === false)
        {
            this.revertCell(rowId, columnId, oldValue);
            return;
        }

        const row = this.rowMap.get(rowId);
        if (row) { row.data[columnId] = newValue; }

        this.refreshCellContent(rowId, columnId, newValue);
        this.renderFooter();
        this.announce(`${this.findCol(columnId)?.label} updated to ${newValue}`);

        // The edit is applied (onCellEdit did not veto it), so subscribers hear it, after onCellEdit.
        this.notifySubscribers("cellEdit", { rowId, columnId, oldValue: cloneJson(oldValue), newValue });
    }

    private cancelEdit(): void
    {
        if (!this.editState) { return; }

        const { rowId, columnId, oldValue } = this.editState;
        this.editState = null;
        this.revertCell(rowId, columnId, oldValue);
    }

    private revertCell(
        rowId: string, colId: string, value: unknown): void
    {
        this.refreshCellContent(rowId, colId, value);
    }

    private refreshCellContent(
        rowId: string, colId: string, value: unknown): void
    {
        const cellEl = this.bodyEl.querySelector(
            `[data-row-id="${rowId}"] [data-col-id="${colId}"]`
        ) as HTMLElement | null;

        if (!cellEl) { return; }

        cellEl.classList.remove("datagrid-cell-editing");
        cellEl.textContent = value != null ? String(value) : "";
    }

    private handleEditorKey(e: KeyboardEvent): void
    {
        // Chrome autofill sends a keydown with no key (#283).
        if (typeof e.key !== "string") { return; }
        logTrace("keydown handler:", { key: e.key.length > 1 ? e.key : "(char)", ctrl: e.ctrlKey });
        if (e.key === "Enter")
        {
            e.preventDefault();
            this.commitEdit();
        }
        else if (e.key === "Escape")
        {
            e.preventDefault();
            this.cancelEdit();
        }
        else if (e.key === "Tab")
        {
            e.preventDefault();
            this.commitEdit();
            this.moveToNextEditableCell(e.shiftKey);
        }
    }

    private moveToNextEditableCell(reverse: boolean): void
    {
        const cols = this.getVisibleColumns().filter(c => c.editable);
        if (cols.length === 0) { return; }

        // Simple: move focus down or to next editable column
        const delta = reverse ? -1 : 1;
        this.moveFocus(0, delta);
    }

    // ========================================================================
    // COLUMN RESIZE
    // ========================================================================

    private onResizeStart(e: PointerEvent, col: DataGridColumn): void
    {
        const handle = e.currentTarget as HTMLElement;
        handle.setPointerCapture(e.pointerId);

        const startX = e.clientX;
        const startWidth = col.width || DEFAULT_COL_WIDTH;

        const onMove = (me: PointerEvent) =>
        {
            logTrace("pointermove handler:", { x: me.clientX, y: me.clientY });
            const newW = this.clampWidth(col, startWidth + (me.clientX - startX));
            col.width = newW;
            this.updateAllColumnWidths();
        };

        const end = (ev: PointerEvent): void =>
        {
            handle.releasePointerCapture(ev.pointerId);
            handle.removeEventListener("pointermove", onMove);
            handle.removeEventListener("pointerup", onUp);
            handle.removeEventListener("pointercancel", onCancel);
        };

        const onUp = (ue: PointerEvent) =>
        {
            end(ue);
            this.options.onColumnResize?.(col.id, col.width || DEFAULT_COL_WIDTH);
        };

        // The browser canceled the drag, when it took the gesture for a scroll or a call arrived: the width goes back,
        // and onColumnResize hears nothing (TOUCH_EXPERIENCE.md section 9, item 5).
        const onCancel = (ce: PointerEvent) =>
        {
            end(ce);
            col.width = startWidth;
            this.updateAllColumnWidths();
            logDebug("Column resize canceled; the width is back");
        };

        handle.addEventListener("pointermove", onMove);
        handle.addEventListener("pointerup", onUp);
        handle.addEventListener("pointercancel", onCancel);
    }

    private clampWidth(col: DataGridColumn, w: number): number
    {
        const min = col.minWidth ?? MIN_COL_WIDTH;
        const max = col.maxWidth ?? Infinity;
        return Math.max(min, Math.min(max, w));
    }

    // ========================================================================
    // COLUMN REORDER
    // ========================================================================

    private reorderColumn(sourceId: string, targetId: string): void
    {
        const srcIdx = this.columns.findIndex(c => c.id === sourceId);
        const tgtIdx = this.columns.findIndex(c => c.id === targetId);

        if (srcIdx === -1 || tgtIdx === -1 || srcIdx === tgtIdx) { return; }

        const [moved] = this.columns.splice(srcIdx, 1);
        this.columns.splice(tgtIdx, 0, moved);

        this.rebuildGrid();
        this.options.onColumnReorder?.(sourceId, tgtIdx);
    }

    /**
     * With touchDrag, GestureRecognizer's lift drag lifts a column at a long press on its header, and a finger that
     * then moves drags it onto another header, by the reorder a header drop uses. A rebuild makes a new header row,
     * and a new drag with it.
     */
    private attachColumnLift(header: HTMLElement, scroller: HTMLElement): void
    {
        this.columnLift?.destroy();
        this.columnLift = null;
        if (!this.options.touchDrag || this.options.enableColumnReorder === false)
        {
            return;
        }
        header.classList.add("datagrid-touch-drag");
        this.columnLift = window.createLiftDrag!<DataGridColumn>(header, {
            itemAt: (target) => this.reorderableColumnAt(target),
            canLift: () => true,
            labelOf: (sources) => sources[0].label,
            setLifted: (sources, lifted) =>
            {
                header.querySelector(`.datagrid-header-cell[data-col-id="${CSS.escape(sources[0].id)}"]`)
                    ?.classList.toggle("datagrid-column-lifted", lifted);
            },
            mark: (x, y, sources) =>
            {
                this.removeDropIndicators();
                this.touchDropColumn = null;
                const hit = document.elementFromPoint(x, y);
                const col = hit && header.contains(hit) ? this.reorderableColumnAt(hit) : null;
                if (col && col.id !== sources[0].id)
                {
                    this.showDropIndicator(hit!.closest<HTMLElement>(".datagrid-header-cell")!);
                    this.touchDropColumn = col;
                }
            },
            clearMark: () =>
            {
                this.removeDropIndicators();
                this.touchDropColumn = null;
            },
            drop: (sources) =>
            {
                if (this.touchDropColumn)
                {
                    logInfo(`Touch reorder: ${sources[0].id} to ${this.touchDropColumn.id}`);
                    this.reorderColumn(sources[0].id, this.touchDropColumn.id);
                }
            },
            scrollElement: () => scroller,
            axis: "x",
            draggableSelector: ".datagrid-header-cell",
        });
    }

    /** The column whose header holds a target, when a header drag may move it: not a resize edge or a built-in. */
    private reorderableColumnAt(target: EventTarget | null): DataGridColumn | null
    {
        const el = target as Element | null;
        if (!el?.closest || el.closest(".datagrid-resize-handle"))
        {
            return null;
        }
        const id = el.closest(".datagrid-header-cell")?.getAttribute("data-col-id");
        if (!id || id === "__rownum__" || id === "__checkbox__")
        {
            return null;
        }
        return this.findCol(id) ?? null;
    }

    private showDropIndicator(cell: HTMLElement): void
    {
        this.removeDropIndicators();
        cell.classList.add("datagrid-drop-indicator");
    }

    private removeDropIndicators(): void
    {
        this.rootEl.querySelectorAll(".datagrid-drop-indicator")
            .forEach(el => el.classList.remove("datagrid-drop-indicator"));
    }

    // ========================================================================
    // VIRTUAL SCROLLING
    // ========================================================================

    private checkVirtual(): void
    {
        const mode = this.options.virtualScrolling || "auto";
        const pageRows = this.getCurrentPageRows();

        this.virtualActive = mode === "enabled"
            || (mode === "auto" && pageRows.length > VIRTUAL_THRESHOLD);
    }

    private setupVirtual(rows: DataGridRow[]): void
    {
        const rh = this.getRowHeight();
        this.bodyEl.style.position = "relative";
        this.bodyEl.style.height = `${rows.length * rh}px`;
    }

    private renderVirtualRows(): void
    {
        const rh = this.getRowHeight();
        const scrollTop = this.scrollContainerEl.scrollTop;
        const vpHeight = this.scrollContainerEl.clientHeight;
        const pageRows = this.getCurrentPageRows();

        const firstVis = Math.floor(scrollTop / rh);
        const visCount = Math.ceil(vpHeight / rh);
        const start = Math.max(0, firstVis - VIRTUAL_BUFFER);
        const end = Math.min(pageRows.length - 1, firstVis + visCount + VIRTUAL_BUFFER);

        this.pruneVirtualRows(start, end);
        this.addVirtualRows(pageRows, start, end, rh);
    }

    private pruneVirtualRows(start: number, end: number): void
    {
        for (const [idx, el] of this.renderedVRows)
        {
            if (idx < start || idx > end)
            {
                el.remove();
                this.renderedVRows.delete(idx);
            }
        }
    }

    private addVirtualRows(
        rows: DataGridRow[], start: number, end: number, rh: number): void
    {
        for (let i = start; i <= end; i++)
        {
            if (this.renderedVRows.has(i)) { continue; }

            const el = this.buildRow(rows[i], i);
            el.style.position = "absolute";
            el.style.top = `${i * rh}px`;
            el.style.width = "100%";
            this.bodyEl.appendChild(el);
            this.renderedVRows.set(i, el);
        }
    }

    private onViewportScroll(): void
    {
        logTrace("scroll handler");
        if (!this.virtualActive || this.rafId !== null) { return; }

        this.rafId = requestAnimationFrame(() =>
        {
            this.renderVirtualRows();
            this.rafId = null;
        });
    }

    // ========================================================================
    // KEYBOARD NAVIGATION
    // ========================================================================

    private resolveKeyCombo(action: string): string
    {
        return this.options.keyBindings?.[action]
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

    private handleKeydown(e: KeyboardEvent): void
    {
        // Chrome autofill sends a keydown with no key (#283).
        if (typeof e.key !== "string") { return; }
        logTrace("keydown handler:", { key: e.key.length > 1 ? e.key : "(char)", ctrl: e.ctrlKey });
        if (this.editState) { return; }

        const target = e.target as HTMLElement;
        if (target.closest(".datagrid-filter-cell")) { return; }
        if (target.closest(".datagrid-pagination")) { return; }

        if (e.ctrlKey && e.shiftKey && !e.altKey && (e.key === "ArrowLeft" || e.key === "ArrowRight"))
        {
            e.preventDefault();
            this.moveFocusedColumn(e.key === "ArrowLeft" ? -1 : 1);
            return;
        }
        if (this.handleKeydownNav(e)) { return; }
        if (this.handleKeydownActions(e)) { return; }
    }

    /**
     * Moves the focused cell's column one place left or right, as a drag of its header does, from Ctrl+Shift+Left
     * and Right (TOUCH_EXPERIENCE.md section 6.4 and section 8). Focus stays on the moved column.
     */
    private moveFocusedColumn(step: -1 | 1): void
    {
        if (this.options.enableColumnReorder === false)
        {
            return;
        }
        const cols = this.getVisibleColumns();
        const col = cols[this.focusedCol];
        const neighbor = cols[this.focusedCol + step];
        if (!col || !neighbor || col.id === "__rownum__" || neighbor.id === "__rownum__")
        {
            return;
        }
        this.reorderColumn(col.id, neighbor.id);
        this.focusedCol = this.getVisibleColumns().findIndex((c) => c.id === col.id);
        this.applyFocusToCell();
    }

    private handleKeydownNav(e: KeyboardEvent): boolean
    {
        if (this.matchesKeyCombo(e, "moveRight"))
        {
            e.preventDefault(); this.moveFocus(0, 1); return true;
        }
        if (this.matchesKeyCombo(e, "moveLeft"))
        {
            e.preventDefault(); this.moveFocus(0, -1); return true;
        }
        if (this.matchesKeyCombo(e, "moveDown"))
        {
            e.preventDefault(); this.moveFocus(1, 0); return true;
        }
        if (this.matchesKeyCombo(e, "moveUp"))
        {
            e.preventDefault(); this.moveFocus(-1, 0); return true;
        }
        if (this.matchesKeyCombo(e, "home"))
        {
            e.preventDefault(); this.handleHome(e.ctrlKey); return true;
        }
        if (this.matchesKeyCombo(e, "end"))
        {
            e.preventDefault(); this.handleEnd(e.ctrlKey); return true;
        }
        return false;
    }

    private handleKeydownActions(e: KeyboardEvent): boolean
    {
        if (this.focusedRow === HEADER_ROW)
        {
            return this.handleHeaderKey(e);
        }
        if (this.matchesKeyCombo(e, "editCell"))
        {
            this.handleEditKey(); return true;
        }
        if (e.key === " ")
        {
            e.preventDefault(); this.handleSpaceKey(); return true;
        }
        if (this.matchesKeyCombo(e, "selectAll"))
        {
            e.preventDefault(); this.selectAll(); return true;
        }
        if (this.matchesKeyCombo(e, "escape"))
        {
            e.preventDefault(); this.cancelEdit(); return true;
        }
        return false;
    }

    /**
     * Enter or Space on a focused header sorts by its column, as a click does, and Shift adds it to the sort (#396).
     * Ctrl+A still selects all. A header that does not sort takes no action.
     */
    private handleHeaderKey(e: KeyboardEvent): boolean
    {
        if (e.key !== "Enter" && e.key !== " ")
        {
            if (!this.matchesKeyCombo(e, "selectAll")) { return false; }
            e.preventDefault(); this.selectAll(); return true;
        }
        e.preventDefault();
        const cell = this.headerFocusCells()[this.focusedCol];
        if (!cell?.classList.contains("datagrid-header-cell-sortable")) { return true; }
        this.handleHeaderClick(cell.getAttribute("data-col-id") as string, e.shiftKey);
        this.applyFocusToCell();
        return true;
    }

    /** The header cells that line up with the body's focusable cells, in the same order. */
    private headerFocusCells(): HTMLElement[]
    {
        // The row-number header has an id, and its body cells have none, so it is left out to keep the columns in line.
        return Array.from(this.headerRowEl.querySelectorAll<HTMLElement>(
            ".datagrid-header-cell[data-col-id]:not([data-col-id=\"__rownum__\"])"));
    }

    private moveFocus(dRow: number, dCol: number): void
    {
        const pageRows = this.getCurrentPageRows();
        const cols = this.getVisibleColumns();

        this.focusedRow = Math.max(HEADER_ROW, Math.min(
            this.focusedRow + dRow, pageRows.length - 1));
        this.focusedCol = Math.max(0, Math.min(
            this.focusedCol + dCol, cols.length - 1));

        this.applyFocusToCell();
    }

    private handleHome(ctrl: boolean): void
    {
        this.focusedCol = 0;
        if (ctrl) { this.focusedRow = 0; }
        this.applyFocusToCell();
    }

    private handleEnd(ctrl: boolean): void
    {
        this.focusedCol = this.getVisibleColumns().length - 1;
        if (ctrl) { this.focusedRow = this.getCurrentPageRows().length - 1; }
        this.applyFocusToCell();
    }

    private handleEditKey(): void
    {
        const pageRows = this.getCurrentPageRows();
        const cols = this.getVisibleColumns();

        if (this.focusedRow < pageRows.length && this.focusedCol < cols.length)
        {
            const row = pageRows[this.focusedRow];
            const col = cols[this.focusedCol];

            if (col.editable && !row.disabled)
            {
                this.startEdit(row.id, col.id);
            }
        }
    }

    private handleSpaceKey(): void
    {
        const pageRows = this.getCurrentPageRows();

        if (this.focusedRow < pageRows.length && this.options.selectable)
        {
            const row = pageRows[this.focusedRow];

            if (!row.disabled)
            {
                this.toggleSelection(row.id);
                this.onSelectionChange();
            }
        }
    }

    private applyFocusToCell(): void
    {
        // Clear previous focus, in the body or the header row
        for (const prev of [this.bodyEl, this.headerRowEl].map((el) => el.querySelector(".datagrid-cell-focused")))
        {
            if (!prev) { continue; }
            prev.classList.remove("datagrid-cell-focused");
            setAttr(prev as HTMLElement, "tabindex", "-1");
        }

        if (this.focusedRow === HEADER_ROW)
        {
            const header = this.headerFocusCells()[this.focusedCol];
            if (!header) { return; }
            header.classList.add("datagrid-cell-focused");
            setAttr(header, "tabindex", "0");
            header.focus();
            return;
        }

        // Apply new focus
        const rows = this.bodyEl.querySelectorAll(".datagrid-row");
        if (this.focusedRow >= rows.length) { return; }

        const cells = rows[this.focusedRow].querySelectorAll(
            ".datagrid-cell[data-col-id]"
        );
        if (this.focusedCol >= cells.length) { return; }

        const cell = cells[this.focusedCol] as HTMLElement;
        cell.classList.add("datagrid-cell-focused");
        setAttr(cell, "tabindex", "0");
        cell.focus();
    }

    // ========================================================================
    // AGGREGATION
    // ========================================================================

    private calculateAggregates(): Record<string, string>
    {
        const result: Record<string, string> = {};

        for (const col of this.getVisibleColumns())
        {
            if (!col.aggregate) { continue; }

            const values = this.filteredRows.map(r => r.data[col.id]);
            result[col.id] = this.computeAggregate(col.aggregate, values);
        }

        return result;
    }

    private computeAggregate(
        agg: DataGridColumn["aggregate"],
        values: unknown[]): string
    {
        if (typeof agg === "function") { return agg(values); }

        const nums = values
            .map(v => Number(v))
            .filter(n => !isNaN(n));

        switch (agg)
        {
            case "sum":   return formatNumber(nums.reduce((a, b) => a + b, 0));
            case "avg":   return nums.length ? formatNumber(nums.reduce((a, b) => a + b, 0) / nums.length) : "—";
            case "count": return formatNumber(values.filter(v => v != null).length);
            case "min":   return nums.length ? formatNumber(Math.min(...nums)) : "—";
            case "max":   return nums.length ? formatNumber(Math.max(...nums)) : "—";
            default:      return "";
        }
    }

    // ========================================================================
    // CSV EXPORT
    // ========================================================================

    private buildCSVContent(): string
    {
        const cols = this.getVisibleColumns();
        const headerLine = cols.map(c => escapeCSV(c.label)).join(",");
        const lines = [headerLine];

        for (const row of this.sortedRows)
        {
            const cells = cols.map(c => escapeCSV(row.data[c.id]));
            lines.push(cells.join(","));
        }

        return lines.join("\n");
    }

    private downloadBlob(csv: string, filename: string): void
    {
        const blob = new Blob([csv], { type: "text/csv;charset=utf-8" });
        const url = URL.createObjectURL(blob);

        const a = document.createElement("a");
        a.href = url;
        a.download = filename;
        a.click();

        URL.revokeObjectURL(url);
    }

    // ========================================================================
    // HELPERS
    // ========================================================================

    private fullRender(): void
    {
        this.renderBody();
        this.renderFooter();
        this.renderPagination();
        this.updateHeaderSort();
    }

    private rebuildGrid(): void
    {
        const parent = this.rootEl.parentElement;
        if (!parent) { return; }

        const newRoot = this.buildRoot();
        parent.replaceChild(newRoot, this.rootEl);
        this.rootEl = newRoot;
        this.fullRender();
    }

    private getVisibleColumns(): DataGridColumn[]
    {
        return this.columns.filter(c => !c.hidden);
    }

    private hasFilterableColumns(): boolean
    {
        return this.columns.some(c => c.filterable);
    }

    private findCol(id: string): DataGridColumn | undefined
    {
        return this.columns.find(c => c.id === id);
    }

    private getRowHeight(): number
    {
        if (coarsePointer()) { return COARSE_ROW_HEIGHT; }
        return this.options.dense ? ROW_HEIGHT_DENSE : ROW_HEIGHT;
    }

    private getAbsoluteRowIndex(pageIndex: number): number
    {
        return (this.currentPage - 1) * this.pageSize + pageIndex;
    }

    private onDocClick(e: MouseEvent): void
    {
        if (!this.rootEl.contains(e.target as Node))
        {
            this.cancelEdit();
        }
    }

    private announce(message: string): void
    {
        this.liveRegionEl.textContent = "";
        requestAnimationFrame(() =>
        {
            this.liveRegionEl.textContent = message;
        });
    }

    private guardDestroyed(method: string): boolean
    {
        if (this.destroyed)
        {
            logWarn(`Cannot call ${method}() on destroyed instance`);
            return true;
        }

        return false;
    }
}

// ============================================================================
// CONVENIENCE FUNCTION
// ============================================================================

export function createDataGrid(
    options: DataGridOptions,
    containerId?: string): DataGridHandle
{
    // ERR-2. AGENTS.md: a missing option throws, it does not
    // get a silent default. This used to reach the field and
    // crash a frame later with a TypeError that names the line
    // rather than the thing the caller left out. Absent means
    // undefined, so an empty array or a zero is present.
    // ERR-1: a missing container is refused first, whatever else is missing.
    if (containerId !== undefined && !document.getElementById(containerId))
    {
        throw new Error(`${LOG_PREFIX} Container "${containerId}" was not found. `
            + "Insert the element before creating the DataGrid.");
    }
    if (options.adopt)
    {
        if (containerId === undefined)
        {
            throw new Error(`${LOG_PREFIX} adopt needs the containerId of the element that holds the page's table.`);
        }
        return new AdoptedDataGrid(document.getElementById(containerId) as HTMLElement, options);
    }
    if (options.columns === undefined)
    {
        throw new Error(
            `${LOG_PREFIX} options.columns is required. `
            + "Pass it when creating the DataGrid, or adopt the page's table with adopt: true.");
    }

    const instance = new DataGrid(options);
    if (containerId) { instance.show(containerId); }
    return instance;
}

// ============================================================================
// ADOPT MODE: a static page's read-only table, made a grid (DA1 to DA14)
// ============================================================================

/** The methods an adopted table refuses: they change rows, selection, paging or filters it does not own. */
const ADOPT_REFUSES = "an adopted table shows the rows the page sent. Render the grid with the factory to change "
    + "its rows, selection, paging or filters from script.";

/**
 * ⚓ COMPONENT: AdoptedDataGrid
 * The table a static page wrote, adopted: it gains role="grid", a roving
 * focus over its cells with DataGrid's keys, sorting from its headers,
 * resize handles, and keyboard column moves. Rows and cells are moved, never
 * replaced, and destroy() puts the table back as the page sent it.
 */
class AdoptedDataGrid implements DataGridHandle
{
    private readonly root: HTMLElement;
    private readonly table: HTMLTableElement;
    private readonly head: HTMLTableRowElement;
    private readonly body: HTMLTableSectionElement;
    private readonly options: DataGridOptions;
    private readonly undo: Array<() => void> = [];
    private readonly channelHandlers = new Map<string, Set<(payload: unknown) => void>>();
    /** The rows as the page sent them, which sorting starts from. */
    private readonly sentRows: HTMLTableRowElement[];
    /** The body's and each row's child nodes as the page sent them, text included, which destroy() restores. */
    private readonly sentNodes: Array<[Node, ChildNode[]]>;
    private sortState: SortEntry[] = [];
    private live: HTMLElement | null = null;
    /** The focused cell: row 0 is the header row, then the body rows in their order now. */
    private focus = { row: 0, col: 0 };
    private destroyed = false;
    private readonly onKeydown = (e: KeyboardEvent): void => { this.handleKeydown(e); };
    private readonly onClick = (e: MouseEvent): void => { this.handleClick(e); };
    private readonly onFocusIn = (e: FocusEvent): void => { this.trackFocus(e.target as Element); };

    constructor(container: HTMLElement, options: DataGridOptions)
    {
        const table = container.querySelector<HTMLTableElement>("table.datagrid-table");
        const head = table?.tHead?.rows[0];
        const body = table?.tBodies[0];
        if (!table || !head || !body)
        {
            throw new Error(`${LOG_PREFIX} adopt: the container holds no table to adopt. It needs a `
                + "table.datagrid-table with a thead row and a tbody, as the README's canonical markup does.");
        }
        this.options = options;
        this.table = table;
        this.head = head;
        this.body = body;
        this.root = table.closest<HTMLElement>(".datagrid") ?? table;
        this.sentRows = Array.from(body.rows);
        this.sentNodes = [body, head, ...this.sentRows].map((n) => [n, Array.from(n.childNodes)]);
        this.adopt();
        logInfo("Adopted a table:", this.sentRows.length, "rows,", head.cells.length, "columns");
    }

    // ========================================================================
    // ADOPTION AND TEARDOWN
    // ========================================================================

    private adopt(): void
    {
        this.setAttr(this.table, "role", "grid");
        this.setAttr(this.table, "aria-readonly", "true");
        const scroller = this.table.closest<HTMLElement>(".datagrid-scroll-container");
        if (scroller?.hasAttribute("tabindex"))
        {
            // The grid's own roving focus replaces the scroll region's stop, so Tab reaches the table once.
            this.setAttr(scroller, "tabindex", "-1");
        }
        Array.from(this.head.cells).forEach((th) => { this.adoptHeader(th as HTMLTableCellElement); });

        this.live = createElement("div", ["visually-hidden"]);
        this.live.setAttribute("aria-live", "polite");
        this.root.appendChild(this.live);
        const live = this.live;
        this.undo.push(() => { live.remove(); });

        this.table.addEventListener("keydown", this.onKeydown);
        this.table.addEventListener("click", this.onClick);
        this.table.addEventListener("focusin", this.onFocusIn);
        this.undo.push(() =>
        {
            this.table.removeEventListener("keydown", this.onKeydown);
            this.table.removeEventListener("click", this.onClick);
            this.table.removeEventListener("focusin", this.onFocusIn);
        });
        this.setTabStop(this.head.cells[0] as HTMLElement | undefined);
    }

    /** A header: aria-sort, a sort indicator and a resize handle. */
    private adoptHeader(th: HTMLTableCellElement): void
    {
        this.setAttr(th, "aria-sort", "none");
        const indicator = createElement("span", ["datagrid-sort-indicator"]);
        indicator.setAttribute("aria-hidden", "true");
        th.appendChild(indicator);
        const handle = createElement("div", ["datagrid-resize-handle"]);
        handle.addEventListener("pointerdown", (e) => { this.startResize(e, th); });
        th.appendChild(handle);
        const styled = th.hasAttribute("style");
        this.undo.push(() =>
        {
            indicator.remove();
            handle.remove();
            th.style.width = "";
            th.style.minWidth = "";
            if (!styled) { th.removeAttribute("style"); }
        });
    }

    /** Sets an attribute, and records how destroy() puts it back. */
    private setAttr(el: Element, name: string, value: string): void
    {
        const before = el.getAttribute(name);
        el.setAttribute(name, value);
        this.undo.push(() =>
        {
            if (before === null) { el.removeAttribute(name); } else { el.setAttribute(name, before); }
        });
    }

    public destroy(): void
    {
        if (this.destroyed) { return; }
        this.destroyed = true;
        this.channelHandlers.clear();
        for (const step of this.undo.reverse()) { step(); }
        this.undo.length = 0;
        for (const [parent, nodes] of this.sentNodes) { for (const node of nodes) { parent.appendChild(node); } }
        for (const cell of Array.from(this.table.querySelectorAll("[data-datagrid-tabindex]")))
        {
            cell.removeAttribute("tabindex");
            cell.removeAttribute("data-datagrid-tabindex");
        }
        logDebug("Released the adopted table");
    }

    // ========================================================================
    // FOCUS AND KEYS (DataGrid's keyboard model, with the header row)
    // ========================================================================

    /** The grid's rows now: the header row, then the body rows in their order. */
    private gridRows(): HTMLTableRowElement[]
    {
        return [this.head, ...Array.from(this.body.rows)];
    }

    /** Makes one cell the grid's tab stop. Cells the grid gave a tabindex are marked, so destroy() can take it away. */
    private setTabStop(cell: HTMLElement | undefined): void
    {
        if (!cell) { return; }
        for (const other of Array.from(this.table.querySelectorAll<HTMLElement>("[data-datagrid-tabindex]")))
        {
            other.setAttribute("tabindex", "-1");
        }
        cell.setAttribute("tabindex", "0");
        cell.setAttribute("data-datagrid-tabindex", "");
    }

    private moveFocusTo(row: number, col: number): void
    {
        const rows = this.gridRows();
        this.focus.row = Math.max(0, Math.min(row, rows.length - 1));
        const cells = rows[this.focus.row].cells;
        this.focus.col = Math.max(0, Math.min(col, cells.length - 1));
        const cell = cells[this.focus.col] as HTMLElement | undefined;
        this.setTabStop(cell);
        cell?.focus();
    }

    private handleKeydown(e: KeyboardEvent): void
    {
        // Chrome autofill sends a keydown with no key (#283).
        if (typeof e.key !== "string") { return; }
        logTrace("adopted keydown:", { key: e.key.length > 1 ? e.key : "(char)", ctrl: e.ctrlKey });
        const { row, col } = this.focus;
        const last = this.gridRows().length - 1;
        if (e.ctrlKey && e.shiftKey && (e.key === "ArrowLeft" || e.key === "ArrowRight"))
        {
            e.preventDefault();
            this.moveColumn(col, e.key === "ArrowLeft" ? -1 : 1);
            return;
        }
        const moves: Record<string, () => void> = {
            ArrowRight: () => { this.moveFocusTo(row, col + 1); },
            ArrowLeft: () => { this.moveFocusTo(row, col - 1); },
            ArrowDown: () => { this.moveFocusTo(row + 1, col); },
            ArrowUp: () => { this.moveFocusTo(row - 1, col); },
            Home: () => { this.moveFocusTo(e.ctrlKey ? 0 : row, 0); },
            End: () => { this.moveFocusTo(e.ctrlKey ? last : row, Number.MAX_SAFE_INTEGER); },
        };
        const move = moves[e.key];
        if (move) { e.preventDefault(); move(); return; }
        if ((e.key === "Enter" || e.key === " ") && row === 0)
        {
            e.preventDefault();
            this.toggleSort(col, e.shiftKey);
        }
    }

    /** A click on a header sorts by it; a click on any cell makes it the focused cell. */
    private handleClick(e: MouseEvent): void
    {
        const target = e.target as Element;
        if (target.closest(".datagrid-resize-handle")) { return; }
        const cell = this.trackFocus(target);
        if (cell && this.focus.row === 0) { this.toggleSort(cell.cellIndex, e.shiftKey); }
    }

    /** Makes the cell that holds the target the focused cell, however it was reached, and returns it. */
    private trackFocus(target: Element): HTMLTableCellElement | null
    {
        const cell = target.closest<HTMLTableCellElement>("th, td");
        if (!cell || !this.table.contains(cell)) { return null; }
        const rowIndex = this.gridRows().indexOf(cell.parentElement as HTMLTableRowElement);
        if (rowIndex < 0) { return null; }
        this.focus = { row: rowIndex, col: cell.cellIndex };
        this.setTabStop(cell);
        return cell;
    }

    // ========================================================================
    // SORTING: rows are moved, never replaced
    // ========================================================================

    private columnIdAt(index: number): string
    {
        const th = this.head.cells[index];
        return th?.getAttribute("data-col-id") ?? th?.childNodes[0]?.textContent?.trim() ?? String(index);
    }

    private toggleSort(col: number, multi: boolean): void
    {
        const id = this.columnIdAt(col);
        const existing = this.sortState.find((s) => s.columnId === id);
        if (multi)
        {
            if (!existing) { this.sortState.push({ columnId: id, direction: "asc" }); }
            else if (existing.direction === "asc") { existing.direction = "desc"; }
            else { this.sortState = this.sortState.filter((s) => s !== existing); }
        }
        else if (existing && this.sortState.length === 1)
        {
            this.sortState = existing.direction === "asc" ? [{ columnId: id, direction: "desc" }] : [];
        }
        else
        {
            this.sortState = [{ columnId: id, direction: "asc" }];
        }
        this.applySort();
    }

    /** The value a cell sorts by: data-sort-value when the page gives one, else its text, as a number when both are. */
    private sortValue(row: HTMLTableRowElement, columnId: string): unknown
    {
        const index = Array.from(this.head.cells).findIndex((_c, i) => this.columnIdAt(i) === columnId);
        const cell = row.cells[index];
        const raw = cell?.getAttribute("data-sort-value") ?? cell?.textContent?.trim() ?? "";
        const n = Number(raw.replace(/,/g, ""));
        return raw !== "" && Number.isFinite(n) ? n : raw;
    }

    private applySort(): void
    {
        const rows = [...this.sentRows];
        if (this.sortState.length > 0)
        {
            rows.sort((a, b) =>
            {
                for (const s of this.sortState)
                {
                    const cmp = defaultCompare(this.sortValue(a, s.columnId), this.sortValue(b, s.columnId));
                    if (cmp !== 0) { return s.direction === "asc" ? cmp : -cmp; }
                }
                return 0;
            });
        }
        for (const row of rows) { this.body.appendChild(row); }
        Array.from(this.head.cells).forEach((th, i) =>
        {
            const entry = this.sortState.find((s) => s.columnId === this.columnIdAt(i));
            th.setAttribute("aria-sort", entry ? (entry.direction === "asc" ? "ascending" : "descending") : "none");
            const indicator = th.querySelector(":scope > .datagrid-sort-indicator");
            if (indicator) { indicator.textContent = entry ? (entry.direction === "asc" ? "\u25B2" : "\u25BC") : ""; }
        });
        const copy = this.sortState.map((entry) => ({ ...entry }));
        this.options.onSort?.(copy);
        this.emit("sort", copy);
        this.announce(this.sortState.length === 0 ? "Sort cleared" : `Sorted by ${this.sortState
            .map((s) => `${s.columnId} ${s.direction === "asc" ? "ascending" : "descending"}`).join(", then ")}`);
    }

    private announce(text: string): void
    {
        if (this.live) { this.live.textContent = text; }
    }

    private emit(channel: string, payload: unknown): void
    {
        for (const handler of this.channelHandlers.get(channel) ?? [])
        {
            try { handler(payload); }
            catch (err) { logError(`Channel "${channel}" handler threw:`, err); }
        }
    }

    // ========================================================================
    // RESIZING AND COLUMN MOVES
    // ========================================================================

    private startResize(e: PointerEvent, th: HTMLTableCellElement): void
    {
        e.preventDefault();
        e.stopPropagation();
        const startX = e.clientX;
        const startWidth = th.getBoundingClientRect().width;
        const move = (m: PointerEvent): void => { this.resizeTo(th, startWidth + m.clientX - startX); };
        const end = (): void =>
        {
            document.removeEventListener("pointermove", move);
            document.removeEventListener("pointerup", end);
            document.removeEventListener("pointercancel", end);
            this.options.onColumnResize?.(this.columnIdAt(th.cellIndex), th.getBoundingClientRect().width);
        };
        document.addEventListener("pointermove", move);
        document.addEventListener("pointerup", end);
        document.addEventListener("pointercancel", end);
    }

    /** Sets a header's width through the CSSOM, which a strict Content-Security-Policy allows. */
    private resizeTo(th: HTMLTableCellElement, width: number): void
    {
        const px = `${Math.max(MIN_COL_WIDTH, Math.round(width))}px`;
        th.style.width = px;
        th.style.minWidth = px;
    }

    /** Moves a column one place left or right, as DataGrid's Ctrl+Shift+Left and Right do. Cells are moved. */
    private moveColumn(from: number, step: -1 | 1): void
    {
        const to = from + step;
        if (this.options.enableColumnReorder === false || to < 0 || to >= this.head.cells.length) { return; }
        for (const row of this.gridRows())
        {
            const a = row.cells[from];
            const b = row.cells[to];
            if (!a || !b) { continue; }
            if (step === 1) { row.insertBefore(b, a); } else { row.insertBefore(a, b); }
        }
        this.options.onColumnReorder?.(this.columnIdAt(to), to);
        this.moveFocusTo(this.focus.row, to);
    }

    // ========================================================================
    // THE HANDLE
    // ========================================================================

    public getElement(): HTMLElement { return this.root; }

    public on(channel: string, handler: (payload: unknown) => void): () => void
    {
        const set = this.channelHandlers.get(channel) ?? new Set();
        this.channelHandlers.set(channel, set);
        set.add(handler);
        return () => { set.delete(handler); };
    }

    public getState(): Record<string, unknown> { return { sort: this.sortState.map((entry) => ({ ...entry })) }; }

    public setState(state: Record<string, unknown>): void
    {
        if (!Array.isArray(state.sort)) { return; }
        this.sortState = (state.sort as SortEntry[]).map((entry) => ({ ...entry }));
        this.applySort();
    }

    public sort(columnId: string, direction: "asc" | "desc" = "asc"): void
    {
        this.sortState = [{ columnId, direction }];
        this.applySort();
    }

    public clearSort(): void
    {
        this.sortState = [];
        this.applySort();
    }

    public getColumns(): DataGridColumn[]
    {
        return Array.from(this.head.cells).map((th, i) =>
            ({ id: this.columnIdAt(i), label: th.childNodes[0]?.textContent?.trim() ?? "" }));
    }

    public setColumnWidth(columnId: string, width: number): void
    {
        const index = this.getColumns().findIndex((c) => c.id === columnId);
        if (index < 0)
        {
            throw new Error(`${LOG_PREFIX} setColumnWidth("${columnId}"): the table has no such column.`);
        }
        this.resizeTo(this.head.cells[index], width);
    }

    public getPage(): number { return 1; }
    public getPageCount(): number { return 1; }
    public getSelectedRows(): DataGridRow[] { return []; }

    private refuse(method: string): never
    {
        throw new Error(`${LOG_PREFIX} ${method}(): ${ADOPT_REFUSES}`);
    }

    public show(_containerId: string): void { this.refuse("show"); }
    public hide(): void { this.refuse("hide"); }
    public setData(slot: string, _value: unknown): void { this.refuse(`setData("${slot}")`); }
    public setRows(_rows: DataGridRow[]): void { this.refuse("setRows"); }
    public addRow(_row: DataGridRow, _index?: number): void { this.refuse("addRow"); }
    public removeRow(_rowId: string): void { this.refuse("removeRow"); }
    public updateRow(_rowId: string, _data: Partial<Record<string, unknown>>): void { this.refuse("updateRow"); }
    public getRow(_rowId: string): DataGridRow | null { return this.refuse("getRow"); }
    public setTotalRowCount(_count: number): void { this.refuse("setTotalRowCount"); }
    public selectRow(_rowId: string): void { this.refuse("selectRow"); }
    public deselectRow(_rowId: string): void { this.refuse("deselectRow"); }
    public selectAll(): void { this.refuse("selectAll"); }
    public deselectAll(): void { this.refuse("deselectAll"); }
    public setPage(_page: number): void { this.refuse("setPage"); }
    public setPageSize(_size: number): void { this.refuse("setPageSize"); }
    public setFilter(_columnId: string, _value: unknown): void { this.refuse("setFilter"); }
    public clearFilters(): void { this.refuse("clearFilters"); }
    public refresh(): void { this.refuse("refresh"); }
    public exportCSV(_filename?: string): void { this.refuse("exportCSV"); }
    public showColumn(_columnId: string): void { this.refuse("showColumn"); }
    public hideColumn(_columnId: string): void { this.refuse("hideColumn"); }
    public scrollToRow(_rowId: string): void { this.refuse("scrollToRow"); }
}

// ============================================================================
// GLOBAL EXPORTS
// ============================================================================

if (typeof window !== "undefined")
{
    window["createDataGrid"] = createDataGrid;
}
