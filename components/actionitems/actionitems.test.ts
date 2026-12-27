/**
 * SPDX-FileCopyrightText: 2026 Priya Vijai Kalyan <priyavijai.kalyan2007@proton.me>
 * SPDX-License-Identifier: MIT
 * File GUID: d8e9f0a1-b2c3-4d4e-5f6a-7b8c9d0e1f2a
 *
 * ⚓ TESTS: ActionItems
 * Vitest unit tests for the ActionItems component.
 * Covers: factory, add/remove/update items, status cycling, assignee,
 * comment count, selection, sections, filter, sort, export, import,
 * destroy.
 */

import { describe, test, expect, beforeEach, afterEach, vi } from "vitest";
import { destroyProbe } from "../../tests/destroy-probe";
import { createActionItems } from "./actionitems";
// DEBT-TEST-1c. Side-effect import: the ADR-128 block below mounts the
// real InlineToolbar rather than a stub of it.
import "../inlinetoolbar/inlinetoolbar";
import type
{
    ActionItemsOptions,
    ActionItemsHandle,
    ActionItem,
    ActionItemPerson,
} from "./actionitems";

// ============================================================================
// HELPERS
// ============================================================================

let container: HTMLElement;

function makeItems(): Partial<ActionItem>[]
{
    return [
        {
            id: "ai-1",
            content: "Review design spec",
            status: "not-started",
            priority: "high",
            tags: [],
        },
        {
            id: "ai-2",
            content: "Implement login flow",
            status: "in-progress",
            priority: "medium",
            tags: [],
        },
        {
            id: "ai-3",
            content: "Write unit tests",
            status: "done",
            priority: "low",
            tags: [],
        },
    ];
}

function makeOptions(
    overrides?: Partial<Omit<ActionItemsOptions, "container">>
): Omit<ActionItemsOptions, "container">
{
    return {
        items: makeItems() as ActionItem[],
        ...overrides,
    };
}

function createHandle(
    overrides?: Partial<Omit<ActionItemsOptions, "container">>
): ActionItemsHandle
{
    return createActionItems(container, makeOptions(overrides));
}

// ============================================================================
// SETUP / TEARDOWN
// ============================================================================

beforeEach(() =>
{
    container = document.createElement("div");
    container.id = "ai-test-container";
    document.body.appendChild(container);
});

afterEach(() =>
{
    container.remove();
});

// ============================================================================
// FACTORY
// ============================================================================

describe("ActionItems factory", () =>
{
    test("createActionItems_ValidOptions_ReturnsHandle", () =>
    {
        const handle = createHandle();
        expect(handle).toBeDefined();
        expect(typeof handle.addItem).toBe("function");
        expect(typeof handle.removeItem).toBe("function");
        expect(typeof handle.destroy).toBe("function");
        handle.destroy();
    });

    // "Works" is what `toBeDefined()` already says, and the block
    // below already proves the root renders. What is left is the
    // SURFACE: ActionItemsHandle declares twenty-six methods and a
    // caller gets whatever the factory built. Listing them catches
    // one that went missing and one that was added without reaching
    // the published interface.
    test("createActionItems_StringContainerId_Works", () =>
    {
        const handle = createActionItems("ai-test-container", makeOptions());

        expect(Object.keys(handle).sort()).toEqual([
            "addItem", "clearFilters", "clearSelection", "collapseAll",
            "destroy", "expandAll", "export", "getElement", "getItem",
            "getItems", "getItemsByStatus", "getSelectedIds",
            "getState", "importMarkdown", "on", "removeItem", "scrollToItem",
            "setAssignee", "setCommentCount", "setData", "setFilter",
            "setSelection", "setSort", "setState", "toggleSection",
            "updateItem",
        ]);

        handle.destroy();
    });

    test("createActionItems_RendersRootElement", () =>
    {
        const handle = createHandle();
        expect(handle.getElement()).toBeInstanceOf(HTMLElement);
        expect(
            container.querySelector(".actionitems")
        ).not.toBeNull();
        handle.destroy();
    });
});

// ============================================================================
// ADD ITEM
// ============================================================================

describe("ActionItems addItem", () =>
{
    test("AddItem_IncreasesItemCount", () =>
    {
        const handle = createHandle({ items: [] });
        handle.addItem({
            content: "New task",
            status: "not-started",
        });
        expect(handle.getItems().length).toBe(1);
        handle.destroy();
    });

    test("AddItem_ReturnsNewItem", () =>
    {
        const handle = createHandle({ items: [] });
        const item = handle.addItem({
            content: "New task",
            status: "not-started",
        });
        expect(item.content).toBe("New task");
        expect(item.id).toBeTruthy();
        handle.destroy();
    });
});

// ============================================================================
// REMOVE ITEM
// ============================================================================

describe("ActionItems removeItem", () =>
{
    test("RemoveItem_ValidId_DecreasesCount", () =>
    {
        const handle = createHandle();
        const before = handle.getItems().length;
        handle.removeItem("ai-1");
        expect(handle.getItems().length).toBe(before - 1);
        handle.destroy();
    });

    test("RemoveItem_InvalidId_NoChange", () =>
    {
        const handle = createHandle();
        const before = handle.getItems().length;
        handle.removeItem("nonexistent");
        expect(handle.getItems().length).toBe(before);
        handle.destroy();
    });
});

// ============================================================================
// UPDATE ITEM
// ============================================================================

describe("ActionItems updateItem", () =>
{
    test("UpdateItem_ChangesContent", () =>
    {
        const handle = createHandle();
        handle.updateItem("ai-1", { content: "Updated task" });
        const item = handle.getItem("ai-1");
        expect(item?.content).toBe("Updated task");
        handle.destroy();
    });

    test("UpdateItem_ChangesStatus", () =>
    {
        const handle = createHandle();
        handle.updateItem("ai-1", { status: "done" });
        const item = handle.getItem("ai-1");
        expect(item?.status).toBe("done");
        handle.destroy();
    });
});

// ============================================================================
// GET ITEMS
// ============================================================================

describe("ActionItems getItems", () =>
{
    test("GetItems_ReturnsAllItems", () =>
    {
        const handle = createHandle();
        expect(handle.getItems().length).toBe(3);
        handle.destroy();
    });

    test("GetItem_ValidId_ReturnsItem", () =>
    {
        const handle = createHandle();
        const item = handle.getItem("ai-2");
        expect(item).not.toBeNull();
        expect(item?.content).toBe("Implement login flow");
        handle.destroy();
    });

    test("GetItem_InvalidId_ReturnsNull", () =>
    {
        const handle = createHandle();
        expect(handle.getItem("nonexistent")).toBeNull();
        handle.destroy();
    });

    test("GetItemsByStatus_ReturnsFilteredItems", () =>
    {
        const handle = createHandle();
        const done = handle.getItemsByStatus("done");
        expect(done.length).toBe(1);
        expect(done[0].content).toBe("Write unit tests");
        handle.destroy();
    });
});

// ============================================================================
// ASSIGNEE
// ============================================================================

describe("ActionItems assignee", () =>
{
    test("SetAssignee_SetsPersonOnItem", () =>
    {
        const handle = createHandle();
        const person: ActionItemPerson = {
            id: "p1",
            name: "Alice",
        };
        handle.setAssignee("ai-1", person);
        const item = handle.getItem("ai-1");
        expect(item?.assignee?.name).toBe("Alice");
        handle.destroy();
    });

    test("SetAssignee_Undefined_ClearsAssignee", () =>
    {
        const handle = createHandle();
        handle.setAssignee("ai-1", { id: "p1", name: "Alice" });
        handle.setAssignee("ai-1", undefined);
        const item = handle.getItem("ai-1");
        expect(item?.assignee).toBeUndefined();
        handle.destroy();
    });
});

// ============================================================================
// SELECTION
// ============================================================================

describe("ActionItems selection", () =>
{
    test("GetSelectedIds_InitiallyEmpty", () =>
    {
        const handle = createHandle();
        expect(handle.getSelectedIds().length).toBe(0);
        handle.destroy();
    });

    test("SetSelection_SetsSelectedIds", () =>
    {
        const handle = createHandle();
        handle.setSelection(["ai-1", "ai-2"]);
        expect(handle.getSelectedIds().length).toBe(2);
        handle.destroy();
    });

    test("ClearSelection_EmptiesSelection", () =>
    {
        const handle = createHandle();
        handle.setSelection(["ai-1"]);
        handle.clearSelection();
        expect(handle.getSelectedIds().length).toBe(0);
        handle.destroy();
    });
});

// ============================================================================
// EXPORT / IMPORT
// ============================================================================

describe("ActionItems export/import", () =>
{
    test("ExportJSON_ReturnsValidJSON", () =>
    {
        const handle = createHandle();
        const json = handle.export("json");
        const parsed = JSON.parse(json);
        expect(Array.isArray(parsed)).toBe(true);
        expect(parsed.length).toBe(3);
        handle.destroy();
    });

    test("ExportMarkdown_ReturnsString", () =>
    {
        const handle = createHandle();
        const md = handle.export("markdown");
        expect(typeof md).toBe("string");
        expect(md.length).toBeGreaterThan(0);
        handle.destroy();
    });
});

// ============================================================================
// DESTROY
// ============================================================================

describe("ActionItems destroy", () =>
{
    test("Destroy_RemovesFromContainer", () =>
    {
        const handle = createHandle();
        handle.destroy();
        expect(
            container.querySelector(".actionitems")
        ).toBeNull();
    });

    test("Destroy_CalledTwice_IsIdempotent", () =>
    {
        const handle = createHandle();
        const probe = destroyProbe();

        handle.destroy();
        const first = probe.total();
        handle.destroy();

        expect(first).toBeGreaterThan(0);
        expect(probe.total()).toBe(first);
        probe.restore();
    });
});

// ============================================================================
// ADR-128 — CategorizedDataInlineToolbar pattern
// ============================================================================

describe("ActionItems CategorizedDataInlineToolbar (ADR-128)", () =>
{
    /*
     * DEBT-TEST-1c. This block used to hand ActionItems a `vi.fn()`
     * returning two stubs, so the assertions were about the ARGUMENT
     * LIST the component passed and not about anything a user could
     * reach. No button was rendered and no click was ever dispatched.
     *
     * The real factory arrives through the side-effect import below,
     * which is how a CDN consumer gets it.
     */

    function toolbarButton(id: string): HTMLElement
    {
        const btn = container.querySelector<HTMLElement>(`[data-item-id="${id}"]`);
        if (btn === null) { throw new Error(`no toolbar button rendered for "${id}"`); }
        return btn;
    }

    test("theRealFactoryIsRegistered_SoTheseTestsMountIt", () =>
    {
        expect(typeof window.createInlineToolbar).toBe("function");
    });

    test("ShowInlineToolbar_DefaultFalse_NoToolbarSlot", () =>
    {
        const handle = createHandle();
        expect(
            container.querySelector(".actionitems-header-toolbar")
        ).toBeNull();
        handle.destroy();
    });

    test("ShowInlineToolbar_True_FactoryAvailable_SlotPresent", () =>
    {
        const handle = createHandle({ showInlineToolbar: true });
        expect(
            container.querySelector(".actionitems-header-toolbar")
        ).not.toBeNull();

        // The slot being present said nothing about what went in it.
        expect(toolbarButton("ai-expand-all")).not.toBeNull();
        handle.destroy();
    });

    test("ShowInlineToolbar_True_NoFactory_Refuses", () =>
    {
        // FALLBACK-14. The old name said WarnsAndSkips and the old body
        // asserted the slot was absent, which was true and was the
        // defect: a page that asked for a toolbar got none, and said so
        // only in a console.
        const real = window.createInlineToolbar;
        delete (window as unknown as Record<string, unknown>).createInlineToolbar;

        try
        {
            expect(() => createHandle({ showInlineToolbar: true }))
                .toThrow(/createInlineToolbar is not loaded/);
        }
        finally
        {
            window.createInlineToolbar = real;
        }
    });


    test("ShowInlineToolbar_FactoryThrows_PropagatesWithItsCause", () =>
    {
        // FALLBACK-14. The old `catch` logged the error and set the
        // handle to null, so the original fault never reached the
        // caller and the toolbar silently did not exist.
        const real = window.createInlineToolbar;
        const boom = new Error("toolbar blew up during construction");
        (window as unknown as Record<string, unknown>).createInlineToolbar =
            () => { throw boom; };
        let caught: Error | null = null;

        try { createHandle({ showInlineToolbar: true }); }
        catch (e) { caught = e as Error; }
        finally { window.createInlineToolbar = real; }

        expect(caught).not.toBeNull();
        expect((caught as Error & { cause?: unknown }).cause).toBe(boom);
    });

    function getRenderedTitles(): string[]
    {
        const nodes = container.querySelectorAll(
            ".actionitems-section .actionitems-content"
        );
        const titles: string[] = [];
        nodes.forEach((n) =>
        {
            const t = n.textContent;
            if (t) { titles.push(t); }
        });
        return titles;
    }

    function makeAlphaItems(): Partial<ActionItem>[]
    {
        // Two sections; titles intentionally not in alpha order.
        return [
            {
                id: "a-1", content: "Charlie task",
                status: "not-started", priority: "high", order: 1,
            },
            {
                id: "a-2", content: "Alpha task",
                status: "not-started", priority: "medium", order: 2,
            },
            {
                id: "a-3", content: "Bravo task",
                status: "not-started", priority: "low", order: 3,
            },
            {
                id: "a-4", content: "Yankee task",
                status: "in-progress", priority: "high", order: 4,
            },
            {
                id: "a-5", content: "Xray task",
                status: "in-progress", priority: "low", order: 5,
            },
        ];
    }

    // ADR-128 amended: alpha sort lives in the primary `setSort` dropdown
    // via the "alpha-asc" / "alpha-desc" SortOption values. The InlineToolbar
    // exposes only expand-all / collapse-all to avoid duplicating the dropdown.

    test("SetSort_AlphaAsc_SortsItemsWithinSections", () =>
    {
        const handle = createActionItems(container, {
            items: makeAlphaItems() as ActionItem[],
        });
        handle.setSort("alpha-asc");
        const titles = getRenderedTitles();
        expect(titles).toEqual([
            "Alpha task", "Bravo task", "Charlie task",
            "Xray task", "Yankee task",
        ]);
        handle.destroy();
    });

    test("SetSort_AlphaDesc_SortsItemsZtoA", () =>
    {
        const handle = createActionItems(container, {
            items: makeAlphaItems() as ActionItem[],
        });
        handle.setSort("alpha-desc");
        const titles = getRenderedTitles();
        expect(titles).toEqual([
            "Charlie task", "Bravo task", "Alpha task",
            "Yankee task", "Xray task",
        ]);
        handle.destroy();
    });

    test("SetSort_AlphaAsc_DoesNotChangeSectionOrder", () =>
    {
        const handle = createActionItems(container, {
            items: makeAlphaItems() as ActionItem[],
        });
        handle.setSort("alpha-asc");
        // Section order is fixed: not-started → in-progress → done
        const sectionEls = container.querySelectorAll(
            ".actionitems-section"
        );
        const statuses = Array.from(sectionEls).map(
            (el) => el.getAttribute("data-status")
        );
        expect(statuses[0]).toBe("not-started");
        expect(statuses[1]).toBe("in-progress");
        handle.destroy();
    });

    test("Toolbar_OnlyExpandAndCollapseButtons", () =>
    {
        // ADR-128 amended: toolbar exposes only expand-all + collapse-all.
        // Sort buttons live in the dropdown, not the InlineToolbar.
        //
        // Read off the RENDERED toolbar rather than the argument list,
        // because a button the component asked for and the toolbar
        // declined to draw is the case worth catching.
        createHandle({ showInlineToolbar: true });
        const root = container.querySelector(".actionitems-header-toolbar");
        const ids = Array.from(root?.querySelectorAll("[data-item-id]") ?? [])
            .map((el) => el.getAttribute("data-item-id"));

        expect(ids).toEqual(["ai-expand-all", "ai-collapse-all"]);
    });

    test("Toolbar_CollapseAllButton_CollapsesEverySection", () =>
    {
        // The claim the old block could not make at all: a USER click
        // on the drawn button reaches the component.
        const handle = createHandle({ showInlineToolbar: true });
        const headers = () => Array.from(container.querySelectorAll(
            ".actionitems-section-header"))
            .map((el) => el.getAttribute("aria-expanded"));

        expect(headers().length).toBeGreaterThan(0);
        expect(headers()).not.toContain("false");

        toolbarButton("ai-collapse-all").click();

        expect(headers()).not.toContain("true");
        handle.destroy();
    });

    test("Toolbar_SurvivesItsOwnClick_SoTheSecondOneStillLands", () =>
    {
        // expandAll and collapseAll both call render(). If a re-render
        // took the toolbar with it, the first click would work and
        // every later one would hit a detached button. Clicking twice
        // is what tells those two apart.
        const handle = createHandle({ showInlineToolbar: true });
        toolbarButton("ai-collapse-all").click();
        toolbarButton("ai-expand-all").click();
        const expanded = Array.from(container.querySelectorAll(
            ".actionitems-section-header"))
            .map((el) => el.getAttribute("aria-expanded"));

        expect(expanded).not.toContain("false");
        handle.destroy();
    });

    test("ExpandAll_FiresOnCollapseStateChange_AllExpanded", () =>
    {
        const cb = vi.fn();
        const handle = createHandle({
            initialCollapsed: "all",
            onCollapseStateChange: cb,
        });
        handle.expandAll();
        expect(cb).toHaveBeenCalledWith("all-expanded");
        handle.destroy();
    });

    test("CollapseAll_FiresOnCollapseStateChange_AllCollapsed", () =>
    {
        const cb = vi.fn();
        const handle = createHandle({ onCollapseStateChange: cb });
        handle.collapseAll();
        expect(cb).toHaveBeenCalledWith("all-collapsed");
        handle.destroy();
    });
});

// ============================================================================
// SURFACE CONTRACT (additive, readiness step 2 B7)
// ============================================================================

/** A complete item, every field ActionItem requires, as an agent writes it. */
function fullItem(
    id: string, content: string, status: ActionItem["status"], extra: Partial<ActionItem> = {}): ActionItem
{
    return {
        id, index: Number(id.replace(/\D/g, "")) || 1, order: Number(id.replace(/\D/g, "")) || 1, content, status,
        tags: [], createdAt: "2026-10-29T10:00:00.000Z", updatedAt: "2026-10-29T10:00:00.000Z", commentCount: 0,
        ...extra,
    };
}

/** The row for an item id. */
function row(id: string): HTMLElement
{
    return container.querySelector<HTMLElement>(`.actionitems-item[data-id="${id}"]`)!;
}

/** Subscribes to a channel and returns what it received. */
function listen(handle: ActionItemsHandle, channel: string): unknown[]
{
    const seen: unknown[] = [];
    handle.on(channel, (p) => seen.push(p));
    return seen;
}

describe("ActionItems surface contract (B7)", () =>
{
    test("On_UnknownChannel_Throws_AndCommentToggleIsHostOnly", () =>
    {
        const handle = createHandle();
        expect(() => handle.on("nope", () => undefined)).toThrow(/unknown channel/);
        expect(() => handle.on("commentToggle", () => undefined)).toThrow(/unknown channel/);
        handle.destroy();
    });

    test("On_ReturnsUnsubscribe_ThatStopsDelivery", () =>
    {
        const handle = createHandle();
        const seen: unknown[] = [];
        const off = handle.on("selection", (p) => seen.push(p));
        handle.setSelection(["ai-1"]);
        off();
        handle.setSelection(["ai-2"]);
        expect(seen).toEqual([["ai-1"]]);
        handle.destroy();
    });

    test("ItemCreate_AddClick_LegacyFirst_ThenAJsonCopy", () =>
    {
        const order: string[] = [];
        let legacyItem: ActionItem | null = null;
        const handle = createHandle({
            onItemCreate: (item) => { order.push("legacy"); legacyItem = item; },
        });
        const seen: unknown[] = [];
        handle.on("itemCreate", (p) => { order.push("channel"); seen.push(p); });

        container.querySelector<HTMLElement>(".actionitems-add")!.click();

        expect(order).toEqual(["legacy", "channel"]);
        expect(seen[0]).toEqual(JSON.parse(JSON.stringify(legacyItem)));
        expect(seen[0]).not.toBe(legacyItem);
        expect(seen[0]).toMatchObject({ content: "", status: "not-started" });
        handle.destroy();
    });

    test("ItemUpdate_ContentEdit_FiresAfterBothLegacyCallbacks", () =>
    {
        const order: string[] = [];
        const handle = createHandle({
            onContentEdit: () => order.push("contentEdit"),
            onItemUpdate: () => order.push("itemUpdate"),
        });
        const seen: unknown[] = [];
        handle.on("itemUpdate", (p) => { order.push("channel"); seen.push(p); });

        row("ai-1").querySelector<HTMLElement>(".actionitems-content")!.click();
        const input = row("ai-1").querySelector<HTMLInputElement>(".actionitems-edit-input")!;
        input.value = "Review the design spec";
        input.dispatchEvent(new Event("blur"));

        expect(order).toEqual(["contentEdit", "itemUpdate", "channel"]);
        expect(seen).toEqual([{ itemId: "ai-1", changes: { content: "Review the design spec" } }]);
        handle.destroy();
    });

    test("ItemUpdate_ClearedValue_IsNull_SoThePayloadStillSaysItChanged", () =>
    {
        const person: ActionItemPerson = { id: "p1", name: "Ada" };
        const handle = createHandle();
        const seen = listen(handle, "itemUpdate");

        handle.setAssignee("ai-1", person);
        handle.setAssignee("ai-1", undefined);

        expect(seen).toEqual([
            { itemId: "ai-1", changes: { assignee: { id: "p1", name: "Ada" } } },
            { itemId: "ai-1", changes: { assignee: null } },
        ]);
        handle.destroy();
    });

    test("StatusChange_StatusClick_CarriesOldAndNewStatus", () =>
    {
        const legacy = vi.fn();
        const handle = createHandle({ onStatusChange: legacy });
        const seen = listen(handle, "statusChange");

        row("ai-1").querySelector<HTMLElement>(".actionitems-status-indicator")!.click();

        expect(legacy).toHaveBeenCalledWith("ai-1", "not-started", "in-progress");
        expect(seen).toEqual([{ itemId: "ai-1", oldStatus: "not-started", newStatus: "in-progress" }]);
        handle.destroy();
    });

    test("ItemReorder_CtrlShiftArrow_CarriesTheNewOrder_AndNullForTopLevel", () =>
    {
        const legacy = vi.fn();
        const handle = createActionItems(container, {
            items: [fullItem("i1", "One", "not-started"), fullItem("i2", "Two", "not-started")],
            onItemReorder: legacy,
        });
        const seen = listen(handle, "itemReorder");

        row("i1").click();
        handle.getElement().dispatchEvent(new KeyboardEvent("keydown",
            { key: "ArrowDown", ctrlKey: true, shiftKey: true, bubbles: true }));

        // #260: the item goes after i2 by the order a drop computes, (2 + 3) / 2. Swapping orders gave it 2 and
        // moved i2 to 1 without reporting i2.
        expect(legacy).toHaveBeenCalledWith("i1", 2.5, undefined);
        expect(seen).toEqual([{ itemId: "i1", newOrder: 2.5, newParentId: null }]);
        expect(handle.getItems().find((i) => i.id === "i2")?.order).toBe(2);
        handle.destroy();
    });

    // #283. Chrome sends a keydown with no key when a person picks a browser autofill entry.
    test("ItemReorder_CtrlShiftArrow_CarriesTheNewOrder_AndNullForTopLevel after a keydown with no key", () =>
    {
        const keyless: unknown[] = [];
        const onKeylessError = (ev: ErrorEvent): void => { keyless.push(ev.error); ev.preventDefault(); };
        window.addEventListener("error", onKeylessError);
        const legacy = vi.fn();
        const handle = createActionItems(container, {
            items: [fullItem("i1", "One", "not-started"), fullItem("i2", "Two", "not-started")],
            onItemReorder: legacy,
        });
        const seen = listen(handle, "itemReorder");

        row("i1").click();
        handle.getElement().dispatchEvent(new Event("keydown", { bubbles: true }));
        window.removeEventListener("error", onKeylessError);
        expect(keyless).toEqual([]);
        handle.getElement().dispatchEvent(new KeyboardEvent("keydown",
            { key: "ArrowDown", ctrlKey: true, shiftKey: true, bubbles: true }));

        // #260: the item goes after i2 by the order a drop computes, (2 + 3) / 2. Swapping orders gave it 2 and
        // moved i2 to 1 without reporting i2.
        expect(legacy).toHaveBeenCalledWith("i1", 2.5, undefined);
        expect(seen).toEqual([{ itemId: "i1", newOrder: 2.5, newParentId: null }]);
        expect(handle.getItems().find((i) => i.id === "i2")?.order).toBe(2);
        handle.destroy();
    });

    test("AssignmentRequest_AssigneeClick_CarriesTheCurrentAssignee", () =>
    {
        const legacy = vi.fn();
        const handle = createActionItems(container, {
            items: [fullItem("i1", "One", "not-started"),
                fullItem("i2", "Two", "not-started", { assignee: { id: "p1", name: "Ada" } })],
            onAssignmentRequest: legacy,
        });
        const seen = listen(handle, "assignmentRequest");

        row("i1").querySelector<HTMLElement>(".actionitems-assignee")!.click();
        row("i2").querySelector<HTMLElement>(".actionitems-assignee")!.click();

        expect(legacy).toHaveBeenCalledTimes(2);
        expect(seen).toEqual([
            { itemId: "i1", currentAssignee: null },
            { itemId: "i2", currentAssignee: { id: "p1", name: "Ada" } },
        ]);
        handle.destroy();
    });

    test("ItemDelete_EmptyNewItemBlurred_CarriesItsId", () =>
    {
        const legacy = vi.fn();
        const handle = createHandle({ onItemDelete: legacy });
        const seen = listen(handle, "itemDelete");

        container.querySelector<HTMLElement>(".actionitems-add")!.click();
        const input = container.querySelector<HTMLInputElement>(".actionitems-edit-input")!;
        const id = input.closest("[data-id]")!.getAttribute("data-id");
        input.dispatchEvent(new Event("blur"));

        expect(legacy).toHaveBeenCalledWith(id);
        expect(seen).toEqual([id]);
        handle.destroy();
    });

    test("BulkDelete_ConfirmedDelete_CarriesTheIds_ThenSelectionEmpties", () =>
    {
        const confirm = vi.spyOn(window, "confirm").mockReturnValue(true);
        const order: string[] = [];
        const handle = createHandle({
            onBulkDelete: () => order.push("legacy:bulkDelete"),
            onSelectionChange: () => order.push("legacy:selection"),
        });
        handle.setSelection(["ai-1", "ai-2"]);
        order.length = 0;
        handle.on("bulkDelete", (p) => order.push(`bulkDelete:${JSON.stringify(p)}`));
        handle.on("selection", (p) => order.push(`selection:${JSON.stringify(p)}`));

        container.querySelector<HTMLElement>(".actionitems-bulk-btn-danger")!.click();

        expect(order).toEqual([
            "legacy:bulkDelete", 'bulkDelete:["ai-1","ai-2"]', "legacy:selection", "selection:[]",
        ]);
        expect(handle.getItems().map((i) => i.id)).toEqual(["ai-3"]);
        confirm.mockRestore();
        handle.destroy();
    });

    test("BulkAssign_AssignClick_CarriesTheSelectedIds", () =>
    {
        const legacy = vi.fn();
        const handle = createHandle({ onBulkAssign: legacy });
        handle.setSelection(["ai-1", "ai-3"]);
        const seen = listen(handle, "bulkAssign");

        const assign = Array.from(container.querySelectorAll<HTMLElement>(".actionitems-bulk-btn"))
            .find((b) => b.textContent === "Assign")!;
        assign.click();

        expect(legacy).toHaveBeenCalledWith(["ai-1", "ai-3"]);
        expect(seen).toEqual([["ai-1", "ai-3"]]);
        handle.destroy();
    });

    test("Selection_RowClicks_CarryTheWholeSelection", () =>
    {
        const legacy = vi.fn();
        const handle = createHandle({ onSelectionChange: legacy });
        const seen = listen(handle, "selection");

        row("ai-1").click();
        row("ai-2").dispatchEvent(new MouseEvent("click", { ctrlKey: true, bubbles: true }));

        expect(legacy.mock.calls).toEqual([[["ai-1"]], [["ai-1", "ai-2"]]]);
        expect(seen).toEqual([["ai-1"], ["ai-1", "ai-2"]]);
        handle.destroy();
    });

    test("Channels_FireWithoutALegacyCallback_AndAThrowingHandlerIsIsolated", () =>
    {
        const handle = createHandle();
        handle.on("statusChange", () => { throw new Error("boom"); });
        const seen = listen(handle, "statusChange");

        row("ai-2").querySelector<HTMLElement>(".actionitems-status-indicator")!.click();

        expect(seen).toEqual([{ itemId: "ai-2", oldStatus: "in-progress", newStatus: "done" }]);
        expect(handle.getItem("ai-2")!.status).toBe("done");
        handle.destroy();
    });

    test("SetData_UnknownSlot_OrBadValue_Throws", () =>
    {
        const handle = createHandle();
        expect(() => handle.setData("rows", [])).toThrow(/unknown slot "rows"/);
        expect(() => handle.setData("items", { id: "x" })).toThrow(/expected an array/);
        expect(() => handle.setData("items", [{ content: "no id" }])).toThrow(/item 0/);
        handle.destroy();
    });

    test("SetData_ReplacesTheList_Silently", () =>
    {
        const spies = {
            onItemCreate: vi.fn(), onItemUpdate: vi.fn(), onItemDelete: vi.fn(), onSelectionChange: vi.fn(),
            onStatusChange: vi.fn(), onItemReorder: vi.fn(), onCollapseStateChange: vi.fn(),
        };
        const handle = createHandle(spies);
        const seen: unknown[] = [];
        for (const c of ["itemCreate", "itemUpdate", "itemDelete", "selection", "statusChange", "itemReorder"])
        {
            handle.on(c, (p) => seen.push(p));
        }

        handle.setData("items", [fullItem("i7", "Agent item", "in-progress"), fullItem("i8", "Other", "done")]);

        expect(handle.getItems().map((i) => i.id)).toEqual(["i7", "i8"]);
        expect(row("i7").textContent).toContain("Agent item");
        expect(row("ai-1")).toBeNull();
        expect(Object.values(spies).every((s) => s.mock.calls.length === 0)).toBe(true);
        expect(seen).toEqual([]);
        handle.destroy();
    });

    test("SetData_KeepsSelectionCollapseSortFilterAndScroll_PruningStaleIds", () =>
    {
        const handle = createHandle();
        handle.setSelection(["ai-1", "ai-2"]);
        handle.toggleSection("done", false);
        handle.setSort("alpha-asc");
        handle.setFilter({ priorities: ["high", "medium", "none"] });
        const body = () => container.querySelector<HTMLElement>(".actionitems-body")!;
        body().scrollTop = 40;

        handle.setData("items", [
            fullItem("ai-2", "Implement login flow", "in-progress", { priority: "medium" }),
            fullItem("ai-9", "New from the agent", "not-started"),
        ]);

        expect(handle.getSelectedIds()).toEqual(["ai-2"]);
        expect(handle.getState()).toEqual({
            selection: ["ai-2"], collapsed: ["done"], sort: "alpha-asc",
            filter: { priorities: ["high", "medium", "none"] }, showArchived: false,
        });
        expect(body().scrollTop).toBe(40);
        handle.destroy();
    });

    test("SetData_AnItemBeingEdited_KeepsTheUsersCopyAndDraft_InTheAgentsPosition", () =>
    {
        const handle = createHandle();
        row("ai-1").querySelector<HTMLElement>(".actionitems-content")!.click();
        row("ai-1").querySelector<HTMLInputElement>(".actionitems-edit-input")!.value = "Review the spec, half typed";

        handle.setData("items", [
            fullItem("ai-9", "New from the agent", "not-started"),
            fullItem("ai-1", "The agent's wording", "done"),
        ]);

        expect(handle.getItems().map((i) => i.id)).toEqual(["ai-9", "ai-1"]);
        expect(handle.getItem("ai-1")).toMatchObject({ content: "Review design spec", status: "not-started" });
        const input = row("ai-1").querySelector<HTMLInputElement>(".actionitems-edit-input")!;
        expect(input.value).toBe("Review the spec, half typed");

        // The edit is still live: committing it reports the user's text.
        const seen = listen(handle, "itemUpdate");
        input.dispatchEvent(new Event("blur"));
        expect(seen).toEqual([{ itemId: "ai-1", changes: { content: "Review the spec, half typed" } }]);
        handle.destroy();
    });

    test("SetData_AnItemBeingEdited_ThatTheListLeavesOut_IsDropped", () =>
    {
        const onItemDelete = vi.fn();
        const handle = createHandle({ onItemDelete });
        container.querySelector<HTMLElement>(".actionitems-add")!.click();

        handle.setData("items", [fullItem("ai-9", "New from the agent", "not-started")]);

        expect(container.querySelector(".actionitems-edit-input")).toBeNull();
        expect(handle.getItems().map((i) => i.id)).toEqual(["ai-9"]);
        expect(onItemDelete).not.toHaveBeenCalled();
        handle.destroy();
    });

    test("GetState_IsJson_AndSetStateRoundTrips_Silently", () =>
    {
        const onSelectionChange = vi.fn();
        const onCollapseStateChange = vi.fn();
        const handle = createHandle({ onSelectionChange, onCollapseStateChange });
        const selection = listen(handle, "selection");

        expect(handle.getState()).toEqual({
            selection: [], collapsed: [], sort: "order", filter: null, showArchived: false,
        });

        const wanted = {
            selection: ["ai-3", "ai-1"], collapsed: ["in-progress", "done"], sort: "priority-desc",
            filter: { statuses: ["not-started", "done"] }, showArchived: true,
        };
        handle.setState(wanted);

        expect(handle.getState()).toEqual(wanted);
        expect(JSON.parse(JSON.stringify(handle.getState()))).toEqual(wanted);
        expect(row("ai-1").classList.contains("actionitems-selected")).toBe(true);
        expect(onSelectionChange).not.toHaveBeenCalled();
        expect(onCollapseStateChange).not.toHaveBeenCalled();
        expect(selection).toEqual([]);

        handle.setState({ filter: null });
        expect(handle.getState().filter).toBeNull();
        expect(handle.getState().sort).toBe("priority-desc");
        handle.destroy();
    });

    test("SetState_PrunesUnknownSelectionIds_AndRefusesBadValues", () =>
    {
        const handle = createHandle();
        handle.setState({ selection: ["ai-2", "gone"] });
        expect(handle.getState().selection).toEqual(["ai-2"]);

        expect(() => handle.setState({ sort: "sideways" })).toThrow(/sort/);
        expect(() => handle.setState({ collapsed: ["later"] })).toThrow(/collapsed/);
        expect(() => handle.setState({ selection: "ai-1" })).toThrow(/selection/);
        expect(() => handle.setState({ filter: ["x"] })).toThrow(/filter/);
        expect(() => handle.setState({ showArchived: "yes" })).toThrow(/showArchived/);
        handle.destroy();
    });
});

// ============================================================================
// TOUCH: A CANCELED DRAG MOVES NOTHING (#181)
// ============================================================================

describe("ActionItems drag on touch", () =>
{
    // TOUCH_EXPERIENCE.md section 9, item 5: pointercancel is an abort.
    test("a canceled drag moves nothing and leaves no copy, and the handle is no HTML drag source", () =>
    {
        const onItemReorder = vi.fn();
        const handle = createHandle({ onItemReorder });
        const grip = container.querySelector<HTMLElement>(".actionitems-drag-handle")!;
        expect(grip.hasAttribute("draggable")).toBe(false);
        grip.setPointerCapture = vi.fn();
        grip.releasePointerCapture = vi.fn();
        grip.hasPointerCapture = () => true;
        const fire = (type: string, y: number): boolean => grip.dispatchEvent(new PointerEvent(type,
            { bubbles: true, cancelable: true, pointerId: 1, pointerType: "touch", clientX: 10, clientY: y }));

        fire("pointerdown", 10);
        fire("pointermove", 80);
        expect(document.querySelector(".actionitems-drag-clone")).not.toBeNull();
        fire("pointercancel", 80);
        expect(document.querySelector(".actionitems-drag-clone")).toBeNull();
        expect(onItemReorder).not.toHaveBeenCalled();

        // The canceled drag let go: a later move draws no copy.
        fire("pointermove", 120);
        expect(document.querySelector(".actionitems-drag-clone")).toBeNull();
        handle.destroy();
    });
});

// ============================================================================
// TOUCH: UNDO AFTER A MOVE (#181)
// ============================================================================

describe("ActionItems undo after a move", () =>
{
    // TOUCH_EXPERIENCE.md section 6.4: an Undo action in a Toast after a move changes saved data. Toast keeps its
    // container for the page, so each test takes the newest Undo.
    const lastUndo = (): HTMLElement =>
    {
        const all = document.querySelectorAll<HTMLElement>(".pvk-toast-action");
        return all[all.length - 1];
    };

    const moveDown = (handle: ActionItemsHandle): void =>
    {
        container.querySelector<HTMLElement>("[data-id='i1']")!.click();
        handle.getElement().dispatchEvent(new KeyboardEvent("keydown",
            { key: "ArrowDown", ctrlKey: true, shiftKey: true, bubbles: true }));
    };

    test("undoMove without toast.js throws at creation", () =>
    {
        const real = window.showToast;
        delete window.showToast;
        try
        {
            expect(() => createActionItems(container, { undoMove: () => Promise.resolve(true) })).toThrow(/Toast/);
        }
        finally
        {
            window.showToast = real;
        }
    });

    test("a move shows a Toast, and Undo puts the order back when the host resolves true", async () =>
    {
        await import("../toast/toast");
        const undoMove = vi.fn(() => Promise.resolve(true));
        const handle = createActionItems(container, {
            items: [fullItem("i1", "One", "not-started"), fullItem("i2", "Two", "not-started")],
            undoMove,
        });
        moveDown(handle);
        expect(handle.getItems().find((i) => i.id === "i1")?.order).toBe(2.5);

        lastUndo().click();
        expect(undoMove).toHaveBeenCalledWith({ itemId: "i1", fromOrder: 1, toOrder: 2.5,
            fromStatus: "not-started", toStatus: "not-started" });
        await Promise.resolve();
        expect(handle.getItems().find((i) => i.id === "i1")?.order).toBe(1);
        handle.destroy();
    });

    test("when the host resolves false, the order stays where the move put it", async () =>
    {
        await import("../toast/toast");
        const handle = createActionItems(container, {
            items: [fullItem("i1", "One", "not-started"), fullItem("i2", "Two", "not-started")],
            undoMove: () => Promise.resolve(false),
        });
        moveDown(handle);
        lastUndo().click();
        await Promise.resolve();
        expect(handle.getItems().find((i) => i.id === "i1")?.order).toBe(2.5);
        handle.destroy();
    });
});
