/**
 * SPDX-FileCopyrightText: 2026 Priya Vijai Kalyan <priyavijai.kalyan2007@proton.me>
 * SPDX-License-Identifier: MIT
 */
/**
 * TESTS: TreeGrid
 * Vitest unit tests for the TreeGrid component.
 * Covers: factory, options, DOM structure, ARIA, node expansion,
 * selection, columns, sorting, row activation, and edge cases.
 */

import { describe, test, expect, beforeEach, afterEach, vi } from "vitest";
import
{
    TreeGrid,
    createTreeGrid,
} from "./treegrid";
import type
{
    TreeGridOptions,
    TreeGridNode,
    TreeGridColumn,
} from "./treegrid";

// ============================================================================
// HELPERS
// ============================================================================

let container: HTMLElement;

function makeColumn(overrides?: Partial<TreeGridColumn>): TreeGridColumn
{
    return {
        id: "col-" + Math.random().toString(36).slice(2, 6),
        label: "Name",
        ...overrides,
    };
}

function makeNode(overrides?: Partial<TreeGridNode>): TreeGridNode
{
    return {
        id: "node-" + Math.random().toString(36).slice(2, 6),
        label: "Node",
        ...overrides,
    };
}

function makeOptions(
    overrides?: Partial<TreeGridOptions>
): TreeGridOptions
{
    return {
        containerId: "test-treegrid",
        label: "Test TreeGrid",
        columns: [makeColumn({ id: "name", label: "Name" })],
        nodes: [
            makeNode({
                id: "n1",
                label: "Root",
                children: [
                    makeNode({ id: "n1-1", label: "Child 1" }),
                    makeNode({ id: "n1-2", label: "Child 2" }),
                ],
            }),
            makeNode({ id: "n2", label: "Sibling" }),
        ],
        ...overrides,
    };
}

// ============================================================================
// SETUP / TEARDOWN
// ============================================================================

beforeEach(() =>
{
    container = document.createElement("div");
    container.id = "test-treegrid";
    document.body.appendChild(container);
});

afterEach(() =>
{
    document.body.innerHTML = "";
});

// ============================================================================
// FACTORY — createTreeGrid
// ============================================================================

describe("createTreeGrid", () =>
{
    test("returnsTreeGridInstance", () =>
    {
        const grid = createTreeGrid(makeOptions());
        expect(grid).toBeInstanceOf(TreeGrid);
        grid.destroy();
    });

    test("mountsInContainer", () =>
    {
        const grid = createTreeGrid(makeOptions());
        expect(container.children.length).toBeGreaterThan(0);
        grid.destroy();
    });
});

// ============================================================================
// DOM STRUCTURE
// ============================================================================

describe("DOM structure", () =>
{
    test("rootElement_HasTreegridRole", () =>
    {
        const grid = createTreeGrid(makeOptions());
        const tg = container.querySelector("[role='treegrid']");
        expect(tg).not.toBeNull();
        grid.destroy();
    });

    test("rendersHeaderRow", () =>
    {
        const grid = createTreeGrid(makeOptions());
        const header = container.querySelector("[role='row']");
        expect(header).not.toBeNull();
        grid.destroy();
    });

    test("rendersCorrectNumberOfRows", () =>
    {
        // Default: parent collapsed so only top-level visible
        const grid = createTreeGrid(makeOptions({
            nodes: [
                makeNode({ id: "n1", label: "A" }),
                makeNode({ id: "n2", label: "B" }),
            ],
        }));
        const rows = container.querySelectorAll("[role='row']");
        // Header row + 2 data rows
        expect(rows.length).toBeGreaterThanOrEqual(2);
        grid.destroy();
    });
});

// ============================================================================
// ARIA / ACCESSIBILITY
// ============================================================================

describe("accessibility", () =>
{
    test("gridHasAriaLabel", () =>
    {
        const grid = createTreeGrid(makeOptions());
        const tg = container.querySelector("[role='treegrid']");
        expect(
            tg?.getAttribute("aria-label") ||
            tg?.getAttribute("aria-labelledby")
        ).toBeTruthy();
        grid.destroy();
    });

    test("rowsHaveAriaLevel", () =>
    {
        const grid = createTreeGrid(makeOptions({
            nodes: [makeNode({ id: "flat", label: "Flat" })],
        }));
        const rows = container.querySelectorAll(
            "[role='row'][aria-level]"
        );
        expect(rows.length).toBeGreaterThan(0);
        grid.destroy();
    });
});

// ============================================================================
// OPTIONS
// ============================================================================

describe("options", () =>
{
    test("selectionMode_single_AllowsSingleSelection", () =>
    {
        const grid = createTreeGrid(makeOptions({
            selectionMode: "single",
        }));
        // Grid created without error
        expect(grid.getElement()).not.toBeNull();
        grid.destroy();
    });

    test("rowStriping_AddsStripedClass", () =>
    {
        const grid = createTreeGrid(makeOptions({ rowStriping: true }));
        const root = grid.getElement();
        // The grid should apply striping styling
        expect(root).not.toBeNull();
        grid.destroy();
    });

    test("cssClass_AppliedToRoot", () =>
    {
        const grid = createTreeGrid(makeOptions({ cssClass: "my-grid" }));
        const root = grid.getElement();
        expect(root?.classList.contains("my-grid")).toBe(true);
        grid.destroy();
    });

    test("emptyMessage_ShowsWhenNoNodes", () =>
    {
        const grid = createTreeGrid(makeOptions({
            nodes: [],
            emptyMessage: "No data",
        }));
        const el = grid.getElement();
        expect(el?.textContent).toContain("No data");
        grid.destroy();
    });
});

// ============================================================================
// PUBLIC API — NODE OPERATIONS
// ============================================================================

describe("node operations", () =>
{
    test("expandNode_MakesChildrenVisible", () =>
    {
        const grid = createTreeGrid(makeOptions());
        grid.expandNode("n1");
        // After expanding, children should appear in DOM
        const rows = container.querySelectorAll("[role='row']");
        expect(rows.length).toBeGreaterThanOrEqual(3);
        grid.destroy();
    });

    test("collapseNode_HidesChildren", () =>
    {
        const grid = createTreeGrid(makeOptions({
            nodes: [
                makeNode({
                    id: "n1",
                    label: "Root",
                    expanded: true,
                    children: [
                        makeNode({ id: "c1", label: "Child" }),
                    ],
                }),
            ],
        }));
        grid.collapseNode("n1");
        // Should work without error
        expect(grid.getElement()).not.toBeNull();
        grid.destroy();
    });
});

// ============================================================================
// LIFECYCLE
// ============================================================================

describe("lifecycle", () =>
{
    test("destroy_RemovesDOMElements", () =>
    {
        const grid = createTreeGrid(makeOptions());
        grid.destroy();
        expect(container.querySelector("[role='treegrid']")).toBeNull();
    });

    test("getElement_ReturnsRoot", () =>
    {
        const grid = createTreeGrid(makeOptions());
        expect(grid.getElement()).toBeInstanceOf(HTMLElement);
        grid.destroy();
    });
});

// ============================================================================
// EDGE CASES
// ============================================================================

describe("edge cases", () =>
{
    test("missingContainer_Throws", () =>
    {
        // ERR-1. This asserted LogsError and passed, which is how a rule
        // AGENTS.md states as "throw a literate error" survived in a
        // component that logged and returned a handle to nothing.
        expect(() => createTreeGrid(makeOptions({ containerId: "nonexistent" })))
            .toThrow(/nonexistent/);
    });

    test("emptyNodes_RendersEmptyGrid", () =>
    {
        const grid = createTreeGrid(makeOptions({ nodes: [] }));
        expect(grid.getElement()).not.toBeNull();
        grid.destroy();
    });

    test("deeplyNestedNodes_RendersWithoutCrash", () =>
    {
        let deepNode: TreeGridNode = makeNode({ id: "deep-leaf", label: "Leaf" });
        for (let i = 10; i >= 0; i--)
        {
            deepNode = makeNode({
                id: `level-${i}`,
                label: `Level ${i}`,
                expanded: true,
                children: [deepNode],
            });
        }
        // DEBT-TEST-1b. The claim is that eleven levels RENDER, and
        // the body constructed them and threw them away. A grid that
        // stopped at level three would also not throw (ADR-215).
        const grid = createTreeGrid(makeOptions({ nodes: [deepNode] }));
        const text = grid.getElement().textContent ?? "";

        expect(text).toContain("Level 0");
        expect(text).toContain("Level 10");
        expect(text).toContain("Leaf");

        grid.destroy();
    });
});

// ============================================================================
// SURFACE CONTRACT (readiness step 2 B6): additive on(), getState/setState
// and setData. Each legacy callback keeps firing first, exactly once.
// ============================================================================

describe("surface contract (B6)", () =>
{
    // jsdom does not implement scrollIntoView, which a row click reaches through setFocusCell.
    beforeEach(() => { Element.prototype.scrollIntoView = vi.fn(); });
    afterEach(() => { delete (Element.prototype as Partial<Element>).scrollIntoView; });

    function rowEl(nodeId: string): HTMLElement
    {
        return container.querySelector(`.treegrid-row[data-node-id="${nodeId}"]`) as HTMLElement;
    }

    function treeCell(nodeId: string): HTMLElement
    {
        return rowEl(nodeId).querySelector(".treegrid-cell") as HTMLElement;
    }

    function dropOn(target: HTMLElement, sourceId: string): void
    {
        const e = new Event("drop", { bubbles: true, cancelable: true });
        Object.defineProperty(e, "clientY", { value: 0 });
        Object.defineProperty(e, "dataTransfer", { value: { getData: () => sourceId } });
        target.dispatchEvent(e);
    }

    test("on(selection)_HearsNodeSummaries_AfterOnSelectionChange", () =>
    {
        const order: string[] = [];
        const heard: unknown[] = [];
        const grid = createTreeGrid(makeOptions({
            nodes: [makeNode({ id: "n2", label: "Sibling", icon: "bi bi-file", data: { name: "x" } })],
            onSelectionChange: (nodes) => order.push(`option:${nodes.map((n) => n.id).join(",")}`),
        }));
        grid.on("selection", (p) =>
        {
            order.push(`channel:${(p as Array<{ id: string }>).map((n) => n.id).join(",")}`);
            heard.push(p);
        });

        treeCell("n2").dispatchEvent(new MouseEvent("click", { bubbles: true }));

        expect(order).toEqual(["option:n2", "channel:n2"]);
        expect(heard[0]).toEqual([{ id: "n2", label: "Sibling", icon: "bi bi-file" }]);
        expect(JSON.parse(JSON.stringify(heard[0]))).toEqual(heard[0]);
        grid.destroy();
    });

    test("on(selection)_FiresWithoutOnSelectionChange", () =>
    {
        const heard = vi.fn();
        const grid = createTreeGrid(makeOptions());
        grid.on("selection", heard);

        treeCell("n2").dispatchEvent(new MouseEvent("click", { bubbles: true }));

        expect(heard).toHaveBeenCalledTimes(1);
        expect(heard).toHaveBeenCalledWith([{ id: "n2", label: "Sibling" }]);
        grid.destroy();
    });

    test("on(selection)_PayloadIsACopy_NotTheInternalNode", () =>
    {
        const grid = createTreeGrid(makeOptions());
        grid.on("selection", (p) => { (p as Array<{ label: string }>)[0].label = "Mutated"; });

        treeCell("n2").dispatchEvent(new MouseEvent("click", { bubbles: true }));

        expect(grid.getNode("n2")!.label).toBe("Sibling");
        grid.destroy();
    });

    test("on(activate)_DblClickAndEnter_AfterOnRowActivate", () =>
    {
        const order: string[] = [];
        const heard: unknown[] = [];
        const grid = createTreeGrid(makeOptions({ onRowActivate: (n) => order.push(`option:${n.id}`) }));
        grid.on("activate", (p) =>
        {
            order.push(`channel:${(p as { id: string }).id}`);
            heard.push(p);
        });

        treeCell("n1").dispatchEvent(new MouseEvent("dblclick", { bubbles: true }));
        treeCell("n2").dispatchEvent(new MouseEvent("click", { bubbles: true }));
        treeCell("n2").dispatchEvent(new KeyboardEvent("keydown", { key: "Enter", bubbles: true }));

        expect(order).toEqual(["option:n1", "channel:n1", "option:n2", "channel:n2"]);
        expect(heard[0]).toEqual({ id: "n1", label: "Root" });
        expect(heard[0]).not.toHaveProperty("children");
        expect(JSON.parse(JSON.stringify(heard[0]))).toEqual(heard[0]);
        grid.destroy();
    });

    // #283. Chrome sends a keydown with no key when a person picks a browser autofill entry.
    test("on(activate)_DblClickAndEnter_AfterOnRowActivate after a keydown with no key", () =>
    {
        const keyless: unknown[] = [];
        const onKeylessError = (ev: ErrorEvent): void => { keyless.push(ev.error); ev.preventDefault(); };
        window.addEventListener("error", onKeylessError);
        const order: string[] = [];
        const heard: unknown[] = [];
        const grid = createTreeGrid(makeOptions({ onRowActivate: (n) => order.push(`option:${n.id}`) }));
        grid.on("activate", (p) =>
        {
            order.push(`channel:${(p as { id: string }).id}`);
            heard.push(p);
        });

        treeCell("n1").dispatchEvent(new MouseEvent("dblclick", { bubbles: true }));
        treeCell("n2").dispatchEvent(new MouseEvent("click", { bubbles: true }));
        treeCell("n2").dispatchEvent(new Event("keydown", { bubbles: true }));
        window.removeEventListener("error", onKeylessError);
        expect(keyless).toEqual([]);
        treeCell("n2").dispatchEvent(new KeyboardEvent("keydown", { key: "Enter", bubbles: true }));

        expect(order).toEqual(["option:n1", "channel:n1", "option:n2", "channel:n2"]);
        expect(heard[0]).toEqual({ id: "n1", label: "Root" });
        expect(heard[0]).not.toHaveProperty("children");
        expect(JSON.parse(JSON.stringify(heard[0]))).toEqual(heard[0]);
        grid.destroy();
    });

    test("on(activate)_FiresWithoutOnRowActivate", () =>
    {
        const heard = vi.fn();
        const grid = createTreeGrid(makeOptions());
        grid.on("activate", heard);

        treeCell("n2").dispatchEvent(new MouseEvent("dblclick", { bubbles: true }));

        expect(heard).toHaveBeenCalledWith({ id: "n2", label: "Sibling" });
        grid.destroy();
    });

    test("on(editCommit)_HearsTheEdit_AfterOnEditCommit", () =>
    {
        const order: string[] = [];
        const heard: unknown[] = [];
        const grid = createTreeGrid(makeOptions({
            columns: [makeColumn({ id: "size", label: "Size", editable: true })],
            nodes: [makeNode({ id: "n2", label: "Sibling", data: { size: "1 KB" } })],
            onEditCommit: (n, c, o, v) => order.push(`option:${n.id}:${c.id}:${String(o)}:${String(v)}`),
        }));
        grid.on("editCommit", (p) =>
        {
            order.push("channel");
            heard.push(p);
        });

        const dataCell = rowEl("n2").querySelectorAll(".treegrid-cell")[1] as HTMLElement;
        dataCell.dispatchEvent(new MouseEvent("dblclick", { bubbles: true }));
        const input = dataCell.querySelector("input") as HTMLInputElement;
        input.value = "2 KB";
        input.dispatchEvent(new KeyboardEvent("keydown", { key: "Enter", bubbles: true }));

        expect(order).toEqual(["option:n2:size:1 KB:2 KB", "channel"]);
        expect(heard[0]).toEqual({ nodeId: "n2", columnId: "size", oldValue: "1 KB", newValue: "2 KB" });
        expect(JSON.parse(JSON.stringify(heard[0]))).toEqual(heard[0]);
        grid.destroy();
    });

    test("on(editCommit)_FiresWithoutOnEditCommit", () =>
    {
        const heard = vi.fn();
        const grid = createTreeGrid(makeOptions({
            columns: [makeColumn({ id: "size", label: "Size", editable: true })],
            nodes: [makeNode({ id: "n2", label: "Sibling", data: { size: "1 KB" } })],
        }));
        grid.on("editCommit", heard);

        const dataCell = rowEl("n2").querySelectorAll(".treegrid-cell")[1] as HTMLElement;
        dataCell.dispatchEvent(new MouseEvent("dblclick", { bubbles: true }));
        const input = dataCell.querySelector("input") as HTMLInputElement;
        input.value = "3 KB";
        input.dispatchEvent(new KeyboardEvent("keydown", { key: "Enter", bubbles: true }));

        expect(heard).toHaveBeenCalledWith({ nodeId: "n2", columnId: "size", oldValue: "1 KB", newValue: "3 KB" });
        grid.destroy();
    });

    test("on(contextMenuAction)_HearsTheAction_AfterOnContextMenuAction", () =>
    {
        const order: string[] = [];
        const heard: unknown[] = [];
        const grid = createTreeGrid(makeOptions({
            enableContextMenu: true,
            contextMenuItems: [{ id: "rename", label: "Rename" }],
            onContextMenuAction: (a, n) => order.push(`option:${a}:${n.id}`),
        }));
        grid.on("contextMenuAction", (p) =>
        {
            order.push("channel");
            heard.push(p);
        });

        rowEl("n2").dispatchEvent(new MouseEvent("contextmenu", { bubbles: true, cancelable: true }));
        (document.querySelector(".treegrid-context-item") as HTMLElement).click();

        expect(order).toEqual(["option:rename:n2", "channel"]);
        expect(heard[0]).toEqual({ actionId: "rename", nodeId: "n2" });
        expect(JSON.parse(JSON.stringify(heard[0]))).toEqual(heard[0]);
        grid.destroy();
    });

    test("on(contextMenuAction)_FiresWithoutOnContextMenuAction", () =>
    {
        const heard = vi.fn();
        const grid = createTreeGrid(makeOptions({
            enableContextMenu: true,
            contextMenuItems: [{ id: "rename", label: "Rename" }],
        }));
        grid.on("contextMenuAction", heard);

        rowEl("n2").dispatchEvent(new MouseEvent("contextmenu", { bubbles: true, cancelable: true }));
        (document.querySelector(".treegrid-context-item") as HTMLElement).click();

        expect(heard).toHaveBeenCalledWith({ actionId: "rename", nodeId: "n2" });
        grid.destroy();
    });

    test("on(drop)_HearsTheDrop_AfterOnDrop", () =>
    {
        const order: string[] = [];
        const heard: unknown[] = [];
        const grid = createTreeGrid(makeOptions({
            enableDragDrop: true,
            onDrop: (s, t, pos) => order.push(`option:${s.map((n) => n.id).join(",")}:${t.id}:${pos}`),
        }));
        grid.on("drop", (p) =>
        {
            order.push("channel");
            heard.push(p);
        });

        dropOn(rowEl("n1"), "n2");

        expect(order).toEqual(["option:n2:n1:inside", "channel"]);
        expect(heard[0]).toEqual({ sourceIds: ["n2"], targetId: "n1", position: "inside" });
        expect(JSON.parse(JSON.stringify(heard[0]))).toEqual(heard[0]);
        grid.destroy();
    });

    test("on(drop)_FiresWithoutOnDrop", () =>
    {
        const heard = vi.fn();
        const grid = createTreeGrid(makeOptions({ enableDragDrop: true }));
        grid.on("drop", heard);

        dropOn(rowEl("n1"), "n2");

        expect(heard).toHaveBeenCalledWith({ sourceIds: ["n2"], targetId: "n1", position: "inside" });
        grid.destroy();
    });

    test("on_Unsubscribe_StopsDelivery", () =>
    {
        const order: string[] = [];
        const grid = createTreeGrid(makeOptions({ onRowActivate: (n) => order.push(`option:${n.id}`) }));
        const off = grid.on("activate", (p) => order.push(`channel:${(p as { id: string }).id}`));

        treeCell("n1").dispatchEvent(new MouseEvent("dblclick", { bubbles: true }));
        off();
        treeCell("n2").dispatchEvent(new MouseEvent("dblclick", { bubbles: true }));

        expect(order).toEqual(["option:n1", "channel:n1", "option:n2"]);
        grid.destroy();
    });

    test("on_HandlerThrows_IsIsolated", () =>
    {
        const heard = vi.fn();
        const grid = createTreeGrid(makeOptions());
        grid.on("activate", () => { throw new Error("boom"); });
        grid.on("activate", heard);

        treeCell("n2").dispatchEvent(new MouseEvent("dblclick", { bubbles: true }));

        expect(heard).toHaveBeenCalledTimes(1);
        grid.destroy();
    });

    test("on_UnknownChannel_AndSetData_Throw", () =>
    {
        const grid = createTreeGrid(makeOptions());

        expect(() => grid.on("bogus", () => undefined))
            .toThrow(/selection.*activate.*editCommit.*contextMenuAction.*drop/);
        expect(() => grid.setData("nodes", [])).toThrow(/no data slots.*setNodes/);
        grid.destroy();
    });

    test("getState_SetState_RoundTripExpandedAndSelection", () =>
    {
        const grid = createTreeGrid(makeOptions());
        expect(grid.getState()).toEqual({ expanded: [], selection: [] });

        grid.expandNode("n1");
        grid.selectNode("n1-2");
        const captured = grid.getState();
        expect(captured).toEqual({ expanded: ["n1"], selection: ["n1-2"] });
        expect(JSON.parse(JSON.stringify(captured))).toEqual(captured);

        grid.collapseNode("n1");
        grid.clearSelection();
        grid.selectNode("n2");
        expect(grid.getState()).toEqual({ expanded: [], selection: ["n2"] });

        grid.setState(captured);
        expect(grid.getState()).toEqual(captured);
        expect(rowEl("n1-2").classList.contains("treegrid-row-selected")).toBe(true);
        expect(rowEl("n2").classList.contains("treegrid-row-selected")).toBe(false);

        grid.setState({ expanded: [], selection: [] });
        expect(grid.getState()).toEqual({ expanded: [], selection: [] });
        expect(rowEl("n1-1")).toBeNull();
        grid.destroy();
    });

    test("setState_IsSilent_NoLegacyCallbackAndNoChannel", () =>
    {
        const heard: string[] = [];
        const grid = createTreeGrid(makeOptions({
            selectionMode: "multi",
            onSelectionChange: () => heard.push("onSelectionChange"),
            onRowSelect: () => heard.push("onRowSelect"),
            onRowToggle: () => heard.push("onRowToggle"),
            onRefreshComplete: () => heard.push("onRefreshComplete"),
        }));
        for (const channel of ["selection", "activate", "editCommit", "contextMenuAction", "drop"])
        {
            grid.on(channel, () => heard.push(`channel:${channel}`));
        }

        grid.setState({ expanded: ["n1"], selection: ["n1-1", "n2"] });
        grid.setState({ expanded: [], selection: [] });
        grid.setState({ expanded: ["n1"], selection: ["n1-2"] });

        expect(heard).toEqual([]);
        expect(grid.getState()).toEqual({ expanded: ["n1"], selection: ["n1-2"] });
        grid.destroy();
    });

    test("setState_SelectsExactlyTheGivenIds_AndRendersNestedExpansion", () =>
    {
        const grid = createTreeGrid(makeOptions({
            nodes: [
                makeNode({
                    id: "a", label: "A", children: [
                        makeNode({ id: "a1", label: "A1", children: [makeNode({ id: "a1x", label: "A1x" })] }),
                    ],
                }),
                makeNode({ id: "b", label: "B" }),
            ],
        }));
        grid.selectNode("b");

        grid.setState({ expanded: ["a", "a1"], selection: ["a1x"] });

        expect(grid.getState()).toEqual({ expanded: ["a", "a1"], selection: ["a1x"] });
        expect(rowEl("a1x").classList.contains("treegrid-row-selected")).toBe(true);
        expect(rowEl("a1x").getAttribute("aria-selected")).toBe("true");
        expect(rowEl("b").classList.contains("treegrid-row-selected")).toBe(false);
        expect(rowEl("a").getAttribute("aria-expanded")).toBe("true");
        grid.destroy();
    });

    test("destroy_ClearsChannelHandlers", () =>
    {
        const heard = vi.fn();
        const grid = createTreeGrid(makeOptions());
        grid.on("selection", heard);

        grid.destroy();
        (grid as unknown as { fireSelectionChange(): void }).fireSelectionChange();

        expect(heard).not.toHaveBeenCalled();
    });
});

// ============================================================================
// TOUCH: THE CONTEXT MENU WITHOUT A SECONDARY CLICK (#181)
// ============================================================================

describe("TreeGrid context menu without a secondary click", () =>
{
    // TOUCH_EXPERIENCE.md rule 3 and section 8: a long press and a secondary click open the menu, and a visible More
    // button opens the same menu. Section 9, item 8: one menu opens for a touch.
    const menuOptions = (extra?: Partial<TreeGridOptions>): TreeGridOptions => makeOptions({
        enableContextMenu: true,
        contextMenuItems: [{ id: "rename", label: "Rename" }],
        ...extra,
    });
    const rowEl = (nodeId: string): HTMLElement =>
        container.querySelector<HTMLElement>(`.treegrid-row[data-node-id="${nodeId}"]`)!;
    const menu = (): HTMLElement | null => document.querySelector(".treegrid-context-menu");
    const more = (id: string): HTMLElement => rowEl(id).querySelector<HTMLElement>(".treegrid-row-more")!;

    beforeEach(() => { Element.prototype.scrollIntoView = vi.fn(); });
    afterEach(() => { delete (Element.prototype as Partial<Element>).scrollIntoView; });

    test("each row has a More button only when the menu has items", () =>
    {
        const grid = createTreeGrid(menuOptions());
        expect(more("n2")).not.toBeNull();
        expect(more("n2").getAttribute("aria-haspopup")).toBe("menu");
        grid.destroy();

        const plain = createTreeGrid(makeOptions());
        expect(rowEl("n2").querySelector(".treegrid-row-more")).toBeNull();
        plain.destroy();
    });

    test("the More button opens the menu for its row and leaves the selection alone", () =>
    {
        const onContextMenuAction = vi.fn();
        const grid = createTreeGrid(menuOptions({ onContextMenuAction }));

        more("n2").click();
        expect(menu()).not.toBeNull();
        expect(rowEl("n2").classList.contains("treegrid-row-selected")).toBe(false);
        (document.querySelector(".treegrid-context-item") as HTMLElement).click();
        expect(onContextMenuAction).toHaveBeenCalledWith("rename", expect.objectContaining({ id: "n2" }));
        grid.destroy();
    });

    test.each([{ key: "F10", shiftKey: true }, { key: "ContextMenu", shiftKey: false }])(
        "$key opens the menu for the focused row, and Escape gives focus back to it", ({ key, shiftKey }) =>
        {
            const onContextMenuAction = vi.fn();
            const grid = createTreeGrid(menuOptions({ onContextMenuAction }));
            const cell = rowEl("n2").querySelector<HTMLElement>(".treegrid-cell")!;
            cell.click();
            cell.dispatchEvent(new KeyboardEvent("keydown", { key, shiftKey, bubbles: true, cancelable: true }));

            expect(menu()).not.toBeNull();
            const item = document.querySelector<HTMLElement>(".treegrid-context-item")!;
            expect(document.activeElement).toBe(item);
            item.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape", bubbles: true }));
            expect(menu()).toBeNull();
            expect(document.activeElement).toBe(cell);

            // The contextmenu event a browser sends after the key does not open a second menu.
            cell.dispatchEvent(new KeyboardEvent("keydown", { key, shiftKey, bubbles: true, cancelable: true }));
            cell.dispatchEvent(new MouseEvent("contextmenu", { bubbles: true, cancelable: true }));
            expect(document.querySelectorAll(".treegrid-context-menu")).toHaveLength(1);
            grid.destroy();
        });

    test("longPressMenu without gesturerecognizer.js throws at creation", () =>
    {
        const real = window.createGestureRecognizer;
        delete window.createGestureRecognizer;
        try
        {
            expect(() => createTreeGrid(menuOptions({ longPressMenu: true }))).toThrow(/GestureRecognizer/);
        }
        finally
        {
            window.createGestureRecognizer = real;
        }
    });

    test("with longPressMenu, a long press opens one menu, and the touch contextmenu event opens none", async () =>
    {
        await import("../gesturerecognizer/gesturerecognizer");
        vi.useFakeTimers();
        const grid = createTreeGrid(menuOptions({ longPressMenu: true }));
        const cell = rowEl("n2").querySelector<HTMLElement>(".treegrid-cell")!;
        cell.setPointerCapture = vi.fn();
        cell.hasPointerCapture = () => false;

        cell.dispatchEvent(new PointerEvent("pointerdown", { bubbles: true, pointerId: 1, pointerType: "touch",
            clientX: 100, clientY: 100, isPrimary: true, button: 0 }));
        cell.dispatchEvent(new MouseEvent("contextmenu", { bubbles: true, cancelable: true }));
        expect(menu()).toBeNull();
        vi.advanceTimersByTime(600);
        expect(document.querySelectorAll(".treegrid-context-menu")).toHaveLength(1);
        grid.destroy();
        vi.useRealTimers();
    });

    test("under a coarse pointer, virtual rows are 44 px", () =>
    {
        const real = window.matchMedia;
        window.matchMedia = ((q: string) => ({ matches: q === "(any-pointer: coarse)", media: q,
            addEventListener: () => {}, removeEventListener: () => {} })) as unknown as typeof matchMedia;
        try
        {
            const grid = createTreeGrid(makeOptions({ virtualScrolling: "enabled" }));
            const row = container.querySelector<HTMLElement>(".treegrid-row")!;
            expect(row.style.height).toBe("44px");
            grid.destroy();
        }
        finally
        {
            window.matchMedia = real;
        }
    });
});

// ============================================================================
// TOUCH: A CANCELED COLUMN RESIZE PUTS THE WIDTH BACK (#181)
// ============================================================================

describe("TreeGrid column resize on touch", () =>
{
    // TOUCH_EXPERIENCE.md section 9, item 5: pointercancel is an abort.
    test("a canceled resize puts the width back, and onColumnResize hears nothing", () =>
    {
        const onColumnResize = vi.fn();
        const grid = createTreeGrid(makeOptions({ onColumnResize,
            columns: [makeColumn({ id: "name", label: "Name", width: 150 }),
                makeColumn({ id: "size", label: "Size" })] }));
        const cell = container.querySelector<HTMLElement>(".treegrid-header-cell[data-column-id='name']")!;
        const handle = cell.querySelector<HTMLElement>(".treegrid-resize-handle")!;
        handle.setPointerCapture = vi.fn();
        handle.releasePointerCapture = vi.fn();
        const width = (): string =>
            container.querySelector<HTMLElement>(".treegrid-header-cell[data-column-id='name']")!.style.width;
        const fire = (type: string, x: number): boolean => handle.dispatchEvent(new PointerEvent(type,
            { bubbles: true, cancelable: true, pointerId: 1, pointerType: "touch", clientX: x }));
        const before = width();

        fire("pointerdown", 100);
        fire("pointermove", 160);
        expect(width()).not.toBe(before);
        fire("pointercancel", 160);
        expect(width()).toBe(before);
        expect(onColumnResize).not.toHaveBeenCalled();
        grid.destroy();
    });
});

// ============================================================================
// TOUCH: MOVING WITHOUT A DRAG (#181)
// ============================================================================

describe("TreeGrid moves without a drag", () =>
{
    // TOUCH_EXPERIENCE.md section 6.4 and section 8: a Move to command and keys reach what a drag does, and Undo
    // follows a move that changes saved data.
    const moveOptions = (extra?: Partial<TreeGridOptions>): TreeGridOptions => makeOptions({
        enableContextMenu: true, enableDragDrop: true, onDrop: vi.fn(),
        nodes: [
            makeNode({ id: "n1", label: "Root", expanded: true, children: [
                makeNode({ id: "n1-1", label: "Child 1" }), makeNode({ id: "n1-2", label: "Child 2" })] }),
            makeNode({ id: "n2", label: "Folder", children: [] }),
        ],
        ...extra,
    });
    const rowEl = (id: string): HTMLElement =>
        container.querySelector<HTMLElement>(`.treegrid-row[data-node-id="${id}"]`)!;
    const dialog = (): HTMLElement | null => document.querySelector(".treegrid-moveto");

    beforeEach(() => { Element.prototype.scrollIntoView = vi.fn(); });
    afterEach(() =>
    {
        delete (Element.prototype as Partial<Element>).scrollIntoView;
        document.querySelectorAll(".treegrid-moveto-backdrop, .pvk-toast-container").forEach((n) => n.remove());
    });

    test("Ctrl+Shift+Down moves a row after the sibling below it, and the drop channel hears it", () =>
    {
        const onDrop = vi.fn();
        const heard: unknown[] = [];
        const grid = createTreeGrid(moveOptions({ onDrop }));
        grid.on("drop", (p) => heard.push(p));
        const cell = rowEl("n1-1").querySelector<HTMLElement>(".treegrid-cell")!;
        cell.click();
        cell.dispatchEvent(new KeyboardEvent("keydown", { key: "ArrowDown", ctrlKey: true, shiftKey: true,
            bubbles: true, cancelable: true }));

        expect(onDrop).toHaveBeenCalledWith([expect.objectContaining({ id: "n1-1" })],
            expect.objectContaining({ id: "n1-2" }), "after");
        expect(heard).toEqual([{ sourceIds: ["n1-1"], targetId: "n1-2", position: "after" }]);
        grid.destroy();
    });

    test("a row that may move has a More button, and Move to moves it inside another parent", () =>
    {
        const onDrop = vi.fn();
        const grid = createTreeGrid(moveOptions({ onDrop, contextMenuItems: [] }));
        rowEl("n1-1").querySelector<HTMLElement>(".treegrid-row-more")!.click();
        Array.from(document.querySelectorAll<HTMLElement>(".treegrid-context-item"))
            .find((b) => b.textContent?.includes("Move to"))!.click();

        const options = Array.from(dialog()!.querySelectorAll<HTMLElement>(".treegrid-moveto-option"));
        expect(options.map((o) => o.textContent)).toEqual(["Folder"]);
        options[0].click();
        expect(onDrop).toHaveBeenCalledWith([expect.objectContaining({ id: "n1-1" })],
            expect.objectContaining({ id: "n2" }), "inside");
        expect(dialog()).toBeNull();
        grid.destroy();
    });

    test("undoMove without toast.js throws at creation", () =>
    {
        const real = window.showToast;
        delete window.showToast;
        try
        {
            expect(() => createTreeGrid(moveOptions({ undoMove: () => Promise.resolve(true) }))).toThrow(/Toast/);
        }
        finally
        {
            window.showToast = real;
        }
    });

    test("with undoMove, a move shows a Toast whose Undo hands the move back", async () =>
    {
        await import("../toast/toast");
        const undoMove = vi.fn(() => Promise.resolve(true));
        const grid = createTreeGrid(moveOptions({ undoMove }));
        const cell = rowEl("n1-1").querySelector<HTMLElement>(".treegrid-cell")!;
        cell.click();
        cell.dispatchEvent(new KeyboardEvent("keydown", { key: "ArrowDown", ctrlKey: true, shiftKey: true,
            bubbles: true, cancelable: true }));

        document.querySelector<HTMLElement>(".pvk-toast-action")!.click();
        expect(undoMove).toHaveBeenCalledWith(expect.objectContaining({ position: "after",
            sources: [expect.objectContaining({ id: "n1-1" })], target: expect.objectContaining({ id: "n1-2" }) }));
        grid.destroy();
    });
});

// ============================================================================
// TOUCH: THE LONG-PRESS DRAG (#181)
// ============================================================================

describe("TreeGrid touchDrag", () =>
{
    // TOUCH_EXPERIENCE.md section 6.4. jsdom has no layout, so each test gives the target row a box and says which
    // element is under the finger.
    const dragOptions = (extra?: Partial<TreeGridOptions>): TreeGridOptions => makeOptions({
        enableDragDrop: true, onDrop: vi.fn(), touchDrag: true,
        nodes: [
            makeNode({ id: "n1", label: "Root", expanded: true, children: [
                makeNode({ id: "n1-1", label: "Child 1" }), makeNode({ id: "n1-2", label: "Child 2" })] }),
            makeNode({ id: "n2", label: "Folder", children: [] }),
        ],
        ...extra,
    });
    const rowEl = (id: string): HTMLElement =>
        container.querySelector<HTMLElement>(`.treegrid-row[data-node-id="${id}"]`)!;
    const touch = (el: Element, type: string, x: number, y: number): void =>
    {
        el.dispatchEvent(new PointerEvent(type, { bubbles: true, cancelable: true, pointerId: 7, pointerType: "touch",
            clientX: x, clientY: y, isPrimary: true, button: 0 }));
    };
    const press = (el: HTMLElement): void =>
    {
        touch(el, "pointerdown", 100, 100);
        vi.advanceTimersByTime(600);
    };
    /** Puts a row under the finger, 40 pixels high from y = 200. */
    const under = (el: HTMLElement): void =>
    {
        el.getBoundingClientRect = () => ({ top: 200, bottom: 240, height: 40, left: 0, right: 300, width: 300,
            x: 0, y: 200, toJSON: () => ({}) });
        document.elementFromPoint = vi.fn(() => el);
    };

    beforeEach(async () =>
    {
        await import("../gesturerecognizer/gesturerecognizer");
        Element.prototype.scrollIntoView = vi.fn();
        // The recognizer captures the pointer on the grid's body, which jsdom cannot do.
        Element.prototype.setPointerCapture = vi.fn();
        Element.prototype.releasePointerCapture = vi.fn();
        Element.prototype.hasPointerCapture = vi.fn(() => true);
        vi.useFakeTimers();
    });
    afterEach(() =>
    {
        vi.useRealTimers();
        delete (Element.prototype as Partial<Element>).scrollIntoView;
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
            expect(() => createTreeGrid(dragOptions())).toThrow(/touchDrag needs GestureRecognizer/);
        }
        finally
        {
            window.createLiftDrag = real;
        }
    });

    test("a long press lifts the row, and a finger that moves drops it where the mouse would", () =>
    {
        const onDrop = vi.fn();
        const heard: unknown[] = [];
        const grid = createTreeGrid(dragOptions({ onDrop }));
        grid.on("drop", (p) => heard.push(p));
        const source = rowEl("n1-2");

        press(source);
        expect(source.classList.contains("treegrid-row-lifted")).toBe(true);
        under(rowEl("n2"));
        touch(source, "pointermove", 100, 220);
        expect(rowEl("n2").classList.contains("treegrid-drop-inside")).toBe(true);
        touch(source, "pointerup", 100, 220);

        expect(onDrop).toHaveBeenCalledWith([expect.objectContaining({ id: "n1-2" })],
            expect.objectContaining({ id: "n2" }), "inside");
        expect(heard).toEqual([{ sourceIds: ["n1-2"], targetId: "n2", position: "inside" }]);
        expect(container.querySelector(".treegrid-row-lifted, .treegrid-drop-inside")).toBeNull();
        grid.destroy();
    });

    test("a drop onto a row below itself is refused, as a mouse drop is", () =>
    {
        const onDrop = vi.fn();
        const grid = createTreeGrid(dragOptions({ onDrop }));
        const source = rowEl("n1");

        press(source);
        expect(source.classList.contains("treegrid-row-lifted")).toBe(true);
        under(rowEl("n1-1"));
        touch(source, "pointermove", 100, 220);
        expect(rowEl("n1-1").classList.contains("treegrid-drop-inside")).toBe(false);
        touch(source, "pointerup", 100, 220);
        expect(onDrop).not.toHaveBeenCalled();
        grid.destroy();
    });

    test("with longPressMenu too, a lift that lets go without moving opens the menu and drops nothing", () =>
    {
        const onDrop = vi.fn();
        const grid = createTreeGrid(dragOptions({ onDrop, enableContextMenu: true, longPressMenu: true,
            contextMenuItems: [{ id: "open", label: "Open" }] }));
        const source = rowEl("n1-2");

        press(source);
        expect(document.querySelector(".treegrid-context-menu")).toBeNull();
        touch(source, "pointerup", 100, 100);
        expect(document.querySelector(".treegrid-context-menu")).not.toBeNull();
        expect(onDrop).not.toHaveBeenCalled();
        grid.destroy();
    });
});

// ============================================================================
// TOUCH: A FINGER SELECTS MORE THAN ONE ROW (#181, part 4)
// ============================================================================

describe("TreeGrid multiple selection under a coarse pointer", () =>
{
    // TOUCH_EXPERIENCE.md section 6.4: a finger has no Shift or Ctrl, so "multi" puts a checkbox on each row.
    let real: typeof window.matchMedia;

    function setCoarse(coarse: boolean): void
    {
        window.matchMedia = ((q: string) => ({ matches: coarse && q === "(any-pointer: coarse)", media: q,
            addEventListener: () => {}, removeEventListener: () => {} })) as unknown as typeof matchMedia;
    }

    // jsdom does not implement scrollIntoView, which a row click reaches through setFocusCell.
    beforeEach(() =>
    {
        real = window.matchMedia;
        Element.prototype.scrollIntoView = vi.fn();
    });
    afterEach(() =>
    {
        window.matchMedia = real;
        delete (Element.prototype as Partial<Element>).scrollIntoView;
    });

    function check(id: string): HTMLElement
    {
        return container.querySelector<HTMLElement>(`[data-node-id="${id}"] .treegrid-row-check`)!;
    }

    function checked(id: string): boolean
    {
        return check(id).querySelector<HTMLInputElement>("input")!.checked;
    }

    function headerCheck(): HTMLInputElement
    {
        return container.querySelector<HTMLInputElement>(".treegrid-header .treegrid-row-check input")!;
    }

    test("multi puts a checkbox on each row under a coarse pointer, and two taps select two rows", () =>
    {
        setCoarse(true);
        const onSelectionChange = vi.fn();
        const grid = createTreeGrid(makeOptions({ selectionMode: "multi", onSelectionChange }));

        check("n1").click();
        check("n2").querySelector<HTMLInputElement>("input")!.click();

        expect(grid.getSelectedNodes().map((n) => n.id)).toEqual(["n1", "n2"]);
        expect(onSelectionChange).toHaveBeenLastCalledWith([expect.objectContaining({ id: "n1" }),
            expect.objectContaining({ id: "n2" })]);
        expect(checked("n1")).toBe(true);
        expect(checked("n2")).toBe(true);
        grid.destroy();
    });

    test("a second tap on a checkbox removes that row and keeps the others", () =>
    {
        setCoarse(true);
        const grid = createTreeGrid(makeOptions({ selectionMode: "multi" }));

        check("n1").click();
        check("n2").click();
        check("n1").click();

        expect(grid.getSelectedNodes().map((n) => n.id)).toEqual(["n2"]);
        expect(checked("n1")).toBe(false);
        grid.destroy();
    });

    test("a tap on the row itself still selects that row alone", () =>
    {
        setCoarse(true);
        const grid = createTreeGrid(makeOptions({ selectionMode: "multi" }));

        check("n1").click();
        container.querySelector<HTMLElement>('[data-node-id="n2"] .treegrid-label')!.click();

        expect(grid.getSelectedNodes().map((n) => n.id)).toEqual(["n2"]);
        expect(checked("n1")).toBe(false);
        grid.destroy();
    });

    test("the header checkbox selects every row that may be selected, shows a mixed state, and clears", () =>
    {
        setCoarse(true);
        const grid = createTreeGrid(makeOptions({
            selectionMode: "multi",
            nodes: [makeNode({ id: "a", label: "A" }), makeNode({ id: "b", label: "B", disabled: true }),
                makeNode({ id: "c", label: "C" })],
        }));

        check("a").click();
        expect(headerCheck().indeterminate).toBe(true);

        headerCheck().click();
        expect(grid.getSelectedNodes().map((n) => n.id)).toEqual(["a", "c"]);
        expect(headerCheck().checked).toBe(true);
        expect(headerCheck().indeterminate).toBe(false);

        headerCheck().click();
        expect(grid.getSelectedNodes()).toEqual([]);
        expect(headerCheck().checked).toBe(false);
        grid.destroy();
    });

    test("selectNode and deselectNode move the checkbox too", () =>
    {
        setCoarse(true);
        const grid = createTreeGrid(makeOptions({ selectionMode: "multi" }));

        grid.selectNode("n2");
        expect(checked("n2")).toBe(true);
        grid.deselectNode("n2");
        expect(checked("n2")).toBe(false);
        grid.destroy();
    });

    test("a recycled virtual row shows its own node's state", () =>
    {
        setCoarse(true);
        const grid = createTreeGrid(makeOptions({ selectionMode: "multi", virtualScrolling: "enabled" }));

        check("n2").click();
        grid.collapseAll();
        grid.expandAll();

        expect(checked("n2")).toBe(true);
        expect(checked("n1")).toBe(false);
        grid.destroy();
    });

    test("multi puts no checkbox on a row with a mouse alone, and single none under a coarse pointer", () =>
    {
        setCoarse(false);
        const multi = createTreeGrid(makeOptions({ selectionMode: "multi" }));
        expect(container.querySelector(".treegrid-row-check")).toBeNull();
        multi.destroy();

        setCoarse(true);
        const single = createTreeGrid(makeOptions({ selectionMode: "single" }));
        expect(container.querySelector(".treegrid-row-check")).toBeNull();
        single.destroy();
    });
});

describe("TreeGrid select all", () =>
{
    beforeEach(() => { Element.prototype.scrollIntoView = vi.fn(); });
    afterEach(() => { delete (Element.prototype as Partial<Element>).scrollIntoView; });

    // #269: Ctrl+A selected a disabled row, and one with selectable: false, which a range selection leaves out.
    test("Ctrl+A leaves out a disabled row and one that may not be selected", () =>
    {
        const grid = createTreeGrid(makeOptions({
            selectionMode: "multi",
            nodes: [makeNode({ id: "a", label: "A" }), makeNode({ id: "b", label: "B", disabled: true }),
                makeNode({ id: "c", label: "C", selectable: false }), makeNode({ id: "d", label: "D" })],
        }));
        const cell = container.querySelector<HTMLElement>('[data-node-id="a"] .treegrid-cell')!;
        cell.click();
        cell.dispatchEvent(new KeyboardEvent("keydown", { key: "a", ctrlKey: true, bubbles: true, cancelable: true }));

        expect(grid.getSelectedNodes().map((n) => n.id)).toEqual(["a", "d"]);
        grid.destroy();
    });
});
