/**
 * SPDX-FileCopyrightText: 2026 Priya Vijai Kalyan <priyavijai.kalyan2007@proton.me>
 * SPDX-License-Identifier: MIT
 */
/*
 * ----------------------------------------------------------------------------
 * ⚓ COMPONENT: ComparisonTable
 * 📜 PURPOSE: A static table that compares products row by row: rows grouped
 *             by area, a highlighted column, marks with text, and footnotes,
 *             in a named scroll container with a sticky header and first
 *             column.
 * 🔗 RELATES: [[SiteSection]], [[DataGrid]], [[PageLayout]]
 * ⚡ FLOW: [Static page] -> [comparisontable.css] -> [A table, no script]
 *         [Consumer App] -> [createComparisonTable(c, options)] -> [A table]
 * ----------------------------------------------------------------------------
 */

// @entrypoint

// ============================================================================
// CONSTANTS
// ============================================================================

/** Log prefix for all console messages from this component. */
const LOG_PREFIX = "[ComparisonTable]";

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

/** The marks the stylesheet draws (T4). */
const MARKS = ["yes", "partly", "no", "planned"] as const;

/** The words each mark shows, in English. */
const DEFAULT_LABELS: Required<ComparisonTableLabels> =
{
    yes: "Yes",
    partly: "Partly",
    no: "No",
    planned: "Planned",
    back: "Back to the table",
};

/** Instance counter for unique ids. */
let instanceCounter = 0;

// ============================================================================
// INTERFACES
// ============================================================================

/** A mark: whether a product has a capability. */
export type ComparisonTableMark = "yes" | "partly" | "no" | "planned";

/** One cell: a mark or short text, with an optional footnote. */
export interface ComparisonTableCell
{
    /** A mark, shown as a glyph and its word. Give a mark or text. */
    mark?: ComparisonTableMark;
    /** Short text in place of a mark. Give a mark or text. */
    text?: string;
    /** The number of a footnote, from 1, in the order of notes. */
    note?: number;
}

/** One row: a capability and its cell for each product. */
export interface ComparisonTableRow
{
    /** The row's header, such as a capability. */
    label: string;
    /** One cell for each product, in the order of columns. */
    cells: ComparisonTableCell[];
}

/** One area of rows, opened by a header row. */
export interface ComparisonTableGroup
{
    /** The area's name, in the header row that opens it. */
    label: string;
    /** The rows of the area. */
    rows: ComparisonTableRow[];
}

/** The words the table shows. */
export interface ComparisonTableLabels
{
    /** Default: "Yes". */
    yes?: string;
    /** Default: "Partly". */
    partly?: string;
    /** Default: "No". */
    no?: string;
    /** Default: "Planned". */
    planned?: string;
    /** The name of a footnote's link back to the table. Default: "Back to the table". */
    back?: string;
}

/** Configuration options for the ComparisonTable component. */
export interface ComparisonTableOptions
{
    /** The table's caption. It names the table and its scroll container. */
    caption: string;
    /** The caption's id. Default: a generated id. Footnote ids start with it. */
    captionId?: string;
    /** The header of the first column, such as "Capability". */
    rowHeader: string;
    /** The products, one column each. */
    columns: string[];
    /** The index of the product column a page is about. */
    highlight?: number;
    /** The areas of rows. */
    groups: ComparisonTableGroup[];
    /** The footnotes, numbered from 1. */
    notes?: string[];
    /** Shows each mark as its glyph only, with its word hidden from sight but read aloud. Default: false. */
    compact?: boolean;
    /** The words the table shows. English by default. */
    labels?: ComparisonTableLabels;
    /** Additional CSS class(es) on the scroll container. */
    cssClass?: string;
}

/** The ComparisonTable surface a factory caller receives. */
export interface ComparisonTableHandle
{
    /** Removes the table from the page. Idempotent. */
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
            + "Insert the element before creating the table.");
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

function checkOptions(options: ComparisonTableOptions): void
{
    if (typeof options.caption !== "string" || options.caption.length === 0)
    {
        throw new Error(`${LOG_PREFIX} caption is required: it names the table and its scroll container.`);
    }
    if (typeof options.rowHeader !== "string" || options.rowHeader.length === 0)
    {
        throw new Error(`${LOG_PREFIX} rowHeader is required: it heads the first column, such as "Capability".`);
    }
    if (!Array.isArray(options.columns) || options.columns.length === 0)
    {
        throw new Error(`${LOG_PREFIX} columns is required: give at least one product.`);
    }
    if (options.highlight !== undefined && !(options.highlight >= 0 && options.highlight < options.columns.length))
    {
        throw new Error(`${LOG_PREFIX} highlight ${options.highlight} is not a column: give 0 to `
            + `${options.columns.length - 1}.`);
    }
    if (!Array.isArray(options.groups) || options.groups.length === 0)
    {
        throw new Error(`${LOG_PREFIX} groups is required: give at least one group of rows.`);
    }
    for (const group of options.groups)
    {
        for (const row of group.rows) { checkRow(row, options); }
    }
}

function checkRow(row: ComparisonTableRow, options: ComparisonTableOptions): void
{
    if (row.cells.length !== options.columns.length)
    {
        throw new Error(`${LOG_PREFIX} "${row.label}" has ${row.cells.length} cells: give one for each of the `
            + `${options.columns.length} columns.`);
    }
    for (const cell of row.cells)
    {
        if ((cell.mark === undefined) === (cell.text === undefined))
        {
            throw new Error(`${LOG_PREFIX} "${row.label}": each cell needs a mark or text, and not both.`);
        }
        if (cell.mark !== undefined && !(MARKS as readonly string[]).includes(cell.mark))
        {
            throw new Error(`${LOG_PREFIX} mark "${cell.mark}": the marks are ${MARKS.join(", ")}.`);
        }
        const notes = options.notes?.length ?? 0;
        if (cell.note !== undefined && !(Number.isInteger(cell.note) && cell.note >= 1 && cell.note <= notes))
        {
            throw new Error(`${LOG_PREFIX} "${row.label}": note ${cell.note} is not one of the ${notes} notes.`);
        }
    }
}

// ============================================================================
// COMPONENT CLASS
// ============================================================================

/**
 * ⚓ COMPONENT: ComparisonTable
 *
 * The stylesheet is the contract: a static page that writes the README's
 * markup gets the same table with no script. `comparisontable.test.ts`
 * compares each README block with this factory's markup.
 *
 * @example
 * createComparisonTable("compare-host", {
 *     caption: "Knobby and Jira", rowHeader: "Capability", columns: ["Knobby", "Jira"], highlight: 0,
 *     groups: [{ label: "Planning", rows: [{ label: "Boards", cells: [{ mark: "yes" }, { mark: "partly" }] }] }],
 * });
 */
export class ComparisonTable implements ComparisonTableHandle
{
    private readonly options: ComparisonTableOptions;
    private readonly labels: Required<ComparisonTableLabels>;
    private readonly captionId: string;
    /** The notes that already have a reference with an id, which their back link points to. */
    private readonly referenced = new Set<number>();
    private rootEl: HTMLElement | null;

    constructor(container: HTMLElement, options: ComparisonTableOptions)
    {
        checkOptions(options);
        this.options = options;
        this.labels = { ...DEFAULT_LABELS, ...options.labels };
        this.captionId = options.captionId ?? `comparisontable-${++instanceCounter}-caption`;
        this.rootEl = this.buildRoot();
        container.appendChild(this.rootEl);
        logInfo("Created", options.columns.length, "columns", options.groups.length, "groups");
    }

    /** Removes the table from the page. Idempotent. */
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

    /** The scroll container, or a block that holds it and the footnotes. */
    private buildRoot(): HTMLElement
    {
        const o = this.options;
        const scroller = createElement("div", o.cssClass ? `comparisontable ${o.cssClass}` : "comparisontable");
        scroller.setAttribute("role", "region");
        scroller.setAttribute("aria-labelledby", this.captionId);
        scroller.setAttribute("tabindex", "0");
        scroller.setAttribute("data-dui-region", "comparisontable:comparisontable");
        scroller.appendChild(this.buildTable());
        if (o.notes === undefined || o.notes.length === 0) { return scroller; }

        const block = createElement("div", "comparisontable-block");
        block.appendChild(scroller);
        block.appendChild(this.buildNotes(o.notes));
        return block;
    }

    private buildTable(): HTMLElement
    {
        const o = this.options;
        const table = createElement("table");
        const caption = textElement("caption", o.caption);
        caption.id = this.captionId;
        table.appendChild(caption);

        const head = createElement("thead");
        const headRow = createElement("tr");
        headRow.appendChild(this.header(o.rowHeader, "col"));
        o.columns.forEach((name, i) => { headRow.appendChild(this.header(name, "col", i)); });
        head.appendChild(headRow);
        table.appendChild(head);

        for (const group of o.groups) { table.appendChild(this.buildGroup(group)); }
        return table;
    }

    /** A header cell, highlighted when it heads the highlighted column. */
    private header(text: string, scope: string, column?: number): HTMLElement
    {
        const th = textElement("th", text, this.highlightClass(column));
        th.setAttribute("scope", scope);
        return th;
    }

    private highlightClass(column?: number): string | undefined
    {
        return column !== undefined && column === this.options.highlight ? "comparisontable-highlight" : undefined;
    }

    /** One area: a header row across every column, then its rows. */
    private buildGroup(group: ComparisonTableGroup): HTMLElement
    {
        const body = createElement("tbody");
        const open = createElement("tr", "comparisontable-group");
        const th = this.header(group.label, "colgroup");
        th.setAttribute("colspan", String(this.options.columns.length + 1));
        open.appendChild(th);
        body.appendChild(open);

        for (const row of group.rows)
        {
            const tr = createElement("tr");
            tr.appendChild(this.header(row.label, "row"));
            row.cells.forEach((cell, i) => { tr.appendChild(this.buildCell(cell, i)); });
            body.appendChild(tr);
        }
        return body;
    }

    private buildCell(cell: ComparisonTableCell, column: number): HTMLElement
    {
        const td = createElement("td", this.highlightClass(column));
        if (cell.mark !== undefined)
        {
            td.appendChild(this.buildMark(cell.mark));
        }
        else
        {
            td.appendChild(document.createTextNode(cell.text as string));
        }
        if (cell.note !== undefined) { td.appendChild(this.buildRef(cell.note)); }
        return td;
    }

    /** A mark: its word, shown, or hidden from sight but read aloud when compact. */
    private buildMark(mark: ComparisonTableMark): HTMLElement
    {
        const word = this.labels[mark];
        if (!this.options.compact)
        {
            return textElement("span", word, `comparisontable-mark comparisontable-${mark}`);
        }
        const span = createElement("span", `comparisontable-mark comparisontable-${mark} comparisontable-mark-hidden`);
        span.appendChild(textElement("span", word));
        return span;
    }

    /** A footnote reference. The first reference to a note carries the id that the note links back to. */
    private buildRef(note: number): HTMLElement
    {
        const a = textElement("a", String(note), "comparisontable-ref");
        a.setAttribute("href", `#${this.captionId}-note-${note}`);
        if (!this.referenced.has(note))
        {
            this.referenced.add(note);
            a.id = `${this.captionId}-ref-${note}`;
        }
        return a;
    }

    /** The footnotes, each with a link back to its first reference. */
    private buildNotes(notes: string[]): HTMLElement
    {
        const list = createElement("ol", "comparisontable-notes");
        notes.forEach((text, i) =>
        {
            const n = i + 1;
            const li = createElement("li");
            li.id = `${this.captionId}-note-${n}`;
            li.appendChild(document.createTextNode(text));
            if (this.referenced.has(n))
            {
                li.appendChild(document.createTextNode(" "));
                const back = textElement("a", "\u21A9");
                back.setAttribute("href", `#${this.captionId}-ref-${n}`);
                back.setAttribute("aria-label", this.labels.back);
                li.appendChild(back);
            }
            list.appendChild(li);
        });
        return list;
    }
}

// ============================================================================
// FACTORY
// ============================================================================

/**
 * ⚓ FUNCTION: createComparisonTable
 * Renders a ComparisonTable into the container and returns its handle.
 */
export function createComparisonTable(
    container: string | HTMLElement, options: ComparisonTableOptions): ComparisonTableHandle
{
    return new ComparisonTable(resolveContainer(container), options);
}

// ============================================================================
// GLOBAL EXPORTS
// ============================================================================

window.createComparisonTable = createComparisonTable;
