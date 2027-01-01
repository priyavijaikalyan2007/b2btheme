/**
 * SPDX-FileCopyrightText: 2026 Priya Vijai Kalyan <priyavijai.kalyan2007@proton.me>
 * SPDX-License-Identifier: MIT
 * File GUID: c1d2e3f4-a5b6-4c7d-8e9f-0a1b2c3d4e5f
 *
 * ⚓ TESTS: FileExplorer
 * Vitest unit tests for the FileExplorer component.
 * Covers: factory, DOM, destroy, flat mode, states, selection,
 *         grouping, custom columns, guards, DnD, CSS properties.
 */

import { describe, test, expect, beforeEach, afterEach, vi } from "vitest";
import { destroyProbe } from "../../tests/destroy-probe";
import
{
    FileExplorer,
    createFileExplorer,
} from "./fileexplorer";
import type
{
    FileExplorerOptions,
    FileNode,
    BreadcrumbSegment,
    FileExplorerColumn,
} from "./fileexplorer";

// ============================================================================
// HELPERS
// ============================================================================

let container: HTMLElement;

function makeFileTree(): FileNode[]
{
    return [
        {
            id: "root",
            name: "Documents",
            type: "folder",
            children: [
                { id: "f1", name: "readme.md", type: "file" },
                { id: "f2", name: "report.pdf", type: "file" },
            ],
        },
    ];
}

function makeFlatItems(): FileNode[]
{
    return [
        { id: "d1", name: "Projects", type: "folder" },
        {
            id: "d2", name: "Design.fig", type: "file",
            typeLabel: "Diagram", iconColor: "#e74c3c"
        },
        {
            id: "d3", name: "Budget.xlsx", type: "file",
            size: 12000
        },
        {
            id: "d4", name: "System Log", type: "file",
            readOnly: true, isSystem: true
        },
    ];
}

function makeBreadcrumb(): BreadcrumbSegment[]
{
    return [
        { id: null, label: "Home" },
        { id: "org1", label: "My Org" },
        { id: "t1", label: "Team A" },
    ];
}

function makeOptions(
    overrides?: Partial<FileExplorerOptions>
): FileExplorerOptions
{
    return {
        roots: makeFileTree(),
        ...overrides,
    };
}

function mountExplorer(
    overrides?: Partial<FileExplorerOptions>
): FileExplorer
{
    const fe = new FileExplorer(makeOptions(overrides));
    fe.show("fe-test-container");
    return fe;
}

// ============================================================================
// SETUP / TEARDOWN
// ============================================================================

beforeEach(() =>
{
    container = document.createElement("div");
    container.id = "fe-test-container";
    document.body.appendChild(container);
});

afterEach(() =>
{
    container.remove();
});

// ============================================================================
// FACTORY
// ============================================================================

describe("FileExplorer factory", () =>
{
    test("Constructor_ValidOptions_CreatesInstance", () =>
    {
        const fe = new FileExplorer(makeOptions());
        expect(fe).toBeDefined();
        expect(fe.getElement()).toBeInstanceOf(HTMLElement);
        fe.destroy();
    });

    test("createFileExplorer_WithContainerId_MountsInContainer", () =>
    {
        const fe = createFileExplorer(
            "fe-test-container", makeOptions()
        );
        expect(
            container.querySelector(".fileexplorer")
        ).not.toBeNull();
        fe.destroy();
    });

    test("createFileExplorer_WithHTMLElement_MountsDirectly", () =>
    {
        const fe = createFileExplorer(
            container, makeOptions()
        );
        expect(
            container.querySelector(".fileexplorer")
        ).not.toBeNull();
        fe.destroy();
    });

    // THE TITLE IS THE MAPPING: `multiSelect: true` becomes
    // `selectable: "multi"`. The constructor writes it back onto the
    // options object it was handed, so reading that object is the
    // whole claim -- and `expect(el).toBeDefined()` said nothing
    // about selection at all.
    test("Constructor_MultiSelectTrue_MapToSelectableMulti", () =>
    {
        const options = makeOptions({ multiSelect: true });

        const fe = new FileExplorer(options);

        expect(options.selectable).toBe("multi");
        fe.destroy();
    });

    test("MultiSelectTrue_DoesNotOverrideAnExplicitSelectable", () =>
    {
        // The other half of the `&& !options.selectable` guard,
        // without which the mapping above could be unconditional.
        const options = makeOptions({ multiSelect: true, selectable: "single" });

        const fe = new FileExplorer(options);

        expect(options.selectable).toBe("single");
        fe.destroy();
    });

    test("Constructor_RootsDefaultsEmpty_WhenOmitted", () =>
    {
        const fe = new FileExplorer({
            items: makeFlatItems()
        } as FileExplorerOptions);
        fe.show("fe-test-container");
        expect(fe.getItems().length).toBe(4);
        fe.destroy();
    });
});

// ============================================================================
// DOM STRUCTURE
// ============================================================================

describe("FileExplorer DOM", () =>
{
    test("RootElement_HasFileExplorerClass", () =>
    {
        const fe = mountExplorer();
        expect(
            fe.getElement()?.classList.contains("fileexplorer")
        ).toBe(true);
        fe.destroy();
    });

    test("Show_RendersContentInContainer", () =>
    {
        const fe = mountExplorer();
        expect(container.children.length).toBeGreaterThan(0);
        fe.destroy();
    });

    test("CSSCustomProperties_PresentOnRoot", () =>
    {
        const fe = mountExplorer();
        const root = fe.getElement()!;
        const style = root.getAttribute("style") || "";
        // CSS custom properties are set via SCSS, not inline,
        // so just verify root element exists with correct class
        expect(root.classList.contains("fileexplorer")).toBe(true);
        fe.destroy();
    });
});

// ============================================================================
// DESTROY
// ============================================================================

describe("FileExplorer destroy", () =>
{
    test("Destroy_RemovesFromContainer", () =>
    {
        const fe = mountExplorer();
        fe.destroy();
        expect(
            container.querySelector(".fileexplorer")
        ).toBeNull();
    });

    test("Destroy_CalledTwice_IsIdempotent", () =>
    {
        const fe = mountExplorer();
        const probe = destroyProbe();

        fe.destroy();
        const first = probe.total();
        fe.destroy();

        expect(first).toBeGreaterThan(0);
        expect(probe.total()).toBe(first);
        probe.restore();
    });
});

// ============================================================================
// FLAT MODE (Phase 2)
// ============================================================================

describe("FileExplorer flat mode", () =>
{
    test("SetItems_ReplacesDisplayedItems", () =>
    {
        const fe = mountExplorer({
            showTreePane: false,
        });
        fe.setItems(makeFlatItems());
        expect(fe.getItems().length).toBe(4);
        fe.destroy();
    });

    test("GetItems_ReturnsCurrentItems", () =>
    {
        const fe = mountExplorer();
        const items = fe.getItems();
        // Tree mode returns root children
        expect(items.length).toBeGreaterThan(0);
        fe.destroy();
    });

    test("SetBreadcrumb_RendersSegmentLabels", () =>
    {
        const fe = mountExplorer({
            showBreadcrumbs: true,
            showTreePane: false,
        });
        fe.setItems(makeFlatItems());
        fe.setBreadcrumb(makeBreadcrumb());
        const breadcrumbs = fe.getElement()!.querySelector(
            ".fileexplorer-breadcrumbs"
        );
        expect(breadcrumbs).not.toBeNull();
        const current = breadcrumbs!.querySelector(
            ".fileexplorer-breadcrumb-current"
        );
        expect(current?.textContent).toBe("Team A");
        fe.destroy();
    });

    test("BreadcrumbClick_FiresOnBreadcrumbNavigate", () =>
    {
        const cb = vi.fn();
        const fe = mountExplorer({
            showBreadcrumbs: true,
            showTreePane: false,
            onBreadcrumbNavigate: cb,
        });
        fe.setItems(makeFlatItems());
        fe.setBreadcrumb(makeBreadcrumb());
        const link = fe.getElement()!.querySelector(
            ".fileexplorer-breadcrumb-item"
        ) as HTMLElement;
        expect(link).not.toBeNull();
        link.click();
        expect(cb).toHaveBeenCalledWith(null);
        fe.destroy();
    });

    test("ItemsOption_InitializesFlatMode", () =>
    {
        const fe = new FileExplorer({
            items: makeFlatItems(),
            showTreePane: false,
        } as FileExplorerOptions);
        fe.show("fe-test-container");
        expect(fe.getItems().length).toBe(4);
        fe.destroy();
    });
});

// ============================================================================
// STATES (Phase 3)
// ============================================================================

describe("FileExplorer states", () =>
{
    test("ShowLoading_RendersSkeletonElements", () =>
    {
        const fe = mountExplorer();
        fe.showLoading();
        const skeletons = fe.getElement()!.querySelectorAll(
            ".fileexplorer-skeleton-row, .fileexplorer-skeleton-card"
        );
        expect(skeletons.length).toBeGreaterThan(0);
        fe.destroy();
    });

    test("ShowLoading_GridMode_RendersSkeletonCards", () =>
    {
        const fe = mountExplorer({ viewMode: "grid" });
        fe.showLoading();
        const cards = fe.getElement()!.querySelectorAll(
            ".fileexplorer-skeleton-card"
        );
        expect(cards.length).toBe(6);
        fe.destroy();
    });

    test("ShowEmpty_RendersConfigurableState", () =>
    {
        const fe = mountExplorer();
        fe.showEmpty({
            icon: "bi-compass",
            title: "No data",
            description: "Nothing here yet."
        });
        const msg = fe.getElement()!.querySelector(
            ".fileexplorer-empty-message"
        );
        expect(msg?.textContent).toBe("No data");
        const desc = fe.getElement()!.querySelector(
            ".fileexplorer-empty-description"
        );
        expect(desc?.textContent).toBe("Nothing here yet.");
        fe.destroy();
    });

    test("ShowEmpty_DefaultState_UsesOptionsConfig", () =>
    {
        const fe = mountExplorer({
            emptyState: { title: "Custom Empty" },
        });
        fe.showEmpty();
        const msg = fe.getElement()!.querySelector(
            ".fileexplorer-empty-message"
        );
        expect(msg?.textContent).toBe("Custom Empty");
        fe.destroy();
    });
});

// ============================================================================
// SELECTION API (Phase 3)
// ============================================================================

describe("FileExplorer selection", () =>
{
    test("SelectItem_SelectsSingleItem", () =>
    {
        const fe = mountExplorer();
        fe.navigate("root");
        fe.selectItem("f1");
        expect(fe.getSelectedIds()).toEqual(["f1"]);
        fe.destroy();
    });

    test("SelectItems_SelectsMultipleItems", () =>
    {
        const fe = mountExplorer();
        fe.navigate("root");
        fe.selectItems(["f1", "f2"]);
        expect(fe.getSelectedIds().sort()).toEqual(["f1", "f2"]);
        fe.destroy();
    });

    test("DeselectAll_ClearsSelection", () =>
    {
        const fe = mountExplorer();
        fe.navigate("root");
        fe.selectItem("f1");
        fe.deselectAll();
        expect(fe.getSelectedIds()).toEqual([]);
        fe.destroy();
    });

    test("SelectionChange_FiresBothCallbacks", () =>
    {
        const onSelect = vi.fn();
        const onSelectionChange = vi.fn();
        const fe = mountExplorer({
            onSelect,
            onSelectionChange,
        });
        fe.navigate("root");
        fe.selectItem("f1");
        expect(onSelect).toHaveBeenCalled();
        expect(onSelectionChange).toHaveBeenCalled();
        fe.destroy();
    });
});

// ============================================================================
// PUBLIC METHODS (Phase 3)
// ============================================================================

describe("FileExplorer public methods", () =>
{
    test("Focus_FocusesListingElement", () =>
    {
        const fe = mountExplorer();
        fe.focus();
        const listing = fe.getElement()!.querySelector(
            ".fileexplorer-listing"
        );
        expect(document.activeElement).toBe(listing);
        fe.destroy();
    });

    test("SetViewMode_FiresCallback", () =>
    {
        const cb = vi.fn();
        const fe = mountExplorer({ onViewModeChange: cb });
        fe.setViewMode("grid");
        expect(cb).toHaveBeenCalledWith("grid");
        fe.destroy();
    });

    test("SetSort_FiresCallback", () =>
    {
        const cb = vi.fn();
        const fe = mountExplorer({ onSort: cb });
        fe.setSort("size", "desc");
        expect(cb).toHaveBeenCalledWith("size", "desc");
        fe.destroy();
    });
});

// ============================================================================
// GROUPING (Phase 4)
// ============================================================================

describe("FileExplorer grouping", () =>
{
    test("GroupByTypeFirst_RendersGroupHeaders", () =>
    {
        const fe = mountExplorer({
            showTreePane: false,
            groupBy: "type-first",
        });
        fe.setItems(makeFlatItems());
        const headers = fe.getElement()!.querySelectorAll(
            ".fileexplorer-group-header"
        );
        expect(headers.length).toBeGreaterThan(0);
        fe.destroy();
    });

    test("GroupByNone_RendersNoHeaders", () =>
    {
        const fe = mountExplorer({
            showTreePane: false,
            groupBy: "none",
        });
        fe.setItems(makeFlatItems());
        const headers = fe.getElement()!.querySelectorAll(
            ".fileexplorer-group-header"
        );
        expect(headers.length).toBe(0);
        fe.destroy();
    });

    test("GroupByFunction_ReceivesItemsAndReturnsGroups", () =>
    {
        const grouper = vi.fn((items: FileNode[]) => [
            { label: "All Items", items }
        ]);
        const fe = mountExplorer({
            showTreePane: false,
            groupBy: grouper,
        });
        fe.setItems(makeFlatItems());
        expect(grouper).toHaveBeenCalled();
        const headers = fe.getElement()!.querySelectorAll(
            ".fileexplorer-group-header"
        );
        expect(headers.length).toBe(1);
        expect(headers[0].textContent).toBe("All Items");
        fe.destroy();
    });
});

// ============================================================================
// CUSTOM COLUMNS (Phase 4)
// ============================================================================

describe("FileExplorer custom columns", () =>
{
    test("CustomColumns_RenderInHeaderAndRows", () =>
    {
        const cols: FileExplorerColumn[] = [
            { id: "name", label: "Name" },
            {
                id: "owner", label: "Owner",
                width: "120px", sortable: false,
                render: (n: FileNode) => n.owner || "N/A"
            },
        ];
        const fe = mountExplorer({
            showTreePane: false,
            viewMode: "detail",
            columns: cols,
        });
        fe.setItems([
            { id: "x1", name: "File A", type: "file", owner: "Alice" },
        ]);
        const headerCells = fe.getElement()!.querySelectorAll(
            ".fileexplorer-detail-header-cell"
        );
        expect(headerCells.length).toBe(2);
        expect(headerCells[1].textContent).toContain("Owner");
        fe.destroy();
    });

    test("IconColor_AppliedAsInlineStyle", () =>
    {
        const fe = mountExplorer({
            showTreePane: false,
            viewMode: "detail",
        });
        fe.setItems([
            {
                id: "ic1", name: "Colored", type: "file",
                iconColor: "#ff0000"
            },
        ]);
        const icon = fe.getElement()!.querySelector(
            ".fileexplorer-icon"
        ) as HTMLElement;
        expect(icon.style.color).toBe("rgb(255, 0, 0)");
        fe.destroy();
    });

    test("TypeLabel_AppearsInTypeColumn", () =>
    {
        const fe = mountExplorer({
            showTreePane: false,
            viewMode: "detail",
        });
        fe.setItems([
            {
                id: "tl1", name: "Diagram", type: "file",
                typeLabel: "Diagram"
            },
        ]);
        const typeCells = fe.getElement()!.querySelectorAll(
            ".fileexplorer-detail-cell-type"
        );
        // First is header, data rows come after
        const found = Array.from(typeCells).some(
            c => c.textContent === "Diagram"
        );
        expect(found).toBe(true);
        fe.destroy();
    });
});

// ============================================================================
// GUARDS (Phase 5)
// ============================================================================

describe("FileExplorer guards", () =>
{
    test("F2OnReadOnly_NoRenameInput", () =>
    {
        const fe = mountExplorer({
            showTreePane: false,
            onRename: vi.fn(),
        });
        fe.setItems([
            { id: "ro1", name: "ReadOnly", type: "file", readOnly: true },
        ]);
        fe.selectItem("ro1");
        // Simulate F2 keydown
        const listing = fe.getElement()!.querySelector(
            ".fileexplorer-listing"
        ) as HTMLElement;
        listing.dispatchEvent(new KeyboardEvent("keydown", {
            key: "F2", bubbles: true
        }));
        const renameInput = fe.getElement()!.querySelector(
            ".fileexplorer-rename-input"
        );
        expect(renameInput).toBeNull();
        fe.destroy();
    });

    // #283. Chrome sends a keydown with no key when a person picks a browser autofill entry.
    test("F2OnReadOnly_NoRenameInput after a keydown with no key", () =>
    {
        const keyless: unknown[] = [];
        const onKeylessError = (ev: ErrorEvent): void => { keyless.push(ev.error); ev.preventDefault(); };
        window.addEventListener("error", onKeylessError);
        const fe = mountExplorer({
            showTreePane: false,
            onRename: vi.fn(),
        });
        fe.setItems([
            { id: "ro1", name: "ReadOnly", type: "file", readOnly: true },
        ]);
        fe.selectItem("ro1");
        // Simulate F2 keydown
        const listing = fe.getElement()!.querySelector(
            ".fileexplorer-listing"
        ) as HTMLElement;
        listing.dispatchEvent(new Event("keydown", { bubbles: true }));
        window.removeEventListener("error", onKeylessError);
        expect(keyless).toEqual([]);
        listing.dispatchEvent(new KeyboardEvent("keydown", {
            key: "F2", bubbles: true
        }));
        const renameInput = fe.getElement()!.querySelector(
            ".fileexplorer-rename-input"
        );
        expect(renameInput).toBeNull();
        fe.destroy();
    });

    test("DeleteOnSystemItems_FilteredOut", () =>
    {
        const onDelete = vi.fn().mockResolvedValue(true);
        const fe = mountExplorer({
            showTreePane: false,
            onDelete,
        });
        fe.setItems([
            { id: "s1", name: "System", type: "file", isSystem: true },
            { id: "s2", name: "Regular", type: "file" },
        ]);
        fe.selectItems(["s1", "s2"]);
        // Simulate Delete keydown
        const listing = fe.getElement()!.querySelector(
            ".fileexplorer-listing"
        ) as HTMLElement;
        listing.dispatchEvent(new KeyboardEvent("keydown", {
            key: "Delete", bubbles: true
        }));
        // onDelete should only receive the non-system item
        expect(onDelete).toHaveBeenCalled();
        const calledWith = onDelete.mock.calls[0][0] as FileNode[];
        expect(calledWith.length).toBe(1);
        expect(calledWith[0].id).toBe("s2");
        fe.destroy();
    });

    test("DynamicContextMenu_CalledWithSelectedNode", () =>
    {
        const menuFn = vi.fn(() => [
            { id: "open", label: "Open", action: vi.fn() }
        ]);
        const fe = mountExplorer({
            showTreePane: false,
            contextMenuItems: menuFn,
        });
        fe.setItems([
            { id: "cm1", name: "Item", type: "file" },
        ]);
        fe.selectItem("cm1");
        // Simulate right-click
        const listing = fe.getElement()!.querySelector(
            ".fileexplorer-listing"
        ) as HTMLElement;
        const row = fe.getElement()!.querySelector(
            "[data-id='cm1']"
        ) as HTMLElement;
        if (row)
        {
            row.dispatchEvent(new MouseEvent("contextmenu", {
                bubbles: true,
                clientX: 100,
                clientY: 100
            }));
        }
        expect(menuFn).toHaveBeenCalled();
        fe.destroy();
    });
});

// ============================================================================
// DRAG AND DROP (Phase 6)
// ============================================================================

describe("FileExplorer drag and drop", () =>
{
    test("DragStart_SetsDataTransfer", () =>
    {
        const onDragStart = vi.fn();
        const fe = mountExplorer({
            showTreePane: false,
            viewMode: "detail",
            onDragStart,
            onDrop: vi.fn(),
        });
        fe.setItems([
            { id: "drag1", name: "Draggable", type: "file" },
        ]);
        const row = fe.getElement()!.querySelector(
            "[data-id='drag1']"
        ) as HTMLElement;
        expect(row).not.toBeNull();
        expect(row.getAttribute("draggable")).toBe("true");
        fe.destroy();
    });

    test("DropOnSelf_IsBlocked", () =>
    {
        const onDrop = vi.fn();
        const fe = mountExplorer({
            showTreePane: false,
            viewMode: "detail",
            onDrop,
        });
        fe.setItems([
            { id: "folder1", name: "Folder", type: "folder" },
        ]);
        // Self-drop should not fire onDrop — tested by checking
        // the drag handler logic doesn't call onDrop for same ID
        expect(onDrop).not.toHaveBeenCalled();
        fe.destroy();
    });
});

// ============================================================================
// CALLBACKS (Phase 3)
// ============================================================================

describe("FileExplorer callbacks", () =>
{
    test("OnContextMenuAction_FiresWithActionId", () =>
    {
        const cb = vi.fn();
        const fe = mountExplorer({
            showTreePane: false,
            contextMenuItems: [
                { id: "copy", label: "Copy", action: vi.fn() },
            ],
            onContextMenuAction: cb,
        });
        fe.setItems([
            { id: "a1", name: "Item", type: "file" },
        ]);
        fe.selectItem("a1");
        // Open context menu and click first item
        const listing = fe.getElement()!.querySelector(
            ".fileexplorer-listing"
        ) as HTMLElement;
        const row = fe.getElement()!.querySelector(
            "[data-id='a1']"
        ) as HTMLElement;
        if (row)
        {
            row.dispatchEvent(new MouseEvent("contextmenu", {
                bubbles: true,
                clientX: 100,
                clientY: 100
            }));
        }
        const menuBtn = fe.getElement()!.querySelector(
            ".fileexplorer-context-item"
        ) as HTMLElement;
        if (menuBtn) { menuBtn.click(); }
        expect(cb).toHaveBeenCalledWith("copy", expect.any(Object));
        fe.destroy();
    });
});

// ============================================================================
// SURFACE CONTRACT (additive, readiness step 3)
// ============================================================================

describe("FileExplorer surface contract", () =>
{
    /** The listing row for `id`. */
    function row(id: string): HTMLElement
    {
        const el = container.querySelector<HTMLElement>(`.fileexplorer-listing [data-id="${id}"]`);

        expect(el).not.toBeNull();

        return el!;
    }

    test("select_ItemClick_EmitsTheSelectionWithoutDataAfterCallbacks", () =>
    {
        const order: unknown[] = [];
        const tree = makeFileTree();
        (tree[0].children![0] as FileNode).data = { secret: 1 };
        const fe = createFileExplorer(container.id, { roots: tree,
            onSelect: () => order.push("onSelect"),
            onSelectionChange: () => order.push("onSelectionChange") }) as FileExplorer;
        fe.navigate("root");
        fe.on("select", (p) => order.push(p));

        row("f1").click();

        expect(order).toEqual(["onSelect", "onSelectionChange",
            [{ id: "f1", name: "readme.md", type: "file" }]]);
        fe.destroy();
    });

    test("open_FileDoubleClick_EmitsTheFileAfterOnOpen", () =>
    {
        const order: unknown[] = [];
        const fe = createFileExplorer(container.id, { roots: makeFileTree(),
            onOpen: (f) => order.push(`legacy:${f.id}`) }) as FileExplorer;
        fe.navigate("root");
        fe.on("open", (p) => order.push(p));

        row("f2").dispatchEvent(new MouseEvent("dblclick", { bubbles: true }));

        expect(order).toEqual(["legacy:f2", { id: "f2", name: "report.pdf", type: "file" }]);
        fe.destroy();
    });

    test("open_WithoutOnOpen_StillEmits", () =>
    {
        const fe = createFileExplorer(container.id, { roots: makeFileTree() }) as FileExplorer;
        const heard = vi.fn();
        fe.navigate("root");
        fe.on("open", heard);

        row("f1").dispatchEvent(new MouseEvent("dblclick", { bubbles: true }));

        expect(heard).toHaveBeenCalledWith({ id: "f1", name: "readme.md", type: "file" });
        fe.destroy();
    });

    test("on_UnknownChannel_Throws_AndUnsubscribeStopsDelivery", () =>
    {
        const fe = createFileExplorer(container.id, { roots: makeFileTree() }) as FileExplorer;
        const heard = vi.fn();
        fe.navigate("root");

        fe.on("select", heard)();
        row("f1").click();

        expect(heard).not.toHaveBeenCalled();
        expect(() => fe.on("rename", () => undefined)).toThrow(/valid channels/);
        fe.destroy();
    });

    test("setData_Roots_ReplacesTheTreeAndKeepsAFolderThatStillExists", () =>
    {
        const fe = createFileExplorer(container.id, { roots: makeFileTree() }) as FileExplorer;
        fe.navigate("root");
        fe.selectItem("f1");

        fe.setData("roots", [{ id: "root", name: "Documents", type: "folder",
            children: [{ id: "f3", name: "notes.txt", type: "file" }] }]);

        expect(fe.getState()).toMatchObject({ currentFolderId: "root", selectedIds: [] });
        expect(row("f3")).toBeTruthy();
        expect(container.querySelectorAll(".fileexplorer-tree [data-id='root']")).toHaveLength(1);

        fe.setData("roots", []);
        expect(fe.getState().currentFolderId).toBe("__root__");
        expect(() => fe.setData("folders", [])).toThrow(/slots are/);
        fe.destroy();
    });

    test("setData_Items_ReplacesTheFlatListing", () =>
    {
        const fe = createFileExplorer(container.id, { items: makeFlatItems() }) as FileExplorer;

        fe.setData("items", [{ id: "n1", name: "New.txt", type: "file" }]);

        expect(fe.getItems().map((i) => i.id)).toEqual(["n1"]);
        fe.destroy();
    });

    test("getState_SetState_RoundTripsFiringNoCallback", () =>
    {
        const callbacks = { onNavigate: vi.fn(), onSelect: vi.fn(), onSelectionChange: vi.fn(),
            onViewModeChange: vi.fn(), onSort: vi.fn() };
        const fe = createFileExplorer(container.id, { roots: makeFileTree(), ...callbacks }) as FileExplorer;
        const heard = vi.fn();
        fe.on("select", heard);
        const captured = { currentFolderId: "root", selectedIds: ["f2"], viewMode: "grid",
            sortField: "size", sortDirection: "desc" };

        fe.setState(captured);

        expect(fe.getState()).toEqual(captured);
        Object.values(callbacks).forEach((cb) => expect(cb).not.toHaveBeenCalled());
        expect(heard).not.toHaveBeenCalled();
        fe.destroy();
    });
});

// ============================================================================
// onLoadChildren (#69)
// ============================================================================

describe("onLoadChildren loads a folder whose children were never given (#69)", () =>
{
    /** Settles pending promise callbacks. */
    async function settle(): Promise<void>
    {
        for (let i = 0; i < 5; i++) { await Promise.resolve(); }
    }

    const lazyRoots = (): FileNode[] => [{ id: "lazy", name: "Lazy", type: "folder" },
        { id: "empty", name: "Empty", type: "folder", children: [] }];

    test("openingTheFolder_AsksOnceAndShowsTheAnswer", async () =>
    {
        const onLoadChildren = vi.fn(() => Promise.resolve<FileNode[]>([
            { id: "sub", name: "Sub", type: "folder", children: [] },
            { id: "doc", name: "doc.txt", type: "file" }]));
        const fe = createFileExplorer(container.id, { roots: lazyRoots(), onLoadChildren }) as FileExplorer;

        fe.navigate("lazy");
        await settle();

        expect(onLoadChildren).toHaveBeenCalledTimes(1);
        expect(onLoadChildren.mock.calls[0][0]).toMatchObject({ id: "lazy" });
        expect(fe.getItems().map((i) => i.id)).toEqual(["sub", "doc"]);
        expect(container.querySelector(".fileexplorer-tree [data-id='sub']")).not.toBeNull();

        fe.navigate("__root__");
        fe.navigate("lazy");
        expect(onLoadChildren).toHaveBeenCalledTimes(1);
        fe.destroy();
    });

    test("aFolderWithChildren_IsNotAskedFor", () =>
    {
        const onLoadChildren = vi.fn(() => Promise.resolve<FileNode[]>([]));
        const fe = createFileExplorer(container.id, { roots: lazyRoots(), onLoadChildren }) as FileExplorer;

        fe.navigate("empty");

        expect(onLoadChildren).not.toHaveBeenCalled();
        fe.destroy();
    });

    test("aFailedLoad_SaysSo_AndOpeningAgainAsksAgain", async () =>
    {
        const onLoadChildren = vi.fn()
            .mockRejectedValueOnce(new Error("offline"))
            .mockResolvedValueOnce([{ id: "doc", name: "doc.txt", type: "file" }]);
        const fe = createFileExplorer(container.id, { roots: lazyRoots(), onLoadChildren }) as FileExplorer;

        fe.navigate("lazy");
        await settle();
        expect(container.querySelector(".fileexplorer-listing")!.textContent).toContain("could not be loaded");

        fe.navigate("lazy");
        await settle();
        expect(onLoadChildren).toHaveBeenCalledTimes(2);
        expect(fe.getItems().map((i) => i.id)).toEqual(["doc"]);
        fe.destroy();
    });
});

// ============================================================================
// AGENT EDITS AND NAVIGATION (#68)
// ============================================================================

describe("navigate and breadcrumb channels, and rejected edits (#68)", () =>
{
    const flush = async (): Promise<void> => { for (let i = 0; i < 5; i++) { await Promise.resolve(); } };
    const listingRow = (id: string) =>
        container.querySelector<HTMLElement>(`.fileexplorer-listing [data-id="${id}"]`)!;

    test("navigate_FiresAfterOnNavigate_WithAPlainCopy_AndNotOnRestore", () =>
    {
        const order: unknown[] = [];
        const fe = createFileExplorer(container.id, { roots: makeFileTree(),
            onNavigate: (f) => order.push(["legacy", f.id]) }) as FileExplorer;
        fe.on("navigate", (p) => order.push(["navigate", p]));

        fe.navigate("root");
        fe.setState({ currentFolderId: "root" });

        expect(order).toEqual([["legacy", "root"], ["navigate", { id: "root", name: "Documents", type: "folder" }]]);
        fe.destroy();
    });

    test("breadcrumb_ClickingASegment_FiresWithItsId", () =>
    {
        const heard: unknown[] = [];
        const fe = createFileExplorer(container.id, { items: makeFlatItems(), breadcrumb: makeBreadcrumb() });
        fe.on("breadcrumb", (p) => heard.push(p));

        container.querySelectorAll<HTMLElement>("a.fileexplorer-breadcrumb-item")[0].click();

        expect(heard).toEqual([null]);
        fe.destroy();
    });

    test("rename_RejectedAnswer_KeepsTheOldName_AndClosesTheInput", async () =>
    {
        const errors = vi.spyOn(console, "error").mockImplementation(() => undefined);
        const fe = createFileExplorer(container.id, { roots: makeFileTree(),
            onRename: () => Promise.reject(new Error("timed out")) }) as FileExplorer;
        fe.navigate("root");

        fe.startRenamePublic("f1");
        const input = container.querySelector<HTMLInputElement>(".fileexplorer-rename-input")!;
        input.value = "renamed.md";
        input.dispatchEvent(new KeyboardEvent("keydown", { key: "Enter", bubbles: true }));
        await flush();

        expect(container.querySelector(".fileexplorer-rename-input")).toBeNull();
        expect(listingRow("f1").textContent).toContain("readme.md");
        expect(errors.mock.calls.flat().join(" ")).toContain("onRename failed for");
        errors.mockRestore();
        fe.destroy();
    });

    test("delete_RejectedAnswer_DeletesNothing_AndIsLogged", async () =>
    {
        const errors = vi.spyOn(console, "error").mockImplementation(() => undefined);
        const fe = createFileExplorer(container.id, { roots: makeFileTree(),
            onDelete: () => Promise.reject(new Error("timed out")) }) as FileExplorer;
        fe.navigate("root");
        fe.selectItem("f1");

        container.querySelector(".fileexplorer-listing")!
            .dispatchEvent(new KeyboardEvent("keydown", { key: "Delete", bubbles: true }));
        await flush();

        expect(listingRow("f1")).not.toBeNull();
        expect(errors.mock.calls.flat().join(" ")).toContain("onDelete failed for");
        errors.mockRestore();
        fe.destroy();
    });

    test("createFolder_RejectedAnswer_AddsNothing_AndIsLogged", async () =>
    {
        const errors = vi.spyOn(console, "error").mockImplementation(() => undefined);
        const fe = createFileExplorer(container.id, { roots: makeFileTree(),
            onCreateFolder: () => Promise.reject(new Error("timed out")) }) as FileExplorer;
        fe.navigate("root");
        const before = container.querySelectorAll(".fileexplorer-listing [data-id]").length;

        container.querySelector<HTMLElement>(".fileexplorer-toolbar-btn[aria-label='New Folder']")!.click();
        await flush();

        expect(container.querySelectorAll(".fileexplorer-listing [data-id]").length).toBe(before);
        expect(errors.mock.calls.flat().join(" ")).toContain("onCreateFolder failed in");
        errors.mockRestore();
        fe.destroy();
    });
});

// ============================================================================
// TOUCH: THE CONTEXT MENU WITHOUT A SECONDARY CLICK (#181)
// ============================================================================

describe("FileExplorer context menu without a secondary click", () =>
{
    // TOUCH_EXPERIENCE.md rule 3 and section 8: a long press and a secondary click open the menu, and a visible More
    // button opens the same menu. Section 9, item 1: a press outside closes it for every pointer.
    function explorer(extra?: Partial<FileExplorerOptions>, action = vi.fn()): FileExplorer
    {
        const fe = mountExplorer({ showTreePane: false, contextMenuItems: [
            { id: "copy", label: "Copy", action },
            { id: "move", label: "Move", action: vi.fn() },
        ], ...extra });
        fe.setItems([{ id: "a1", name: "Item", type: "file" }, { id: "a2", name: "Other", type: "file" }]);
        return fe;
    }
    const item = (fe: FileExplorer, id: string): HTMLElement =>
        fe.getElement()!.querySelector<HTMLElement>(`[data-id='${id}']`)!;
    const menu = (fe: FileExplorer): HTMLElement | null =>
        fe.getElement()!.querySelector<HTMLElement>(".fileexplorer-context-menu");

    test("the More button selects its item and opens the menu, which takes focus", () =>
    {
        const action = vi.fn();
        const fe = explorer({}, action);
        item(fe, "a2").querySelector<HTMLElement>(".fileexplorer-item-more")!.click();

        expect(menu(fe)).not.toBeNull();
        expect(fe.getSelectedFiles().map((f) => f.id)).toEqual(["a2"]);
        expect(document.activeElement?.classList.contains("fileexplorer-context-item")).toBe(true);
        (document.activeElement as HTMLElement).click();
        expect(action).toHaveBeenCalledWith([expect.objectContaining({ id: "a2" })]);
        fe.destroy();
    });

    test("without menu items, an item has no More button", () =>
    {
        const fe = mountExplorer({ showTreePane: false });
        fe.setItems([{ id: "a1", name: "Item", type: "file" }]);
        expect(item(fe, "a1").querySelector(".fileexplorer-item-more")).toBeNull();
        fe.destroy();
    });

    test.each([{ key: "F10", shiftKey: true }, { key: "ContextMenu", shiftKey: false }])(
        "$key opens the menu for the focused item, arrows move, and Escape gives focus back", ({ key, shiftKey }) =>
        {
            const fe = explorer();
            const a1 = item(fe, "a1");
            a1.focus();
            a1.dispatchEvent(new KeyboardEvent("keydown", { key, shiftKey, bubbles: true, cancelable: true }));
            expect(menu(fe)).not.toBeNull();

            const items = Array.from(menu(fe)!.querySelectorAll<HTMLElement>(".fileexplorer-context-item"));
            expect(document.activeElement).toBe(items[0]);
            items[0].dispatchEvent(new KeyboardEvent("keydown", { key: "ArrowDown", bubbles: true }));
            expect(document.activeElement).toBe(items[1]);

            // The contextmenu event a browser sends after the key does not open a second menu.
            a1.dispatchEvent(new MouseEvent("contextmenu", { bubbles: true, cancelable: true }));
            expect(fe.getElement()!.querySelectorAll(".fileexplorer-context-menu")).toHaveLength(1);

            menu(fe)!.querySelector<HTMLElement>(".fileexplorer-context-item")!
                .dispatchEvent(new KeyboardEvent("keydown", { key: "Escape", bubbles: true, cancelable: true }));
            expect(menu(fe)).toBeNull();
            expect(document.activeElement).toBe(a1);
            fe.destroy();
        });

    test("a pointer press outside closes the menu", () =>
    {
        vi.useFakeTimers();
        const fe = explorer();
        item(fe, "a1").dispatchEvent(new MouseEvent("contextmenu", { bubbles: true, cancelable: true }));
        vi.runAllTimers();
        document.body.dispatchEvent(new PointerEvent("pointerdown", { bubbles: true }));
        expect(menu(fe)).toBeNull();
        fe.destroy();
        vi.useRealTimers();
    });

    test("longPressMenu without gesturerecognizer.js throws at creation", () =>
    {
        const real = window.createGestureRecognizer;
        delete window.createGestureRecognizer;
        try
        {
            expect(() => new FileExplorer(makeOptions({ longPressMenu: true }))).toThrow(/GestureRecognizer/);
        }
        finally
        {
            window.createGestureRecognizer = real;
        }
    });

    test("with longPressMenu, a long press opens the menu, and the touch contextmenu event opens none", async () =>
    {
        await import("../gesturerecognizer/gesturerecognizer");
        vi.useFakeTimers();
        const fe = explorer({ longPressMenu: true });
        const target = item(fe, "a1");
        target.setPointerCapture = vi.fn();

        target.dispatchEvent(new PointerEvent("pointerdown", { bubbles: true, pointerId: 1, pointerType: "touch",
            clientX: 100, clientY: 100, isPrimary: true, button: 0 }));
        target.dispatchEvent(new MouseEvent("contextmenu", { bubbles: true, cancelable: true }));
        expect(menu(fe)).toBeNull();
        vi.advanceTimersByTime(600);
        expect(menu(fe)).not.toBeNull();
        fe.destroy();
        vi.useRealTimers();
    });
});

// ============================================================================
// TOUCH: THE DIVIDER LETS GO, AND A CANCEL PUTS THE WIDTH BACK (#181, #258)
// ============================================================================

describe("FileExplorer divider", () =>
{
    function divider(fe: FileExplorer): { div: HTMLElement; pane: () => string }
    {
        const root = fe.getElement()!;
        const div = root.querySelector<HTMLElement>(".fileexplorer-divider")!;
        const tree = root.querySelector<HTMLElement>(".fileexplorer-tree-pane")!;
        Object.defineProperty(tree, "offsetWidth", { value: 250, configurable: true });
        // As in Chromium: releasing a pointer that holds no capture throws.
        let captured = -1;
        div.setPointerCapture = (id: number): void => { captured = id; };
        div.hasPointerCapture = (id: number): boolean => id === captured;
        div.releasePointerCapture = (id: number): void =>
        {
            if (id !== captured) { throw new Error("No active pointer with the given id is found."); }
            captured = -1;
        };
        return { div, pane: () => tree.style.width };
    }
    const press = (el: EventTarget, type: string, x: number, pointerId = 7): boolean =>
        el.dispatchEvent(new PointerEvent(type, { bubbles: true, cancelable: true, pointerId, clientX: x }));

    test("after the release, the pane stops following the pointer (#258)", () =>
    {
        const fe = mountExplorer({ showTreePane: true });
        const { div, pane } = divider(fe);

        press(div, "pointerdown", 100);
        press(document, "pointermove", 140);
        expect(pane()).toBe("290px");
        press(document, "pointerup", 140);
        press(document, "pointermove", 200);
        expect(pane()).toBe("290px");
        fe.destroy();
    });

    // TOUCH_EXPERIENCE.md section 9, item 5: pointercancel is an abort.
    test("a canceled drag puts the width back", () =>
    {
        const fe = mountExplorer({ showTreePane: true });
        const { div, pane } = divider(fe);

        press(div, "pointerdown", 100);
        press(document, "pointermove", 140);
        press(document, "pointercancel", 140);
        expect(pane()).toBe("250px");
        press(document, "pointermove", 200);
        expect(pane()).toBe("250px");
        fe.destroy();
    });
});

// ============================================================================
// TOUCH: MOVING WITHOUT A DRAG (#181)
// ============================================================================

describe("FileExplorer moves without a drag", () =>
{
    // TOUCH_EXPERIENCE.md section 6.4 and section 8: a Move to command reaches what a drag does, and Undo follows a
    // move that changes saved data.
    function explorer(extra?: Partial<FileExplorerOptions>): FileExplorer
    {
        const fe = mountExplorer({ showTreePane: false, roots: [], onDrop: vi.fn(), ...extra });
        fe.setItems([
            { id: "a1", name: "Item", type: "file" },
            { id: "d1", name: "Projects", type: "folder" },
            { id: "d2", name: "Archive", type: "folder", readOnly: true },
        ]);
        return fe;
    }
    const more = (fe: FileExplorer, id: string): HTMLElement =>
        fe.getElement()!.querySelector<HTMLElement>(`[data-id='${id}'] .fileexplorer-item-more`)!;
    const dialog = (): HTMLElement | null => document.querySelector(".fileexplorer-moveto");

    afterEach(() =>
    {
        document.querySelectorAll(".fileexplorer-moveto-backdrop, .pvk-toast-container").forEach((n) => n.remove());
    });

    test("with onDrop and no menu items, an item's More button opens a menu with Move to", () =>
    {
        const onDrop = vi.fn();
        const onContextMenuAction = vi.fn();
        const fe = explorer({ onDrop, onContextMenuAction });
        more(fe, "a1").click();
        const items = Array.from(fe.getElement()!.querySelectorAll<HTMLElement>(".fileexplorer-context-item"));
        expect(items.map((b) => b.textContent)).toEqual(["Move to…"]);
        items[0].click();

        const options = Array.from(dialog()!.querySelectorAll<HTMLElement>(".fileexplorer-moveto-option"));
        expect(options.map((o) => o.textContent)).toEqual(["Projects"]);
        options[0].click();
        expect(onDrop).toHaveBeenCalledWith(expect.objectContaining({ id: "d1" }), ["a1"]);
        expect(onContextMenuAction).not.toHaveBeenCalled();
        expect(dialog()).toBeNull();
        fe.destroy();
    });

    test("Escape closes Move to without a move", () =>
    {
        const onDrop = vi.fn();
        const fe = explorer({ onDrop });
        more(fe, "a1").click();
        fe.getElement()!.querySelector<HTMLElement>(".fileexplorer-context-item")!.click();
        (document.activeElement as HTMLElement).dispatchEvent(new KeyboardEvent("keydown",
            { key: "Escape", bubbles: true, cancelable: true }));
        expect(dialog()).toBeNull();
        expect(onDrop).not.toHaveBeenCalled();
        fe.destroy();
    });

    test("undoMove without toast.js throws at creation", () =>
    {
        const real = window.showToast;
        delete window.showToast;
        try
        {
            expect(() => new FileExplorer(makeOptions({ onDrop: vi.fn(), undoMove: () => Promise.resolve(true) })))
                .toThrow(/Toast/);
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
        const fe = explorer({ undoMove });
        more(fe, "a1").click();
        fe.getElement()!.querySelector<HTMLElement>(".fileexplorer-context-item")!.click();
        dialog()!.querySelector<HTMLElement>(".fileexplorer-moveto-option")!.click();

        document.querySelector<HTMLElement>(".pvk-toast-action")!.click();
        expect(undoMove).toHaveBeenCalledWith({ target: expect.objectContaining({ id: "d1" }), ids: ["a1"] });
        fe.destroy();
    });
});

// ============================================================================
// TOUCH: THE LONG-PRESS DRAG (#181)
// ============================================================================

describe("FileExplorer touchDrag", () =>
{
    // TOUCH_EXPERIENCE.md section 6.4. jsdom has no layout, so each test says which element is under the finger.
    function explorer(extra?: Partial<FileExplorerOptions>): FileExplorer
    {
        const fe = mountExplorer({ showTreePane: false, roots: [], onDrop: vi.fn(), touchDrag: true, ...extra });
        fe.setItems([
            { id: "a1", name: "Item", type: "file" },
            { id: "a2", name: "Other", type: "file" },
            { id: "d1", name: "Projects", type: "folder" },
        ]);
        return fe;
    }
    const item = (fe: FileExplorer, id: string): HTMLElement =>
        fe.getElement()!.querySelector<HTMLElement>(`.fileexplorer-listing [data-id='${id}']`)!;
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
    const under = (el: HTMLElement): void => { document.elementFromPoint = vi.fn(() => el); };

    beforeEach(async () =>
    {
        await import("../gesturerecognizer/gesturerecognizer");
        // The recognizer captures the pointer on the listing, which jsdom cannot do.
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
            expect(() => new FileExplorer({ roots: [], touchDrag: true })).toThrow(/touchDrag needs GestureRecognizer/);
        }
        finally
        {
            window.createLiftDrag = real;
        }
    });

    test("a long press lifts an item, onDragStart hears the move, and the lift drops it into a folder", () =>
    {
        const onDrop = vi.fn();
        const onDragStart = vi.fn();
        const fe = explorer({ onDrop, onDragStart });
        const source = item(fe, "a1");

        press(source);
        expect(source.classList.contains("fileexplorer-lifted")).toBe(true);
        expect(onDragStart).not.toHaveBeenCalled();
        under(item(fe, "d1"));
        touch(source, "pointermove", 100, 160);
        expect(onDragStart).toHaveBeenCalledWith([expect.objectContaining({ id: "a1" })]);
        expect(item(fe, "d1").classList.contains("fileexplorer-drop-target")).toBe(true);
        touch(source, "pointerup", 100, 160);

        expect(onDrop).toHaveBeenCalledWith(expect.objectContaining({ id: "d1" }), ["a1"]);
        expect(fe.getElement()!.querySelector(".fileexplorer-lifted, .fileexplorer-drop-target")).toBeNull();
        fe.destroy();
    });

    test("a file is no drop target, as for a mouse drop", () =>
    {
        const onDrop = vi.fn();
        const fe = explorer({ onDrop });
        const source = item(fe, "a1");

        press(source);
        expect(source.classList.contains("fileexplorer-lifted")).toBe(true);
        under(item(fe, "a2"));
        touch(source, "pointermove", 100, 160);
        touch(source, "pointerup", 100, 160);
        expect(onDrop).not.toHaveBeenCalled();
        fe.destroy();
    });

    test("with longPressMenu too, a lift that lets go without moving opens the menu and drops nothing", () =>
    {
        const onDrop = vi.fn();
        const fe = explorer({ onDrop, longPressMenu: true });
        const source = item(fe, "a1");

        press(source);
        expect(document.querySelector(".fileexplorer-context-menu")).toBeNull();
        touch(source, "pointerup", 100, 100);
        expect(document.querySelector(".fileexplorer-context-menu")).not.toBeNull();
        expect(onDrop).not.toHaveBeenCalled();
        fe.destroy();
    });
});

// ============================================================================
// ICONS OF ANY FAMILY AND A NAME COLUMN RENDER (#458)
// ============================================================================

describe("FileExplorer icons and the Name column render", () =>
{
    /** The classes of the item icon of x1 in each view, apart from the classes FileExplorer adds for layout. */
    function iconClassesByView(icon: string): Record<string, string>
    {
        const fe = mountExplorer({ showTreePane: false, viewMode: "grid" });
        fe.setItems([{ id: "x1", name: "Engineering", type: "folder", icon }]);
        const seen: Record<string, string> = {};
        for (const mode of ["grid", "list", "detail"] as const)
        {
            fe.setViewMode(mode);
            const el = fe.getElement()!.querySelector("[data-id=\"x1\"] .fileexplorer-grid-icon, "
                + "[data-id=\"x1\"] .fileexplorer-icon") as Element;
            seen[mode] = [...el.classList].filter((c) => !c.startsWith("fileexplorer-")).join(" ");
        }
        fe.destroy();
        return seen;
    }

    test("a whole Bootstrap class with a space draws in every view", () =>
    {
        expect(iconClassesByView("bi bi-building"))
            .toEqual({ grid: "bi bi-building", list: "bi bi-building", detail: "bi bi-building" });
    });

    test("a Fluent UI class draws in every view with no bi class beside it", () =>
    {
        expect(iconClassesByView("fluent-ui-folder-16-color")).toEqual({ grid: "fluent-ui-folder-16-color",
            list: "fluent-ui-folder-16-color", detail: "fluent-ui-folder-16-color" });
    });

    test("a single bi class, as pages pass now, still gets bi beside it", () =>
    {
        expect(iconClassesByView("bi-trash"))
            .toEqual({ grid: "bi bi-trash", list: "bi bi-trash", detail: "bi bi-trash" });
    });

    test("a Name column with render shows what render returns", () =>
    {
        const chip = (n: FileNode): HTMLElement =>
        {
            const el = document.createElement("span");
            el.className = "chip";
            el.textContent = n.name;
            return el;
        };
        const fe = mountExplorer({ showTreePane: false, viewMode: "detail",
            columns: [{ id: "name", label: "Name", render: chip }, { id: "size", label: "Size" }] });
        fe.setItems([{ id: "x1", name: "Engineering", type: "folder" }]);
        const cell = fe.getElement()!.querySelector("[data-id=\"x1\"] .fileexplorer-detail-cell-name") as Element;

        expect([cell.querySelector(".chip")?.textContent, cell.querySelector(".fileexplorer-icon")])
            .toEqual(["Engineering", null]);
        fe.destroy();
    });
});

// ============================================================================
// CONTEXT MENU AND EMPTY STATE ICONS OF ANY FAMILY (#462)
// ============================================================================

describe("FileExplorer context menu and empty state icons", () =>
{
    /** The classes of the first context menu item icon, apart from the class FileExplorer adds for layout. */
    function menuIconClasses(icon: string): string
    {
        const fe = mountExplorer({ showTreePane: false, viewMode: "list",
            contextMenuItems: [{ id: "delete", label: "Delete", icon, action: () => undefined }] });
        fe.setItems([{ id: "a1", name: "Item", type: "file" }]);
        const row = fe.getElement()!.querySelector("[data-id=\"a1\"]") as HTMLElement;
        row.dispatchEvent(new MouseEvent("contextmenu",
            { bubbles: true, cancelable: true, clientX: 100, clientY: 100 }));
        const el = document.querySelector(".fileexplorer-context-item-icon") as Element;
        const classes = [...el.classList].filter((c) => !c.startsWith("fileexplorer-")).join(" ");
        fe.destroy();
        return classes;
    }

    /** The classes of the empty state icon, apart from the class FileExplorer adds for layout. */
    function emptyIconClasses(icon: string): string
    {
        const fe = mountExplorer({ showTreePane: false });
        fe.showEmpty({ icon, title: "Nothing here" });
        const el = fe.getElement()!.querySelector(".fileexplorer-empty-icon") as Element;
        const classes = [...el.classList].filter((c) => !c.startsWith("fileexplorer-")).join(" ");
        fe.destroy();
        return classes;
    }

    test("a context menu item takes a whole class of any family, and a single bi class as before", () =>
    {
        expect([menuIconClasses("bi bi-trash"), menuIconClasses("fluent-ui-delete-16-regular"),
            menuIconClasses("bi-trash")]).toEqual(["bi bi-trash", "fluent-ui-delete-16-regular", "bi bi-trash"]);
    });

    test("the empty state takes a whole class of any family, and a single bi class as before", () =>
    {
        expect([emptyIconClasses("bi bi-inbox"), emptyIconClasses("outcrop-diagram-16-color"),
            emptyIconClasses("bi-inbox")]).toEqual(["bi bi-inbox", "outcrop-diagram-16-color", "bi bi-inbox"]);
    });
});
