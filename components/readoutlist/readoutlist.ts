/**
 * SPDX-FileCopyrightText: 2026 Priya Vijai Kalyan <priyavijai.kalyan2007@proton.me>
 * SPDX-FileCopyrightText: 2026 Outcrop Inc
 * SPDX-License-Identifier: MIT
 * Created: 2026-12-16
 */
/*
 * ----------------------------------------------------------------------------
 * ⚓ COMPONENT: ReadoutList
 * 📜 PURPOSE: Live values stacked as rows, each a horizontal Readout, with
 *    their columns lined up through CSS subgrid, and one live region for the
 *    alerts of every row (specs/readout.prd.md, MASTER_COMPONENT_LIST.md
 *    31.2.7).
 * 🔗 RELATES: [[Readout]], [[MetricCard]]
 * ⚡ FLOW: [items] -> [createReadout per row] -> [update(id)] -> [alert: live region]
 * 🔒 SECURITY: No innerHTML. Text is set as text by Readout.
 * ----------------------------------------------------------------------------
 */

import type { ReadoutHandle, ReadoutLabels, ReadoutReading } from "../readout/readout";

// @entrypoint

// ============================================================================
// CONSTANTS
// ============================================================================

/** Log prefix for all console messages from this component. */
const LOG_PREFIX = "[ReadoutList]";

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

const CLS = "readoutlist";

/** The words announced for an alert when the host gives none; Readout shows the same defaults. */
const DEFAULT_ALERT_WORDS = { warning: "Warning", critical: "Critical" } as const;

/** Gives each instance's rows their own ids. */
let instanceCount = 0;

// ============================================================================
// INTERFACES
// ============================================================================

/** One row: a reading with its id and label. */
export interface ReadoutListItem extends ReadoutReading
{
    /** Unique among the items; update(id) finds the row by it. */
    id: string;
    /** What the value is, such as "CPU". */
    label: string;
}

/** Options for createReadoutList (specs/readout.prd.md section 3). */
export interface ReadoutListOptions
{
    /** The list's name for a screen reader, such as "Sensors". */
    label: string;

    /** The rows, in order. */
    items: ReadoutListItem[];

    /** Decimals for a number, from 0 to 20, in every row. Default: up to 2. */
    decimals?: number;

    /** The locale for numbers in every row, such as "de-DE". */
    locale?: string;

    /** The words for each part, in every row. */
    labels?: ReadoutLabels;

    /** More CSS classes for the root element. */
    cssClass?: string;
}

/** The handle createReadoutList returns. */
export interface ReadoutListHandle
{
    /** Changes any part of one row's reading. Throws on an unknown id. */
    update(id: string, partial: ReadoutReading): void;
    /** Replaces the rows. */
    setItems(items: ReadoutListItem[]): void;
    getElement(): HTMLElement;
    destroy(): void;
}

/** One row and the readout inside it. */
interface Row
{
    item: ReadoutListItem;
    readout: ReadoutHandle;
}

// ============================================================================
// HELPERS
// ============================================================================

/** D1. The rows are Readouts, which must be loaded. */
function requireReadout(where: string): NonNullable<typeof window.createReadout>
{
    const create = window.createReadout;

    if (typeof create !== "function")
    {
        throw new Error(`${LOG_PREFIX} ${where}: each row is a Readout. Load components/readout/readout.js `
            + "before creating the list.");
    }

    return create;
}

function checkItems(items: unknown, where: string): asserts items is ReadoutListItem[]
{
    if (!Array.isArray(items))
    {
        throw new Error(`${LOG_PREFIX} ${where}: items is required. Pass an array of { id, label, value }.`);
    }

    const ids = items.map((i: ReadoutListItem) => i.id);
    const twice = ids.find((id, i) => ids.indexOf(id) !== i);

    if (twice !== undefined)
    {
        throw new Error(`${LOG_PREFIX} ${where}: the id "${twice}" is used twice. Give each item its own id.`);
    }
}

// ============================================================================
// IMPLEMENTATION
// ============================================================================

class ReadoutListImpl implements ReadoutListHandle
{
    private readonly opts: ReadoutListOptions;
    private readonly id: string;
    private readonly root: HTMLElement;
    private readonly listEl: HTMLElement;
    private readonly liveEl: HTMLElement;
    private rows: Row[] = [];
    private destroyed = false;

    constructor(container: HTMLElement, opts: ReadoutListOptions)
    {
        this.opts = opts;
        this.id = `${CLS}-${++instanceCount}`;

        this.root = document.createElement("div");
        this.root.className = CLS;
        if (opts.cssClass) { this.root.classList.add(...opts.cssClass.split(/\s+/).filter(Boolean)); }

        this.listEl = document.createElement("div");
        this.listEl.className = `${CLS}-rows`;
        this.listEl.setAttribute("role", "list");
        this.listEl.setAttribute("aria-label", opts.label);

        // D5. One live region announces the alerts of every row.
        this.liveEl = document.createElement("div");
        this.liveEl.className = "visually-hidden";
        this.liveEl.setAttribute("role", "status");
        this.liveEl.setAttribute("aria-live", "polite");

        this.root.append(this.listEl, this.liveEl);
        container.appendChild(this.root);
        this.buildRows(opts.items);
    }

    // ── Public ──────────────────────────────────────────────────────────

    update(id: string, partial: ReadoutReading): void
    {
        if (this.destroyed) { return; }

        const row = this.rows.find((r) => r.item.id === id);

        if (!row)
        {
            throw new Error(`${LOG_PREFIX} update: no item has the id "${id}".`);
        }

        const before = row.readout.getReading().alert;

        row.readout.update(partial);

        const after = row.readout.getReading().alert ?? "none";

        if (after !== before && after !== "none")
        {
            const word = this.opts.labels?.[after] ?? DEFAULT_ALERT_WORDS[after];

            logDebug("alert", id, before, "->", after);
            this.liveEl.textContent = `${row.item.label}: ${word}`;
        }
    }

    setItems(items: ReadoutListItem[]): void
    {
        if (this.destroyed) { return; }

        checkItems(items, "setItems");
        this.clearRows();
        this.buildRows(items);
    }

    getElement(): HTMLElement
    {
        return this.root;
    }

    destroy(): void
    {
        if (this.destroyed) { return; }

        this.destroyed = true;
        this.clearRows();
        this.root.remove();
        logDebug("destroyed");
    }

    // ── Rows ────────────────────────────────────────────────────────────

    /** D1, D6. Each row is a horizontal Readout whose alerts the list announces. */
    private buildRows(items: ReadoutListItem[]): void
    {
        const create = requireReadout("buildRows");

        this.rows = items.map((item, i) =>
        {
            const rowEl = document.createElement("div");
            rowEl.className = `${CLS}-row`;
            rowEl.id = `${this.id}-row-${i}`;
            rowEl.setAttribute("role", "listitem");
            this.listEl.appendChild(rowEl);

            const { id: _id, ...reading } = item;
            const readout = create(rowEl.id, {
                ...reading,
                layout: "horizontal",
                announceAlerts: false,
                decimals: this.opts.decimals,
                locale: this.opts.locale,
                labels: this.opts.labels,
            });

            return { item: { ...item }, readout };
        });

        logTrace("rows", this.rows.length);
    }

    private clearRows(): void
    {
        for (const row of this.rows) { row.readout.destroy(); }
        this.rows = [];
        this.listEl.replaceChildren();
    }
}

// ============================================================================
// FACTORY
// ============================================================================

/**
 * Creates a ReadoutList in the element with the given id. Readout must be loaded.
 *
 * @param containerId - The id of the element to render into.
 * @param options - The label and the items.
 * @returns The list's handle.
 */
export function createReadoutList(containerId: string, options: ReadoutListOptions): ReadoutListHandle
{
    const container = document.getElementById(containerId);

    if (!container)
    {
        throw new Error(`${LOG_PREFIX} createReadoutList: container "${containerId}" was not found. `
            + "Insert the element before creating the list.");
    }

    requireReadout("createReadoutList");

    if (typeof options.label !== "string" || options.label.trim() === "")
    {
        throw new Error(`${LOG_PREFIX} createReadoutList: options.label is required. Name the list, `
            + "such as \"Sensors\".");
    }

    checkItems(options.items, "createReadoutList");

    const impl = new ReadoutListImpl(container, options);

    return {
        update: (id, partial) => impl.update(id, partial),
        setItems: (items) => impl.setItems(items),
        getElement: () => impl.getElement(),
        destroy: () => impl.destroy(),
    };
}

// ============================================================================
// GLOBAL EXPORTS
// ============================================================================

window.createReadoutList = createReadoutList;
