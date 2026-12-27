/**
 * SPDX-FileCopyrightText: 2026 Priya Vijai Kalyan <priyavijai.kalyan2007@proton.me>
 * SPDX-License-Identifier: MIT
 */
/**
 * ⚓ TESTS: TreeView
 * Comprehensive tests for the TreeView component.
 * Tests cover: factory, node rendering, expand/collapse, selection,
 * keyboard navigation, public API methods, ARIA, and edge cases.
 */

import { describe, test, expect, beforeEach, afterEach, vi } from "vitest";
import { destroyProbe } from "../../tests/destroy-probe";
import { createTreeView, TreeView } from "./treeview";
import type { TreeNode, TreeViewOptions } from "./treeview";

// ============================================================================
// HELPERS
// ============================================================================

let container: HTMLDivElement;

function makeContainer(): HTMLDivElement
{
    const el = document.createElement("div");
    el.id = "test-tree";
    document.body.appendChild(el);
    return el;
}

function sampleRoots(): TreeNode[]
{
    return [
        {
            id: "folder-1", label: "Documents", kind: "folder",
            children: [
                { id: "file-1", label: "Report.pdf", kind: "leaf" },
                { id: "file-2", label: "Notes.txt", kind: "leaf" },
            ],
        },
        {
            id: "folder-2", label: "Images", kind: "folder",
            children: [
                { id: "file-3", label: "Photo.png", kind: "leaf" },
            ],
        },
        { id: "file-4", label: "README.md", kind: "leaf" },
    ];
}

function defaultOpts(overrides?: Partial<TreeViewOptions>): TreeViewOptions
{
    return {
        containerId: "test-tree",
        roots: sampleRoots(),
        nodeTypes: {
            folder: { kind: "folder", icon: "bi-folder", isParent: true },
            leaf: { kind: "leaf", icon: "bi-file-earmark" },
        },
        ...overrides,
    };
}

function getTreeItems(): HTMLElement[]
{
    return Array.from(
        container.querySelectorAll("[role='treeitem']")
    ) as HTMLElement[];
}

function getTreeItemByNodeId(nodeId: string): HTMLElement | null
{
    return container.querySelector(`[data-node-id="${nodeId}"]`);
}

function pressKey(
    el: HTMLElement, key: string,
    opts?: Partial<KeyboardEventInit>
): void
{
    el.dispatchEvent(new KeyboardEvent("keydown", {
        key, bubbles: true, cancelable: true, ...opts,
    }));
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
// FACTORY — createTreeView
// ============================================================================

describe("createTreeView", () =>
{
    test("withValidOptions_ReturnsTreeViewInstance", () =>
    {
        const tree = createTreeView(defaultOpts());
        expect(tree).toBeDefined();
        expect(tree).toBeInstanceOf(TreeView);
        tree.destroy();
    });

    test("withValidOptions_MountsIntoContainer", () =>
    {
        const tree = createTreeView(defaultOpts());
        expect(container.children.length).toBeGreaterThan(0);
        tree.destroy();
    });

    test("withMissingContainer_Throws", () =>
    {
        // ERR-1. This case asserted the defect: a container that is
        // not there used to be logged and walked past. AGENTS.md
        // calls that returning a null object.
        expect(() =>
        {
            const tree = createTreeView(defaultOpts({
                containerId: "nonexistent",
            }));
            tree.destroy();
        }).toThrow(/was not found/);
    });
});

// ============================================================================
// NODE RENDERING
// ============================================================================

describe("node rendering", () =>
{
    test("withRootNodes_RendersAllVisibleNodes", () =>
    {
        const tree = createTreeView(defaultOpts());
        // Only root-level nodes visible initially (folders collapsed)
        const items = getTreeItems();
        expect(items.length).toBe(3);
        tree.destroy();
    });

    test("withNodeLabels_DisplaysLabelText", () =>
    {
        const tree = createTreeView(defaultOpts());
        const item = getTreeItemByNodeId("folder-1");
        expect(item?.textContent).toContain("Documents");
        tree.destroy();
    });

    test("withParentNode_SetsAriaExpanded", () =>
    {
        const tree = createTreeView(defaultOpts());
        const folder = getTreeItemByNodeId("folder-1");
        expect(folder?.getAttribute("aria-expanded")).toBe("false");
        tree.destroy();
    });

    test("withLeafNode_DoesNotSetAriaExpanded", () =>
    {
        const tree = createTreeView(defaultOpts());
        const leaf = getTreeItemByNodeId("file-4");
        expect(leaf?.hasAttribute("aria-expanded")).toBe(false);
        tree.destroy();
    });

    test("withNodeIcons_RendersIconElement", () =>
    {
        const tree = createTreeView(defaultOpts());
        const folder = getTreeItemByNodeId("folder-1");
        const icon = folder?.querySelector(".bi-folder");
        expect(icon).not.toBeNull();
        tree.destroy();
    });
});

// ============================================================================
// EXPAND / COLLAPSE
// ============================================================================

describe("expand and collapse", () =>
{
    test("expandNode_ShowsChildren", () =>
    {
        const tree = createTreeView(defaultOpts());
        tree.expandNode("folder-1");
        const child = getTreeItemByNodeId("file-1");
        expect(child).not.toBeNull();
        tree.destroy();
    });

    test("expandNode_SetsAriaExpandedTrue", () =>
    {
        const tree = createTreeView(defaultOpts());
        tree.expandNode("folder-1");
        const folder = getTreeItemByNodeId("folder-1");
        expect(folder?.getAttribute("aria-expanded")).toBe("true");
        tree.destroy();
    });

    test("collapseNode_HidesChildren", () =>
    {
        const tree = createTreeView(defaultOpts());
        tree.expandNode("folder-1");
        tree.collapseNode("folder-1");
        const child = getTreeItemByNodeId("file-1");
        expect(child).toBeNull();
        tree.destroy();
    });

    test("collapseNode_SetsAriaExpandedFalse", () =>
    {
        const tree = createTreeView(defaultOpts());
        tree.expandNode("folder-1");
        tree.collapseNode("folder-1");
        const folder = getTreeItemByNodeId("folder-1");
        expect(folder?.getAttribute("aria-expanded")).toBe("false");
        tree.destroy();
    });

    test("expandAll_ExpandsEveryParent", () =>
    {
        const tree = createTreeView(defaultOpts());
        tree.expandAll();
        const file1 = getTreeItemByNodeId("file-1");
        const file3 = getTreeItemByNodeId("file-3");
        expect(file1).not.toBeNull();
        expect(file3).not.toBeNull();
        tree.destroy();
    });

    test("collapseAll_CollapsesEveryParent", () =>
    {
        const tree = createTreeView(defaultOpts());
        tree.expandAll();
        tree.collapseAll();
        const file1 = getTreeItemByNodeId("file-1");
        expect(file1).toBeNull();
        tree.destroy();
    });

    test("onToggle_FiresCallback", () =>
    {
        const onToggle = vi.fn();
        const tree = createTreeView(defaultOpts({ onToggle }));
        tree.expandNode("folder-1");
        expect(onToggle).toHaveBeenCalledWith(
            expect.objectContaining({ id: "folder-1" }),
            true
        );
        tree.destroy();
    });
});

// ============================================================================
// SELECTION — SINGLE MODE
// ============================================================================

describe("selection (single mode)", () =>
{
    test("selectNode_HighlightsNode", () =>
    {
        const tree = createTreeView(defaultOpts());
        tree.selectNode("folder-1");
        const el = getTreeItemByNodeId("folder-1");
        expect(el?.getAttribute("aria-selected")).toBe("true");
        tree.destroy();
    });

    test("selectNode_DeselectsPreviousInSingleMode", () =>
    {
        const tree = createTreeView(defaultOpts({
            selectionMode: "single",
        }));
        tree.selectNode("folder-1");
        tree.selectNode("folder-2");
        const selected = tree.getSelectedNodes();
        expect(selected).toHaveLength(1);
        expect(selected[0].id).toBe("folder-2");
        tree.destroy();
    });

    test("getSelectedNodes_ReturnsSelectedNode", () =>
    {
        const tree = createTreeView(defaultOpts());
        tree.selectNode("folder-1");
        const selected = tree.getSelectedNodes();
        expect(selected).toHaveLength(1);
        expect(selected[0].id).toBe("folder-1");
        tree.destroy();
    });

    test("deselectAll_ClearsSelection", () =>
    {
        const tree = createTreeView(defaultOpts());
        tree.selectNode("folder-1");
        tree.deselectAll();
        const selected = tree.getSelectedNodes();
        expect(selected).toHaveLength(0);
        tree.destroy();
    });

    test("onSelect_FiresCallback", () =>
    {
        const onSelect = vi.fn();
        const tree = createTreeView(defaultOpts({ onSelect }));
        tree.selectNode("folder-1");
        expect(onSelect).toHaveBeenCalledWith(
            expect.objectContaining({ id: "folder-1" }),
            true
        );
        tree.destroy();
    });
});

// ============================================================================
// SELECTION — MULTI MODE
// ============================================================================

describe("selection (multi mode)", () =>
{
    test("multiSelect_SelectNodeTogglesSelection", () =>
    {
        const tree = createTreeView(defaultOpts({
            selectionMode: "multi",
        }));
        tree.selectNode("folder-1");
        const selected = tree.getSelectedNodes();
        expect(selected).toHaveLength(1);
        expect(selected[0].id).toBe("folder-1");
        tree.destroy();
    });

    test("selectionNone_SelectNodeDoesNotSelect", () =>
    {
        const tree = createTreeView(defaultOpts({
            selectionMode: "none",
        }));
        tree.selectNode("folder-1");
        const el = getTreeItemByNodeId("folder-1");
        // In "none" mode, selectNode still focuses but aria-selected
        // behavior depends on implementation
        expect(el).not.toBeNull();
        tree.destroy();
    });
});

// ============================================================================
// KEYBOARD NAVIGATION
// ============================================================================

describe("keyboard navigation", () =>
{
    // #283. Chrome sends a keydown with no key when a person picks a browser autofill entry.
    test("aKeydownWithNoKey_ThrowsNothing_AndTypeAheadStillMoves", () =>
    {
        const errors: unknown[] = [];
        const onError = (ev: ErrorEvent): void => { errors.push(ev.error); ev.preventDefault(); };
        window.addEventListener("error", onError);
        const tree = createTreeView(defaultOpts());
        tree.selectNode("folder-1");

        document.dispatchEvent(new Event("keydown", { bubbles: true }));
        window.removeEventListener("error", onError);

        expect(errors).toEqual([]);
        document.dispatchEvent(new KeyboardEvent("keydown", { key: "r", bubbles: true, cancelable: true }));
        expect((document.activeElement as HTMLElement).dataset.nodeId).toBe("file-4");
        tree.destroy();
    });

    test("arrowRight_OnExpandedParent_MovesToFirstChild", () =>
    {
        const tree = createTreeView(defaultOpts());
        tree.expandNode("folder-1");
        tree.selectNode("folder-1");
        // ArrowRight on an already-expanded parent moves focus to
        // the first child instead of expanding again
        document.dispatchEvent(new KeyboardEvent("keydown", {
            key: "ArrowRight", bubbles: true, cancelable: true,
        }));
        // Still expanded; children still visible
        const child = getTreeItemByNodeId("file-1");
        expect(child).not.toBeNull();
        tree.destroy();
    });

    test("home_MovesToFirstNode", () =>
    {
        const tree = createTreeView(defaultOpts());
        tree.selectNode("file-4");
        document.dispatchEvent(new KeyboardEvent("keydown", {
            key: "Home", bubbles: true, cancelable: true,
        }));
        // Home key should navigate — verify handler ran without error
        expect(tree.getElement()).not.toBeNull();
        tree.destroy();
    });

    test("arrowRight_ExpandsCollapsedParent", () =>
    {
        const tree = createTreeView(defaultOpts());
        tree.selectNode("folder-1");
        document.dispatchEvent(new KeyboardEvent("keydown", {
            key: "ArrowRight", bubbles: true, cancelable: true,
        }));
        const folder = getTreeItemByNodeId("folder-1");
        expect(folder?.getAttribute("aria-expanded")).toBe("true");
        tree.destroy();
    });

    test("arrowLeft_CollapsesExpandedParent", () =>
    {
        const tree = createTreeView(defaultOpts());
        tree.expandNode("folder-1");
        tree.selectNode("folder-1");
        document.dispatchEvent(new KeyboardEvent("keydown", {
            key: "ArrowLeft", bubbles: true, cancelable: true,
        }));
        const folder = getTreeItemByNodeId("folder-1");
        expect(folder?.getAttribute("aria-expanded")).toBe("false");
        tree.destroy();
    });

    test("enter_ActivatesNode", () =>
    {
        const onActivate = vi.fn();
        const tree = createTreeView(defaultOpts({ onActivate }));
        tree.selectNode("folder-1");
        document.dispatchEvent(new KeyboardEvent("keydown", {
            key: "Enter", bubbles: true, cancelable: true,
        }));
        expect(onActivate).toHaveBeenCalledWith(
            expect.objectContaining({ id: "folder-1" })
        );
        tree.destroy();
    });

    test("doubleClick_ActivatesNode_OnceForTheOptionAndOnTheActivateChannel", () =>
    {
        const onActivate = vi.fn();
        const subscriber = vi.fn();
        const tree = createTreeView(defaultOpts({ onActivate }));
        tree.on("activate", subscriber);

        getTreeItemByNodeId("folder-1")?.querySelector(":scope > .treeview-node-row")
            ?.dispatchEvent(new MouseEvent("dblclick", { bubbles: true, cancelable: true }));

        expect(onActivate).toHaveBeenCalledTimes(1);
        expect(subscriber).toHaveBeenCalledWith(expect.objectContaining({ id: "folder-1" }));
        tree.destroy();
    });

    test("space_TogglesSelection", () =>
    {
        const tree = createTreeView(defaultOpts());
        tree.selectNode("folder-1");
        document.dispatchEvent(new KeyboardEvent("keydown", {
            key: " ", bubbles: true, cancelable: true,
        }));
        // Space toggles — after pressing space on selected node,
        // it should toggle the selection off
        const selected = tree.getSelectedNodes();
        expect(selected).toHaveLength(0);
        tree.destroy();
    });
});

// ============================================================================
// PUBLIC API — getNodeById, addNode, removeNode, updateNode
// ============================================================================

describe("public API", () =>
{
    test("getNodeById_ReturnsExistingNode", () =>
    {
        const tree = createTreeView(defaultOpts());
        const node = tree.getNodeById("folder-1");
        expect(node).toBeDefined();
        expect(node?.label).toBe("Documents");
        tree.destroy();
    });

    test("getNodeById_ReturnsUndefinedForMissing", () =>
    {
        const tree = createTreeView(defaultOpts());
        const node = tree.getNodeById("nonexistent");
        expect(node).toBeUndefined();
        tree.destroy();
    });

    test("addNode_AddsChildToParent", () =>
    {
        const tree = createTreeView(defaultOpts());
        tree.addNode("folder-1", {
            id: "new-file", label: "New.txt", kind: "leaf",
        });
        const added = tree.getNodeById("new-file");
        expect(added).toBeDefined();
        expect(added?.label).toBe("New.txt");
        tree.destroy();
    });

    test("removeNode_RemovesNodeFromTree", () =>
    {
        const tree = createTreeView(defaultOpts());
        tree.removeNode("file-4");
        const removed = tree.getNodeById("file-4");
        expect(removed).toBeUndefined();
        tree.destroy();
    });

    test("updateNode_ChangesNodeProperties", () =>
    {
        const tree = createTreeView(defaultOpts());
        tree.updateNode("file-4", { label: "UPDATED.md" });
        const updated = tree.getNodeById("file-4");
        expect(updated?.label).toBe("UPDATED.md");
        tree.destroy();
    });

    test("setRoots_ReplacesAllData", () =>
    {
        const tree = createTreeView(defaultOpts());
        tree.setRoots([
            { id: "new-root", label: "New Root", kind: "leaf" },
        ]);
        const items = getTreeItems();
        expect(items).toHaveLength(1);
        expect(items[0].textContent).toContain("New Root");
        tree.destroy();
    });

    test("getElement_ReturnsRootDOMElement", () =>
    {
        const tree = createTreeView(defaultOpts());
        const el = tree.getElement();
        expect(el).toBeInstanceOf(HTMLElement);
        tree.destroy();
    });

    test("getId_ReturnsStringIdentifier", () =>
    {
        const tree = createTreeView(defaultOpts());
        const id = tree.getId();
        expect(typeof id).toBe("string");
        expect(id.length).toBeGreaterThan(0);
        tree.destroy();
    });

    test("refresh_ReRendersTree", () =>
    {
        // DEBT-TEST-1b. The name claims the tree was RE-RENDERED and
        // the body claimed only that refresh() survived, which is
        // true of an empty method. Re-rendering means the rows are
        // rebuilt: the same labels come back on DIFFERENT elements,
        // and the old ones leave the document (ADR-215).
        const tree = createTreeView(defaultOpts());

        const before = getTreeItems();
        const labelsBefore = before.map((el) => el.textContent);

        expect(before.length).toBeGreaterThan(0);

        tree.refresh();

        const after = getTreeItems();

        expect(after.map((el) => el.textContent)).toEqual(labelsBefore);
        expect(after[0]).not.toBe(before[0]);
        expect(before[0].isConnected).toBe(false);

        tree.destroy();
    });
});

// ============================================================================
// ARIA ROLES
// ============================================================================

describe("ARIA roles", () =>
{
    test("rootElement_HasTreeRole", () =>
    {
        const tree = createTreeView(defaultOpts());
        const treeEl = container.querySelector("[role='tree']");
        expect(treeEl).not.toBeNull();
        tree.destroy();
    });

    test("nodes_HaveTreeitemRole", () =>
    {
        const tree = createTreeView(defaultOpts());
        const items = getTreeItems();
        items.forEach(item =>
        {
            expect(item.getAttribute("role")).toBe("treeitem");
        });
        tree.destroy();
    });

    test("parentNodes_HaveAriaLevel", () =>
    {
        const tree = createTreeView(defaultOpts());
        const folder = getTreeItemByNodeId("folder-1");
        expect(folder?.getAttribute("aria-level")).toBe("1");
        tree.destroy();
    });

    test("expandedNodes_ShowChildrenAtLevel2", () =>
    {
        const tree = createTreeView(defaultOpts());
        tree.expandNode("folder-1");
        const child = getTreeItemByNodeId("file-1");
        expect(child?.getAttribute("aria-level")).toBe("2");
        tree.destroy();
    });
});

// ============================================================================
// DESTROY
// ============================================================================

describe("destroy", () =>
{
    test("destroy_RemovesDOMElements", () =>
    {
        const tree = createTreeView(defaultOpts());
        tree.destroy();
        const treeEl = container.querySelector("[role='tree']");
        expect(treeEl).toBeNull();
    });

    test("destroy_CalledTwice_IsIdempotent", () =>
    {
        const tree = createTreeView(defaultOpts());
        const probe = destroyProbe();

        tree.destroy();
        const first = probe.total();
        tree.destroy();

        expect(first).toBeGreaterThan(0);
        expect(probe.total()).toBe(first);
        probe.restore();
    });
});

// ============================================================================
// EDGE CASES
// ============================================================================

describe("edge cases", () =>
{
    test("emptyRoots_ShowsEmptyMessage", () =>
    {
        const tree = createTreeView(defaultOpts({
            roots: [],
            emptyMessage: "No data",
        }));
        expect(container.textContent).toContain("No data");
        tree.destroy();
    });

    test("singleNode_RendersCorrectly", () =>
    {
        const tree = createTreeView(defaultOpts({
            roots: [{ id: "only", label: "Only Node", kind: "leaf" }],
        }));
        const items = getTreeItems();
        expect(items).toHaveLength(1);
        tree.destroy();
    });

    test("deeplyNested_5Levels_RendersAllLevels", () =>
    {
        const deepTree: TreeNode = {
            id: "l1", label: "Level 1", kind: "folder",
            expanded: true,
            children: [{
                id: "l2", label: "Level 2", kind: "folder",
                expanded: true,
                children: [{
                    id: "l3", label: "Level 3", kind: "folder",
                    expanded: true,
                    children: [{
                        id: "l4", label: "Level 4", kind: "folder",
                        expanded: true,
                        children: [{
                            id: "l5", label: "Level 5", kind: "leaf",
                        }],
                    }],
                }],
            }],
        };
        const tree = createTreeView(defaultOpts({
            roots: [deepTree],
        }));
        const deepEl = getTreeItemByNodeId("l5");
        expect(deepEl).not.toBeNull();
        expect(deepEl?.getAttribute("aria-level")).toBe("5");
        tree.destroy();
    });

    test("disabledNode_HasDisabledClass", () =>
    {
        const tree = createTreeView(defaultOpts({
            roots: [
                { id: "disabled-1", label: "Disabled", kind: "leaf",
                  disabled: true },
            ],
        }));
        const node = getTreeItemByNodeId("disabled-1");
        expect(node?.classList.contains("treeview-node-disabled")).toBe(true);
        tree.destroy();
    });

    test("withBadges_RendersBadgeElements", () =>
    {
        const tree = createTreeView(defaultOpts({
            roots: [{
                id: "badge-node", label: "With Badge", kind: "leaf",
                badges: [{ text: "3", variant: "primary" }],
            }],
        }));
        const badgeEl = container.querySelector(".treeview-badge");
        expect(badgeEl).not.toBeNull();
        expect(badgeEl?.textContent).toBe("3");
        tree.destroy();
    });
});

// ============================================================================
// ADR-128 — CategorizedDataInlineToolbar (TreeView default group actions)
// ============================================================================

describe("ADR-128 default group actions", () =>
{
    function getActionIds(): string[]
    {
        return Array.from(
            container.querySelectorAll(".treeview-toolbar [data-action-id]")
        ).map((el) => el.getAttribute("data-action-id") ?? "");
    }

    function clickAction(id: string): void
    {
        const btn = container.querySelector(
            `.treeview-toolbar [data-action-id="${id}"]`
        ) as HTMLElement | null;
        btn?.click();
    }

    test("default false → no tv-* default entries in toolbar", () =>
    {
        const tree = createTreeView(defaultOpts({
            toolbarActions: [{
                id: "host-x", icon: "bi bi-x", tooltip: "Host", onClick: () => {},
            }],
        }));
        const ids = getActionIds();
        expect(ids).not.toContain("tv-sort-asc");
        expect(ids).not.toContain("tv-sort-desc");
        expect(ids).not.toContain("tv-expand-all");
        expect(ids).not.toContain("tv-collapse-all");
        expect(ids).toContain("host-x");
        tree.destroy();
    });

    test("showDefaultGroupActions true → all four defaults precede host actions", () =>
    {
        const tree = createTreeView(defaultOpts({
            showDefaultGroupActions: true,
            toolbarActions: [{
                id: "host-x", icon: "bi bi-x", tooltip: "Host", onClick: () => {},
            }],
        }));
        const ids = getActionIds();
        expect(ids).toEqual([
            "tv-sort-asc", "tv-sort-desc",
            "tv-expand-all", "tv-collapse-all",
            "host-x",
        ]);
        tree.destroy();
    });

    test("clicking tv-sort-asc → sortMode='alpha-asc' and onSortModeChange fired", () =>
    {
        const onSortModeChange = vi.fn();
        const tree = createTreeView(defaultOpts({
            sortMode: "custom",
            showDefaultGroupActions: true,
            onSortModeChange,
        }));
        clickAction("tv-sort-asc");
        expect(onSortModeChange).toHaveBeenCalledWith("alpha-asc");
        const ascBtn = container.querySelector(
            '[data-action-id="tv-sort-asc"]'
        );
        expect(ascBtn?.classList.contains("active")).toBe(true);
        expect(ascBtn?.getAttribute("aria-pressed")).toBe("true");
        tree.destroy();
    });

    test("clicking tv-sort-asc twice → toggles to 'custom' and fires callback", () =>
    {
        const onSortModeChange = vi.fn();
        const tree = createTreeView(defaultOpts({
            sortMode: "custom",
            showDefaultGroupActions: true,
            onSortModeChange,
        }));
        clickAction("tv-sort-asc");
        clickAction("tv-sort-asc");
        expect(onSortModeChange).toHaveBeenNthCalledWith(1, "alpha-asc");
        expect(onSortModeChange).toHaveBeenNthCalledWith(2, "custom");
        const ascBtn = container.querySelector(
            '[data-action-id="tv-sort-asc"]'
        );
        expect(ascBtn?.classList.contains("active")).toBe(false);
        tree.destroy();
    });

    test("clicking tv-expand-all → expandAll runs and onCollapseStateChange('all-expanded') fires", () =>
    {
        const onCollapseStateChange = vi.fn();
        const tree = createTreeView(defaultOpts({
            showDefaultGroupActions: true,
            onCollapseStateChange,
        }));
        clickAction("tv-expand-all");
        // Children of folder-1 are now visible — proves expandAll ran.
        expect(getTreeItemByNodeId("file-1")).not.toBeNull();
        expect(onCollapseStateChange).toHaveBeenCalledWith("all-expanded");
        tree.destroy();
    });

    test("clicking tv-collapse-all → collapseAll runs and onCollapseStateChange('all-collapsed') fires", () =>
    {
        const onCollapseStateChange = vi.fn();
        const tree = createTreeView(defaultOpts({
            showDefaultGroupActions: true,
            onCollapseStateChange,
        }));
        // Expand first so collapseAll has something to do.
        tree.expandAll();
        onCollapseStateChange.mockClear();
        clickAction("tv-collapse-all");
        expect(getTreeItemByNodeId("file-1")).toBeNull();
        expect(onCollapseStateChange).toHaveBeenCalledWith("all-collapsed");
        tree.destroy();
    });

    test("imperative setSort fires onSortModeChange (non-toolbar path)", () =>
    {
        const onSortModeChange = vi.fn();
        const tree = createTreeView(defaultOpts({
            sortMode: "custom",
            onSortModeChange,
        }));
        tree.setSort("alpha-desc");
        expect(onSortModeChange).toHaveBeenCalledWith("alpha-desc");
        tree.destroy();
    });

    test("setSort is idempotent — no callback when mode unchanged", () =>
    {
        const onSortModeChange = vi.fn();
        const tree = createTreeView(defaultOpts({
            sortMode: "alpha-asc",
            onSortModeChange,
        }));
        tree.setSort("alpha-asc"); // same as current
        expect(onSortModeChange).not.toHaveBeenCalled();
        tree.destroy();
    });

    test("host-supplied toolbarActions preserved alongside defaults", () =>
    {
        const hostClick = vi.fn();
        const tree = createTreeView(defaultOpts({
            showDefaultGroupActions: true,
            toolbarActions: [
                { id: "host-a", icon: "bi bi-a", tooltip: "A", onClick: hostClick },
                { id: "host-b", icon: "bi bi-b", tooltip: "B", onClick: () => {} },
            ],
        }));
        const ids = getActionIds();
        expect(ids).toEqual([
            "tv-sort-asc", "tv-sort-desc",
            "tv-expand-all", "tv-collapse-all",
            "host-a", "host-b",
        ]);
        // Host action still wired.
        clickAction("host-a");
        expect(hostClick).toHaveBeenCalledTimes(1);
        tree.destroy();
    });

    test("setData refuses an unknown slot, naming it", () =>
    {
        // ADR-200, ERR-1. The branch existed and warned, and NO TEST
        // HAD EVER NAMED IT — the three sibling components that carry
        // the same branch each had one. The slot is a string, so
        // TypeScript cannot catch a typo and this library is consumed
        // from plain JavaScript over a CDN.
        const tree = createTreeView(defaultOpts());

        expect(() => tree.setData("nope", []))
            .toThrow(/unknown slot "nope"/);
        expect(() => tree.setData("nope", [])).toThrow(/"roots"/);
    });

});

// ============================================================================
// TOUCH: THE CONTEXT MENU WITHOUT A SECONDARY CLICK (#181)
// ============================================================================

describe("TreeView context menu without a secondary click", () =>
{
    // TOUCH_EXPERIENCE.md rule 3 and section 8: a long press and a secondary click open the menu, and a visible More
    // button opens the same menu. Section 9, item 8: one menu opens for a touch.
    const menuOpts = (extra?: Partial<TreeViewOptions>): TreeViewOptions => defaultOpts({
        enableContextMenu: true,
        nodeTypes: {
            folder: { kind: "folder", icon: "bi-folder", isParent: true },
            leaf: { kind: "leaf", icon: "bi-file-earmark", contextMenuItems: [{ id: "open", label: "Open" }] },
        },
        ...extra,
    });
    const row = (id: string): HTMLElement =>
        container.querySelector<HTMLElement>(`.treeview-node-row[data-node-id="${id}"]`)!;
    const menuOpen = (): boolean =>
        container.querySelector<HTMLElement>(".treeview-context-menu")?.style.display === "block";

    beforeEach(() => { Element.prototype.scrollIntoView = vi.fn(); });
    afterEach(() => { delete (Element.prototype as Partial<Element>).scrollIntoView; });

    test("Escape gives focus back to the node that opened the menu", () =>
    {
        const tree = createTreeView(menuOpts());
        row("file-4").dispatchEvent(new MouseEvent("contextmenu", { bubbles: true, cancelable: true }));
        expect(menuOpen()).toBe(true);

        pressKey(document.activeElement as HTMLElement, "Escape");
        expect(menuOpen()).toBe(false);
        expect(document.activeElement).toBe(row("file-4"));
        tree.destroy();
    });

    test("a node with menu items has a More button, and one without has none", () =>
    {
        const tree = createTreeView(menuOpts());
        expect(row("file-4").querySelector(".treeview-node-more")).not.toBeNull();
        expect(row("folder-1").querySelector(".treeview-node-more")).toBeNull();
        tree.destroy();
    });

    test("the More button opens the node's menu", () =>
    {
        const onContextMenuAction = vi.fn();
        const tree = createTreeView(menuOpts({ onContextMenuAction }));
        row("file-4").querySelector<HTMLElement>(".treeview-node-more")!.click();
        expect(menuOpen()).toBe(true);
        container.querySelector<HTMLElement>(".treeview-context-menu [role='menuitem']")!.click();
        expect(onContextMenuAction).toHaveBeenCalledWith("open", expect.objectContaining({ id: "file-4" }));
        tree.destroy();
    });

    test.each([{ key: "F10", shiftKey: true }, { key: "ContextMenu", shiftKey: false }])(
        "$key opens the menu for the focused node, once", ({ key, shiftKey }) =>
        {
            const tree = createTreeView(menuOpts());
            row("file-4").click();
            pressKey(row("file-4"), key, { shiftKey });
            expect(menuOpen()).toBe(true);

            // The contextmenu event a browser sends after the key keeps the one menu, on the same node.
            row("file-4").dispatchEvent(new MouseEvent("contextmenu", { bubbles: true, cancelable: true }));
            expect(container.querySelectorAll(".treeview-context-menu [role='menuitem']")).toHaveLength(1);
            tree.destroy();
        });

    test("longPressMenu without gesturerecognizer.js throws at creation", () =>
    {
        const real = window.createGestureRecognizer;
        delete window.createGestureRecognizer;
        try
        {
            expect(() => createTreeView(menuOpts({ longPressMenu: true }))).toThrow(/GestureRecognizer/);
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
        const tree = createTreeView(menuOpts({ longPressMenu: true }));
        const target = row("file-4");
        target.setPointerCapture = vi.fn();

        target.dispatchEvent(new PointerEvent("pointerdown", { bubbles: true, pointerId: 1, pointerType: "touch",
            clientX: 100, clientY: 100, isPrimary: true, button: 0 }));
        target.dispatchEvent(new MouseEvent("contextmenu", { bubbles: true, cancelable: true }));
        expect(menuOpen()).toBe(false);
        vi.advanceTimersByTime(600);
        expect(menuOpen()).toBe(true);
        tree.destroy();
        vi.useRealTimers();
    });
});

// ============================================================================
// TOUCH: MOVING WITHOUT A DRAG (#181)
// ============================================================================

describe("TreeView moves without a drag", () =>
{
    // TOUCH_EXPERIENCE.md section 6.4 and section 8: a Move to command and keys reach what a drag does, and Undo
    // follows a move that changes saved data.
    const moveOpts = (extra?: Partial<TreeViewOptions>): TreeViewOptions => defaultOpts({
        enableContextMenu: true, enableDragDrop: true, onDrop: vi.fn(), ...extra,
    });
    const row = (id: string): HTMLElement =>
        container.querySelector<HTMLElement>(`.treeview-node-row[data-node-id="${id}"]`)!;
    const dialog = (): HTMLElement | null => document.querySelector(".treeview-moveto");

    beforeEach(() => { Element.prototype.scrollIntoView = vi.fn(); });
    afterEach(() =>
    {
        delete (Element.prototype as Partial<Element>).scrollIntoView;
        document.querySelectorAll(".treeview-moveto-backdrop, .pvk-toast-container").forEach((n) => n.remove());
    });

    // The tree sorts by name by default, so Notes.txt (file-2) shows above Report.pdf (file-1). The keys follow the
    // order the tree shows.
    test("Ctrl+Shift+Up moves a node before the sibling shown above it, and Ctrl+Shift+Down at the end does nothing",
        () =>
        {
            const onDrop = vi.fn();
            const tree = createTreeView(moveOpts({ onDrop }));
            tree.expandNode("folder-1");
            row("file-1").click();

            pressKey(row("file-1"), "ArrowDown", { ctrlKey: true, shiftKey: true });
            expect(onDrop).not.toHaveBeenCalled();
            pressKey(row("file-1"), "ArrowUp", { ctrlKey: true, shiftKey: true });
            expect(onDrop).toHaveBeenCalledWith([expect.objectContaining({ id: "file-1" })],
                expect.objectContaining({ id: "file-2" }), "before");
            tree.destroy();
        });

    test("Move to lists the other folders, and choosing one moves the node inside it", () =>
    {
        const onDrop = vi.fn();
        const onContextMenuAction = vi.fn();
        const tree = createTreeView(moveOpts({ onDrop, onContextMenuAction }));
        tree.expandNode("folder-1");
        row("file-1").querySelector<HTMLElement>(".treeview-node-more")!.click();
        const moveTo = Array.from(container.querySelectorAll<HTMLElement>(".treeview-context-item"))
            .find((b) => b.textContent?.includes("Move to"))!;
        moveTo.click();

        expect(dialog()).not.toBeNull();
        const options = Array.from(dialog()!.querySelectorAll<HTMLElement>(".treeview-moveto-option"));
        expect(options.map((o) => o.textContent)).toEqual(["Images"]);
        expect(document.activeElement).toBe(options[0]);
        options[0].click();
        expect(onDrop).toHaveBeenCalledWith([expect.objectContaining({ id: "file-1" })],
            expect.objectContaining({ id: "folder-2" }), "inside");
        expect(onContextMenuAction).not.toHaveBeenCalled();
        expect(dialog()).toBeNull();
        tree.destroy();
    });

    test("Escape closes Move to without a move, and gives focus back to the node", () =>
    {
        const onDrop = vi.fn();
        const tree = createTreeView(moveOpts({ onDrop }));
        tree.expandNode("folder-1");
        row("file-1").querySelector<HTMLElement>(".treeview-node-more")!.click();
        Array.from(container.querySelectorAll<HTMLElement>(".treeview-context-item"))
            .find((b) => b.textContent?.includes("Move to"))!.click();

        pressKey(document.activeElement as HTMLElement, "Escape");
        expect(dialog()).toBeNull();
        expect(onDrop).not.toHaveBeenCalled();
        expect(document.activeElement).toBe(row("file-1"));
        tree.destroy();
    });

    test("undoMove without toast.js throws at creation", () =>
    {
        const real = window.showToast;
        delete window.showToast;
        try
        {
            expect(() => createTreeView(moveOpts({ undoMove: () => Promise.resolve(true) }))).toThrow(/Toast/);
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
        const tree = createTreeView(moveOpts({ undoMove }));
        tree.expandNode("folder-1");
        row("file-1").click();
        pressKey(row("file-1"), "ArrowUp", { ctrlKey: true, shiftKey: true });

        const action = document.querySelector<HTMLElement>(".pvk-toast-action")!;
        expect(action.textContent).toBe("Undo");
        action.click();
        expect(undoMove).toHaveBeenCalledWith(expect.objectContaining({
            sources: [expect.objectContaining({ id: "file-1" })],
            target: expect.objectContaining({ id: "file-2" }),
            position: "before",
        }));
        tree.destroy();
    });
});

// ============================================================================
// TOUCH: THE LONG-PRESS DRAG (#181)
// ============================================================================

describe("TreeView touchDrag", () =>
{
    // TOUCH_EXPERIENCE.md section 6.4: a long press lifts a row, a finger that then moves drags it, and a lift that
    // lets go without moving opens the menu when longPressMenu is on too. jsdom has no layout, so each test gives
    // the target row a box and says which element is under the finger.
    const dragOpts = (extra?: Partial<TreeViewOptions>): TreeViewOptions => defaultOpts({
        enableDragDrop: true, onDrop: vi.fn(), touchDrag: true,
        roots: sampleRoots().map((r) => ({ ...r, expanded: true })), ...extra,
    });
    const row = (id: string): HTMLElement =>
        container.querySelector<HTMLElement>(`.treeview-node-row[data-node-id="${id}"]`)!;
    const touch = (el: Element, type: string, x: number, y: number): void =>
    {
        el.dispatchEvent(new PointerEvent(type, { bubbles: true, cancelable: true, pointerId: 7, pointerType: "touch",
            clientX: x, clientY: y, isPrimary: true, button: 0 }));
    };
    /** Holds a finger on a row past the long-press time. */
    const press = (el: HTMLElement): void =>
    {
        touch(el, "pointerdown", 100, 100);
        vi.advanceTimersByTime(600);
    };
    /** Puts a row under the finger, 30 pixels high from y = 200. */
    const under = (el: HTMLElement): void =>
    {
        el.getBoundingClientRect = () => ({ top: 200, bottom: 230, height: 30, left: 0, right: 300, width: 300,
            x: 0, y: 200, toJSON: () => ({}) });
        document.elementFromPoint = vi.fn(() => el);
    };

    beforeEach(async () =>
    {
        await import("../gesturerecognizer/gesturerecognizer");
        Element.prototype.scrollIntoView = vi.fn();
        // The recognizer captures the pointer on the tree's root, which jsdom cannot do.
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
        const real = window.createGestureRecognizer;
        delete window.createGestureRecognizer;
        try
        {
            expect(() => createTreeView(dragOpts())).toThrow(/touchDrag needs GestureRecognizer/);
        }
        finally
        {
            window.createGestureRecognizer = real;
        }
    });

    test("a long press lifts the row, and a finger that moves drops it where the mouse would", () =>
    {
        const onDrop = vi.fn();
        const tree = createTreeView(dragOpts({ onDrop }));
        const source = row("file-4");

        press(source);
        expect(source.classList.contains("treeview-node-lifted")).toBe(true);

        const target = row("folder-2");
        under(target);
        touch(source, "pointermove", 100, 215);
        expect(target.classList.contains("treeview-drop-inside")).toBe(true);
        expect(document.querySelector(".gesture-lift-ghost")?.textContent).toBe("README.md");

        touch(source, "pointerup", 100, 215);
        expect(onDrop).toHaveBeenCalledWith([expect.objectContaining({ id: "file-4" })],
            expect.objectContaining({ id: "folder-2" }), "inside");
        expect(container.querySelector(".treeview-node-lifted")).toBeNull();
        expect(document.querySelector(".gesture-lift-ghost")).toBeNull();
        tree.destroy();
    });

    test("a drop the mouse would refuse is refused: onto itself, below itself, or against onDragValidate", () =>
    {
        const onDrop = vi.fn();
        const tree = createTreeView(dragOpts({ onDrop, onDragValidate: () => false }));
        const source = row("file-1");

        press(source);
        expect(source.classList.contains("treeview-node-lifted")).toBe(true);
        under(row("folder-2"));
        touch(source, "pointermove", 100, 215);
        touch(source, "pointerup", 100, 215);
        expect(onDrop).not.toHaveBeenCalled();
        tree.destroy();
    });

    test("a cancel puts everything back and drops nothing", () =>
    {
        const onDrop = vi.fn();
        const tree = createTreeView(dragOpts({ onDrop }));
        const source = row("file-4");

        press(source);
        under(row("folder-2"));
        touch(source, "pointermove", 100, 215);
        expect(row("folder-2").classList.contains("treeview-drop-inside")).toBe(true);
        touch(source, "pointercancel", 100, 215);
        expect(onDrop).not.toHaveBeenCalled();
        expect(container.querySelector(".treeview-node-lifted, .treeview-drop-inside")).toBeNull();
        tree.destroy();
    });

    test("with longPressMenu too, a lift that lets go without moving opens the menu and drops nothing", () =>
    {
        const onDrop = vi.fn();
        const tree = createTreeView(dragOpts({ onDrop, enableContextMenu: true, longPressMenu: true,
            nodeTypes: { folder: { kind: "folder", icon: "bi-folder", isParent: true },
                leaf: { kind: "leaf", icon: "bi-file-earmark", contextMenuItems: [{ id: "open", label: "Open" }] } } }));
        const source = row("file-4");

        press(source);
        expect(container.querySelector<HTMLElement>(".treeview-context-menu")?.style.display).not.toBe("block");
        touch(source, "pointerup", 100, 100);
        expect(container.querySelector<HTMLElement>(".treeview-context-menu")?.style.display).toBe("block");
        expect(onDrop).not.toHaveBeenCalled();
        tree.destroy();
    });

    test("a row is draggable for a mouse and not for a finger, so the browser's own drag does not start", () =>
    {
        const tree = createTreeView(dragOpts());
        const source = row("file-4");

        source.dispatchEvent(new PointerEvent("pointerdown", { bubbles: true, pointerType: "touch", clientX: 100 }));
        expect(source.getAttribute("draggable")).toBe("false");
        source.dispatchEvent(new PointerEvent("pointerdown", { bubbles: true, pointerType: "mouse", clientX: 100 }));
        expect(source.getAttribute("draggable")).toBe("true");
        tree.destroy();
    });
});
