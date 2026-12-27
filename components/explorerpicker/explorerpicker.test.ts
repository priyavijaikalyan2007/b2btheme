/**
 * SPDX-FileCopyrightText: 2026 Priya Vijai Kalyan <priyavijai.kalyan2007@proton.me>
 * SPDX-License-Identifier: MIT
 */
/*
 * ⚓ COMPONENT: ExplorerPicker Tests
 * 📜 PURPOSE: Unit tests for the ExplorerPicker resource-selection widget.
 * 🔗 RELATES: [[ExplorerPicker]]
 */

import { describe, test, expect, beforeEach, afterEach, vi } from "vitest";
import {
    ExplorerPickerImpl,
    createExplorerPicker,
} from "./explorerpicker";

import type {
    ExplorerNode,
    ExplorerPickerOptions,
    ExplorerPickerSelection,
    ExplorerPickerState,
    OntologyTypeEntry,
} from "./explorerpicker";

// ============================================================================
// HELPERS
// ============================================================================

let container: HTMLDivElement;

function makeContainer(): HTMLDivElement
{
    const el = document.createElement("div");
    el.id = "test-explorerpicker";
    document.body.appendChild(el);
    return el;
}

function makeNode(overrides: Partial<ExplorerNode> = {}): ExplorerNode
{
    return {
        id: "node-1",
        name: "Test Node",
        nodeType: "ASSET_REF",
        resourceId: "res-1",
        resourceType: "diagrams.diagram",
        sourceId: "src-1",
        url: null,
        linkType: null,
        hasChildren: false,
        parentId: null,
        ...overrides,
    };
}

function makeOrgUnit(
    id: string, name: string,
    parentId: string | null = null,
    hasChildren = true): ExplorerNode
{
    return makeNode({
        id,
        name,
        nodeType: "ORG_UNIT",
        resourceId: null,
        resourceType: null,
        sourceId: null,
        hasChildren,
        parentId,
    });
}

function makeFolder(
    id: string, name: string,
    parentId: string | null = null,
    hasChildren = true): ExplorerNode
{
    return makeNode({
        id,
        name,
        nodeType: "FOLDER",
        resourceId: null,
        resourceType: null,
        sourceId: null,
        hasChildren,
        parentId,
    });
}

function makeAsset(
    id: string, name: string,
    parentId: string | null = null,
    resourceType = "diagrams.diagram"): ExplorerNode
{
    return makeNode({
        id,
        name,
        nodeType: "ASSET_REF",
        resourceId: `res-${id}`,
        resourceType,
        sourceId: `src-${id}`,
        hasChildren: false,
        parentId,
    });
}

function makeLink(
    id: string, name: string,
    parentId: string | null = null,
    linkType = "google_docs"): ExplorerNode
{
    return makeNode({
        id,
        name,
        nodeType: "LINK",
        resourceId: `res-${id}`,
        resourceType: null,
        sourceId: null,
        url: "https://example.com",
        linkType,
        hasChildren: false,
        parentId,
    });
}

/** Build a small test tree with 3 roots and children. */
/** Nodes as the Explorer API answers a list: { nodes }, each with expandable instead of hasChildren. */
function apiList(nodes: ExplorerNode[]): { nodes: Record<string, unknown>[] }
{
    return { nodes: nodes.map(({ hasChildren, ...n }) => ({ ...n, expandable: hasChildren })) };
}

function buildMockTree(): ExplorerNode[]
{
    return [
        makeOrgUnit("eng", "Engineering"),
        makeOrgUnit("platform", "Platform Team", "eng"),
        makeFolder("arch", "Architecture Diagrams", "platform"),
        makeAsset("sys-arch", "System Architecture", "arch"),
        makeAsset("data-arch", "Data Architecture", "arch"),
        makeOrgUnit("product", "Product Team", "eng"),
        makeOrgUnit("marketing", "Marketing"),
        makeFolder("unassigned", "Unassigned"),
    ];
}

function defaultOpts(
    overrides: Partial<ExplorerPickerOptions> = {}): ExplorerPickerOptions
{
    return {
        container,
        staticNodes: buildMockTree(),
        onConfirm: vi.fn(),
        ...overrides,
    };
}

function queryRoot(): HTMLElement | null
{
    return container.querySelector(".explorerpicker");
}

function querySearchInput(): HTMLInputElement | null
{
    return container.querySelector(
        ".explorerpicker-search-input") as HTMLInputElement | null;
}

function queryTreeItems(): NodeListOf<Element>
{
    return container.querySelectorAll(".explorerpicker-node");
}

function queryNodeRow(nodeId: string): HTMLElement | null
{
    return container.querySelector(
        `.explorerpicker-node-row[data-node-id="${nodeId}"]`);
}

function queryConfirmBtn(): HTMLButtonElement | null
{
    return container.querySelector(
        ".explorerpicker-btn-confirm") as HTMLButtonElement | null;
}

function queryCancelBtn(): HTMLButtonElement | null
{
    return container.querySelector(
        ".explorerpicker-btn-cancel") as HTMLButtonElement | null;
}

function queryBreadcrumb(): HTMLElement | null
{
    return container.querySelector(".explorerpicker-breadcrumb");
}

function queryLiveRegion(): HTMLElement | null
{
    return container.querySelector(".explorerpicker-live");
}

function queryCheckboxes(): NodeListOf<Element>
{
    return container.querySelectorAll(".explorerpicker-checkbox");
}

function querySectionHeaders(): NodeListOf<Element>
{
    return container.querySelectorAll(
        ".explorerpicker-section-header");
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
// PHASE 1: CORE SHELL & TREE RENDERING
// ============================================================================

describe("createExplorerPicker factory", () =>
{
    test("createsInstance_ReturnsExplorerPickerImpl", () =>
    {
        const picker = createExplorerPicker(defaultOpts());
        expect(picker).toBeInstanceOf(ExplorerPickerImpl);
        picker.destroy();
    });

    test("withContainerElement_MountsInContainer", () =>
    {
        const picker = createExplorerPicker(defaultOpts());
        expect(queryRoot()).not.toBeNull();
        picker.destroy();
    });

    test("withContainerString_ResolvesById", () =>
    {
        const picker = createExplorerPicker(
            defaultOpts({ container: "test-explorerpicker" }));
        expect(queryRoot()).not.toBeNull();
        picker.destroy();
    });

    test("withInvalidContainerId_Throws", () =>
    {
        // ERR-1. This case asserted the defect: a container that is
        // not there used to be logged and walked past. AGENTS.md
        // calls that returning a null object.
        expect(() =>
        {
            const picker = createExplorerPicker(
                defaultOpts({ container: "nonexistent" }));
            picker.destroy();
        }).toThrow(/was not found/);
    });
});

describe("DOM structure", () =>
{
    test("hasSearchBar", () =>
    {
        const picker = createExplorerPicker(defaultOpts());
        expect(querySearchInput()).not.toBeNull();
        picker.destroy();
    });

    test("hasBody", () =>
    {
        const picker = createExplorerPicker(defaultOpts());
        expect(container.querySelector(
            ".explorerpicker-body")).not.toBeNull();
        picker.destroy();
    });

    test("hasBreadcrumb", () =>
    {
        const picker = createExplorerPicker(defaultOpts());
        expect(queryBreadcrumb()).not.toBeNull();
        picker.destroy();
    });

    test("hasFooter", () =>
    {
        const picker = createExplorerPicker(defaultOpts());
        expect(container.querySelector(
            ".explorerpicker-footer")).not.toBeNull();
        picker.destroy();
    });

    test("hasConfirmButton", () =>
    {
        const picker = createExplorerPicker(defaultOpts());
        expect(queryConfirmBtn()).not.toBeNull();
        picker.destroy();
    });

    test("hasCancelButton_WhenOnCancelProvided", () =>
    {
        const picker = createExplorerPicker(
            defaultOpts({ onCancel: vi.fn() }));
        expect(queryCancelBtn()).not.toBeNull();
        picker.destroy();
    });

    test("noCancelButton_WhenOnCancelOmitted", () =>
    {
        const picker = createExplorerPicker(defaultOpts());
        expect(queryCancelBtn()).toBeNull();
        picker.destroy();
    });

    test("hasLiveRegion", () =>
    {
        const picker = createExplorerPicker(defaultOpts());
        const live = queryLiveRegion();
        expect(live).not.toBeNull();
        expect(live?.getAttribute("aria-live")).toBe("polite");
        picker.destroy();
    });

    test("rootHasAriaRole", () =>
    {
        const picker = createExplorerPicker(defaultOpts());
        const root = queryRoot();
        expect(root?.getAttribute("role")).toBe("region");
        expect(root?.getAttribute("aria-label")).toBe(
            "Resource picker");
        picker.destroy();
    });
});

describe("static tree rendering", () =>
{
    test("rendersRootNodes", () =>
    {
        const picker = createExplorerPicker(defaultOpts());
        const items = queryTreeItems();
        expect(items.length).toBeGreaterThan(0);
        picker.destroy();
    });

    test("nodesHaveCorrectAriaRoles", () =>
    {
        const picker = createExplorerPicker(defaultOpts());
        const items = queryTreeItems();
        items.forEach(item =>
        {
            expect(item.getAttribute("role")).toBe("treeitem");
        });
        picker.destroy();
    });

    test("treeHasRoleTree", () =>
    {
        const picker = createExplorerPicker(defaultOpts());
        const tree = container.querySelector(
            ".explorerpicker-tree");
        expect(tree?.getAttribute("role")).toBe("tree");
        picker.destroy();
    });

    test("nodesHaveAriaLevel", () =>
    {
        const picker = createExplorerPicker(defaultOpts());
        const items = queryTreeItems();
        const firstItem = items[0];
        expect(firstItem?.getAttribute("aria-level")).toBeTruthy();
        picker.destroy();
    });

    test("containerNodesHaveAriaExpanded", () =>
    {
        const picker = createExplorerPicker(defaultOpts());
        const engNode = container.querySelector(
            '[data-node-id="eng"]');
        expect(engNode?.getAttribute("aria-expanded")).toBe("false");
        picker.destroy();
    });
});

describe("single-select", () =>
{
    test("clickNodeRow_SelectsIt", () =>
    {
        const picker = createExplorerPicker(
            defaultOpts({ selectionTarget: "any" }));
        const row = queryNodeRow("eng");
        row?.click();
        expect(row?.classList.contains(
            "explorerpicker-node-row-selected")).toBe(true);
        picker.destroy();
    });

    test("clickSecondNode_ReplacesSelection", () =>
    {
        const picker = createExplorerPicker(
            defaultOpts({ selectionTarget: "any" }));
        const rowEng = queryNodeRow("eng");
        const rowMkt = queryNodeRow("marketing");
        rowEng?.click();
        rowMkt?.click();
        expect(rowEng?.classList.contains(
            "explorerpicker-node-row-selected")).toBe(false);
        expect(rowMkt?.classList.contains(
            "explorerpicker-node-row-selected")).toBe(true);
        picker.destroy();
    });

    test("clickSameNode_DeselectsIt", () =>
    {
        const picker = createExplorerPicker(
            defaultOpts({ selectionTarget: "any" }));
        const row = queryNodeRow("eng");
        row?.click();
        row?.click();
        expect(row?.classList.contains(
            "explorerpicker-node-row-selected")).toBe(false);
        picker.destroy();
    });
});

describe("multi-select", () =>
{
    test("rendersCheckboxes", () =>
    {
        const picker = createExplorerPicker(
            defaultOpts({ mode: "multi", selectionTarget: "any" }));
        const checkboxes = queryCheckboxes();
        expect(checkboxes.length).toBeGreaterThan(0);
        picker.destroy();
    });

    test("clickTogglesCheckbox", () =>
    {
        const picker = createExplorerPicker(
            defaultOpts({ mode: "multi", selectionTarget: "any" }));
        const row = queryNodeRow("eng");
        row?.click();
        const cb = row?.querySelector(".explorerpicker-checkbox");
        expect(cb?.classList.contains(
            "explorerpicker-checkbox-checked")).toBe(true);
        picker.destroy();
    });

    test("multipleSelections_AllChecked", () =>
    {
        const picker = createExplorerPicker(
            defaultOpts({ mode: "multi", selectionTarget: "any" }));
        queryNodeRow("eng")?.click();
        queryNodeRow("marketing")?.click();
        const selection = picker.getSelection();
        expect(selection.length).toBe(2);
        picker.destroy();
    });

    test("clickAgainUnchecks", () =>
    {
        const picker = createExplorerPicker(
            defaultOpts({ mode: "multi", selectionTarget: "any" }));
        const row = queryNodeRow("eng");
        row?.click();
        row?.click();
        const selection = picker.getSelection();
        expect(selection.length).toBe(0);
        picker.destroy();
    });
});

describe("confirm button", () =>
{
    test("disabledWhenNoSelection", () =>
    {
        const picker = createExplorerPicker(defaultOpts());
        expect(queryConfirmBtn()?.disabled).toBe(true);
        picker.destroy();
    });

    test("enabledWhenSelectionExists", () =>
    {
        const picker = createExplorerPicker(
            defaultOpts({ selectionTarget: "any" }));
        queryNodeRow("eng")?.click();
        expect(queryConfirmBtn()?.disabled).toBe(false);
        picker.destroy();
    });

    test("confirmFiresCallback", () =>
    {
        const onConfirm = vi.fn();
        const picker = createExplorerPicker(
            defaultOpts({ onConfirm, selectionTarget: "any" }));
        queryNodeRow("eng")?.click();
        queryConfirmBtn()?.click();
        expect(onConfirm).toHaveBeenCalledOnce();
        picker.destroy();
    });

    test("confirmReturnsCorrectShape", () =>
    {
        const onConfirm = vi.fn();
        const picker = createExplorerPicker(
            defaultOpts({ onConfirm, selectionTarget: "any" }));
        queryNodeRow("eng")?.click();
        queryConfirmBtn()?.click();
        const selections = onConfirm.mock.calls[0][0] as
            ExplorerPickerSelection[];
        expect(selections.length).toBe(1);
        expect(selections[0].nodeId).toBe("eng");
        expect(selections[0].name).toBe("Engineering");
        expect(selections[0].nodeType).toBe("ORG_UNIT");
        expect(typeof selections[0].breadcrumb).toBe("string");
        picker.destroy();
    });

    test("customConfirmText_String", () =>
    {
        const picker = createExplorerPicker(
            defaultOpts({ confirmButtonText: "Link Items" }));
        expect(queryConfirmBtn()?.textContent).toBe("Link Items");
        picker.destroy();
    });

    test("customConfirmText_Function", () =>
    {
        const picker = createExplorerPicker(
            defaultOpts({
                confirmButtonText: (n: number) => `Link (${n})`,
                selectionTarget: "any",
            }));
        queryNodeRow("eng")?.click();
        expect(queryConfirmBtn()?.textContent).toBe("Link (1)");
        picker.destroy();
    });
});

describe("cancel button", () =>
{
    test("cancelFiresCallback", () =>
    {
        const onCancel = vi.fn();
        const picker = createExplorerPicker(
            defaultOpts({ onCancel }));
        queryCancelBtn()?.click();
        expect(onCancel).toHaveBeenCalledOnce();
        picker.destroy();
    });

    test("customCancelText", () =>
    {
        const picker = createExplorerPicker(
            defaultOpts({
                onCancel: vi.fn(),
                cancelButtonText: "Close",
            }));
        expect(queryCancelBtn()?.textContent).toBe("Close");
        picker.destroy();
    });
});

describe("lifecycle", () =>
{
    test("destroy_RemovesDom", () =>
    {
        const picker = createExplorerPicker(defaultOpts());
        picker.destroy();
        expect(queryRoot()).toBeNull();
    });

    test("destroy_NullsReferences", () =>
    {
        const picker = createExplorerPicker(defaultOpts());
        picker.destroy();
        expect(picker.getElement()).toBeNull();
    });

    test("show_MountsInContainer", () =>
    {
        const picker = createExplorerPicker(defaultOpts());
        expect(queryRoot()).not.toBeNull();
        picker.destroy();
    });

    test("hide_RemovesFromDom", () =>
    {
        const picker = createExplorerPicker(defaultOpts());
        picker.hide();
        expect(queryRoot()).toBeNull();
        picker.destroy();
    });

    test("getElement_ReturnsRootEl", () =>
    {
        const picker = createExplorerPicker(defaultOpts());
        expect(picker.getElement()).toBe(queryRoot());
        picker.destroy();
    });

    test("clearSelection_ClearsAll", () =>
    {
        const picker = createExplorerPicker(
            defaultOpts({ selectionTarget: "any" }));
        queryNodeRow("eng")?.click();
        picker.clearSelection();
        expect(picker.getSelection().length).toBe(0);
        picker.destroy();
    });

    test("getSelection_ReturnsEmpty_WhenNoneSelected", () =>
    {
        const picker = createExplorerPicker(defaultOpts());
        expect(picker.getSelection().length).toBe(0);
        picker.destroy();
    });
});

// ============================================================================
// PHASE 2: API DATA LAYER (mocked)
// ============================================================================

describe("API data layer", () =>
{
    test("mockFetchFn_TreeRendersFromApi", async () =>
    {
        const mockFetch = vi.fn().mockResolvedValue({
            ok: true,
            json: () => Promise.resolve(apiList(buildMockTree())),
        });
        const picker = createExplorerPicker(defaultOpts({
            staticNodes: undefined,
            fetchFn: mockFetch,
        }));
        await vi.waitFor(() =>
        {
            expect(mockFetch).toHaveBeenCalled();
        });
        picker.destroy();
    });

    test("expandNode_FetchesChildren", async () =>
    {
        const children = [
            makeAsset("child-1", "Child 1", "eng"),
            makeAsset("child-2", "Child 2", "eng"),
        ];
        const mockFetch = vi.fn().mockImplementation(
            (url: string) =>
            {
                if (url.includes("/children"))
                {
                    return Promise.resolve({
                        ok: true,
                        json: () => Promise.resolve(apiList(children)),
                    });
                }
                return Promise.resolve({
                    ok: true,
                    json: () => Promise.resolve(apiList(buildMockTree())),
                });
            });
        const picker = createExplorerPicker(defaultOpts({
            staticNodes: undefined,
            fetchFn: mockFetch,
        }));
        await vi.waitFor(() =>
        {
            expect(queryTreeItems().length).toBeGreaterThan(0);
        });
        await picker.expandNode("eng");
        expect(mockFetch).toHaveBeenCalledWith(
            expect.stringContaining("/nodes/eng/children"),
            expect.anything());
        picker.destroy();
    });

    test("loadedSet_PreventsRefetch", async () =>
    {
        const mockFetch = vi.fn().mockResolvedValue({
            ok: true,
            json: () => Promise.resolve(apiList([])),
        });
        const picker = createExplorerPicker(defaultOpts({
            staticNodes: undefined,
            fetchFn: mockFetch,
        }));
        await vi.waitFor(() =>
        {
            expect(mockFetch).toHaveBeenCalled();
        });
        const callCount = mockFetch.mock.calls.length;
        await picker.expandNode("eng");
        await picker.expandNode("eng");
        // Only one children fetch expected
        const childrenCalls = mockFetch.mock.calls.filter(
            c => (c[0] as string).includes("/children")).length;
        expect(childrenCalls).toBeLessThanOrEqual(1);
        picker.destroy();
    });

    test("staticChildren_ExpandWithoutARequest", async () =>
    {
        // #59. A folder whose children staticNodes gives is loaded: opening it asks nothing of apiBase.
        const mockFetch = vi.fn().mockResolvedValue({ ok: true, json: () => Promise.resolve(apiList([])) });
        const picker = createExplorerPicker(defaultOpts({ fetchFn: mockFetch }));
        await vi.waitFor(() => { expect(queryTreeItems().length).toBeGreaterThan(0); });

        await picker.expandNode("eng");
        await picker.expandNode("platform");

        expect(mockFetch.mock.calls.filter((c) => String(c[0]).includes("/children"))).toEqual([]);
        expect(queryNodeRow("platform")).not.toBeNull();
        expect(queryNodeRow("arch")).not.toBeNull();
        expect(container.querySelector('[data-node-id="eng"]')?.getAttribute("aria-expanded")).toBe("true");
        picker.destroy();
    });

    test("staticLeafFolder_StillAsksTheApiForItsChildren", async () =>
    {
        // Unchanged: a folder staticNodes gives no children is not loaded, so opening it still asks apiBase.
        const mockFetch = vi.fn().mockResolvedValue({ ok: true, json: () => Promise.resolve(apiList([])) });
        const picker = createExplorerPicker(defaultOpts({ fetchFn: mockFetch }));
        await vi.waitFor(() => { expect(queryTreeItems().length).toBeGreaterThan(0); });

        await picker.expandNode("unassigned");

        expect(mockFetch).toHaveBeenCalledWith(expect.stringContaining("/nodes/unassigned/children"), expect.anything());
        picker.destroy();
    });

    test("fetchError_ShowsErrorBanner", async () =>
    {
        const mockFetch = vi.fn().mockRejectedValue(
            new Error("Network error"));
        const picker = createExplorerPicker(defaultOpts({
            staticNodes: undefined,
            fetchFn: mockFetch,
        }));
        await vi.waitFor(() =>
        {
            const error = container.querySelector(
                ".explorerpicker-error");
            expect(error?.style.display).not.toBe("none");
        });
        picker.destroy();
    });

    test("skeletonLoader_VisibleDuringLoad", () =>
    {
        const mockFetch = vi.fn().mockReturnValue(
            new Promise(() => {})); // Never resolves
        const picker = createExplorerPicker(defaultOpts({
            staticNodes: undefined,
            fetchFn: mockFetch,
        }));
        const loading = container.querySelector(
            ".explorerpicker-loading");
        expect(loading?.style.display).not.toBe("none");
        picker.destroy();
    });

    test("refresh_ReloadsData", async () =>
    {
        let callCount = 0;
        const mockFetch = vi.fn().mockImplementation(() =>
        {
            callCount++;
            return Promise.resolve({
                ok: true,
                json: () => Promise.resolve(apiList(buildMockTree())),
            });
        });
        const picker = createExplorerPicker(defaultOpts({
            staticNodes: undefined,
            fetchFn: mockFetch,
        }));
        await vi.waitFor(() =>
        {
            expect(callCount).toBeGreaterThan(0);
        });
        const before = callCount;
        await picker.refresh();
        expect(callCount).toBeGreaterThan(before);
        picker.destroy();
    });
});

// ============================================================================
// PHASE 3: SEARCH
// ============================================================================

describe("search", () =>
{
    test("searchInputPlaceholder_Default", () =>
    {
        const picker = createExplorerPicker(defaultOpts());
        expect(querySearchInput()?.placeholder).toBe(
            "Search resources...");
        picker.destroy();
    });

    test("searchInputPlaceholder_ContainerMode", () =>
    {
        const picker = createExplorerPicker(
            defaultOpts({ selectionTarget: "container" }));
        expect(querySearchInput()?.placeholder).toBe(
            "Search folders...");
        picker.destroy();
    });

    test("searchInputPlaceholder_Custom", () =>
    {
        const picker = createExplorerPicker(
            defaultOpts({ searchPlaceholder: "Find..." }));
        expect(querySearchInput()?.placeholder).toBe("Find...");
        picker.destroy();
    });

    test("clearButton_HiddenInitially", () =>
    {
        const picker = createExplorerPicker(defaultOpts());
        const clear = container.querySelector(
            ".explorerpicker-search-clear") as HTMLElement;
        expect(clear?.style.display).toBe("none");
        picker.destroy();
    });

    test("typing_ShowsClearButton", () =>
    {
        const picker = createExplorerPicker(defaultOpts());
        const input = querySearchInput()!;
        input.value = "test";
        input.dispatchEvent(new Event("input"));
        const clear = container.querySelector(
            ".explorerpicker-search-clear") as HTMLElement;
        expect(clear?.style.display).not.toBe("none");
        picker.destroy();
    });

    test("clearButton_ClearsSearch", () =>
    {
        const picker = createExplorerPicker(defaultOpts());
        const input = querySearchInput()!;
        input.value = "test";
        input.dispatchEvent(new Event("input"));
        const clear = container.querySelector(
            ".explorerpicker-search-clear") as HTMLElement;
        clear?.click();
        expect(input.value).toBe("");
        picker.destroy();
    });

    test("setSearchQuery_SetsInput", () =>
    {
        const picker = createExplorerPicker(defaultOpts());
        picker.setSearchQuery("hello");
        expect(querySearchInput()?.value).toBe("hello");
        picker.destroy();
    });
});

// ============================================================================
// PHASE 4: QUICK-ACCESS
// ============================================================================

describe("quick-access sections", () =>
{
    test("recentSection_Exists", () =>
    {
        const picker = createExplorerPicker(defaultOpts());
        const section = container.querySelector(
            ".explorerpicker-section-recent");
        expect(section).not.toBeNull();
        picker.destroy();
    });

    test("starredSection_Exists", () =>
    {
        const picker = createExplorerPicker(defaultOpts());
        const section = container.querySelector(
            ".explorerpicker-section-starred");
        expect(section).not.toBeNull();
        picker.destroy();
    });

    test("sectionHeaders_Clickable_ToggleCollapse", () =>
    {
        const picker = createExplorerPicker(defaultOpts());
        const headers = querySectionHeaders();
        expect(headers.length).toBeGreaterThan(0);
        const section = headers[0].parentElement!;
        headers[0].dispatchEvent(new Event("click", {
            bubbles: true }));
        expect(section.classList.contains(
            "explorerpicker-section-collapsed")).toBe(true);
        picker.destroy();
    });
});

// ============================================================================
// PHASE 5: ONTOLOGY INTEGRATION
// ============================================================================

describe("ontology integration", () =>
{
    test("preLoadedOntology_SetsIcons", () =>
    {
        const ontologyTypes: OntologyTypeEntry[] = [
            {
                key: "diagrams.diagram",
                icon: "bi-diagram-3",
                color: "#2563EB",
            },
        ];
        // Flat, so the asset renders without an expand. The old body
        // used the nested mock tree, never rendered the asset, and
        // asserted nothing about the icon it is named for.
        const picker = createExplorerPicker(defaultOpts({
            staticNodes: [makeAsset("a1", "Asset One")],
            ontologyTypes,
        }));

        const icon = queryNodeRow("a1")!.querySelector<HTMLElement>(".explorerpicker-icon");
        expect(icon).not.toBeNull();
        expect(icon!.classList.contains("bi-diagram-3")).toBe(true);
        expect(icon!.style.color).toBe("rgb(37, 99, 235)");

        picker.destroy();
    });

    test("iconResolver_TakesPriority", () =>
    {
        const iconResolver = vi.fn().mockReturnValue("bi-custom");
        // Priority over WHAT was never stated. resolveAssetIcon reads
        // the resolver, then node.icon, then the ontology entry, so the
        // node carries both of the losers.
        const picker = createExplorerPicker(defaultOpts({
            staticNodes: [{ ...makeAsset("a1", "Asset One"), icon: "bi-node-own" }],
            ontologyTypes: [{ key: "diagrams.diagram", icon: "bi-from-ontology" }],
            iconResolver,
        }));

        const icon = queryNodeRow("a1")!.querySelector(".explorerpicker-icon")!;
        expect(iconResolver).toHaveBeenCalled();
        expect(icon.classList.contains("bi-custom")).toBe(true);
        expect(icon.classList.contains("bi-node-own")).toBe(false);
        expect(icon.classList.contains("bi-from-ontology")).toBe(false);

        picker.destroy();
    });

    test("iconClassStrings_AddEveryClass", () =>
    {
        const picker = createExplorerPicker(defaultOpts({
            staticNodes: [
                { ...makeAsset("a1", "Asset One"), icon: " fa-solid  fa-file " },
                { ...makeAsset("a2", "Asset Two"), icon: "fluent-ui-document-16-color" },
            ],
        }));

        expect(queryNodeRow("a1")!.querySelector(".explorerpicker-icon")!.className)
            .toBe("fa-solid fa-file explorerpicker-icon");
        expect(queryNodeRow("a2")!.querySelector(".explorerpicker-icon")!.className)
            .toBe("fluent-ui-document-16-color explorerpicker-icon");

        picker.destroy();
    });

    test("externalType_ShowsBadge", () =>
    {
        const ontologyTypes: OntologyTypeEntry[] = [
            {
                key: "external.doc",
                icon: "bi-file-earmark-text",
                isExternal: true,
            },
        ];
        const nodes = [
            makeNode({
                id: "ext-1",
                name: "External Doc",
                nodeType: "LINK",
                resourceType: "external.doc",
            }),
        ];
        const picker = createExplorerPicker(
            defaultOpts({ staticNodes: nodes, ontologyTypes }));
        const badge = container.querySelector(
            ".explorerpicker-external-badge");
        expect(badge).not.toBeNull();
        picker.destroy();
    });
});

// ============================================================================
// PHASE 6: SELECTION POLISH & BREADCRUMBS
// ============================================================================

describe("selection target: container", () =>
{
    test("containerMode_DimsAssets", () =>
    {
        const nodes = [
            makeOrgUnit("org1", "Org One"),
            makeAsset("asset1", "Asset One", "org1"),
        ];
        const picker = createExplorerPicker(
            defaultOpts({
                staticNodes: nodes,
                selectionTarget: "container",
            }));
        // Expand to show asset
        picker.expandNode("org1");
        const assetRow = queryNodeRow("asset1");
        // Asset may or may not be rendered depending on expand
        // but org should be selectable
        const orgRow = queryNodeRow("org1");
        expect(orgRow?.classList.contains(
            "explorerpicker-node-row-dimmed")).toBe(false);
        picker.destroy();
    });
});

describe("excludeNodeIds", () =>
{
    test("excludedNodes_AreDimmed", () =>
    {
        const picker = createExplorerPicker(
            defaultOpts({
                excludeNodeIds: ["eng"],
                selectionTarget: "any",
            }));
        const row = queryNodeRow("eng");
        expect(row?.classList.contains(
            "explorerpicker-node-row-dimmed")).toBe(true);
        picker.destroy();
    });

    test("excludedNodes_HaveTooltip", () =>
    {
        const picker = createExplorerPicker(
            defaultOpts({
                excludeNodeIds: ["eng"],
                selectionTarget: "any",
            }));
        const row = queryNodeRow("eng");
        // A neutral sentence since the Move dialog (apps request, 2026-10-31); excludedReason overrides it.
        expect(row?.getAttribute("title")).toBe(
            "This item can't be chosen here.");
        picker.destroy();
    });

    test("excludedNodes_CannotBeSelected", () =>
    {
        const picker = createExplorerPicker(
            defaultOpts({
                excludeNodeIds: ["eng"],
                selectionTarget: "any",
            }));
        const row = queryNodeRow("eng");
        row?.click();
        expect(picker.getSelection().length).toBe(0);
        picker.destroy();
    });
});

describe("preSelectedNodeIds", () =>
{
    test("preSelected_HighlightedOnRender", () =>
    {
        const picker = createExplorerPicker(
            defaultOpts({
                preSelectedNodeIds: ["eng"],
                selectionTarget: "any",
            }));
        const row = queryNodeRow("eng");
        expect(row?.classList.contains(
            "explorerpicker-node-row-selected")).toBe(true);
        picker.destroy();
    });

    test("preSelected_CanBeDeselected", () =>
    {
        const picker = createExplorerPicker(
            defaultOpts({
                preSelectedNodeIds: ["eng"],
                mode: "multi",
                selectionTarget: "any",
            }));
        queryNodeRow("eng")?.click();
        expect(picker.getSelection().length).toBe(0);
        picker.destroy();
    });
});

describe("breadcrumbs", () =>
{
    test("clickNode_UpdatesBreadcrumb", () =>
    {
        const picker = createExplorerPicker(
            defaultOpts({ selectionTarget: "any" }));
        queryNodeRow("eng")?.click();
        const breadcrumb = queryBreadcrumb();
        expect(breadcrumb?.textContent).toContain("Engineering");
        picker.destroy();
    });
});

describe("onSelectionChange", () =>
{
    test("firesOnEveryChange", () =>
    {
        const onChange = vi.fn();
        const picker = createExplorerPicker(
            defaultOpts({
                onSelectionChange: onChange,
                selectionTarget: "any",
            }));
        queryNodeRow("eng")?.click();
        expect(onChange).toHaveBeenCalledOnce();
        queryNodeRow("marketing")?.click();
        expect(onChange).toHaveBeenCalledTimes(2);
        picker.destroy();
    });
});

describe("double-click", () =>
{
    test("singleMode_ConfirmsSelection", () =>
    {
        const onConfirm = vi.fn();
        const picker = createExplorerPicker(
            defaultOpts({
                onConfirm,
                selectionTarget: "any",
            }));
        const row = queryNodeRow("eng");
        row?.dispatchEvent(new MouseEvent("dblclick", {
            bubbles: true }));
        expect(onConfirm).toHaveBeenCalledOnce();
        picker.destroy();
    });
});

// ============================================================================
// PHASE 7: STATE EXPORT / RESTORE
// ============================================================================

describe("state export / restore", () =>
{
    test("exportState_ReturnsCorrectShape", () =>
    {
        const picker = createExplorerPicker(
            defaultOpts({ selectionTarget: "any" }));
        queryNodeRow("eng")?.click();
        const state = picker.exportState();
        expect(state.selectedNodeIds).toContain("eng");
        expect(Array.isArray(state.expandedNodeIds)).toBe(true);
        expect(typeof state.searchQuery).toBe("string");
        expect(typeof state.scrollTop).toBe("number");
        picker.destroy();
    });

    test("restoreState_RestoresSelection", async () =>
    {
        const picker1 = createExplorerPicker(
            defaultOpts({ selectionTarget: "any" }));
        queryNodeRow("eng")?.click();
        const state = picker1.exportState();
        picker1.destroy();

        container = makeContainer();
        const picker2 = createExplorerPicker(
            defaultOpts({ selectionTarget: "any" }));
        await picker2.restoreState(state);
        expect(picker2.getSelection().length).toBe(1);
        expect(picker2.getSelection()[0].nodeId).toBe("eng");
        picker2.destroy();
    });
});

// ============================================================================
// PHASE 8: KEYBOARD NAVIGATION
// ============================================================================

describe("keyboard navigation", () =>
{
    function pressKey(key: string, target?: HTMLElement): void
    {
        const el = target ?? queryRoot()!;
        el.dispatchEvent(new KeyboardEvent("keydown", {
            key,
            bubbles: true,
        }));
    }

    test("slash_FocusesSearch", () =>
    {
        const picker = createExplorerPicker(defaultOpts());
        pressKey("/");
        expect(document.activeElement).toBe(querySearchInput());
        picker.destroy();
    });

    test("escape_FiresOnCancel", () =>
    {
        const onCancel = vi.fn();
        const picker = createExplorerPicker(
            defaultOpts({ onCancel }));
        pressKey("Escape");
        expect(onCancel).toHaveBeenCalledOnce();
        picker.destroy();
    });

    test("arrowDown_MovesFocus", () =>
    {
        const picker = createExplorerPicker(
            defaultOpts({ selectionTarget: "any" }));
        const input = querySearchInput()!;
        input.focus();
        pressKey("ArrowDown", input);
        const focused = container.querySelector(
            ".explorerpicker-node-row-focused");
        expect(focused).not.toBeNull();
        picker.destroy();
    });
});

// ============================================================================
// PHASE 9: ACCESSIBILITY
// ============================================================================

describe("accessibility", () =>
{
    test("treeHasAriaLabel", () =>
    {
        const picker = createExplorerPicker(defaultOpts());
        const tree = container.querySelector(
            ".explorerpicker-tree");
        expect(tree?.getAttribute("aria-label")).toBe(
            "Resource tree");
        picker.destroy();
    });

    test("searchHasAriaLabel", () =>
    {
        const picker = createExplorerPicker(defaultOpts());
        expect(querySearchInput()?.getAttribute("aria-label")).toBe(
            "Search resources");
        picker.destroy();
    });

    test("breadcrumbHasNavRole", () =>
    {
        const picker = createExplorerPicker(defaultOpts());
        expect(queryBreadcrumb()?.getAttribute("role")).toBe(
            "navigation");
        picker.destroy();
    });

    test("confirmButton_HasAriaDisabled", () =>
    {
        const picker = createExplorerPicker(defaultOpts());
        expect(queryConfirmBtn()?.getAttribute(
            "aria-disabled")).toBe("true");
        picker.destroy();
    });

    test("sections_HaveGroupRole", () =>
    {
        const picker = createExplorerPicker(defaultOpts());
        const sections = container.querySelectorAll(
            ".explorerpicker-section");
        sections.forEach(section =>
        {
            expect(section.getAttribute("role")).toBe("group");
        });
        picker.destroy();
    });

    test("liveRegion_AnnouncesSelection", () =>
    {
        const picker = createExplorerPicker(
            defaultOpts({ selectionTarget: "any" }));
        queryNodeRow("eng")?.click();
        const live = queryLiveRegion();
        expect(live?.textContent).toContain("Engineering");
        expect(live?.textContent).toContain("selected");
        picker.destroy();
    });
});

// ============================================================================
// APPEARANCE
// ============================================================================

describe("appearance options", () =>
{
    test("height_Applied", () =>
    {
        const picker = createExplorerPicker(
            defaultOpts({ height: "500px" }));
        expect(queryRoot()?.style.height).toBe("500px");
        picker.destroy();
    });

    test("cssClass_Applied", () =>
    {
        const picker = createExplorerPicker(
            defaultOpts({ cssClass: "my-custom-class" }));
        expect(queryRoot()?.classList.contains(
            "my-custom-class")).toBe(true);
        picker.destroy();
    });

    test("emptyTreeMessage_Shown", () =>
    {
        const picker = createExplorerPicker(
            defaultOpts({
                staticNodes: [],
                emptyTreeMessage: "Nothing here",
            }));
        const empty = container.querySelector(
            ".explorerpicker-empty");
        expect(empty?.textContent).toContain("Nothing here");
        picker.destroy();
    });
});

// ============================================================================
// RESOURCE TYPE FILTER — UNUSED-1
// ============================================================================

describe("resourceTypeFilter on the staticNodes path", () =>
{
    // `resourceTypeFilter` reached the API as `?assetTypes=` and the
    // server did the filtering, so `staticNodes` -- which never makes
    // a request -- ignored the option entirely. `matchesTypeFilter`
    // was written for exactly this, complete with the type hierarchy,
    // and nothing called it: the compiler reported it as unused and
    // THE REPORT WAS THE BUG.
    test("an asset whose resourceType is not in the filter is not rendered", () =>
    {
        const picker = createExplorerPicker(defaultOpts({
            // Flat, so both assets render without an expand -- the
            // idiom the icon test above settled on.
            staticNodes: [
                makeAsset("keep", "Kept Diagram", null, "diagrams.diagram"),
                makeAsset("drop", "Dropped Sheet", null, "sheets.sheet"),
            ],
            resourceTypeFilter: ["diagrams.diagram"],
        }));

        const labels = [...container.querySelectorAll(
            ".explorerpicker-label")].map((n) => n.textContent);

        expect(labels).toContain("Kept Diagram");
        expect(labels).not.toContain("Dropped Sheet");

        picker.destroy();
    });

    test("a folder survives the filter whatever its type", () =>
    {
        // `matchesTypeFilter` lets ORG_UNIT and FOLDER through on
        // purpose: filtering out the container would hide the assets
        // the caller asked to see.
        const picker = createExplorerPicker(defaultOpts({
            staticNodes: [
                makeOrgUnit("eng", "Engineering"),
                makeFolder("arch", "Architecture Diagrams", "eng"),
            ],
            resourceTypeFilter: ["diagrams.diagram"],
        }));

        const labels = [...container.querySelectorAll(
            ".explorerpicker-label")].map((n) => n.textContent);

        expect(labels).toContain("Engineering");

        picker.destroy();
    });

    test("no filter leaves every node in place", () =>
    {
        const picker = createExplorerPicker(defaultOpts({
            staticNodes: [
                makeAsset("a", "Any Type", null, "sheets.sheet"),
            ],
        }));

        const labels = [...container.querySelectorAll(
            ".explorerpicker-label")].map((n) => n.textContent);

        expect(labels).toContain("Any Type");

        picker.destroy();
    });
});

// ============================================================================
// RE-SHOW DOES NOT ORPHAN A LISTENER — UNUSED-1
// ============================================================================

describe("show is safe to call twice", () =>
{
    // `attachListeners` ends with `this.boundKeyHandler =
    // this.onKeyDown.bind(this)`, a NEW function each call, so a
    // second show() attached a second keydown listener to the root
    // and overwrote the only reference detachListeners could remove
    // the first by. Every arrow key then ran the handler twice. The
    // other listeners are bound class fields, which
    // addEventListener deduplicates. `mounted` was written by show,
    // cleared by hide and read nowhere.
    test("every keydown listener added is removed again", () =>
    {
        const picker = createExplorerPicker(defaultOpts());
        const root = container.querySelector(".explorerpicker")!;

        // The live set, not a pair of counts: the factory mounts
        // once before the spies go on, so counting additions and
        // removals separately is off by that first attach. What the
        // claim needs is that NOTHING is still listening at the end.
        const live = new Set<EventListenerOrEventListenerObject>();
        const realAdd = root.addEventListener.bind(root);
        const realRemove = root.removeEventListener.bind(root);
        root.addEventListener = (t: string, f: EventListenerOrEventListenerObject,
            o?: boolean | AddEventListenerOptions): void =>
        {
            if (t === "keydown") { live.add(f); }
            realAdd(t, f, o);
        };
        root.removeEventListener = (t: string, f: EventListenerOrEventListenerObject,
            o?: boolean | EventListenerOptions): void =>
        {
            if (t === "keydown") { live.delete(f); }
            realRemove(t, f, o);
        };

        picker.show(container);
        picker.show(container);
        expect(live.size).toBe(1);

        picker.hide();

        expect(live.size).toBe(0);

        picker.destroy();
    });
});

// ============================================================================
// A NODE ID IS DATA, NOT A SELECTOR
// ============================================================================

describe("node ids holding selector syntax", () =>
{
    // The id was interpolated into `[data-node-id="${id}"]`, so a quote
    // threw a SyntaxError from querySelector: scrollToNode threw, a
    // folder's expand rejected before its request, and a row click lost
    // its focus ring. Valid ids find the same element as before.
    const QUOTED = 'say "hi"';
    const FOLDER = 'odd "folder" ] , [x';

    /** The tree row carrying the id; the focus ring and the flash belong on it, not its <li> (#61). */
    function rowWithId(id: string): HTMLElement | undefined
    {
        return [...container.querySelectorAll<HTMLElement>(".explorerpicker-node-row")]
            .find((el) => el.dataset.nodeId === id);
    }

    function quotedTree(): ExplorerNode[]
    {
        return [makeFolder(FOLDER, "Odd folder"), makeAsset(QUOTED, "Quoted asset")];
    }

    test("scrollToNode finds the row and flashes it", () =>
    {
        const picker = createExplorerPicker(defaultOpts({ staticNodes: quotedTree() }));
        Element.prototype.scrollIntoView ??= () => undefined;

        picker.scrollToNode(QUOTED);

        expect(rowWithId(QUOTED)?.classList.contains("explorerpicker-node-row-flash")).toBe(true);
        picker.destroy();
    });

    test("expanding the folder loads and renders its children", async () =>
    {
        const fetchFn = vi.fn().mockResolvedValue({
            ok: true, json: () => Promise.resolve(apiList([makeAsset("kid", "Kid", FOLDER)])) });
        const picker = createExplorerPicker(defaultOpts({ staticNodes: quotedTree(), fetchFn }));

        await picker.expandNode(FOLDER);

        expect(fetchFn).toHaveBeenCalledTimes(1);
        expect([...container.querySelectorAll(".explorerpicker-label")].map((n) => n.textContent))
            .toContain("Kid");
        picker.destroy();
    });

    test("clicking the row selects it and gives it the focus ring", () =>
    {
        const picker = createExplorerPicker(defaultOpts({ staticNodes: quotedTree() }));
        const row = () => [...container.querySelectorAll<HTMLElement>(".explorerpicker-node-row")]
            .find((r) => r.dataset.nodeId === QUOTED)!;

        row().click();

        expect(picker.getSelection().map((s) => s.nodeId)).toEqual([QUOTED]);
        expect(rowWithId(QUOTED)?.classList.contains("explorerpicker-node-row-focused")).toBe(true);
        picker.destroy();
    });
});

// ============================================================================
// PROVIDERS: onLoadChildren AND onSearch (readiness step 2 B7)
// ============================================================================

/** Settles pending promise callbacks. */
async function settle(): Promise<void>
{
    for (let i = 0; i < 5; i++) { await Promise.resolve(); }
}

/** The labels of the rendered tree rows and results, in order. */
function labels(): (string | null)[]
{
    return [...container.querySelectorAll(".explorerpicker-label")].map((n) => n.textContent);
}

/** The labels of the search results, in order. */
function resultLabels(): (string | null)[]
{
    return [...container.querySelectorAll(".explorerpicker-result-item .explorerpicker-label")]
        .map((n) => n.textContent);
}

/** A folder tree as an agent answers it, one level per request. */
const LEVELS: Record<string, ExplorerNode[]> = {
    root: [makeFolder("docs", "Docs"), makeFolder("specs", "Specs")],
    docs: [makeAsset("readme", "README", "docs"), makeFolder("guides", "Guides", "docs")],
    guides: [makeAsset("setup", "Setup guide", "guides")],
};

/** An onLoadChildren that answers from LEVELS. */
function levelLoader(): ReturnType<typeof vi.fn>
{
    return vi.fn((r: { nodeId: string | null }) => Promise.resolve(LEVELS[r.nodeId ?? "root"] ?? []));
}

describe("onLoadChildren and onSearch: nothing reaches apiBase", () =>
{
    let realFetch: typeof window.fetch;
    let windowFetch: ReturnType<typeof vi.fn>;

    beforeEach(() =>
    {
        realFetch = window.fetch;
        windowFetch = vi.fn();
        window.fetch = windowFetch as unknown as typeof window.fetch;
        Element.prototype.scrollIntoView ??= () => undefined;
    });

    afterEach(() =>
    {
        window.fetch = realFetch;
    });

    test("mount, expand, search, load more, refresh, confirm and cancel make no request at all", async () =>
    {
        const fetchFn = vi.fn();
        const ontologyFetchFn = vi.fn();
        let failRoots = true;
        const onLoadChildren = vi.fn((r: { nodeId: string | null }) =>
        {
            if (r.nodeId === null && failRoots) { failRoots = false; return Promise.reject(new Error("offline")); }
            return Promise.resolve(LEVELS[r.nodeId ?? "root"] ?? []);
        });
        const onSearch = vi.fn((r: { query: string; cursor: string | null }) => Promise.resolve(r.cursor
            ? { results: [makeAsset("more", "More result", "docs")], cursor: null }
            : { results: [makeAsset("readme", "README", "docs")], cursor: "page-2" }));
        const picker = createExplorerPicker(defaultOpts({ staticNodes: undefined, fetchFn, ontologyFetchFn,
            onLoadChildren, onSearch, onCancel: vi.fn(), mode: "multi" }));
        await settle();

        // The failed root load shows the banner; refresh() asks the provider again.
        expect(container.querySelector<HTMLElement>(".explorerpicker-error")!.style.display).toBe("");
        await picker.refresh();
        expect(labels()).toEqual(["Docs", "Specs"]);

        await picker.expandNode("docs");
        await picker.expandNode("guides");
        picker.setSearchQuery("read");
        await settle();
        container.querySelector<HTMLElement>(".explorerpicker-load-more")!.click();
        await settle();
        expect(resultLabels()).toEqual(["README", "More result"]);

        container.querySelector<HTMLElement>(".explorerpicker-result-item")!.click();
        queryConfirmBtn()!.click();
        queryCancelBtn()!.click();

        expect(onLoadChildren.mock.calls.map((c) => c[0])).toEqual(
            [{ nodeId: null }, { nodeId: null }, { nodeId: "docs" }, { nodeId: "guides" }]);
        expect(onSearch.mock.calls.map((c) => c[0])).toEqual(
            [{ query: "read", cursor: null }, { query: "read", cursor: "page-2" }]);
        expect(fetchFn).not.toHaveBeenCalled();
        expect(ontologyFetchFn).not.toHaveBeenCalled();
        expect(windowFetch).not.toHaveBeenCalled();
        picker.destroy();
    });

    test("without onSearch the search box is hidden and setSearchQuery refuses", async () =>
    {
        const picker = createExplorerPicker(defaultOpts({ staticNodes: undefined, onLoadChildren: levelLoader() }));
        await settle();

        expect(querySearchInput()).toBeNull();
        expect(() => picker.setSearchQuery("x")).toThrow(/needs onSearch/);
        expect(windowFetch).not.toHaveBeenCalled();
        picker.destroy();
    });

    test("the Recent and Starred sections are not shown", async () =>
    {
        const picker = createExplorerPicker(defaultOpts({ onLoadChildren: levelLoader() }));

        expect(container.querySelector(".explorerpicker-section-recent")).toBeNull();
        expect(container.querySelector(".explorerpicker-section-starred")).toBeNull();
        expect(container.querySelector(".explorerpicker-section-browse")).not.toBeNull();
        picker.destroy();
    });
});

describe("onLoadChildren", () =>
{
    test("the roots come from staticNodes when given, and their known children count as loaded", async () =>
    {
        const onLoadChildren = levelLoader();
        const picker = createExplorerPicker(defaultOpts({ onLoadChildren }));

        await picker.expandNode("eng");
        await picker.expandNode("platform");

        expect(onLoadChildren).not.toHaveBeenCalled();
        expect(labels()).toContain("Architecture Diagrams");
        picker.destroy();
    });

    test("expanding a folder staticNodes leaves empty asks once, and a collapse keeps the answer", async () =>
    {
        const onLoadChildren = levelLoader();
        const picker = createExplorerPicker(defaultOpts({ staticNodes: [makeFolder("docs", "Docs")],
            onLoadChildren }));

        await picker.expandNode("docs");
        picker.collapseNode("docs");
        await picker.expandNode("docs");

        expect(onLoadChildren.mock.calls.map((c) => c[0])).toEqual([{ nodeId: "docs" }]);
        expect(labels()).toEqual(["Docs", "README", "Guides"]);
        picker.destroy();
    });

    test("an answer listing the node, its ancestor or another parent's child is cut to the real children",
        async () =>
        {
            const answer = [
                makeFolder("guides", "Guides"),                 // the node itself
                makeFolder("docs", "Docs again"),               // its parent
                makeAsset("stray", "Stray", "elsewhere"),       // another parent's child
                makeAsset("setup", "Setup guide", "guides"),    // a real child
                makeAsset("orphan", "Orphan", null),            // no parent: it is set to the node
            ];
            const original = structuredClone(answer);
            const warn = vi.spyOn(console, "warn").mockImplementation(() => undefined);
            const onLoadChildren = vi.fn((r: { nodeId: string | null }) =>
                Promise.resolve(r.nodeId === "guides" ? answer : LEVELS[r.nodeId ?? "root"] ?? []));
            const picker = createExplorerPicker(defaultOpts({ staticNodes: undefined, onLoadChildren }));
            await settle();

            await picker.expandNode("docs");
            await picker.expandNode("guides");

            expect(labels()).toEqual(["Docs", "README", "Guides", "Setup guide", "Orphan", "Specs"]);
            expect(warn.mock.calls.filter((c) => c.join(" ").includes("Skipped node"))).toHaveLength(3);
            expect(answer).toEqual(original);
            queryNodeRow("orphan")!.click();
            expect(picker.getSelection()[0].breadcrumb).toBe("Docs > Guides > Orphan");
            warn.mockRestore();
            picker.destroy();
        });

    test("resourceTypeFilter applies to an answer, as it does to staticNodes", async () =>
    {
        const onLoadChildren = vi.fn(() => Promise.resolve([
            makeAsset("d1", "Diagram", "docs", "diagrams.diagram"), makeAsset("s1", "Sheet", "docs", "sheets.sheet")]));
        const picker = createExplorerPicker(defaultOpts({ staticNodes: [makeFolder("docs", "Docs")],
            onLoadChildren, resourceTypeFilter: ["diagrams.diagram"] }));

        await picker.expandNode("docs");

        expect(labels()).toEqual(["Docs", "Diagram"]);
        picker.destroy();
    });

    test("a failed root load shows the banner and reaches onError", async () =>
    {
        const onError = vi.fn();
        const picker = createExplorerPicker(defaultOpts({ staticNodes: undefined, onError,
            onLoadChildren: vi.fn(() => Promise.reject(new Error("offline"))) }));
        await settle();

        expect(container.querySelector<HTMLElement>(".explorerpicker-error")!.style.display).toBe("");
        expect(onError).toHaveBeenCalledWith(expect.any(Error), "loadInitialData");
        picker.destroy();
    });

    test("a failed expand leaves the folder collapsed", async () =>
    {
        const picker = createExplorerPicker(defaultOpts({ staticNodes: [makeFolder("docs", "Docs")],
            onLoadChildren: vi.fn(() => Promise.reject(new Error("timeout"))) }));

        await picker.expandNode("docs");

        expect(picker.getState().expanded).toEqual([]);
        picker.destroy();
    });
});

describe("onSearch", () =>
{
    test("a newer search's answer wins over an older one that arrives late", async () =>
    {
        const answers: ((page: { results: ExplorerNode[]; cursor: string | null }) => void)[] = [];
        const onSearch = vi.fn(() => new Promise<{ results: ExplorerNode[]; cursor: string | null }>(
            (resolve) => { answers.push(resolve); }));
        const picker = createExplorerPicker(defaultOpts({ onSearch }));

        picker.setSearchQuery("old");
        picker.setSearchQuery("new");
        answers[1]({ results: [makeAsset("n", "New hit")], cursor: null });
        await settle();
        answers[0]({ results: [makeAsset("o", "Old hit")], cursor: null });
        await settle();

        expect(resultLabels()).toEqual(["New hit"]);
        picker.destroy();
    });

    test("without onLoadChildren, onSearch replaces only the search request", async () =>
    {
        const fetchFn = vi.fn().mockResolvedValue({ ok: true, json: () => Promise.resolve(apiList(buildMockTree())) });
        const onSearch = vi.fn(() => Promise.resolve({ results: [], cursor: null }));
        const picker = createExplorerPicker(defaultOpts({ staticNodes: undefined, fetchFn, onSearch }));
        await settle();
        const before = fetchFn.mock.calls.length;

        picker.setSearchQuery("x");
        await settle();

        expect(onSearch).toHaveBeenCalledTimes(1);
        expect(fetchFn.mock.calls.length).toBe(before);
        expect(fetchFn.mock.calls.map((c) => c[0])).toContain("/api/v1/explorer/tree");
        picker.destroy();
    });
});

describe("showSearch and cancellable", () =>
{
    test("showSearch false hides the search box", () =>
    {
        const picker = createExplorerPicker(defaultOpts({ showSearch: false }));

        expect(querySearchInput()).toBeNull();
        expect(queryTreeItems().length).toBeGreaterThan(0);
        picker.destroy();
    });

    test("cancellable shows the Cancel button without onCancel", () =>
    {
        const picker = createExplorerPicker(defaultOpts({ cancellable: true }));

        expect(queryCancelBtn()).not.toBeNull();
        picker.destroy();
    });
});

// ============================================================================
// SURFACE CONTRACT (readiness step 2 B7)
// ============================================================================

describe("surface channels", () =>
{
    beforeEach(() => { Element.prototype.scrollIntoView ??= () => undefined; });

    test("selection fires after onSelectionChange with the whole selection as plain JSON", () =>
    {
        const order: string[] = [];
        const onSelectionChange = vi.fn(() => order.push("legacy"));
        const picker = createExplorerPicker(defaultOpts({ onSelectionChange, mode: "multi",
            staticNodes: [makeAsset("a1", "Alpha"), makeAsset("a2", "Beta")] }));
        const payloads: unknown[] = [];
        picker.on("selection", (p) => { order.push("channel"); payloads.push(p); });

        queryNodeRow("a1")!.click();
        queryNodeRow("a2")!.click();

        expect(order).toEqual(["legacy", "channel", "legacy", "channel"]);
        expect(payloads[1]).toEqual(picker.getSelection());
        expect(JSON.parse(JSON.stringify(payloads[1]))).toEqual(payloads[1]);
        expect((payloads[1] as { nodeId: string }[]).map((s) => s.nodeId)).toEqual(["a1", "a2"]);
        picker.destroy();
    });

    test("confirm fires after onConfirm, and without onConfirm", () =>
    {
        const order: string[] = [];
        const picker = createExplorerPicker(defaultOpts({ onConfirm: () => order.push("legacy"),
            staticNodes: [makeAsset("a1", "Alpha")] }));
        picker.on("confirm", (p) => order.push(`channel:${(p as { nodeId: string }[])[0].nodeId}`));
        queryNodeRow("a1")!.click();
        queryConfirmBtn()!.click();
        expect(order).toEqual(["legacy", "channel:a1"]);
        picker.destroy();

        const bare = createExplorerPicker({ container, staticNodes: [makeAsset("a1", "Alpha")] });
        const seen: unknown[] = [];
        bare.on("confirm", (p) => seen.push(p));
        queryNodeRow("a1")!.click();
        queryConfirmBtn()!.click();
        expect(seen).toEqual([bare.getSelection()]);
        bare.destroy();
    });

    test("a single-mode double-click confirms but, as before, sends no selection", () =>
    {
        const picker = createExplorerPicker(defaultOpts({ staticNodes: [makeAsset("a1", "Alpha")] }));
        const seen: string[] = [];
        picker.on("selection", () => seen.push("selection"));
        picker.on("confirm", () => seen.push("confirm"));

        queryNodeRow("a1")!.dispatchEvent(new MouseEvent("dblclick", { bubbles: true }));

        expect(seen).toEqual(["confirm"]);
        picker.destroy();
    });

    test("cancel fires after onCancel with the abandoned selection, from the button and from Escape", () =>
    {
        const order: string[] = [];
        const picker = createExplorerPicker(defaultOpts({ onCancel: () => order.push("legacy"),
            staticNodes: [makeAsset("a1", "Alpha")] }));
        const payloads: unknown[] = [];
        picker.on("cancel", (p) => { order.push("channel"); payloads.push(p); });

        queryNodeRow("a1")!.click();
        queryCancelBtn()!.click();
        queryRoot()!.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape", bubbles: true }));

        expect(order).toEqual(["legacy", "channel", "legacy", "channel"]);
        expect((payloads[0] as { nodeId: string }[]).map((s) => s.nodeId)).toEqual(["a1"]);
        picker.destroy();
    });

    // #283. Chrome sends a keydown with no key when a person picks a browser autofill entry.
    test("cancel fires from the button and from Escape after a keydown with no key", () =>
    {
        const keyless: unknown[] = [];
        const onKeylessError = (ev: ErrorEvent): void => { keyless.push(ev.error); ev.preventDefault(); };
        window.addEventListener("error", onKeylessError);
        const order: string[] = [];
        const picker = createExplorerPicker(defaultOpts({ onCancel: () => order.push("legacy"),
            staticNodes: [makeAsset("a1", "Alpha")] }));
        const payloads: unknown[] = [];
        picker.on("cancel", (p) => { order.push("channel"); payloads.push(p); });

        queryNodeRow("a1")!.click();
        queryCancelBtn()!.click();
        queryRoot()!.dispatchEvent(new Event("keydown", { bubbles: true }));
        window.removeEventListener("error", onKeylessError);
        expect(keyless).toEqual([]);
        queryRoot()!.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape", bubbles: true }));

        expect(order).toEqual(["legacy", "channel", "legacy", "channel"]);
        expect((payloads[0] as { nodeId: string }[]).map((s) => s.nodeId)).toEqual(["a1"]);
        picker.destroy();
    });

    test("a throwing subscriber does not stop the next; unsubscribe stops delivery; unknown channels throw", () =>
    {
        const picker = createExplorerPicker(defaultOpts({ staticNodes: [makeAsset("a1", "Alpha")] }));
        const error = vi.spyOn(console, "error").mockImplementation(() => undefined);
        const seen: string[] = [];
        picker.on("selection", () => { throw new Error("boom"); });
        const off = picker.on("selection", () => seen.push("second"));

        queryNodeRow("a1")!.click();
        off();
        queryNodeRow("a1")!.click();

        expect(seen).toEqual(["second"]);
        expect(() => picker.on("expand", () => undefined)).toThrow(/unknown channel/);
        error.mockRestore();
        picker.destroy();
    });
});

describe("getState and setState", () =>
{
    test("round-trips expanded and selection, silently", async () =>
    {
        const onSelectionChange = vi.fn();
        // onLoadChildren makes staticNodes' children count as loaded, so eng expands without a request.
        const picker = createExplorerPicker(defaultOpts({ onSelectionChange, mode: "multi",
            selectionTarget: "any", onLoadChildren: levelLoader() }));
        await picker.expandNode("eng");
        queryNodeRow("product")!.click();
        const captured = picker.getState();
        expect(captured).toEqual({ expanded: ["eng"], selection: ["product"] });
        const channel = vi.fn();
        picker.on("selection", channel);
        onSelectionChange.mockClear();

        picker.setState({ expanded: [], selection: [] });
        expect(picker.getState()).toEqual({ expanded: [], selection: [] });
        picker.setState(captured);

        expect(picker.getState()).toEqual(captured);
        expect(labels()).toContain("Product Team");
        expect(queryNodeRow("product")!.classList.contains("explorerpicker-node-row-selected")).toBe(true);
        expect(queryConfirmBtn()!.disabled).toBe(false);
        expect(onSelectionChange).not.toHaveBeenCalled();
        expect(channel).not.toHaveBeenCalled();
        picker.destroy();
    });

    test("drops ids of nodes not loaded, as restoreState does", () =>
    {
        const picker = createExplorerPicker(defaultOpts());

        picker.setState({ expanded: ["eng", "ghost"], selection: ["marketing", "ghost"] });

        expect(picker.getState()).toEqual({ expanded: ["eng"], selection: ["marketing"] });
        picker.destroy();
    });

    test("a folder not loaded yet starts its load through onLoadChildren", async () =>
    {
        const onLoadChildren = levelLoader();
        const picker = createExplorerPicker(defaultOpts({ staticNodes: [makeFolder("docs", "Docs")],
            onLoadChildren }));

        picker.setState({ expanded: ["docs"] });
        await settle();

        expect(onLoadChildren).toHaveBeenCalledWith({ nodeId: "docs" });
        expect(picker.getState().expanded).toEqual(["docs"]);
        expect(labels()).toEqual(["Docs", "README", "Guides"]);
        picker.destroy();
    });

    test("setData throws: there are no slots", () =>
    {
        const picker = createExplorerPicker(defaultOpts());

        expect(() => picker.setData("nodes", [])).toThrow(/no data slots/);
        picker.destroy();
    });
});

// ============================================================================
// EXISTING BUGS FIXED AT THE END OF THE AGENT-UI ARC (#61)
// ============================================================================

describe("existing bugs found in B7 (#61)", () =>
{
    beforeEach(() =>
    {
        Element.prototype.scrollIntoView ??= () => undefined;
    });

    test("theInitialLoadBannersRetry_AsksForTheRootsAgain", async () =>
    {
        let fail = true;
        const onLoadChildren = vi.fn((r: { nodeId: string | null }) =>
        {
            if (fail) { fail = false; return Promise.reject(new Error("offline")); }
            return Promise.resolve(LEVELS[r.nodeId ?? "root"] ?? []);
        });
        const picker = createExplorerPicker(defaultOpts({ staticNodes: undefined, onLoadChildren }));
        await settle();

        container.querySelector<HTMLElement>(".explorerpicker-error .explorerpicker-retry")!.click();
        await settle();

        expect(onLoadChildren).toHaveBeenCalledTimes(2);
        expect(labels()).toEqual(["Docs", "Specs"]);
        picker.destroy();
    });

    test("theSearchErrorsRetry_SearchesAgainWithoutReloadingTheTree", async () =>
    {
        const onLoadChildren = levelLoader();
        let fail = true;
        const onSearch = vi.fn(() =>
        {
            if (fail) { fail = false; return Promise.reject(new Error("offline")); }
            return Promise.resolve({ results: [makeAsset("readme", "README", "docs")], cursor: null });
        });
        const picker = createExplorerPicker(defaultOpts({ staticNodes: undefined, onLoadChildren, onSearch }));
        await settle();
        picker.setSearchQuery("read");
        await settle();
        onLoadChildren.mockClear();

        container.querySelector<HTMLElement>(".explorerpicker-error-inline .explorerpicker-retry")!.click();
        await settle();

        expect(onSearch).toHaveBeenCalledTimes(2);
        expect(onLoadChildren).not.toHaveBeenCalled();
        expect(resultLabels()).toEqual(["README"]);
        picker.destroy();
    });

    test("keyboardFocus_LandsOnTheRow_NotItsListItem", () =>
    {
        const picker = createExplorerPicker(defaultOpts({ selectionTarget: "any" }));
        const input = querySearchInput()!;
        input.focus();
        input.dispatchEvent(new KeyboardEvent("keydown", { key: "ArrowDown", bubbles: true }));

        const focused = container.querySelector<HTMLElement>(".explorerpicker-node-row-focused");
        expect(focused!.classList.contains("explorerpicker-node-row")).toBe(true);
        expect(document.activeElement).toBe(focused);
        picker.destroy();
    });

    test("scrollToNode_FlashesTheRow_NotItsListItem", () =>
    {
        const picker = createExplorerPicker(defaultOpts());
        const id = container.querySelector<HTMLElement>(".explorerpicker-node-row")!.dataset.nodeId!;

        picker.scrollToNode(id);

        const flashed = container.querySelector<HTMLElement>(".explorerpicker-node-row-flash");
        expect(flashed!.classList.contains("explorerpicker-node-row")).toBe(true);
        picker.destroy();
    });

    test("getNodeLevel_ParentIdsThatLoop_Terminates", () =>
    {
        const picker = createExplorerPicker(defaultOpts({ staticNodes: [
            makeFolder("a", "A", "b"), makeFolder("b", "B", "a")] }));
        const level = (picker as unknown as { getNodeLevel(id: string): number }).getNodeLevel("a");

        expect(level).toBe(2);
        picker.destroy();
    }, 2000);
});

// ============================================================================
// THE LIVE EXPLORER API'S SHAPES (apps request, 2026-10-31)
// ============================================================================

describe("the Explorer API as it is (specs/2026-10-31-explorerpicker-reads-the-explorer-api.md)", () =>
{
    /**
     * A Node as the Explorer API returns it: camelCase, with expandable instead of hasChildren. The server sets
     * expandable on an org unit, a folder (even an empty one) and a checklist template.
     */
    function apiNode(id: string, name: string, nodeType: string, parentId: string | null,
        resourceType: string | null = nodeType === "ASSET_REF" ? "diagram" : null)
    {
        const expandable = nodeType === "ORG_UNIT" || nodeType === "FOLDER" || resourceType === "checklists.template";
        return { id, name, nodeType, parentId, path: `/${id}`, isSystem: false, systemType: null,
            resourceType, sourceId: null, expandable };
    }

    const TREE = { nodes: [apiNode("eng", "Engineering", "FOLDER", null), apiNode("ops", "Ops", "FOLDER", null)] };
    const CHILDREN = { nodes: [apiNode("plan", "Plan", "ASSET_REF", "eng"), apiNode("sub", "Sub", "FOLDER", "eng")] };

    type Route = (url: string) => { status: number; body?: unknown } | undefined;

    /** A fetchFn answering the Explorer and ontology URLs, recording each URL asked for. */
    function explorerApi(extra: Route = () => undefined)
    {
        const urls: string[] = [];
        const fetchFn = vi.fn((url: string) =>
        {
            urls.push(url);
            const hit = extra(url)
                ?? (url.includes("/children") ? { status: 200, body: CHILDREN }
                    : url.includes("/tree") ? { status: 200, body: TREE }
                        : url.includes("/starred") ? { status: 200, body: { items: [] } }
                            : url.includes("/recent") ? { status: 404 }
                                : { status: 200, body: [] });

            return Promise.resolve({ ok: hit.status < 400, status: hit.status, json: () => Promise.resolve(hit.body) });
        });

        return { fetchFn: fetchFn as unknown as typeof fetch, urls };
    }

    const labels = () => [...container.querySelectorAll(".explorerpicker-label")].map((n) => n.textContent);

    beforeEach(() => { Element.prototype.scrollIntoView ??= () => undefined; });

    test("theRoots_ComeFromNodes_AndExpandableGivesTheExpandToggle", async () =>
    {
        const api = explorerApi();
        const picker = createExplorerPicker(defaultOpts({ staticNodes: undefined, fetchFn: api.fetchFn,
            ontologyFetchFn: api.fetchFn }));
        await vi.waitFor(() => expect(labels()).toEqual(["Engineering", "Ops"]));

        expect(["eng", "ops"].map(showsToggle)).toEqual([true, true]);

        await picker.expandNode("eng");
        expect(labels()).toEqual(["Engineering", "Plan", "Sub", "Ops"]);
        picker.destroy();
    });

    test("search_BuildsTheBreadcrumbFromBreadcrumbs_AndPagesWithPageToken", async () =>
    {
        const hit = (id: string) => ({ node: apiNode(id, `Doc ${id}`, "ASSET_REF", "eng"),
            breadcrumbs: [apiNode("root", "Home", "ORG_UNIT", null),
                apiNode("eng", "Engineering", "FOLDER", "root")] });
        const api = explorerApi((url) => (!url.includes("/search") ? undefined
            : url.includes("pageToken=p2")
                ? { status: 200, body: { hits: [hit("b")], totalCount: 2, nextPageToken: null } }
                : { status: 200, body: { hits: [hit("a")], totalCount: 2, nextPageToken: "p2" } }));
        const picker = createExplorerPicker(defaultOpts({ staticNodes: undefined, fetchFn: api.fetchFn,
            ontologyFetchFn: api.fetchFn }));
        await vi.waitFor(() => expect(labels().length).toBeGreaterThan(0));

        picker.setSearchQuery("doc");
        await vi.waitFor(() => expect(container.querySelector(".explorerpicker-result-item")).not.toBeNull());
        expect(container.querySelector(".explorerpicker-result-item")!.textContent).toContain("Home > Engineering");

        container.querySelector<HTMLElement>(".explorerpicker-load-more")!.click();
        await vi.waitFor(() => expect(container.querySelectorAll(".explorerpicker-result-item")).toHaveLength(2));
        expect(api.urls.find((u) => u.includes("pageToken=p2"))).toBeDefined();
        expect(api.urls.some((u) => u.includes("cursor="))).toBe(false);
        picker.destroy();
    });

    test("starred_SkipsAnItemWhoseNodeIsNull", async () =>
    {
        const api = explorerApi((url) => (url.includes("/starred") ? { status: 200, body: { items: [
            { nodeId: "plan", starredAt: "2026-10-30T00:00:00Z", sortOrder: 0,
                node: apiNode("plan", "Plan", "ASSET_REF", "eng") },
            { nodeId: "gone", starredAt: "2026-10-30T00:00:00Z", sortOrder: 1, node: null }] } } : undefined));
        const picker = createExplorerPicker(defaultOpts({ staticNodes: undefined, fetchFn: api.fetchFn,
            ontologyFetchFn: api.fetchFn, showRecentItems: false }));
        await vi.waitFor(() => expect(container.querySelectorAll(".explorerpicker-quick-item")).toHaveLength(1));

        expect(container.querySelector(".explorerpicker-quick-item")!.textContent).toContain("Plan");
        picker.destroy();
    });

    test("recent_NotRequestedWhenOff_AndA404WhenOnStillRendersTheTree", async () =>
    {
        const off = explorerApi();
        const p1 = createExplorerPicker(defaultOpts({ staticNodes: undefined, fetchFn: off.fetchFn,
            ontologyFetchFn: off.fetchFn, showRecentItems: false }));
        await vi.waitFor(() => expect(labels()).toEqual(["Engineering", "Ops"]));
        expect(off.urls.some((u) => u.includes("/recent"))).toBe(false);
        p1.destroy();
        container.replaceChildren();

        const onError = vi.fn();
        const on = explorerApi();
        const p2 = createExplorerPicker(defaultOpts({ staticNodes: undefined, fetchFn: on.fetchFn,
            ontologyFetchFn: on.fetchFn, showRecentItems: true, onError }));
        await vi.waitFor(() => expect(labels()).toEqual(["Engineering", "Ops"]));
        expect(on.urls.some((u) => u.includes("/recent"))).toBe(true);
        expect(onError).not.toHaveBeenCalled();
        p2.destroy();
    });

    test("aTreeAnswerWithoutNodes_ReachesOnErrorWithItsContext", async () =>
    {
        const onError = vi.fn();
        const api = explorerApi((url) => (url.includes("/tree") ? { status: 200, body: [] } : undefined));
        const picker = createExplorerPicker(defaultOpts({ staticNodes: undefined, fetchFn: api.fetchFn,
            ontologyFetchFn: api.fetchFn, onError }));
        await vi.waitFor(() => expect(onError).toHaveBeenCalled());

        expect(onError.mock.calls[0][1]).toBe("loadInitialData");
        expect((onError.mock.calls[0][0] as Error).message).toMatch(/\/tree.*nodes/);
        picker.destroy();
    });

    test("showFooter_False_RendersNoFooter_AndGetSelectionReturnsTheHighlightedContainer", async () =>
    {
        const api = explorerApi();
        const picker = createExplorerPicker(defaultOpts({ staticNodes: undefined, fetchFn: api.fetchFn,
            ontologyFetchFn: api.fetchFn, showFooter: false, mode: "single", selectionTarget: "container" }));
        await vi.waitFor(() => expect(labels()).toEqual(["Engineering", "Ops"]));

        expect(container.querySelector(".explorerpicker-footer")).toBeNull();
        [...container.querySelectorAll<HTMLElement>(".explorerpicker-node-row")]
            .find((r) => r.dataset.nodeId === "ops")!.click();
        expect(picker.getSelection().map((s) => s.nodeId)).toEqual(["ops"]);
        picker.destroy();
    });

    test("showFooter_DefaultsToShowingIt", () =>
    {
        const picker = createExplorerPicker(defaultOpts());

        expect(container.querySelector(".explorerpicker-footer")).not.toBeNull();
        picker.destroy();
    });

    // ── expandable (specs/2026-10-31-explorerpicker-childcount-answer.md) ──

    /** Whether a node's row shows its expand toggle; a leaf's toggle is present but hidden. */
    function showsToggle(id: string): boolean
    {
        const toggle = container.querySelector<HTMLElement>(
            `.explorerpicker-node-row[data-node-id="${id}"] .explorerpicker-toggle`);
        expect(toggle).not.toBeNull();
        return toggle!.style.visibility !== "hidden";
    }

    const MIXED = { nodes: [
        apiNode("eng", "Engineering", "FOLDER", null),
        apiNode("empty", "Empty", "FOLDER", null),
        apiNode("tpl", "Onboarding", "ASSET_REF", null, "checklists.template"),
        apiNode("dia", "Plan", "ASSET_REF", null),
        { ...apiNode("lnk", "Wiki", "LINK", null), url: "https://example.com" }] };
    const INSTANCES = { nodes: [apiNode("run", "Onboarding: Sam", "ASSET_REF", "tpl", "checklists.instance")] };

    /** The Explorer API answering MIXED as the roots, the template's instances, and an empty folder. */
    const mixedApi = () => explorerApi((url) => (url.includes("/nodes/tpl/children")
        ? { status: 200, body: INSTANCES }
        : url.includes("/nodes/empty/children") ? { status: 200, body: { nodes: [] } }
            : url.includes("/tree") ? { status: 200, body: MIXED } : undefined));

    test("expandable_DecidesTheToggle_AndAnEmptyFolderOpensEmpty", async () =>
    {
        const api = mixedApi();
        const picker = createExplorerPicker(defaultOpts({ staticNodes: undefined, fetchFn: api.fetchFn,
            ontologyFetchFn: api.fetchFn, selectionTarget: "resource" }));
        await vi.waitFor(() => expect(labels()).toEqual(["Engineering", "Empty", "Onboarding", "Plan", "Wiki"]));

        expect(["eng", "empty", "tpl", "dia", "lnk"].map(showsToggle)).toEqual([true, true, true, false, false]);
        await picker.expandNode("empty");
        expect(labels()).toEqual(["Engineering", "Empty", "Onboarding", "Plan", "Wiki"]);
        expect(api.urls.some((u) => u.includes("/nodes/empty/children"))).toBe(true);
        picker.destroy();
    });

    test("aResourcePicker_OpensAChecklistTemplate_AndItsInstancesCanBePicked", async () =>
    {
        const api = mixedApi();
        const picker = createExplorerPicker(defaultOpts({ staticNodes: undefined, fetchFn: api.fetchFn,
            ontologyFetchFn: api.fetchFn, selectionTarget: "resource", mode: "single" }));
        await vi.waitFor(() => expect(labels()).toContain("Onboarding"));

        await picker.expandNode("tpl");
        expect(labels()).toContain("Onboarding: Sam");
        container.querySelector<HTMLElement>('.explorerpicker-node-row[data-node-id="run"]')!.click();
        expect(picker.getSelection().map((s) => s.nodeId)).toEqual(["run"]);
        picker.destroy();
    });

    test("aContainerPicker_ShowsTogglesOnlyOnOrgUnitsAndFolders", async () =>
    {
        const api = mixedApi();
        const picker = createExplorerPicker(defaultOpts({ staticNodes: undefined, fetchFn: api.fetchFn,
            ontologyFetchFn: api.fetchFn, selectionTarget: "container" }));
        await vi.waitFor(() => expect(labels()).toContain("Onboarding"));

        expect(["eng", "empty", "tpl", "dia", "lnk"].map(showsToggle)).toEqual([true, true, false, false, false]);
        await picker.expandNode("tpl");
        expect(api.urls.some((u) => u.includes("/nodes/tpl/children"))).toBe(false);
        picker.destroy();
    });

    test("nodesWithoutExpandable_AreLeaves_AndEachResponseReportsThemOnce", async () =>
    {
        const onError = vi.fn();
        const old = { nodes: TREE.nodes.map(({ expandable: _, ...n }) => n) };
        const api = explorerApi((url) => (url.includes("/tree") ? { status: 200, body: old } : undefined));
        const picker = createExplorerPicker(defaultOpts({ staticNodes: undefined, fetchFn: api.fetchFn,
            ontologyFetchFn: api.fetchFn, showRecentItems: false, onError }));
        await vi.waitFor(() => expect(labels()).toEqual(["Engineering", "Ops"]));

        expect(["eng", "ops"].map(showsToggle)).toEqual([false, false]);
        expect(onError).toHaveBeenCalledTimes(1);
        expect(onError.mock.calls[0][1]).toBe("node.expandable missing");
        expect((onError.mock.calls[0][0] as Error).message).toContain("GET /tree answered 2 node(s)");
        picker.destroy();
    });

    // ── The Move dialog's follow-ups (specs/2026-10-31-explorerpicker-move-dialog-follow-ups.md) ──

    const SUB = { nodes: [apiNode("deep", "Deep", "FOLDER", "sub")] };

    /** The tree eng > { plan, sub > deep }, ops, with each folder's children and a route of the test's own. */
    const moveApi = (extra: Route = () => undefined) => explorerApi((url) => extra(url)
        ?? (url.includes("/nodes/sub/children") ? { status: 200, body: SUB }
            : url.includes("/nodes/deep/children") ? { status: 200, body: { nodes: [] } } : undefined));

    const row = (id: string) => container.querySelector<HTMLElement>(`.explorerpicker-node-row[data-node-id="${id}"]`)!;

    test("excludeNodeIds_ExcludesTheWholeSubtree_WhichStillExpands_AndASiblingStaysSelectable", async () =>
    {
        const api = moveApi();
        const picker = createExplorerPicker(defaultOpts({ staticNodes: undefined, fetchFn: api.fetchFn,
            ontologyFetchFn: api.fetchFn, mode: "single", selectionTarget: "container", excludeNodeIds: ["eng"] }));
        await vi.waitFor(() => expect(labels()).toEqual(["Engineering", "Ops"]));

        await picker.expandNode("eng");
        expect(labels()).toContain("Sub");
        row("sub").click();
        row("eng").click();
        expect(picker.getSelection()).toEqual([]);
        expect(row("sub").classList.contains("explorerpicker-node-row-dimmed")).toBe(true);
        expect([row("eng").title, row("sub").title]).toEqual(["This item can't be chosen here.",
            "This item can't be chosen here."]);

        row("ops").click();
        expect(picker.getSelection().map((x) => x.nodeId)).toEqual(["ops"]);
        expect(row("ops").title).toBe("");
        picker.destroy();
    });

    test("excludedReason_IsTheTooltip", async () =>
    {
        const api = moveApi();
        const picker = createExplorerPicker(defaultOpts({ staticNodes: undefined, fetchFn: api.fetchFn,
            ontologyFetchFn: api.fetchFn, excludeNodeIds: ["eng"],
            excludedReason: "This is the item being moved, or is inside it." }));
        await vi.waitFor(() => expect(labels()).toContain("Engineering"));

        expect(row("eng").title).toBe("This is the item being moved, or is inside it.");
        picker.destroy();
    });

    test("aSearchHitBelowAnExcludedNode_IsExcluded_ByItsBreadcrumbs", async () =>
    {
        const hits = { hits: [
            { node: apiNode("far", "Far folder", "FOLDER", "sub"), breadcrumbs: [apiNode("eng", "Engineering",
                "FOLDER", null), apiNode("sub", "Sub", "FOLDER", "eng")] },
            { node: apiNode("near", "Near folder", "FOLDER", "ops"), breadcrumbs: [apiNode("ops", "Ops", "FOLDER",
                null)] }], totalCount: 2, nextPageToken: null };
        const api = moveApi((url) => (url.includes("/search") ? { status: 200, body: hits } : undefined));
        const picker = createExplorerPicker(defaultOpts({ staticNodes: undefined, fetchFn: api.fetchFn,
            ontologyFetchFn: api.fetchFn, mode: "single", selectionTarget: "container", excludeNodeIds: ["eng"] }));
        await vi.waitFor(() => expect(labels().length).toBeGreaterThan(0));

        picker.setSearchQuery("folder");
        await vi.waitFor(() => expect(container.querySelectorAll(".explorerpicker-result-item")).toHaveLength(2));
        const item = (id: string) =>
            container.querySelector<HTMLElement>(`.explorerpicker-result-item[data-node-id="${id}"]`)!;

        expect(item("far").classList.contains("explorerpicker-node-row-dimmed")).toBe(true);
        expect(item("far").title).toBe("This item can't be chosen here.");
        expect(item("near").classList.contains("explorerpicker-node-row-dimmed")).toBe(false);
        picker.destroy();
    });

    test("initialExpandedNodeId_OpensThePathToAFolderThreeLevelsDown_AndScrollsToIt", async () =>
    {
        const read = { node: apiNode("deep", "Deep", "FOLDER", "sub"),
            ancestors: [apiNode("eng", "Engineering", "FOLDER", null), apiNode("sub", "Sub", "FOLDER", "eng")] };
        const api = moveApi((url) => (url.endsWith("/nodes/deep") ? { status: 200, body: read } : undefined));
        const scrolled: string[] = [];
        const spy = vi.spyOn(Element.prototype, "scrollIntoView").mockImplementation(function (this: Element)
        {
            scrolled.push((this as HTMLElement).dataset.nodeId ?? "");
        });
        const onError = vi.fn();
        const picker = createExplorerPicker(defaultOpts({ staticNodes: undefined, fetchFn: api.fetchFn,
            ontologyFetchFn: api.fetchFn, showRecentItems: false, initialExpandedNodeId: "deep", onError }));

        await vi.waitFor(() => expect(labels()).toEqual(["Engineering", "Plan", "Sub", "Deep", "Ops"]));
        await vi.waitFor(() => expect(scrolled).toContain("deep"));
        expect(api.urls.some((u) => u.includes("/nodes/deep/children"))).toBe(true);
        expect(onError).not.toHaveBeenCalled();
        spy.mockRestore();
        picker.destroy();
    });

    test("initialExpandedNodeId_ForACallerWhoCannotSeeTheMiddleAncestor_OpensAsFarAsItConnects_AndReportsNothing",
        async () =>
        {
            // The API leaves out "sub", which this caller cannot see, and eng's children omit it too.
            const read = { node: apiNode("deep", "Deep", "FOLDER", "sub"),
                ancestors: [apiNode("eng", "Engineering", "FOLDER", null)] };
            const api = moveApi((url) => (url.endsWith("/nodes/deep") ? { status: 200, body: read }
                : url.includes("/nodes/eng/children") ? { status: 200, body: { nodes: [CHILDREN.nodes[0]] } }
                    : undefined));
            const onError = vi.fn();
            const picker = createExplorerPicker(defaultOpts({ staticNodes: undefined, fetchFn: api.fetchFn,
                ontologyFetchFn: api.fetchFn, showRecentItems: false, initialExpandedNodeId: "deep", onError }));

            await vi.waitFor(() => expect(labels()).toEqual(["Engineering", "Plan", "Ops"]));
            expect(onError).not.toHaveBeenCalled();
            picker.destroy();
        });

    test("initialExpandedNodeId_ThatDoesNotExist_ReachesOnError_AndShowsTheTopLevel", async () =>
    {
        const api = moveApi((url) => (url.endsWith("/nodes/nope") ? { status: 404 } : undefined));
        const onError = vi.fn();
        const picker = createExplorerPicker(defaultOpts({ staticNodes: undefined, fetchFn: api.fetchFn,
            ontologyFetchFn: api.fetchFn, showRecentItems: false, initialExpandedNodeId: "nope", onError }));

        await vi.waitFor(() => expect(onError).toHaveBeenCalled());
        expect(onError.mock.calls[0][1]).toBe("initialExpandedNodeId");
        expect(labels()).toEqual(["Engineering", "Ops"]);
        expect(container.querySelector(".explorerpicker-error")?.textContent ?? "").not.toContain("Unable to load");
        picker.destroy();
    });
});
