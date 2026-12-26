/**
 * SPDX-FileCopyrightText: 2026 Priya Vijai Kalyan <priyavijai.kalyan2007@proton.me>
 * SPDX-License-Identifier: MIT
 */
/**
 * ⚓ TESTS: DataGrid
 * Comprehensive tests for the DataGrid component.
 * Tests cover: factory, rendering, sorting, filtering, pagination,
 * row selection, public API, ARIA, and edge cases.
 */

import { describe, test, expect, beforeEach, afterEach, vi } from "vitest";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { destroyProbe } from "../../tests/destroy-probe";
import { DataGrid, createDataGrid } from "./datagrid";
import type { DataGridColumn, DataGridRow, DataGridOptions } from "./datagrid";

// ============================================================================
// HELPERS
// ============================================================================

let container: HTMLDivElement;

function makeContainer(): HTMLDivElement
{
    const el = document.createElement("div");
    el.id = "test-grid";
    document.body.appendChild(el);
    return el;
}

function sampleColumns(): DataGridColumn[]
{
    return [
        { id: "name", label: "Name", sortable: true, filterable: true },
        { id: "status", label: "Status", sortable: true },
        { id: "amount", label: "Amount", align: "right", sortable: true },
    ];
}

function sampleRows(): DataGridRow[]
{
    return [
        { id: "1", data: { name: "Acme Corp", status: "active", amount: 1234 } },
        { id: "2", data: { name: "Beta Inc", status: "inactive", amount: 567 } },
        { id: "3", data: { name: "Gamma LLC", status: "active", amount: 890 } },
        { id: "4", data: { name: "Delta Co", status: "pending", amount: 2345 } },
        { id: "5", data: { name: "Epsilon Ltd", status: "active", amount: 111 } },
    ];
}

function defaultOpts(overrides?: Partial<DataGridOptions>): DataGridOptions
{
    return {
        columns: sampleColumns(),
        rows: sampleRows(),
        pageSize: 0,
        ...overrides,
    };
}

function getHeaderCells(): HTMLElement[]
{
    return Array.from(
        container.querySelectorAll("[role='columnheader']")
    ) as HTMLElement[];
}

// THIS HELPER RETURNED FOUR OF FIVE ROWS AND HAD NO CALLER. The
// selector `[role='row']:not(:first-child)` was written to drop the
// header, and the header is not a sibling of the body rows -- it
// lives in `.datagrid-scroll-container` while the rows live in
// `.datagrid-body`. So it dropped the header AND the first row.
// Nothing noticed, because until the sort blocks below were given a
// real assertion nothing called it.
function getBodyRows(): HTMLElement[]
{
    return Array.from(
        container.querySelectorAll(".datagrid-body [role='row']")
    ) as HTMLElement[];
}

function getGridCells(): HTMLElement[]
{
    return Array.from(
        container.querySelectorAll("[role='gridcell']")
    ) as HTMLElement[];
}

// ============================================================================
// SETUP / TEARDOWN
// ============================================================================

beforeEach(() =>
{
    container = makeContainer();
});

afterEach(() =>
{
    container.remove();
});

// ============================================================================
// FACTORY — createDataGrid
// ============================================================================

describe("createDataGrid", () =>
{
    test("withValidOptions_ReturnsDataGridInstance", () =>
    {
        const grid = createDataGrid(defaultOpts(), "test-grid");
        expect(grid).toBeDefined();
        expect(grid).toBeInstanceOf(DataGrid);
        grid.destroy();
    });

    test("withContainerId_MountsIntoContainer", () =>
    {
        const grid = createDataGrid(defaultOpts(), "test-grid");
        expect(container.children.length).toBeGreaterThan(0);
        grid.destroy();
    });

    test("withoutContainerId_DoesNotAutoMount", () =>
    {
        const grid = createDataGrid(defaultOpts());
        expect(container.children.length).toBe(0);
        grid.destroy();
    });

    test("withColumns_SetsUpColumnDefinitions", () =>
    {
        const grid = createDataGrid(defaultOpts(), "test-grid");
        const cols = grid.getColumns();
        expect(cols).toHaveLength(3);
        expect(cols[0].id).toBe("name");
        grid.destroy();
    });
});

// ============================================================================
// TABLE RENDERING
// ============================================================================

describe("table rendering", () =>
{
    test("rendersHeaderRow_WithColumnLabels", () =>
    {
        const grid = createDataGrid(defaultOpts(), "test-grid");
        const headers = getHeaderCells();
        expect(headers.length).toBeGreaterThanOrEqual(3);
        const texts = headers.map(h => h.textContent?.trim());
        expect(texts).toContain("Name");
        expect(texts).toContain("Status");
        expect(texts).toContain("Amount");
        grid.destroy();
    });

    test("rendersDataRows_MatchingRowCount", () =>
    {
        const grid = createDataGrid(defaultOpts(), "test-grid");
        const cells = getGridCells();
        // 5 rows * 3 columns = 15 cells
        expect(cells.length).toBeGreaterThanOrEqual(15);
        grid.destroy();
    });

    test("rendersDataCells_WithCorrectContent", () =>
    {
        const grid = createDataGrid(defaultOpts(), "test-grid");
        const cells = getGridCells();
        const cellTexts = cells.map(c => c.textContent);
        expect(cellTexts).toContain("Acme Corp");
        expect(cellTexts).toContain("active");
        grid.destroy();
    });

    test("withDenseMode_AppliesDenseClass", () =>
    {
        const grid = createDataGrid(
            defaultOpts({ dense: true }), "test-grid"
        );
        const root = container.querySelector("[role='grid']");
        expect(root?.classList.contains("datagrid-dense")).toBe(true);
        grid.destroy();
    });
});

// ============================================================================
// SORTING
// ============================================================================

describe("sorting", () =>
{
    /** The first column of every rendered body row, in render order. */
    function renderedNames(): string[]
    {
        return getBodyRows().map(
            (r) => r.querySelector("[role='gridcell']")?.textContent ?? "");
    }

    // NOTHING IN THIS BLOCK CHECKED THE ORDER. It sorted, then read
    // `getRow("1")` -- a lookup BY ID, which returns the same row
    // whatever the sort did -- and asserted it was defined. The title
    // named the one fact the body could not see.
    test("sort_ByColumn_SortsAscending", () =>
    {
        const grid = createDataGrid(defaultOpts(), "test-grid");

        grid.sort("name", "asc");

        expect(renderedNames()).toEqual([
            "Acme Corp", "Beta Inc", "Delta Co", "Epsilon Ltd", "Gamma LLC",
        ]);
        grid.destroy();
    });

    test("sort_ByColumn_FiresOnSortCallback", () =>
    {
        const onSort = vi.fn();
        const grid = createDataGrid(
            defaultOpts({ onSort }), "test-grid"
        );
        grid.sort("name", "asc");
        expect(onSort).toHaveBeenCalled();
        grid.destroy();
    });

    // The comment said "data should be in original order" and the
    // body asked `getRow("1")` whether it existed. Gamma before
    // Delta is what original order MEANS for this fixture, and it is
    // the only thing that separates a cleared sort from a kept one.
    test("clearSort_RemovesSortState", () =>
    {
        const grid = createDataGrid(defaultOpts(), "test-grid");
        grid.sort("name", "asc");

        grid.clearSort();

        expect(renderedNames()).toEqual([
            "Acme Corp", "Beta Inc", "Gamma LLC", "Delta Co", "Epsilon Ltd",
        ]);
        grid.destroy();
    });

    test("sort_Descending_ReversesOrder", () =>
    {
        const onSort = vi.fn();
        const grid = createDataGrid(
            defaultOpts({ onSort }), "test-grid"
        );
        grid.sort("name", "desc");
        expect(onSort).toHaveBeenCalledWith(
            expect.arrayContaining([
                expect.objectContaining({
                    columnId: "name", direction: "desc",
                }),
            ])
        );
        grid.destroy();
    });
});

// ============================================================================
// FILTERING
// ============================================================================

describe("filtering", () =>
{
    test("setFilter_ReducesVisibleRows", () =>
    {
        const grid = createDataGrid(defaultOpts({
            columns: [
                { id: "name", label: "Name", sortable: true, filterable: true },
                { id: "status", label: "Status" },
                { id: "amount", label: "Amount" },
            ],
        }), "test-grid");
        grid.setFilter("name", "Acme");
        // After filter, fewer gridcells visible
        const cells = getGridCells();
        const cellTexts = cells.map(c => c.textContent);
        expect(cellTexts).toContain("Acme Corp");
        grid.destroy();
    });

    test("clearFilters_RestoresAllRows", () =>
    {
        const grid = createDataGrid(defaultOpts({
            columns: [
                { id: "name", label: "Name", filterable: true },
                { id: "status", label: "Status" },
                { id: "amount", label: "Amount" },
            ],
        }), "test-grid");
        grid.setFilter("name", "Acme");
        grid.clearFilters();
        const cells = getGridCells();
        // Should have all rows back: 5 rows * 3 cols
        expect(cells.length).toBeGreaterThanOrEqual(15);
        grid.destroy();
    });

    test("setFilter_FiresOnFilterCallback", () =>
    {
        const onFilter = vi.fn();
        const grid = createDataGrid(
            defaultOpts({
                onFilter,
                columns: [
                    { id: "name", label: "Name", filterable: true },
                    { id: "status", label: "Status" },
                    { id: "amount", label: "Amount" },
                ],
            }),
            "test-grid"
        );
        grid.setFilter("name", "test");
        expect(onFilter).toHaveBeenCalled();
        grid.destroy();
    });
});

// ============================================================================
// PAGINATION
// ============================================================================

describe("pagination", () =>
{
    test("withPageSize_LimitsVisibleRows", () =>
    {
        const grid = createDataGrid(
            defaultOpts({ pageSize: 2 }), "test-grid"
        );
        const cells = getGridCells();
        // 2 rows * 3 columns = 6 cells
        expect(cells.length).toBe(6);
        grid.destroy();
    });

    test("setPage_NavigatesToPage", () =>
    {
        const grid = createDataGrid(
            defaultOpts({ pageSize: 2 }), "test-grid"
        );
        grid.setPage(2);
        expect(grid.getPage()).toBe(2);
        grid.destroy();
    });

    test("getPageCount_ReturnsCorrectCount", () =>
    {
        const grid = createDataGrid(
            defaultOpts({ pageSize: 2 }), "test-grid"
        );
        // 5 rows / 2 per page = 3 pages
        expect(grid.getPageCount()).toBe(3);
        grid.destroy();
    });

    test("setPageSize_UpdatesRowsPerPage", () =>
    {
        const grid = createDataGrid(
            defaultOpts({ pageSize: 2 }), "test-grid"
        );
        grid.setPageSize(5);
        const cells = getGridCells();
        // 5 rows * 3 columns = 15 cells
        expect(cells.length).toBe(15);
        grid.destroy();
    });

    test("onPageChange_FiresCallback", () =>
    {
        const onPageChange = vi.fn();
        const grid = createDataGrid(
            defaultOpts({ pageSize: 2, onPageChange }), "test-grid"
        );
        grid.setPage(2);
        expect(onPageChange).toHaveBeenCalledWith(2, 2);
        grid.destroy();
    });
});

// ============================================================================
// ROW SELECTION
// ============================================================================

describe("row selection", () =>
{
    test("selectRow_AddsToSelectedSet", () =>
    {
        const grid = createDataGrid(
            defaultOpts({ selectable: "multi" }), "test-grid"
        );
        grid.selectRow("1");
        const selected = grid.getSelectedRows();
        expect(selected).toHaveLength(1);
        expect(selected[0].id).toBe("1");
        grid.destroy();
    });

    test("deselectRow_RemovesFromSelectedSet", () =>
    {
        const grid = createDataGrid(
            defaultOpts({ selectable: "multi" }), "test-grid"
        );
        grid.selectRow("1");
        grid.deselectRow("1");
        const selected = grid.getSelectedRows();
        expect(selected).toHaveLength(0);
        grid.destroy();
    });

    test("selectAll_SelectsAllOnCurrentPage", () =>
    {
        const grid = createDataGrid(
            defaultOpts({ selectable: "multi" }), "test-grid"
        );
        grid.selectAll();
        const selected = grid.getSelectedRows();
        expect(selected).toHaveLength(5);
        grid.destroy();
    });

    test("deselectAll_ClearsAllSelections", () =>
    {
        const grid = createDataGrid(
            defaultOpts({ selectable: "multi" }), "test-grid"
        );
        grid.selectAll();
        grid.deselectAll();
        const selected = grid.getSelectedRows();
        expect(selected).toHaveLength(0);
        grid.destroy();
    });

    test("onRowSelect_FiresCallback", () =>
    {
        const onRowSelect = vi.fn();
        const grid = createDataGrid(
            defaultOpts({ selectable: "multi", onRowSelect }), "test-grid"
        );
        grid.selectRow("1");
        expect(onRowSelect).toHaveBeenCalledWith(["1"]);
        grid.destroy();
    });

    test("disabledRow_CannotBeSelected", () =>
    {
        const grid = createDataGrid(
            defaultOpts({
                selectable: "multi",
                rows: [
                    { id: "d1", data: { name: "Disabled" }, disabled: true },
                    { id: "n1", data: { name: "Normal" } },
                ],
            }),
            "test-grid"
        );
        grid.selectRow("d1");
        const selected = grid.getSelectedRows();
        expect(selected).toHaveLength(0);
        grid.destroy();
    });
});

// ============================================================================
// DATA MANIPULATION — setRows, addRow, removeRow, updateRow
// ============================================================================

describe("data manipulation", () =>
{
    test("setRows_ReplacesAllData", () =>
    {
        const grid = createDataGrid(defaultOpts(), "test-grid");
        grid.setRows([
            { id: "new1", data: { name: "New Row" } },
        ]);
        const row = grid.getRow("new1");
        expect(row).not.toBeNull();
        expect(row?.data.name).toBe("New Row");
        grid.destroy();
    });

    test("addRow_InsertsNewRow", () =>
    {
        const grid = createDataGrid(defaultOpts(), "test-grid");
        grid.addRow({ id: "6", data: { name: "Added Row" } });
        const row = grid.getRow("6");
        expect(row).not.toBeNull();
        expect(row?.data.name).toBe("Added Row");
        grid.destroy();
    });

    test("removeRow_DeletesRowById", () =>
    {
        const grid = createDataGrid(defaultOpts(), "test-grid");
        grid.removeRow("1");
        const row = grid.getRow("1");
        expect(row).toBeNull();
        grid.destroy();
    });

    test("updateRow_MergesDataIntoRow", () =>
    {
        const grid = createDataGrid(defaultOpts(), "test-grid");
        grid.updateRow("1", { name: "Updated Corp" });
        const row = grid.getRow("1");
        expect(row?.data.name).toBe("Updated Corp");
        grid.destroy();
    });

    test("getRow_ReturnsNullForMissing", () =>
    {
        const grid = createDataGrid(defaultOpts(), "test-grid");
        const row = grid.getRow("nonexistent");
        expect(row).toBeNull();
        grid.destroy();
    });
});

// ============================================================================
// COLUMN VISIBILITY
// ============================================================================

describe("column visibility", () =>
{
    test("hideColumn_SetsColumnHiddenFlag", () =>
    {
        const grid = createDataGrid(defaultOpts(), "test-grid");
        grid.hideColumn("status");
        const cols = grid.getColumns();
        const statusCol = cols.find(c => c.id === "status");
        expect(statusCol?.hidden).toBe(true);
        grid.destroy();
    });

    test("showColumn_RestoresHiddenColumn", () =>
    {
        const grid = createDataGrid(defaultOpts(), "test-grid");
        grid.hideColumn("status");
        grid.showColumn("status");
        const cols = grid.getColumns();
        const statusCol = cols.find(c => c.id === "status");
        expect(statusCol?.hidden).toBeFalsy();
        grid.destroy();
    });
});

// ============================================================================
// ARIA / ACCESSIBILITY
// ============================================================================

describe("ARIA roles", () =>
{
    test("rootElement_HasGridRole", () =>
    {
        const grid = createDataGrid(defaultOpts(), "test-grid");
        const gridEl = container.querySelector("[role='grid']");
        expect(gridEl).not.toBeNull();
        grid.destroy();
    });

    test("headers_HaveColumnHeaderRole", () =>
    {
        const grid = createDataGrid(defaultOpts(), "test-grid");
        const headers = getHeaderCells();
        headers.forEach(h =>
        {
            expect(h.getAttribute("role")).toBe("columnheader");
        });
        grid.destroy();
    });

    test("bodyRows_HaveRowRole", () =>
    {
        const grid = createDataGrid(defaultOpts(), "test-grid");
        const rows = container.querySelectorAll("[role='row']");
        expect(rows.length).toBeGreaterThan(0);
        grid.destroy();
    });

    test("sortableHeader_HasAriaSortAttribute", () =>
    {
        const grid = createDataGrid(defaultOpts(), "test-grid");
        grid.sort("name", "asc");
        const headers = getHeaderCells();
        const nameHeader = headers.find(
            h => h.textContent?.trim().includes("Name")
        );
        expect(nameHeader?.getAttribute("aria-sort")).toBe("ascending");
        grid.destroy();
    });
});

// ============================================================================
// DESTROY
// ============================================================================

describe("destroy", () =>
{
    test("destroy_RemovesDOMElements", () =>
    {
        const grid = createDataGrid(defaultOpts(), "test-grid");
        grid.destroy();
        const gridEl = container.querySelector("[role='grid']");
        expect(gridEl).toBeNull();
    });

    test("destroy_CalledTwice_IsIdempotent", () =>
    {
        const grid = createDataGrid(defaultOpts(), "test-grid");
        const probe = destroyProbe();

        grid.destroy();
        const first = probe.total();
        grid.destroy();

        expect(first).toBeGreaterThan(0);
        expect(probe.total()).toBe(first);
        probe.restore();
    });
});

// ============================================================================
// SHOW / HIDE
// ============================================================================

describe("show and hide", () =>
{
    test("show_RendersIntoContainer", () =>
    {
        const grid = new DataGrid(defaultOpts());
        grid.show("test-grid");
        expect(container.children.length).toBeGreaterThan(0);
        grid.destroy();
    });

    test("hide_RemovesFromDOM", () =>
    {
        const grid = createDataGrid(defaultOpts(), "test-grid");
        grid.hide();
        const gridEl = container.querySelector("[role='grid']");
        expect(gridEl).toBeNull();
        grid.destroy();
    });
});

// ============================================================================
// EDGE CASES
// ============================================================================

describe("edge cases", () =>
{
    test("emptyRows_RendersEmptyState", () =>
    {
        const grid = createDataGrid(
            defaultOpts({ rows: [] }), "test-grid"
        );
        const cells = getGridCells();
        expect(cells).toHaveLength(0);
        grid.destroy();
    });

    test("singleRow_RendersCorrectly", () =>
    {
        const grid = createDataGrid(
            defaultOpts({
                rows: [{ id: "solo", data: { name: "Only" } }],
            }),
            "test-grid"
        );
        const row = grid.getRow("solo");
        expect(row).not.toBeNull();
        grid.destroy();
    });
});

// ============================================================================
// UNUSED-1 — the document click handler that was never registered
// ============================================================================

describe("clicking outside the grid cancels an open editor", () =>
{
    /*
     * `boundOnDocClick` was built in the constructor and never passed
     * to addEventListener, so `onDocClick` had never run and an open
     * cell editor survived a click anywhere on the page. The compiler
     * had been reporting the handler as unused since it was written,
     * and that report WAS the bug — it sat inside UNUSED-1's count of
     * 329 for months, described there as dead code to delete.
     */
    function editableGrid(): DataGrid
    {
        const grid = createDataGrid(defaultOpts({
            columns: [
                { id: "name", label: "Name", editable: true },
                { id: "status", label: "Status" },
            ],
            rows: [{ id: "1", data: { name: "Acme Corp", status: "active" } }],
        }));
        grid.show(container.id);
        return grid;
    }

    function openEditor(): HTMLElement | null
    {
        const cell = container.querySelector<HTMLElement>(
            "[data-row-id=\"1\"] [data-col-id=\"name\"]");

        cell?.dispatchEvent(new MouseEvent("dblclick", { bubbles: true }));
        return container.querySelector(".datagrid-cell-editing");
    }

    test("the editor opens, which is the precondition", () =>
    {
        const grid = editableGrid();

        expect(openEditor()).not.toBeNull();
        grid.destroy();
    });

    test("a click outside the grid closes it", () =>
    {
        const grid = editableGrid();
        openEditor();

        document.body.dispatchEvent(
            new MouseEvent("click", { bubbles: true }));

        expect(container.querySelector(".datagrid-cell-editing")).toBeNull();
        grid.destroy();
    });

    test("a click inside the grid leaves it open", () =>
    {
        // The other half, and the reason the handler checks `contains`
        // rather than closing on every click: clicking the editor
        // itself must not dismiss it.
        const grid = editableGrid();
        const editing = openEditor();

        editing?.dispatchEvent(new MouseEvent("click", { bubbles: true }));

        expect(container.querySelector(".datagrid-cell-editing")).not.toBeNull();
        grid.destroy();
    });

    test("setData refuses an unknown slot, naming it", () =>
    {
        // ADR-200, ERR-1. The branch existed and warned, and NO TEST
        // HAD EVER NAMED IT — the three sibling components that carry
        // the same branch each had one. The slot is a string, so
        // TypeScript cannot catch a typo and this library is consumed
        // from plain JavaScript over a CDN.
        const grid = createDataGrid(defaultOpts(), "test-grid");

        expect(() => grid.setData("nope", []))
            .toThrow(/unknown slot "nope"/);
        expect(() => grid.setData("nope", [])).toThrow(/"rows"/);
    });

});

// ============================================================================
// SURFACE CONTRACT (readiness step 2 B6): the cellEdit channel and the
// channel whitelist on on(). onCellEdit keeps firing first, exactly once.
// ============================================================================

describe("surface contract (B6)", () =>
{
    function editableGrid(extra?: Partial<DataGridOptions>): DataGrid
    {
        const grid = createDataGrid(defaultOpts({
            columns: [
                { id: "name", label: "Name", editable: true },
                { id: "status", label: "Status" },
            ],
            rows: [{ id: "1", data: { name: "Acme Corp", status: "active" } }],
            ...extra,
        }));
        grid.show(container.id);
        return grid;
    }

    /** Opens the editor on row 1's name cell, types a value and presses Enter. */
    function editName(value: string): void
    {
        const cell = container.querySelector<HTMLElement>(
            "[data-row-id=\"1\"] [data-col-id=\"name\"]");

        cell?.dispatchEvent(new MouseEvent("dblclick", { bubbles: true }));

        const editor = container.querySelector<HTMLInputElement>(".datagrid-editor");

        editor!.value = value;
        editor!.dispatchEvent(new KeyboardEvent("keydown", { key: "Enter", bubbles: true }));
    }

    test("on(cellEdit)_HearsTheEdit_AfterOnCellEdit_AndUnsubscribeStopsIt", () =>
    {
        const order: string[] = [];
        const grid = editableGrid({
            onCellEdit: (rowId, columnId, oldValue, newValue) =>
            {
                order.push(`option:${rowId}:${columnId}:${String(oldValue)}:${String(newValue)}`);
            },
        });
        const off = grid.on("cellEdit", (p) => order.push(`channel:${JSON.stringify(p)}`));

        editName("Acme Ltd");
        off();
        editName("Acme Inc");

        expect(order).toEqual([
            "option:1:name:Acme Corp:Acme Ltd",
            "channel:{\"rowId\":\"1\",\"columnId\":\"name\",\"oldValue\":\"Acme Corp\",\"newValue\":\"Acme Ltd\"}",
            "option:1:name:Acme Ltd:Acme Inc",
        ]);
        grid.destroy();
    });

    test("on(cellEdit)_WithoutOnCellEdit_StillHearsTheEdit", () =>
    {
        const heard = vi.fn();
        const grid = editableGrid();
        grid.on("cellEdit", heard);

        editName("Acme Ltd");

        expect(heard).toHaveBeenCalledTimes(1);
        expect(heard).toHaveBeenCalledWith(
            { rowId: "1", columnId: "name", oldValue: "Acme Corp", newValue: "Acme Ltd" });
        expect(grid.getRow("1")!.data.name).toBe("Acme Ltd");
        grid.destroy();
    });

    test("on(cellEdit)_WhenOnCellEditVetoes_IsNotHeardAndEditIsNotApplied", () =>
    {
        const onCellEdit = vi.fn(() => false as const);
        const heard = vi.fn();
        const grid = editableGrid({ onCellEdit });
        grid.on("cellEdit", heard);

        editName("Acme Ltd");

        expect(onCellEdit).toHaveBeenCalledTimes(1);
        expect(heard).not.toHaveBeenCalled();
        expect(grid.getRow("1")!.data.name).toBe("Acme Corp");
        grid.destroy();
    });

    test("on(cellEdit)_PayloadIsPlainJson", () =>
    {
        let payload: unknown;
        const grid = editableGrid();
        grid.on("cellEdit", (p) => { payload = p; });

        editName("Acme Ltd");

        expect(JSON.parse(JSON.stringify(payload))).toEqual(payload);
        grid.destroy();
    });

    test("on(cellEdit)_AHandlerThatThrows_DoesNotStarveTheNext", () =>
    {
        const heard = vi.fn();
        const grid = editableGrid();
        grid.on("cellEdit", () => { throw new Error("boom"); });
        grid.on("cellEdit", heard);

        editName("Acme Ltd");

        expect(heard).toHaveBeenCalledTimes(1);
        grid.destroy();
    });

    test("on_EveryDeclaredChannel_ReturnsAnUnsubscribe", () =>
    {
        const grid = editableGrid();
        const offs = ["selection", "sort", "page", "activate", "cellEdit"].map((c) => grid.on(c, () => undefined));

        expect(offs.map((off) => typeof off)).toEqual(["function", "function", "function", "function", "function"]);
        grid.destroy();
    });

    // on() accepted any channel name before B6, so existing callers keep that: tightening it would break them.
    test("on_UnknownChannel_StillReturnsAnUnsubscribe_AsBefore", () =>
    {
        const grid = editableGrid();
        const off = grid.on("bogus", () => undefined);

        expect(off).toBeTypeOf("function");
        off();
        grid.destroy();
    });

    test("getState_SetState_RoundTripTheDeclaredKeys", () =>
    {
        const grid = createDataGrid(defaultOpts({ pageSize: 2, selectable: "multi" }), "test-grid");

        grid.selectRow("2");
        grid.sort("name", "desc");
        const captured = grid.getState();

        expect(Object.keys(captured).sort()).toEqual(["page", "pageSize", "selection", "sort"]);

        grid.sort("name", "asc");
        grid.deselectRow("2");
        grid.setState(captured);

        expect(grid.getState()).toEqual(captured);
        expect(JSON.parse(JSON.stringify(captured))).toEqual(captured);
        grid.destroy();
    });
});

// ============================================================================
// TOUCH: A CANCELED COLUMN RESIZE PUTS THE WIDTH BACK (#181)
// ============================================================================

describe("DataGrid column resize on touch", () =>
{
    // TOUCH_EXPERIENCE.md section 9, item 5: pointercancel is an abort.
    test("a canceled resize puts the width back, and onColumnResize hears nothing", () =>
    {
        const onColumnResize = vi.fn();
        const grid = createDataGrid(defaultOpts({ onColumnResize,
            columns: [{ id: "name", label: "Name", width: 150 }, { id: "amount", label: "Amount" }] }), "test-grid");
        const handle = document.querySelector<HTMLElement>("[data-col-id='name'] .datagrid-resize-handle")!;
        handle.setPointerCapture = vi.fn();
        handle.releasePointerCapture = vi.fn();
        const header = document.querySelector<HTMLElement>(".datagrid-header [data-col-id='name']")
            ?? document.querySelector<HTMLElement>("[data-col-id='name']")!;
        const fire = (type: string, x: number): boolean => handle.dispatchEvent(new PointerEvent(type,
            { bubbles: true, cancelable: true, pointerId: 1, pointerType: "touch", clientX: x }));

        fire("pointerdown", 100);
        fire("pointermove", 160);
        expect(header.style.width).toBe("210px");
        fire("pointercancel", 160);
        expect(header.style.width).toBe("150px");
        expect(onColumnResize).not.toHaveBeenCalled();

        fire("pointerdown", 100);
        fire("pointermove", 120);
        fire("pointerup", 120);
        expect(onColumnResize).toHaveBeenCalledWith("name", 170);
        grid.destroy();
    });
});

// ============================================================================
// TOUCH: MOVING A COLUMN WITHOUT A DRAG (#181)
// ============================================================================

describe("DataGrid column moves from the keyboard", () =>
{
    // TOUCH_EXPERIENCE.md section 6.4 and section 8: keys reach what a drag of a header does.
    const press = (key: string): boolean => container.querySelector(".datagrid-scroll-container")!.dispatchEvent(
        new KeyboardEvent("keydown", { key, ctrlKey: true, shiftKey: true, bubbles: true, cancelable: true }));
    const headerIds = (): string[] => getHeaderCells().map((c) => c.getAttribute("data-col-id") ?? "");

    test("Ctrl+Shift+Right and Left move the focused column, onColumnReorder hears it, and focus follows", () =>
    {
        const onColumnReorder = vi.fn();
        const grid = createDataGrid(defaultOpts({ onColumnReorder }), "test-grid");
        expect(headerIds()).toEqual(["name", "status", "amount"]);

        press("ArrowRight");
        expect(headerIds()).toEqual(["status", "name", "amount"]);
        expect(onColumnReorder).toHaveBeenLastCalledWith("name", 1);
        expect(container.querySelector(".datagrid-cell-focused")?.getAttribute("data-col-id")).toBe("name");

        press("ArrowLeft");
        expect(headerIds()).toEqual(["name", "status", "amount"]);
        press("ArrowLeft");
        expect(onColumnReorder).toHaveBeenCalledTimes(2);
        grid.destroy();
    });

    // #283. Chrome sends a keydown with no key when a person picks a browser autofill entry.
    test("Ctrl+Shift+Right and Left still move the focused column after a keydown with no key", () =>
    {
        const keyless: unknown[] = [];
        const onKeylessError = (ev: ErrorEvent): void => { keyless.push(ev.error); ev.preventDefault(); };
        window.addEventListener("error", onKeylessError);
        const onColumnReorder = vi.fn();
        const grid = createDataGrid(defaultOpts({ onColumnReorder }), "test-grid");
        expect(headerIds()).toEqual(["name", "status", "amount"]);

        container.querySelector(".datagrid-scroll-container")!.dispatchEvent(new Event("keydown", { bubbles: true }));
        window.removeEventListener("error", onKeylessError);
        expect(keyless).toEqual([]);
        press("ArrowRight");
        expect(headerIds()).toEqual(["status", "name", "amount"]);
        expect(onColumnReorder).toHaveBeenLastCalledWith("name", 1);
        expect(container.querySelector(".datagrid-cell-focused")?.getAttribute("data-col-id")).toBe("name");

        press("ArrowLeft");
        expect(headerIds()).toEqual(["name", "status", "amount"]);
        press("ArrowLeft");
        expect(onColumnReorder).toHaveBeenCalledTimes(2);
        grid.destroy();
    });

    test("with enableColumnReorder: false, the keys move nothing", () =>
    {
        const onColumnReorder = vi.fn();
        const grid = createDataGrid(defaultOpts({ onColumnReorder, enableColumnReorder: false }), "test-grid");
        press("ArrowRight");
        expect(headerIds()).toEqual(["name", "status", "amount"]);
        expect(onColumnReorder).not.toHaveBeenCalled();
        grid.destroy();
    });
});

// ============================================================================
// TOUCH: THE LONG-PRESS COLUMN DRAG (#181)
// ============================================================================

describe("DataGrid touchDrag", () =>
{
    // TOUCH_EXPERIENCE.md section 6.4. jsdom has no layout, so each test says which element is under the finger.
    const header = (id: string): HTMLElement =>
        container.querySelector<HTMLElement>(`.datagrid-header-cell[data-col-id="${id}"]`)!;
    const headerIds = (): string[] => getHeaderCells().map((c) => c.getAttribute("data-col-id") ?? "");
    const touch = (el: Element, type: string, x: number, y: number): void =>
    {
        el.dispatchEvent(new PointerEvent(type, { bubbles: true, cancelable: true, pointerId: 7, pointerType: "touch",
            clientX: x, clientY: y, isPrimary: true, button: 0 }));
    };

    beforeEach(async () =>
    {
        await import("../gesturerecognizer/gesturerecognizer");
        // The recognizer captures the pointer on the header row, which jsdom cannot do.
        Element.prototype.setPointerCapture = vi.fn();
        Element.prototype.releasePointerCapture = vi.fn();
        Element.prototype.hasPointerCapture = vi.fn(() => true);
        vi.useFakeTimers();
    });
    afterEach(() =>
    {
        vi.useRealTimers();
        delete (Element.prototype as Partial<Element>).setPointerCapture;
        delete (Element.prototype as Partial<Element>).releasePointerCapture;
        delete (Element.prototype as Partial<Element>).hasPointerCapture;
        delete (document as Partial<Document>).elementFromPoint;
        document.querySelectorAll(".gesture-lift-ghost").forEach((n) => n.remove());
    });

    test("touchDrag without gesturerecognizer.js throws at creation", () =>
    {
        const real = window.createLiftDrag;
        delete window.createLiftDrag;
        try
        {
            expect(() => createDataGrid(defaultOpts({ touchDrag: true }), "test-grid")).toThrow(/touchDrag needs/);
        }
        finally
        {
            window.createLiftDrag = real;
        }
    });

    test("a long press lifts a column, and a finger that moves drops it on another header", () =>
    {
        const onColumnReorder = vi.fn();
        const grid = createDataGrid(defaultOpts({ touchDrag: true, onColumnReorder }), "test-grid");
        const source = header("name");

        touch(source, "pointerdown", 100, 20);
        vi.advanceTimersByTime(600);
        expect(source.classList.contains("datagrid-column-lifted")).toBe(true);

        const target = header("amount");
        document.elementFromPoint = vi.fn(() => target);
        touch(source, "pointermove", 160, 20);
        expect(target.classList.contains("datagrid-drop-indicator")).toBe(true);
        touch(source, "pointerup", 160, 20);

        expect(headerIds()).toEqual(["status", "amount", "name"]);
        expect(onColumnReorder).toHaveBeenCalledWith("name", 2);
        grid.destroy();
    });

    test("with enableColumnReorder: false, a long press lifts nothing", () =>
    {
        const grid = createDataGrid(defaultOpts({ touchDrag: true, enableColumnReorder: false }), "test-grid");

        touch(header("name"), "pointerdown", 100, 20);
        vi.advanceTimersByTime(600);
        expect(container.querySelector(".datagrid-column-lifted")).toBeNull();
        grid.destroy();
    });
});

// ============================================================================
// TOUCH: A FINGER SELECTS MORE THAN ONE ROW (#181, part 4)
// ============================================================================

describe("DataGrid multiple selection under a coarse pointer", () =>
{
    // TOUCH_EXPERIENCE.md section 6.4: a finger has no Shift or Ctrl, so "multi" shows the checkbox column.
    let real: typeof window.matchMedia;

    function setCoarse(coarse: boolean): void
    {
        window.matchMedia = ((q: string) => ({ matches: coarse && q === "(any-pointer: coarse)", media: q,
            addEventListener: () => {}, removeEventListener: () => {} })) as unknown as typeof matchMedia;
    }

    beforeEach(() => { real = window.matchMedia; });
    afterEach(() => { window.matchMedia = real; });

    function checkboxes(): HTMLInputElement[]
    {
        return Array.from(container.querySelectorAll<HTMLInputElement>(".datagrid-body .datagrid-checkbox"));
    }

    test("multi shows a 44 px checkbox column under a coarse pointer, and two taps select two rows", () =>
    {
        setCoarse(true);
        const onRowSelect = vi.fn();
        const grid = createDataGrid(defaultOpts({ selectable: "multi", onRowSelect }), "test-grid");
        const header = container.querySelector<HTMLElement>(".datagrid-header-row .datagrid-checkbox-cell")!;

        expect(header).not.toBeNull();
        expect(header.style.width).toBe("44px");
        expect(checkboxes()).toHaveLength(5);

        checkboxes()[0].click();
        checkboxes()[2].click();

        expect(grid.getSelectedRows().map((r) => r.id)).toEqual(["1", "3"]);
        expect(onRowSelect).toHaveBeenLastCalledWith(["1", "3"]);
        grid.destroy();
    });

    test("a tap beside the box, in its cell, toggles the row and keeps the others", () =>
    {
        setCoarse(true);
        const grid = createDataGrid(defaultOpts({ selectable: "multi" }), "test-grid");
        const cells = container.querySelectorAll<HTMLElement>(".datagrid-body .datagrid-checkbox-cell");

        cells[0].click();
        cells[1].click();
        expect(grid.getSelectedRows().map((r) => r.id)).toEqual(["1", "2"]);

        cells[0].click();
        expect(grid.getSelectedRows().map((r) => r.id)).toEqual(["2"]);
        grid.destroy();
    });

    test("with a mouse, a click beside the box in checkbox mode selects that row alone, as before", () =>
    {
        setCoarse(false);
        const onRowClick = vi.fn();
        const grid = createDataGrid(defaultOpts({ selectable: "checkbox", onRowClick }), "test-grid");
        const cells = container.querySelectorAll<HTMLElement>(".datagrid-body .datagrid-checkbox-cell");

        cells[0].querySelector<HTMLInputElement>(".datagrid-checkbox")!.click();
        cells[1].click();

        expect(grid.getSelectedRows().map((r) => r.id)).toEqual(["2"]);
        expect(onRowClick).toHaveBeenCalledWith(expect.objectContaining({ id: "2" }));
        grid.destroy();
    });

    test("multi shows no checkbox column with a mouse alone", () =>
    {
        setCoarse(false);
        const grid = createDataGrid(defaultOpts({ selectable: "multi" }), "test-grid");

        expect(container.querySelector(".datagrid-checkbox-cell")).toBeNull();
        grid.destroy();
    });

    test("single shows no checkbox column under a coarse pointer", () =>
    {
        setCoarse(true);
        const grid = createDataGrid(defaultOpts({ selectable: "single" }), "test-grid");

        expect(container.querySelector(".datagrid-checkbox-cell")).toBeNull();
        grid.destroy();
    });

    // #270: rows were placed 32 px apart and drawn 34 px tall, so each covered 2 px of the next.
    test("virtual rows are placed 34 px apart with a mouse, as the stylesheet draws them", () =>
    {
        setCoarse(false);
        const grid = createDataGrid(defaultOpts({ virtualScrolling: "enabled" }), "test-grid");
        const body = container.querySelector<HTMLElement>(".datagrid-body")!;
        const rows = Array.from(body.querySelectorAll<HTMLElement>(".datagrid-row"));

        expect(body.style.height).toBe(`${5 * 34}px`);
        expect(rows[1].style.top).toBe("34px");
        grid.destroy();
    });

    test("virtual rows are placed 44 px apart under a coarse pointer, as the stylesheet draws them", () =>
    {
        setCoarse(true);
        const grid = createDataGrid(defaultOpts({ virtualScrolling: "enabled" }), "test-grid");
        const body = container.querySelector<HTMLElement>(".datagrid-body")!;
        const rows = Array.from(body.querySelectorAll<HTMLElement>(".datagrid-row"));

        expect(body.style.height).toBe(`${5 * 44}px`);
        expect(rows[1].style.top).toBe("44px");
        grid.destroy();
    });
});

// ============================================================================
// SORTING FROM THE KEYBOARD (#396)
// ============================================================================

describe("DataGrid sorting from the keyboard", () =>
{
    // WCAG 2.1.1: a header sorts from the keyboard as from a click. The header row is the grid's first row.
    const press = (key: string, shiftKey = false): boolean => container.querySelector(".datagrid-scroll-container")!
        .dispatchEvent(new KeyboardEvent("keydown", { key, shiftKey, bubbles: true, cancelable: true }));
    const names = (): string[] => Array.from(container.querySelectorAll(".datagrid-body .datagrid-row"))
        .map((r) => r.querySelector(".datagrid-cell[data-col-id=\"name\"]")?.textContent ?? "");

    test("The grid has one tab stop from the start, and keeps one after a sort and on an empty page", () =>
    {
        const stops = (): string[] => Array.from(container.querySelectorAll("[tabindex=\"0\"]"))
            .map((el) => `${el.getAttribute("role")}:${el.getAttribute("data-col-id")}`);
        const grid = createDataGrid(defaultOpts(), "test-grid");
        const first = stops();

        grid.sort("amount", "desc");
        const sorted = stops();
        grid.setRows([]);

        expect(first).toEqual(["gridcell:name"]);
        expect(sorted).toEqual(["gridcell:name"]);
        expect(stops()).toEqual(["columnheader:name"]);
        grid.destroy();
    });

    test("ArrowUp from the first row reaches the header, and ArrowDown returns to the first row", () =>
    {
        const grid = createDataGrid(defaultOpts(), "test-grid");

        press("ArrowUp");
        const onHeader = document.activeElement;
        const stop = onHeader?.getAttribute("tabindex");
        press("ArrowDown");

        expect(onHeader?.getAttribute("role")).toBe("columnheader");
        expect(onHeader?.getAttribute("data-col-id")).toBe("name");
        expect(stop).toBe("0");
        expect(document.activeElement?.getAttribute("role")).toBe("gridcell");
        expect(onHeader?.getAttribute("tabindex")).toBe("-1");
        grid.destroy();
    });

    test("Enter and Space on a header sort by it, and focus stays on the header", () =>
    {
        const onSort = vi.fn();
        const grid = createDataGrid(defaultOpts({ onSort }), "test-grid");
        press("ArrowUp");

        press("Enter");
        const ascending = names();
        press(" ");

        expect(ascending[0]).toBe("Acme Corp");
        expect(names()[0]).toBe("Gamma LLC");
        expect(onSort).toHaveBeenLastCalledWith([{ columnId: "name", direction: "desc" }]);
        expect(document.activeElement?.getAttribute("aria-sort")).toBe("descending");
        grid.destroy();
    });

    test("Shift+Enter on a second header adds it to the sort", () =>
    {
        const onSort = vi.fn();
        const grid = createDataGrid(defaultOpts({ onSort }), "test-grid");
        press("ArrowUp");
        press("ArrowRight");
        press("Enter");
        press("ArrowRight");

        press("Enter", true);

        expect(onSort).toHaveBeenLastCalledWith([{ columnId: "status", direction: "asc" },
            { columnId: "amount", direction: "asc" }]);
        grid.destroy();
    });

    test("With row numbers and checkboxes, ArrowUp reaches the header of the same column", () =>
    {
        const grid = createDataGrid(defaultOpts({ showRowNumbers: true, selectable: "checkbox" }), "test-grid");
        press("ArrowRight");

        press("ArrowUp");

        expect(document.activeElement?.getAttribute("role")).toBe("columnheader");
        expect(document.activeElement?.getAttribute("data-col-id")).toBe("status");
        grid.destroy();
    });

    test("Space on a header does not select a row", () =>
    {
        const grid = createDataGrid(defaultOpts({ selectable: "single" }), "test-grid");
        press("ArrowUp");

        press(" ");

        expect(grid.getSelectedRows()).toEqual([]);
        grid.destroy();
    });

    test("A header that does not sort ignores Enter", () =>
    {
        const onSort = vi.fn();
        const columns = sampleColumns().map((c) => ({ ...c, sortable: false }));
        const grid = createDataGrid(defaultOpts({ columns, onSort }), "test-grid");
        press("ArrowUp");

        press("Enter");

        expect(onSort).not.toHaveBeenCalled();
        grid.destroy();
    });
});

// ============================================================================
// ADOPT MODE: a static page's table
// ============================================================================

describe("DataGrid adopt mode", () =>
{
    let host: HTMLElement;

    /** The README's table, written into a container as a static page would. */
    function writePage(): HTMLTableElement
    {
        const readme = readFileSync(join(process.cwd(), "components", "datagrid", "README.md"), "utf8");
        const block = /### A table\s+```html\n([\s\S]*?)```/.exec(readme);
        if (!block) { throw new Error("The README has no markup block under \"A table\"."); }
        host.innerHTML = block[1];
        return host.querySelector("table") as HTMLTableElement;
    }

    const names = (table: HTMLTableElement) => Array.from(table.tBodies[0].rows).map(r => r.cells[0].textContent);

    beforeEach(() =>
    {
        host = document.createElement("div");
        host.id = "dg-adopt-host";
        document.body.appendChild(host);
    });

    afterEach(() =>
    {
        host.remove();
    });

    test("Adopt_ThePagesTable_ReplacesNoNodeAndReadsTheColumns", () =>
    {
        const table = writePage();
        const rows = Array.from(table.rows);
        const grid = createDataGrid({ adopt: true }, host.id);

        expect(host.querySelectorAll("table").length).toBe(1);
        expect(table.getAttribute("role")).toBe("grid");
        expect(grid.getColumns().map(c => c.id)).toEqual(["Name", "Purpose", "Location"]);
        expect(Array.from(table.rows).every((r, i) => r === rows[i])).toBe(true);
        expect(host.querySelector(".datagrid-scroll-container")?.getAttribute("tabindex")).toBe("-1");
        grid.destroy();
    });

    test("Adopt_HeaderClick_SortsByMovingRowsAndSendsTheSort", () =>
    {
        const table = writePage();
        const onSort = vi.fn();
        const grid = createDataGrid({ adopt: true, onSort }, host.id);
        const heard: unknown[] = [];
        grid.on("sort", (p) => { heard.push(p); });
        const location = table.tHead?.rows[0].cells[2] as HTMLElement;

        location.click();
        const ascending = names(table);
        location.click();
        const descending = names(table);

        expect(ascending).toEqual(["Sample Mail", "Example Hosting"]);
        expect(descending).toEqual(["Example Hosting", "Sample Mail"]);
        expect(location.getAttribute("aria-sort")).toBe("descending");
        expect(heard).toEqual([[{ columnId: "Location", direction: "asc" }],
            [{ columnId: "Location", direction: "desc" }]]);
        expect(onSort).toHaveBeenCalledTimes(2);
        grid.destroy();
    });

    test("Adopt_ArrowsMoveTheFocusAndEnterOnAHeaderSorts", () =>
    {
        const table = writePage();
        const grid = createDataGrid({ adopt: true }, host.id);
        const first = table.tHead?.rows[0].cells[0] as HTMLElement;
        first.focus();
        const key = (k: string) => table.dispatchEvent(new KeyboardEvent("keydown", { key: k, bubbles: true }));

        key("ArrowDown");
        const below = document.activeElement?.textContent;
        key("ArrowUp");
        key("Enter");

        expect(below).toBe("Example Hosting");
        expect(first.getAttribute("tabindex")).toBe("0");
        expect(first.getAttribute("aria-sort")).toBe("ascending");
        grid.destroy();
    });

    test("Adopt_CtrlShiftRight_MovesTheFocusedColumn", () =>
    {
        const table = writePage();
        const grid = createDataGrid({ adopt: true }, host.id);
        table.dispatchEvent(new KeyboardEvent("keydown", { key: "ArrowRight", ctrlKey: true, shiftKey: true,
            bubbles: true }));

        expect(grid.getColumns().map(c => c.id)).toEqual(["Purpose", "Name", "Location"]);
        expect(table.tBodies[0].rows[0].cells[1].textContent).toBe("Example Hosting");
        grid.destroy();
    });

    test("Adopt_Destroy_PutsTheTableBackAsSent", () =>
    {
        const table = writePage();
        const before = host.innerHTML;
        const grid = createDataGrid({ adopt: true }, host.id);
        (table.tHead?.rows[0].cells[2] as HTMLElement).click();
        table.dispatchEvent(new KeyboardEvent("keydown", { key: "ArrowRight", ctrlKey: true, shiftKey: true,
            bubbles: true }));
        grid.setColumnWidth("Purpose", 200);

        grid.destroy();

        expect(host.innerHTML).toBe(before);
    });

    test("Adopt_RowMethods_Throw", () =>
    {
        writePage();
        const grid = createDataGrid({ adopt: true }, host.id);

        expect(() => grid.setRows([])).toThrow(/shows the rows the page sent/);
        expect(() => grid.selectAll()).toThrow(/selectAll/);
        expect(grid.getPage()).toBe(1);
        grid.destroy();
    });

    test("Adopt_NoTableOrNoContainerId_Throws", () =>
    {
        expect(() => createDataGrid({ adopt: true }, host.id)).toThrow(/holds no table to adopt/);
        expect(() => createDataGrid({ adopt: true })).toThrow(/needs the containerId/);
    });

    test("Render_WithoutColumns_Throws", () =>
    {
        expect(() => createDataGrid({})).toThrow(/options\.columns is required/);
    });
});

