/*
 * SPDX-FileCopyrightText: 2026 Priya Vijai Kalyan <priyavijai.kalyan2007@proton.me>
 * SPDX-FileCopyrightText: 2026 Outcrop Inc
 * SPDX-License-Identifier: MIT
 * Repository: pvk2007/theme
 * File GUID: a8b3d4f1-2c5e-4a9b-bf67-1e3d5c7a9b02
 * Created: 2026-03-19
 */

/**
 * Tests: SymbolPicker
 * Comprehensive Vitest unit tests for the SymbolPicker component.
 * Covers: factory, options, popup behaviour, category switching,
 * search filtering, selection callbacks, and lifecycle.
 */

import { describe, test, expect, beforeEach, afterEach, vi } from "vitest";
import { destroyProbe } from "../../tests/destroy-probe";
import {
    SymbolPicker,
    createSymbolPicker,
} from "./symbolpicker";
import type {
    SymbolPickerOptions,
    SymbolItem,
    SymbolCategory,
} from "./symbolpicker";

// ============================================================================
// HELPERS
// ============================================================================

let container: HTMLDivElement;

function createContainer(): HTMLDivElement
{
    const el = document.createElement("div");
    el.id = "test-symbolpicker-container";
    document.body.appendChild(el);
    return el;
}

function removeContainer(): void
{
    if (container && container.parentNode)
    {
        container.parentNode.removeChild(container);
    }
}

function buildTestCategory(): SymbolCategory
{
    return {
        id: "test-cat",
        label: "Test",
        items: [
            { char: "A", name: "Letter A", code: "U+0041", category: "test-cat" },
            { char: "B", name: "Letter B", code: "U+0042", category: "test-cat" },
            { char: "C", name: "Letter C", code: "U+0043", category: "test-cat" },
        ],
    };
}

function buildSecondCategory(): SymbolCategory
{
    return {
        id: "test-cat2",
        label: "Second",
        items: [
            { char: "X", name: "Letter X", code: "U+0058", category: "test-cat2" },
            { char: "Y", name: "Letter Y", code: "U+0059", category: "test-cat2" },
        ],
    };
}

// ============================================================================
// SETUP / TEARDOWN
// ============================================================================

beforeEach(() =>
{
    container = createContainer();
    // Clear localStorage to avoid test cross-contamination
    localStorage.removeItem("symbolpicker-recent");
    // jsdom does not implement scrollIntoView; stub it globally.
    Element.prototype.scrollIntoView = vi.fn();
});

afterEach(() =>
{
    removeContainer();
    localStorage.removeItem("symbolpicker-recent");
});

// ============================================================================
// FACTORY — createSymbolPicker
// ============================================================================

describe("createSymbolPicker", () =>
{
    test("Factory_WithContainerId_ReturnsPicker", () =>
    {
        const picker = createSymbolPicker("test-symbolpicker-container", {
            mode: "unicode",
        });
        expect(picker).toBeInstanceOf(SymbolPicker);
        picker.destroy();
    });

    test("Factory_MountsElementInContainer", () =>
    {
        const picker = createSymbolPicker("test-symbolpicker-container", {
            mode: "unicode",
        });
        expect(container.children.length).toBeGreaterThan(0);
        picker.destroy();
    });

    test("Factory_WithInvalidContainer_Throws", () =>
    {
        // ERR-1. This case asserted the defect: a container that is
        // not there used to be logged and walked past. AGENTS.md
        // calls that returning a null object.
        expect(() =>
        {
            const picker = createSymbolPicker("nonexistent-id", {
                mode: "unicode",
            });
            picker.destroy();
        }).toThrow(/was not found/);
    });
});

// ============================================================================
// CONSTRUCTOR
// ============================================================================

describe("SymbolPicker constructor", () =>
{
    test("Constructor_WithDefaults_CreatesInstance", () =>
    {
        const picker = new SymbolPicker();
        expect(picker).toBeInstanceOf(SymbolPicker);
        picker.destroy();
    });

    test("Constructor_WithCustomCategories_UsesProvided", () =>
    {
        const cat = buildTestCategory();
        const picker = new SymbolPicker({
            mode: "unicode",
            categories: [cat],
        });
        picker.show("test-symbolpicker-container");
        expect(picker.getElement()).not.toBeNull();
        picker.destroy();
    });

    test("Constructor_ModeIcons_StartsInIconsMode", () =>
    {
        const picker = new SymbolPicker({ mode: "icons" });
        picker.show("test-symbolpicker-container");
        expect(picker.getElement()).not.toBeNull();
        picker.destroy();
    });

    test("Constructor_ModeBoth_DefaultsToUnicode", () =>
    {
        const picker = new SymbolPicker({ mode: "both" });
        picker.show("test-symbolpicker-container");
        expect(picker.getElement()).not.toBeNull();
        picker.destroy();
    });
});

// ============================================================================
// OPTIONS
// ============================================================================

describe("SymbolPicker options", () =>
{
    test("an inline picker marks its root, and a popup picker does not", () =>
    {
        // #304. The contained scroll applies to the popup only, so an inline picker does not hold the page.
        const inline = new SymbolPicker({ inline: true, mode: "unicode" });
        const popup = new SymbolPicker({ mode: "unicode" });
        inline.show("test-symbolpicker-container");
        popup.show("test-symbolpicker-container");

        expect(inline.getElement()!.classList.contains("symbolpicker-inline")).toBe(true);
        expect(popup.getElement()!.classList.contains("symbolpicker-inline")).toBe(false);
        inline.destroy();
        popup.destroy();
    });

    test("Options_InlineTrue_PanelIsVisible", () =>
    {
        const picker = new SymbolPicker({ inline: true, mode: "unicode" });
        picker.show("test-symbolpicker-container");
        const el = picker.getElement();
        // Inline mode shows the panel directly (display: block) and
        // does not render a popup trigger button.
        const trigger = el?.querySelector(".symbolpicker-trigger");
        expect(trigger).toBeNull();
        const panel = el?.querySelector(".symbolpicker-panel");
        expect(panel).not.toBeNull();
        expect((panel as HTMLElement)?.style.display).toBe("block");
        picker.destroy();
    });

    test("Options_ShowSearchFalse_HidesSearchInput", () =>
    {
        const picker = new SymbolPicker({
            inline: true,
            mode: "unicode",
            showSearch: false,
        });
        picker.show("test-symbolpicker-container");
        const el = picker.getElement();
        const searchInput = el?.querySelector(".symbolpicker-search");
        expect(searchInput).toBeNull();
        picker.destroy();
    });

    test("Options_ShowRecentFalse_HidesRecentSection", () =>
    {
        const picker = new SymbolPicker({
            inline: true,
            mode: "unicode",
            showRecent: false,
        });
        picker.show("test-symbolpicker-container");
        const el = picker.getElement();
        const recentTab = el?.querySelector('[data-category="recent"]');
        expect(recentTab).toBeNull();
        picker.destroy();
    });

    test("Options_CustomColumns_AppliesGridColumns", () =>
    {
        const picker = new SymbolPicker({
            inline: true,
            mode: "unicode",
            columns: 8,
        });
        picker.show("test-symbolpicker-container");
        const el = picker.getElement();
        expect(el).not.toBeNull();
        picker.destroy();
    });

    test("Options_SizeSm_AppliesSmallClass", () =>
    {
        const picker = new SymbolPicker({
            inline: true,
            mode: "unicode",
            size: "sm",
        });
        picker.show("test-symbolpicker-container");
        const el = picker.getElement();
        expect(el?.classList.contains("symbolpicker-sm")).toBe(true);
        picker.destroy();
    });

    test("Options_Disabled_AppliesDisabledClass", () =>
    {
        const picker = new SymbolPicker({
            inline: true,
            mode: "unicode",
            disabled: true,
        });
        picker.show("test-symbolpicker-container");
        const el = picker.getElement();
        expect(el?.classList.contains("symbolpicker-disabled")).toBe(true);
        picker.destroy();
    });
});

// ============================================================================
// POPUP OPEN / CLOSE
// ============================================================================

describe("popup open/close", () =>
{
    test("Show_PopupMode_ElementMounted", () =>
    {
        const picker = new SymbolPicker({ inline: false, mode: "unicode" });
        picker.show("test-symbolpicker-container");
        expect(container.querySelector(".symbolpicker")).not.toBeNull();
        picker.destroy();
    });

    test("Hide_AfterShow_RemovesFromDOM", () =>
    {
        const picker = new SymbolPicker({ inline: false, mode: "unicode" });
        picker.show("test-symbolpicker-container");
        picker.hide();
        expect(container.querySelector(".symbolpicker")).toBeNull();
        picker.destroy();
    });
});

// ============================================================================
// CATEGORY TAB SWITCHING
// ============================================================================

describe("category tab switching", () =>
{
    test("Render_WithCategories_ShowsCategoryDropdown", () =>
    {
        const cat1 = buildTestCategory();
        const cat2 = buildSecondCategory();
        const picker = new SymbolPicker({
            inline: true,
            mode: "unicode",
            categories: [cat1, cat2],
        });
        picker.show("test-symbolpicker-container");
        const el = picker.getElement();
        const select = el?.querySelector(".symbolpicker-category-select") as HTMLSelectElement | null;
        // Dropdown should exist with "All" + 2 categories = at least 3 options
        expect(select).not.toBeNull();
        expect(select?.options.length).toBeGreaterThanOrEqual(3);
        picker.destroy();
    });

    test("CategoryDropdown_SwitchesActiveCategory", () =>
    {
        const cat1 = buildTestCategory();
        const cat2 = buildSecondCategory();
        const picker = new SymbolPicker({
            inline: true,
            mode: "unicode",
            categories: [cat1, cat2],
        });
        picker.show("test-symbolpicker-container");
        const el = picker.getElement();
        const select = el?.querySelector(".symbolpicker-category-select") as HTMLSelectElement | null;
        if (select && select.options.length >= 3)
        {
            // Select the second category (index 2, after "All")
            select.value = cat2.id;
            select.dispatchEvent(new Event("change"));
        }
        // After change, the dropdown value should match
        expect(select?.value).toBe(cat2.id);
        picker.destroy();
    });
});

// ============================================================================
// SEARCH FILTERING
// ============================================================================

describe("search filtering", () =>
{
    test("Search_InlineWithSearch_RendersSearchInput", () =>
    {
        const picker = new SymbolPicker({
            inline: true,
            mode: "unicode",
            showSearch: true,
        });
        picker.show("test-symbolpicker-container");
        const el = picker.getElement();
        const searchInput = el?.querySelector("input");
        expect(searchInput).not.toBeNull();
        picker.destroy();
    });

    test("Search_TypeQuery_FiltersGridItems", () =>
    {
        const cat = buildTestCategory();
        const picker = new SymbolPicker({
            inline: true,
            mode: "unicode",
            categories: [cat],
            showSearch: true,
        });
        picker.show("test-symbolpicker-container");
        const el = picker.getElement()!;
        expect(el.querySelectorAll(".symbolpicker-cell")).toHaveLength(3);

        const searchInput = el.querySelector("input") as HTMLInputElement;
        searchInput.value = "Letter A";
        searchInput.dispatchEvent(new Event("input", { bubbles: true }));

        // "grid items should be reduced" was the comment, and the
        // body asked whether a NodeList existed. querySelectorAll
        // returns an empty one rather than null, so the assertion
        // held for a filter that deleted every cell as readily as
        // for one that never ran. The count before and the surviving
        // character are what "filters" means.
        expect([...el.querySelectorAll(".symbolpicker-cell")]
            .map((c) => c.getAttribute("data-code"))).toEqual(["U+0041"]);
        picker.destroy();
    });
});

// ============================================================================
// SELECTION — onSelect / onInsert
// ============================================================================

describe("symbol selection callbacks", () =>
{
    test("ClickCell_FiresOnSelect", () =>
    {
        const onSelect = vi.fn();
        const cat = buildTestCategory();
        const picker = new SymbolPicker({
            inline: true,
            mode: "unicode",
            categories: [cat],
            onSelect,
        });
        picker.show("test-symbolpicker-container");
        const el = picker.getElement();
        const firstCell = el?.querySelector(".symbolpicker-cell") as HTMLElement;
        if (firstCell)
        {
            firstCell.click();
        }
        expect(onSelect).toHaveBeenCalled();
        picker.destroy();
    });

    test("DoubleClickCell_FiresOnInsert", () =>
    {
        const onInsert = vi.fn();
        const cat = buildTestCategory();
        const picker = new SymbolPicker({
            inline: true,
            mode: "unicode",
            categories: [cat],
            onInsert,
        });
        picker.show("test-symbolpicker-container");
        const el = picker.getElement();
        const firstCell = el?.querySelector(".symbolpicker-cell") as HTMLElement;
        if (firstCell)
        {
            firstCell.dispatchEvent(
                new MouseEvent("dblclick", { bubbles: true })
            );
        }
        expect(onInsert).toHaveBeenCalled();
        picker.destroy();
    });
});

// ============================================================================
// getValue / getSelectedSymbol
// ============================================================================

describe("getValue and getSelectedSymbol", () =>
{
    test("getValue_NoSelection_ReturnsEmptyString", () =>
    {
        const picker = new SymbolPicker({ mode: "unicode" });
        picker.show("test-symbolpicker-container");
        expect(picker.getValue()).toBe("");
        picker.destroy();
    });

    test("getSelectedSymbol_NoSelection_ReturnsNull", () =>
    {
        const picker = new SymbolPicker({ mode: "unicode" });
        picker.show("test-symbolpicker-container");
        expect(picker.getSelectedSymbol()).toBeNull();
        picker.destroy();
    });

    test("getValue_AfterCellClick_ReturnsCode", () =>
    {
        const cat = buildTestCategory();
        const picker = new SymbolPicker({
            inline: true,
            mode: "unicode",
            categories: [cat],
        });
        picker.show("test-symbolpicker-container");
        const el = picker.getElement()!;

        (el.querySelectorAll<HTMLElement>(".symbolpicker-cell")[1]).click();

        // The comment named the answer -- "getValue should return
        // the code" -- and truthy was true of every code this
        // fixture has. The SECOND cell is clicked so the assertion
        // cannot hold for a picker that simply reports its first
        // item.
        expect(picker.getValue()).toBe("U+0042");
        picker.destroy();
    });
});

// ============================================================================
// DESTROY
// ============================================================================

describe("destroy", () =>
{
    test("destroy_RemovesFromDOM", () =>
    {
        const picker = createSymbolPicker("test-symbolpicker-container", {
            mode: "unicode",
        });
        expect(container.children.length).toBeGreaterThan(0);
        picker.destroy();
        expect(picker.getElement()).toBeNull();
    });

    test("destroy_CalledTwice_DoesNotThrow", () =>
    {
        const picker = new SymbolPicker({ mode: "unicode" });
        picker.show("test-symbolpicker-container");
        const probe = destroyProbe();

        picker.destroy();
        const first = probe.total();
        picker.destroy();

        expect(first).toBeGreaterThan(0);
        expect(probe.total()).toBe(first);
        probe.restore();
    });
});

// ============================================================================
// getElement
// ============================================================================

describe("getElement", () =>
{
    test("getElement_AfterShow_ReturnsHTMLElement", () =>
    {
        const picker = new SymbolPicker({ mode: "unicode" });
        picker.show("test-symbolpicker-container");
        expect(picker.getElement()).toBeInstanceOf(HTMLElement);
        picker.destroy();
    });

    test("getElement_AfterDestroy_ReturnsNull", () =>
    {
        const picker = new SymbolPicker({ mode: "unicode" });
        picker.show("test-symbolpicker-container");
        picker.destroy();
        expect(picker.getElement()).toBeNull();
    });
});

// ============================================================================
// ENABLE / DISABLE
// ============================================================================

describe("enable and disable", () =>
{
    test("disable_AddsDisabledClass", () =>
    {
        const picker = new SymbolPicker({ inline: true, mode: "unicode" });
        picker.show("test-symbolpicker-container");
        picker.disable();
        const el = picker.getElement();
        expect(el?.classList.contains("symbolpicker-disabled")).toBe(true);
        picker.destroy();
    });

    test("enable_RemovesDisabledClass", () =>
    {
        const picker = new SymbolPicker({
            inline: true,
            mode: "unicode",
            disabled: true,
        });
        picker.show("test-symbolpicker-container");
        picker.enable();
        const el = picker.getElement();
        expect(el?.classList.contains("symbolpicker-disabled")).toBe(false);
        picker.destroy();
    });
});

// ============================================================================
// CATEGORY DROPDOWN — "ALL" OPTION
// ============================================================================

describe("category dropdown all option", () =>
{
    test("CategoryDropdown_FirstOptionIsAll", () =>
    {
        const cat1 = buildTestCategory();
        const cat2 = buildSecondCategory();
        const picker = new SymbolPicker({
            inline: true,
            mode: "unicode",
            categories: [cat1, cat2],
        });
        picker.show("test-symbolpicker-container");
        const el = picker.getElement();
        const select = el?.querySelector(
            ".symbolpicker-category-select"
        ) as HTMLSelectElement | null;
        expect(select?.options[0]?.value).toBe("__all__");
        expect(select?.options[0]?.textContent).toBe("All");
        picker.destroy();
    });

    test("CategoryDropdown_AllSelected_ShowsItemsFromAllCategories", () =>
    {
        const cat1 = buildTestCategory();
        const cat2 = buildSecondCategory();
        const picker = new SymbolPicker({
            inline: true,
            mode: "unicode",
            categories: [cat1, cat2],
        });
        picker.show("test-symbolpicker-container");
        const el = picker.getElement();
        const cells = el?.querySelectorAll(".symbolpicker-cell");
        // All items from both categories should be present
        const totalItems = cat1.items.length + cat2.items.length;
        expect(cells?.length).toBeGreaterThanOrEqual(totalItems);
        picker.destroy();
    });
});

// ============================================================================
// CROSS-CATEGORY SEARCH
// ============================================================================

describe("cross-category search", () =>
{
    test("Search_AcrossCategories_FindsMatchesInBoth", () =>
    {
        const cat1 = buildTestCategory();
        const cat2 = buildSecondCategory();
        const picker = new SymbolPicker({
            inline: true,
            mode: "unicode",
            categories: [cat1, cat2],
            showSearch: true,
        });
        picker.show("test-symbolpicker-container");
        const el = picker.getElement();
        const searchInput = el?.querySelector("input") as HTMLInputElement;
        if (searchInput)
        {
            searchInput.value = "Letter";
            searchInput.dispatchEvent(new Event("input", { bubbles: true }));
        }
        const cells = el?.querySelectorAll(".symbolpicker-cell");
        // All 5 items have "Letter" in their name
        expect(cells?.length).toBe(5);
        picker.destroy();
    });

    test("Search_NoMatch_ShowsEmptyGrid", () =>
    {
        const cat1 = buildTestCategory();
        const picker = new SymbolPicker({
            inline: true,
            mode: "unicode",
            categories: [cat1],
            showSearch: true,
        });
        picker.show("test-symbolpicker-container");
        const el = picker.getElement();
        const searchInput = el?.querySelector("input") as HTMLInputElement;
        if (searchInput)
        {
            searchInput.value = "zzzzz_nomatch";
            searchInput.dispatchEvent(new Event("input", { bubbles: true }));
        }
        const cells = el?.querySelectorAll(".symbolpicker-cell");
        expect(cells?.length).toBe(0);
        picker.destroy();
    });

    test("Search_ByCharacter_FindsExactMatch", () =>
    {
        const cat1 = buildTestCategory();
        const picker = new SymbolPicker({
            inline: true,
            mode: "unicode",
            categories: [cat1],
            showSearch: true,
        });
        picker.show("test-symbolpicker-container");
        const el = picker.getElement();
        const searchInput = el?.querySelector("input") as HTMLInputElement;
        if (searchInput)
        {
            searchInput.value = "A";
            searchInput.dispatchEvent(new Event("input", { bubbles: true }));
        }
        const cells = el?.querySelectorAll(".symbolpicker-cell");
        // "A" matches char "A" and name "Letter A"
        expect(cells!.length).toBeGreaterThanOrEqual(1);
        picker.destroy();
    });
});

// ============================================================================
// MODE SWITCHING
// ============================================================================

describe("mode switching", () =>
{
    test("SetMode_SwitchesToIcons", () =>
    {
        const picker = new SymbolPicker({
            inline: true,
            mode: "both",
        });
        picker.show("test-symbolpicker-container");
        picker.setMode("icons");
        // After switching, the grid should be re-rendered (no crash)
        const el = picker.getElement();
        expect(el).not.toBeNull();
        picker.destroy();
    });

    test("SetMode_SwitchesToUnicode", () =>
    {
        const picker = new SymbolPicker({
            inline: true,
            mode: "both",
        });
        picker.show("test-symbolpicker-container");
        picker.setMode("icons");
        picker.setMode("unicode");
        const el = picker.getElement();
        expect(el).not.toBeNull();
        picker.destroy();
    });

    test("ModeBoth_RendersModeTabButtons", () =>
    {
        const picker = new SymbolPicker({
            inline: true,
            mode: "both",
        });
        picker.show("test-symbolpicker-container");
        const el = picker.getElement();
        const tabs = el?.querySelectorAll(".symbolpicker-mode-tab");
        expect(tabs?.length).toBe(2);
        picker.destroy();
    });

    test("ModeUnicode_NoModeTabButtons", () =>
    {
        const picker = new SymbolPicker({
            inline: true,
            mode: "unicode",
        });
        picker.show("test-symbolpicker-container");
        const el = picker.getElement();
        const tabs = el?.querySelectorAll(".symbolpicker-mode-tab");
        expect(tabs?.length).toBe(0);
        picker.destroy();
    });
});

// ============================================================================
// RECENT ITEMS
// ============================================================================

describe("recent items", () =>
{
    test("RecentItems_InitiallyEmpty_NoRecentSection", () =>
    {
        const cat = buildTestCategory();
        const picker = new SymbolPicker({
            inline: true,
            mode: "unicode",
            categories: [cat],
            showRecent: true,
        });
        picker.show("test-symbolpicker-container");
        const el = picker.getElement();
        const recentHeader = el?.querySelector(
            ".symbolpicker-recent-header"
        );
        expect(recentHeader).toBeNull();
        picker.destroy();
    });

    test("RecentItems_AfterInsert_AppearsInRecent", () =>
    {
        const cat = buildTestCategory();
        const picker = new SymbolPicker({
            inline: true,
            mode: "unicode",
            categories: [cat],
            showRecent: true,
        });
        picker.show("test-symbolpicker-container");
        const el = picker.getElement();
        // Click first cell to select, then dblclick to insert
        const firstCell = el?.querySelector(
            ".symbolpicker-cell"
        ) as HTMLElement;
        if (firstCell)
        {
            firstCell.dispatchEvent(
                new MouseEvent("dblclick", { bubbles: true })
            );
        }
        // Check localStorage has recent items
        const stored = localStorage.getItem("symbolpicker-recent");
        expect(stored).not.toBeNull();
        const recent = JSON.parse(stored ?? "[]");
        expect(recent.length).toBeGreaterThan(0);
        picker.destroy();
    });
});

// ============================================================================
// INLINE VS POPUP MODE
// ============================================================================

describe("inline vs popup mode", () =>
{
    test("InlineMode_PanelVisibleImmediately", () =>
    {
        const picker = new SymbolPicker({
            inline: true,
            mode: "unicode",
        });
        picker.show("test-symbolpicker-container");
        const el = picker.getElement();
        const panel = el?.querySelector(
            ".symbolpicker-panel"
        ) as HTMLElement;
        expect(panel?.style.display).toBe("block");
        picker.destroy();
    });

    test("PopupMode_PanelHiddenByDefault", () =>
    {
        const picker = new SymbolPicker({
            inline: false,
            mode: "unicode",
        });
        picker.show("test-symbolpicker-container");
        const el = picker.getElement();
        const panel = el?.querySelector(
            ".symbolpicker-panel"
        ) as HTMLElement;
        expect(panel?.style.display).toBe("none");
        picker.destroy();
    });

    test("PopupMode_ClickTrigger_OpensPanel", () =>
    {
        const picker = new SymbolPicker({
            inline: false,
            mode: "unicode",
        });
        picker.show("test-symbolpicker-container");
        const el = picker.getElement();
        const trigger = el?.querySelector(
            ".symbolpicker-trigger"
        ) as HTMLElement;
        trigger?.click();
        expect(picker.isOpen()).toBe(true);
        picker.destroy();
    });

    test("PopupMode_Open_ThenClose", () =>
    {
        const picker = new SymbolPicker({
            inline: false,
            mode: "unicode",
        });
        picker.show("test-symbolpicker-container");
        picker.open();
        expect(picker.isOpen()).toBe(true);
        picker.close();
        expect(picker.isOpen()).toBe(false);
        picker.destroy();
    });
});

// ============================================================================
// GRID RENDERING
// ============================================================================

describe("grid rendering", () =>
{
    test("Grid_HasGridRole", () =>
    {
        const cat = buildTestCategory();
        const picker = new SymbolPicker({
            inline: true,
            mode: "unicode",
            categories: [cat],
        });
        picker.show("test-symbolpicker-container");
        const el = picker.getElement();
        const grid = el?.querySelector(".symbolpicker-grid");
        expect(grid?.getAttribute("role")).toBe("grid");
        picker.destroy();
    });

    test("Grid_CellsHaveGridcellRole", () =>
    {
        const cat = buildTestCategory();
        const picker = new SymbolPicker({
            inline: true,
            mode: "unicode",
            categories: [cat],
        });
        picker.show("test-symbolpicker-container");
        const el = picker.getElement();
        const firstCell = el?.querySelector(".symbolpicker-cell");
        expect(firstCell?.getAttribute("role")).toBe("gridcell");
        picker.destroy();
    });

    test("Grid_CellsHaveDataCodeAttribute", () =>
    {
        const cat = buildTestCategory();
        const picker = new SymbolPicker({
            inline: true,
            mode: "unicode",
            categories: [cat],
        });
        picker.show("test-symbolpicker-container");
        const el = picker.getElement();
        const firstCell = el?.querySelector(".symbolpicker-cell");
        expect(firstCell?.getAttribute("data-code")).toBe("U+0041");
        picker.destroy();
    });

    test("Grid_CellsHaveTitleAttribute", () =>
    {
        const cat = buildTestCategory();
        const picker = new SymbolPicker({
            inline: true,
            mode: "unicode",
            categories: [cat],
        });
        picker.show("test-symbolpicker-container");
        const el = picker.getElement();
        const firstCell = el?.querySelector(".symbolpicker-cell");
        expect(firstCell?.getAttribute("title")).toBe("Letter A");
        picker.destroy();
    });
});

// ============================================================================
// CELL SELECTION AND DOUBLE-CLICK
// ============================================================================

describe("cell selection and double-click", () =>
{
    test("CellClick_SetsSelectedSymbol", () =>
    {
        const cat = buildTestCategory();
        const picker = new SymbolPicker({
            inline: true,
            mode: "unicode",
            categories: [cat],
        });
        picker.show("test-symbolpicker-container");
        const el = picker.getElement();
        const firstCell = el?.querySelector(
            ".symbolpicker-cell"
        ) as HTMLElement;
        firstCell?.click();
        const selected = picker.getSelectedSymbol();
        expect(selected).not.toBeNull();
        expect(selected?.char).toBe("A");
        picker.destroy();
    });

    test("DoubleClick_InsertsAndPushesToRecent", () =>
    {
        const onInsert = vi.fn();
        const cat = buildTestCategory();
        const picker = new SymbolPicker({
            inline: true,
            mode: "unicode",
            categories: [cat],
            onInsert,
        });
        picker.show("test-symbolpicker-container");
        const el = picker.getElement();
        const firstCell = el?.querySelector(
            ".symbolpicker-cell"
        ) as HTMLElement;
        firstCell?.dispatchEvent(
            new MouseEvent("dblclick", { bubbles: true })
        );
        expect(onInsert).toHaveBeenCalledTimes(1);
        const item = onInsert.mock.calls[0][0];
        expect(item.char).toBe("A");
        picker.destroy();
    });

    test("CellClick_EnablesInsertButton", () =>
    {
        const cat = buildTestCategory();
        const picker = new SymbolPicker({
            inline: true,
            mode: "unicode",
            categories: [cat],
        });
        picker.show("test-symbolpicker-container");
        const el = picker.getElement();
        const firstCell = el?.querySelector(
            ".symbolpicker-cell"
        ) as HTMLElement;
        firstCell?.click();
        const insertBtn = el?.querySelector(
            ".symbolpicker-insert-btn"
        ) as HTMLButtonElement;
        expect(insertBtn?.hasAttribute("disabled")).toBe(false);
        picker.destroy();
    });
});

// ============================================================================
// PREVIEW PANEL
// ============================================================================

describe("preview panel", () =>
{
    test("Preview_ShownByDefault", () =>
    {
        const picker = new SymbolPicker({
            inline: true,
            mode: "unicode",
        });
        picker.show("test-symbolpicker-container");
        const el = picker.getElement();
        const preview = el?.querySelector(".symbolpicker-preview");
        expect(preview).not.toBeNull();
        picker.destroy();
    });

    test("Preview_HiddenWhenShowPreviewFalse", () =>
    {
        const picker = new SymbolPicker({
            inline: true,
            mode: "unicode",
            showPreview: false,
        });
        picker.show("test-symbolpicker-container");
        const el = picker.getElement();
        const preview = el?.querySelector(".symbolpicker-preview");
        expect(preview).toBeNull();
        picker.destroy();
    });

    test("Preview_UpdatesOnCellClick", () =>
    {
        const cat = buildTestCategory();
        const picker = new SymbolPicker({
            inline: true,
            mode: "unicode",
            categories: [cat],
            showPreview: true,
        });
        picker.show("test-symbolpicker-container");
        const el = picker.getElement();
        const firstCell = el?.querySelector(
            ".symbolpicker-cell"
        ) as HTMLElement;
        firstCell?.click();
        const previewName = el?.querySelector(
            ".symbolpicker-preview-name"
        );
        expect(previewName?.textContent).toBe("Letter A");
        picker.destroy();
    });

    test("Preview_UpdatesCodeOnCellClick", () =>
    {
        const cat = buildTestCategory();
        const picker = new SymbolPicker({
            inline: true,
            mode: "unicode",
            categories: [cat],
            showPreview: true,
        });
        picker.show("test-symbolpicker-container");
        const el = picker.getElement();
        const firstCell = el?.querySelector(
            ".symbolpicker-cell"
        ) as HTMLElement;
        firstCell?.click();
        const previewCode = el?.querySelector(
            ".symbolpicker-preview-code"
        );
        expect(previewCode?.textContent).toBe("U+0041");
        picker.destroy();
    });
});

// ============================================================================
// ENABLE / DISABLE (EXTENDED)
// ============================================================================

describe("enable and disable extended", () =>
{
    test("Disable_ClosesPopupIfOpen", () =>
    {
        const picker = new SymbolPicker({
            inline: false,
            mode: "unicode",
        });
        picker.show("test-symbolpicker-container");
        picker.open();
        expect(picker.isOpen()).toBe(true);
        picker.disable();
        expect(picker.isOpen()).toBe(false);
        picker.destroy();
    });

    test("Disable_ThenEnable_RestoresState", () =>
    {
        const picker = new SymbolPicker({
            inline: true,
            mode: "unicode",
        });
        picker.show("test-symbolpicker-container");
        picker.disable();
        picker.enable();
        const el = picker.getElement();
        expect(
            el?.classList.contains("symbolpicker-disabled")
        ).toBe(false);
        picker.destroy();
    });
});

// ============================================================================
// DESTROYED STATE
// ============================================================================

describe("destroyed state", () =>
{
    test("Destroy_GetElement_ReturnsNull", () =>
    {
        const picker = new SymbolPicker({ mode: "unicode" });
        picker.show("test-symbolpicker-container");
        picker.destroy();
        expect(picker.getElement()).toBeNull();
    });

    test("Destroy_GetValue_ReturnsEmptyString", () =>
    {
        const picker = new SymbolPicker({ mode: "unicode" });
        picker.show("test-symbolpicker-container");
        picker.destroy();
        // After destroy getValue should still work without error
        expect(picker.getValue()).toBe("");
    });

    test("Destroy_CalledMultipleTimes_NoError", () =>
    {
        const picker = new SymbolPicker({ mode: "unicode" });
        picker.show("test-symbolpicker-container");
        picker.destroy();
        picker.destroy();
        picker.destroy();
        expect(picker.getElement()).toBeNull();
    });
});

// ============================================================================
// CATEGORY FILTERING
// ============================================================================

describe("category filtering", () =>
{
    test("SelectCategory_ShowsOnlyCategoryItems", () =>
    {
        const cat1 = buildTestCategory();
        const cat2 = buildSecondCategory();
        const picker = new SymbolPicker({
            inline: true,
            mode: "unicode",
            categories: [cat1, cat2],
        });
        picker.show("test-symbolpicker-container");
        const el = picker.getElement();
        const select = el?.querySelector(
            ".symbolpicker-category-select"
        ) as HTMLSelectElement;
        if (select)
        {
            select.value = cat1.id;
            select.dispatchEvent(new Event("change"));
        }
        const cells = el?.querySelectorAll(".symbolpicker-cell");
        expect(cells?.length).toBe(cat1.items.length);
        picker.destroy();
    });

    test("SelectCategory_ThenAll_ShowsAllItems", () =>
    {
        const cat1 = buildTestCategory();
        const cat2 = buildSecondCategory();
        const picker = new SymbolPicker({
            inline: true,
            mode: "unicode",
            categories: [cat1, cat2],
        });
        picker.show("test-symbolpicker-container");
        const el = picker.getElement();
        const select = el?.querySelector(
            ".symbolpicker-category-select"
        ) as HTMLSelectElement;
        if (select)
        {
            select.value = cat1.id;
            select.dispatchEvent(new Event("change"));
            select.value = "__all__";
            select.dispatchEvent(new Event("change"));
        }
        const cells = el?.querySelectorAll(".symbolpicker-cell");
        const totalItems = cat1.items.length + cat2.items.length;
        expect(cells?.length).toBeGreaterThanOrEqual(totalItems);
        picker.destroy();
    });

    test("CategoryDropdown_ShowsItemCountInLabel", () =>
    {
        const cat1 = buildTestCategory();
        const picker = new SymbolPicker({
            inline: true,
            mode: "unicode",
            categories: [cat1],
        });
        picker.show("test-symbolpicker-container");
        const el = picker.getElement();
        const select = el?.querySelector(
            ".symbolpicker-category-select"
        ) as HTMLSelectElement;
        // The second option (after "All") should show item count
        const catOption = select?.options[1];
        expect(catOption?.textContent).toContain("(3)");
        picker.destroy();
    });
});

// ============================================================================
// SURFACE CONTRACT (readiness step 2 B3): additive on("insert"),
// getState/setState and setData. onInsert keeps firing first, exactly once.
// ============================================================================

describe("surface contract", () =>
{
    function inline(onInsert?: (s: unknown) => void): SymbolPicker
    {
        const picker = new SymbolPicker({ inline: true, mode: "unicode", categories: [buildTestCategory()], onInsert });
        picker.show("test-symbolpicker-container");
        return picker;
    }

    test("on(insert)_HearsADoubleClickedSymbol_AfterOnInsert", () =>
    {
        const order: string[] = [];
        const picker = inline((s) => order.push(`option:${(s as { code: string }).code}`));
        const off = picker.on("insert", (s) => order.push(`channel:${(s as { code: string }).code}`));
        const cell = picker.getElement()!.querySelector(".symbolpicker-cell") as HTMLElement;

        cell.dispatchEvent(new MouseEvent("dblclick", { bubbles: true }));
        off();
        cell.dispatchEvent(new MouseEvent("dblclick", { bubbles: true }));

        expect(order).toEqual(["option:U+0041", "channel:U+0041", "option:U+0041"]);
        picker.destroy();
    });

    test("getState_SetState_RoundTripTheSelection", () =>
    {
        const picker = inline();
        const codes = buildTestCategory().items.map((s) => s.code);
        picker.setValue(codes[0]);
        const captured = picker.getState();

        picker.setValue(codes[1]);
        expect(picker.getState()).toEqual({ value: codes[1] });

        picker.setState(captured);
        expect(picker.getState()).toEqual({ value: codes[0] });
        picker.destroy();
    });

    test("on_UnknownChannel_AndSetData_Throw", () =>
    {
        const picker = inline();

        expect(() => picker.on("select", () => undefined)).toThrow("insert");
        expect(() => picker.setData("categories", [])).toThrow("no data slots");
        picker.destroy();
    });
});

// ============================================================================
// TOUCH: A PRESS OUTSIDE CLOSES THE POPUP FOR EVERY POINTER (#181)
// ============================================================================

describe("SymbolPicker press outside", () =>
{
    // TOUCH_EXPERIENCE.md section 9, item 1: Pointer Events. The popup closed on a mousedown outside, which a
    // pointer press dispatched alone does not send, as on iOS for a tap outside.
    test("a pointer press outside closes the popup", () =>
    {
        vi.useFakeTimers();
        const picker = new SymbolPicker({ inline: false, mode: "unicode" });
        picker.show("test-symbolpicker-container");
        picker.open();
        // The picker listens for a press outside once the press that opened it is over.
        vi.runAllTimers();
        expect(picker.isOpen()).toBe(true);
        document.body.dispatchEvent(new PointerEvent("pointerdown", { bubbles: true }));
        expect(picker.isOpen()).toBe(false);
        picker.destroy();
        vi.useRealTimers();
    });
});

// ============================================================================
// TOUCH: 44 PX CELLS UNDER A COARSE POINTER (#181)
// ============================================================================

describe("SymbolPicker grid under a coarse pointer", () =>
{
    // TOUCH_EXPERIENCE.md section 7: a finger needs a 44 px target. Twelve 44 px cells do not fit the panel, so the
    // grid draws as many as fit the width the twelve 32 px cells take, and the arrow keys move by the columns drawn.
    function withPointer(coarse: boolean, run: () => void): void
    {
        const real = window.matchMedia;
        window.matchMedia = ((q: string) => ({ matches: coarse && q === "(any-pointer: coarse)", media: q,
            addEventListener: () => {}, removeEventListener: () => {} })) as unknown as typeof matchMedia;
        try { run(); }
        finally { window.matchMedia = real; }
    }

    function grid(picker: SymbolPicker): HTMLElement
    {
        return picker.getElement()!.querySelector<HTMLElement>(".symbolpicker-grid")!;
    }

    test("a fine pointer keeps twelve 32 px columns", () => withPointer(false, () =>
    {
        const picker = new SymbolPicker({ inline: true, mode: "unicode" });
        picker.show("test-symbolpicker-container");
        expect(grid(picker).style.gridTemplateColumns).toBe("repeat(12, 32px)");
        picker.destroy();
    }));

    // #283. Chrome sends a keydown with no key when a person picks a browser autofill entry.
    test("a keydown with no key in the grid throws nothing, and ArrowRight still moves the highlight", () =>
    {
        const keyless: unknown[] = [];
        const onKeylessError = (ev: ErrorEvent): void => { keyless.push(ev.error); ev.preventDefault(); };
        window.addEventListener("error", onKeylessError);
        const picker = new SymbolPicker({ inline: true, mode: "unicode" });
        picker.show("test-symbolpicker-container");
        const el = grid(picker);

        el.dispatchEvent(new Event("keydown", { bubbles: true }));
        window.removeEventListener("error", onKeylessError);

        expect(keyless).toEqual([]);
        expect(el.querySelector(".symbolpicker-cell-highlighted")).toBeNull();
        el.dispatchEvent(new KeyboardEvent("keydown", { key: "ArrowRight", bubbles: true }));
        expect(el.querySelector(".symbolpicker-cell-highlighted")).not.toBeNull();
        picker.destroy();
    });

    test("a coarse pointer draws eight 44 px columns, and ArrowDown moves by eight", () => withPointer(true, () =>
    {
        const picker = new SymbolPicker({ inline: true, mode: "unicode" });
        picker.show("test-symbolpicker-container");
        const el = grid(picker);
        expect(el.style.gridTemplateColumns).toBe("repeat(8, 44px)");

        const cells = (): HTMLElement[] =>
            Array.from(el.querySelectorAll<HTMLElement>(".symbolpicker-cell:not(.symbolpicker-cell-recent)"));
        const press = (key: string): boolean =>
            el.dispatchEvent(new KeyboardEvent("keydown", { key, bubbles: true }));
        press("ArrowRight");
        const start = cells().findIndex((c) => c.classList.contains("symbolpicker-cell-highlighted"));
        press("ArrowDown");
        const next = cells().findIndex((c) => c.classList.contains("symbolpicker-cell-highlighted"));
        expect(next - start).toBe(8);
        picker.destroy();
    }));
});
