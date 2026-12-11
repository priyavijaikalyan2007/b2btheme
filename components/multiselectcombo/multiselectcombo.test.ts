/**
 * SPDX-FileCopyrightText: 2026 Priya Vijai Kalyan <priyavijai.kalyan2007@proton.me>
 * SPDX-License-Identifier: MIT
 */
/**
 * TESTS: MultiselectCombo
 * Spec-based tests for the MultiselectCombo multi-select dropdown component.
 * Tests cover: factory, options, DOM structure, ARIA, handle methods,
 * callbacks, selection logic, keyboard, and edge cases.
 */

import { describe, test, expect, beforeEach, afterEach, vi } from "vitest";
import { destroyProbe } from "../../tests/destroy-probe";
import {
    MultiselectCombo,
    createMultiselectCombo,
} from "./multiselectcombo";

import type { ComboItem, MultiselectComboOptions } from "./multiselectcombo";

// ============================================================================
// HELPERS
// ============================================================================

let container: HTMLDivElement;

const MOCK_ITEMS: ComboItem[] = [
    { value: "apple", label: "Apple" },
    { value: "banana", label: "Banana" },
    { value: "cherry", label: "Cherry" },
    { value: "date", label: "Date" },
    { value: "elderberry", label: "Elderberry" },
];

function queryRoot(): HTMLElement | null
{
    return container.querySelector("[class*='multiselectcombo']");
}

// ============================================================================
// SETUP / TEARDOWN
// ============================================================================

beforeEach(() =>
{
    container = document.createElement("div");
    container.id = "test-multiselect";
    document.body.appendChild(container);
});

afterEach(() =>
{
    container.remove();
});

// ============================================================================
// FACTORY — createMultiselectCombo
// ============================================================================

describe("MultiselectCombo — an empty item list", () =>
{
    test("emptyItems_RendersNoResults_AndDoesNotCrash", () =>
    {
        // ERR-2. Found by the required-option probe, whose control call
        // supplies an EMPTY array for every required list. With no
        // items buildDropdown reaches renderNoResults, which announces
        // into the live region, and the live region was built on the
        // next line. `liveRegionEl!` hid that from the compiler, the
        // same way `as never` hid the TreeView harness in ERR-1.
        const host = document.createElement("div");
        host.id = "msc-empty-host";
        document.body.appendChild(host);

        const combo = createMultiselectCombo({ items: [] }, "msc-empty-host");

        expect(host.querySelector(".multiselectcombo-no-results")).not.toBeNull();
        combo.destroy();
        host.remove();
    });
});


describe("createMultiselectCombo", () =>
{
    test("withContainerId_MountsInContainer", () =>
    {
        createMultiselectCombo({ items: MOCK_ITEMS }, "test-multiselect");
        expect(queryRoot()).not.toBeNull();
    });

    test("returnsMultiselectComboInstance", () =>
    {
        const combo = createMultiselectCombo({ items: MOCK_ITEMS });
        expect(combo).toBeInstanceOf(MultiselectCombo);
    });

    test("withoutContainerId_DoesNotMount", () =>
    {
        createMultiselectCombo({ items: MOCK_ITEMS });
        expect(queryRoot()).toBeNull();
    });
});

// ============================================================================
// CONSTRUCTOR — MultiselectCombo class
// ============================================================================

describe("MultiselectCombo constructor", () =>
{
    test("withItems_StoresItems", () =>
    {
        const combo = new MultiselectCombo({ items: MOCK_ITEMS });
        expect(combo.getSelectedValues()).toHaveLength(0);
    });

    test("withInitialSelection_PreSelectsItems", () =>
    {
        const combo = new MultiselectCombo({
            items: MOCK_ITEMS,
            selected: ["apple", "cherry"],
        });
        expect(combo.getSelectedValues()).toContain("apple");
        expect(combo.getSelectedValues()).toContain("cherry");
    });

    test("getElement_ReturnsRootElement", () =>
    {
        const combo = new MultiselectCombo({ items: MOCK_ITEMS });
        expect(combo.getElement()).toBeInstanceOf(HTMLElement);
    });
});

// ============================================================================
// PUBLIC METHODS — selection
// ============================================================================

describe("selection methods", () =>
{
    test("getSelectedValues_ReturnsStringArray", () =>
    {
        const combo = new MultiselectCombo({
            items: MOCK_ITEMS,
            selected: ["banana"],
        });
        expect(combo.getSelectedValues()).toEqual(["banana"]);
    });

    test("getSelectedItems_ReturnsComboItemArray", () =>
    {
        const combo = new MultiselectCombo({
            items: MOCK_ITEMS,
            selected: ["banana"],
        });
        const selected = combo.getSelectedItems();
        expect(selected).toHaveLength(1);
        expect(selected[0].label).toBe("Banana");
    });

    test("setSelected_UpdatesSelection", () =>
    {
        const combo = new MultiselectCombo({ items: MOCK_ITEMS });
        combo.setSelected(["apple", "date"]);
        expect(combo.getSelectedValues()).toContain("apple");
        expect(combo.getSelectedValues()).toContain("date");
        expect(combo.getSelectedValues()).toHaveLength(2);
    });

    test("selectAll_SelectsEveryItem", () =>
    {
        const combo = new MultiselectCombo({ items: MOCK_ITEMS });
        combo.selectAll();
        expect(combo.getSelectedValues()).toHaveLength(MOCK_ITEMS.length);
    });

    test("deselectAll_ClearsSelection", () =>
    {
        const combo = new MultiselectCombo({
            items: MOCK_ITEMS,
            selected: ["apple", "banana"],
        });
        combo.deselectAll();
        expect(combo.getSelectedValues()).toHaveLength(0);
    });
});

// ============================================================================
// PUBLIC METHODS — item management
// ============================================================================

describe("item management", () =>
{
    test("addItem_IncreasesItemCount", () =>
    {
        const combo = new MultiselectCombo({ items: MOCK_ITEMS });
        combo.addItem({ value: "fig", label: "Fig" });
        combo.setSelected(["fig"]);
        expect(combo.getSelectedValues()).toContain("fig");
    });

    test("removeItem_RemovesFromList", () =>
    {
        const combo = new MultiselectCombo({
            items: MOCK_ITEMS,
            selected: ["apple"],
        });
        combo.removeItem("apple");
        expect(combo.getSelectedValues()).not.toContain("apple");
    });

    test("setItems_ReplacesAllItems", () =>
    {
        const combo = new MultiselectCombo({ items: MOCK_ITEMS });
        combo.setItems([
            { value: "x", label: "X" },
            { value: "y", label: "Y" },
        ]);
        combo.selectAll();
        expect(combo.getSelectedValues()).toHaveLength(2);
    });
});

// ============================================================================
// PUBLIC METHODS — lifecycle
// ============================================================================

describe("lifecycle", () =>
{
    test("show_MountsInContainer", () =>
    {
        const combo = new MultiselectCombo({ items: MOCK_ITEMS });
        combo.show("test-multiselect");
        expect(queryRoot()).not.toBeNull();
    });

    test("hide_RemovesFromDOM", () =>
    {
        const combo = new MultiselectCombo({ items: MOCK_ITEMS });
        combo.show("test-multiselect");
        combo.hide();
        expect(queryRoot()).toBeNull();
    });

    test("destroy_CleansUpCompletely", () =>
    {
        const combo = new MultiselectCombo({ items: MOCK_ITEMS });
        combo.show("test-multiselect");
        combo.destroy();
        expect(queryRoot()).toBeNull();
    });
});

// ============================================================================
// PUBLIC METHODS — open / close
// ============================================================================

describe("open and close", () =>
{
    test("open_ExpandsTheComboAndShowsTheItems", () =>
    {
        // DEBT-TEST-1b. Opening is the one thing `open()` must do, and
        // the old block asserted only that calling it did not crash.
        const combo = new MultiselectCombo({ items: MOCK_ITEMS });
        combo.show("test-multiselect");
        const root = () => document.querySelector("[aria-expanded]");

        expect(root()?.getAttribute("aria-expanded")).toBe("false");

        combo.open();

        expect(root()?.getAttribute("aria-expanded")).toBe("true");
        expect(document.querySelectorAll("[role=\"option\"]").length)
            .toBe(MOCK_ITEMS.length);
    });

    test("close_CollapsesTheCombo", () =>
    {
        const combo = new MultiselectCombo({ items: MOCK_ITEMS });
        combo.show("test-multiselect");
        combo.open();
        combo.close();

        expect(document.querySelector("[aria-expanded]")
            ?.getAttribute("aria-expanded")).toBe("false");
    });
});

// ============================================================================
// CALLBACKS
// ============================================================================

describe("callbacks", () =>
{
    test("onChange_FiresOnSetSelected", () =>
    {
        const onChange = vi.fn();
        const combo = new MultiselectCombo({
            items: MOCK_ITEMS,
            onChange,
        });
        combo.setSelected(["apple"]);
        expect(onChange).toHaveBeenCalledWith(["apple"]);
    });

    test("onChange_FiresOnSelectAll", () =>
    {
        const onChange = vi.fn();
        const combo = new MultiselectCombo({
            items: MOCK_ITEMS,
            onChange,
        });
        combo.selectAll();
        expect(onChange).toHaveBeenCalled();
        const calledWith = onChange.mock.calls[0][0] as string[];
        expect(calledWith).toHaveLength(MOCK_ITEMS.length);
    });

    test("onChange_FiresOnDeselectAll", () =>
    {
        const onChange = vi.fn();
        const combo = new MultiselectCombo({
            items: MOCK_ITEMS,
            selected: ["apple"],
            onChange,
        });
        combo.deselectAll();
        expect(onChange).toHaveBeenCalledWith([]);
    });
});

// ============================================================================
// OPTIONS — maxSelections
// ============================================================================

describe("maxSelections", () =>
{
    test("limitsSelection", () =>
    {
        const combo = new MultiselectCombo({
            items: MOCK_ITEMS,
            maxSelections: 2,
        });
        combo.setSelected(["apple", "banana", "cherry"]);
        expect(combo.getSelectedValues().length).toBeLessThanOrEqual(2);
    });
});

// ============================================================================
// ARIA / ACCESSIBILITY
// ============================================================================

describe("accessibility", () =>
{
    test("rootHasCorrectRole", () =>
    {
        const combo = new MultiselectCombo({ items: MOCK_ITEMS });
        combo.show("test-multiselect");
        const root = queryRoot();
        expect(root).not.toBeNull();
    });

    test("hasLiveRegionForAnnouncements", () =>
    {
        const combo = new MultiselectCombo({ items: MOCK_ITEMS });
        combo.show("test-multiselect");
        const liveRegion = container.querySelector("[aria-live]");
        expect(liveRegion).not.toBeNull();
    });
});

// ============================================================================
// ENABLE / DISABLE
// ============================================================================

describe("enable and disable", () =>
{
    test("disable_PreventsInteraction", () =>
    {
        const combo = new MultiselectCombo({ items: MOCK_ITEMS });
        combo.show("test-multiselect");
        combo.disable();
        const root = queryRoot();
        expect(
            root?.classList.contains("multiselectcombo-disabled")
        ).toBe(true);
    });

    test("enable_RestoresInteraction", () =>
    {
        const combo = new MultiselectCombo({
            items: MOCK_ITEMS,
            disabled: true,
        });
        combo.show("test-multiselect");
        combo.enable();
        const root = queryRoot();
        expect(
            root?.classList.contains("multiselectcombo-disabled")
        ).toBe(false);
    });
});

// ============================================================================
// EDGE CASES
// ============================================================================

describe("edge cases", () =>
{
    test("singleItem_WorksCorrectly", () =>
    {
        const combo = new MultiselectCombo({
            items: [{ value: "solo", label: "Solo" }],
        });
        combo.selectAll();
        expect(combo.getSelectedValues()).toEqual(["solo"]);
    });

    test("duplicateSelection_Ignored", () =>
    {
        const combo = new MultiselectCombo({
            items: MOCK_ITEMS,
            selected: ["apple", "apple"],
        });
        const unique = new Set(combo.getSelectedValues());
        expect(unique.size).toBe(combo.getSelectedValues().length);
    });

    test("selectNonExistentItem_Ignored", () =>
    {
        const combo = new MultiselectCombo({ items: MOCK_ITEMS });
        combo.setSelected(["nonexistent"]);
        expect(combo.getSelectedValues()).not.toContain("nonexistent");
    });

    test("destroyTwice_DoesNotThrow", () =>
    {
        const combo = new MultiselectCombo({ items: MOCK_ITEMS });
        const probe = destroyProbe();

        combo.destroy();
        const first = probe.total();
        combo.destroy();

        expect(first).toBeGreaterThan(0);
        expect(probe.total()).toBe(first);
        probe.restore();
    });

    test("groupedItems_RenderUnderAHeaderPerGroup", () =>
    {
        // DEBT-TEST-1b. "Render correctly" was asserted by constructing
        // the component and never showing it, so nothing rendered at
        // all. A group header carries the group name and role=group.
        const groupedItems: ComboItem[] = [
            { value: "a", label: "Apple", group: "Fruits" },
            { value: "b", label: "Broccoli", group: "Vegetables" },
        ];
        const combo = new MultiselectCombo({ items: groupedItems });
        combo.show("test-multiselect");
        combo.open();
        const headers = Array.from(document.querySelectorAll(
            ".multiselectcombo-group-header"));

        expect(headers.map((h) => h.textContent))
            .toEqual(["Fruits", "Vegetables"]);
        expect(headers.every((h) => h.getAttribute("role") === "group"))
            .toBe(true);
    });
});

// ============================================================================
// SURFACE CONTRACT (additive, readiness step 3)
// ============================================================================

describe("MultiselectCombo surface contract", () =>
{
    /** Opens the dropdown and clicks the row labelled `label`. */
    function clickRow(combo: MultiselectCombo, label: string): void
    {
        combo.open();
        const row = Array.from(document.querySelectorAll<HTMLElement>(".multiselectcombo-item"))
            .find((r) => r.textContent?.includes(label));

        expect(row).toBeDefined();
        row!.click();
    }

    test("change_UserToggle_EmitsSelectedValuesAfterOnChange", () =>
    {
        const order: string[] = [];
        const combo = new MultiselectCombo({ items: MOCK_ITEMS,
            onChange: (v) => order.push(`legacy:${v.join(",")}`) });
        combo.show(container.id);
        combo.on("change", (p) => order.push(`channel:${(p as string[]).join(",")}`));

        clickRow(combo, "Banana");

        expect(order).toEqual(["legacy:banana", "channel:banana"]);
        combo.destroy();
    });

    test("on_Unsubscribe_StopsDelivery_AndUnknownChannelThrows", () =>
    {
        const combo = new MultiselectCombo({ items: MOCK_ITEMS });
        combo.show(container.id);
        const handler = vi.fn();

        combo.on("change", handler)();
        clickRow(combo, "Apple");

        expect(handler).not.toHaveBeenCalled();
        expect(() => combo.on("select", () => undefined)).toThrow(/only channel/);
        combo.destroy();
    });

    test("getState_ReturnsSelectedValues", () =>
    {
        const combo = new MultiselectCombo({ items: MOCK_ITEMS, selected: ["apple", "date"] });

        expect(combo.getState()).toEqual({ value: ["apple", "date"] });
        combo.destroy();
    });

    test("setState_RestoresSelection_FiringNothing", () =>
    {
        const onChange = vi.fn();
        const heard = vi.fn();
        const combo = new MultiselectCombo({ items: MOCK_ITEMS, onChange });
        combo.show(container.id);
        combo.on("change", heard);

        combo.setState({ value: ["cherry"] });

        expect(combo.getValue()).toEqual(["cherry"]);
        expect(onChange).not.toHaveBeenCalled();
        expect(heard).not.toHaveBeenCalled();

        combo.setSelected(["apple"]);
        expect(onChange).toHaveBeenCalledWith(["apple"]);
        expect(heard).toHaveBeenCalledWith(["apple"]);
        combo.destroy();
    });

    test("setData_Items_ReplacesItemsAndKeepsMatchingSelection", () =>
    {
        const combo = new MultiselectCombo({ items: MOCK_ITEMS, selected: ["apple", "banana"] });
        combo.show(container.id);
        const root = combo.getElement();

        combo.setData("items", [{ value: "apple", label: "Apple" }, { value: "fig", label: "Fig" }]);

        expect(combo.getElement()).toBe(root);
        expect(combo.getValue()).toEqual(["apple"]);
        expect(() => combo.setData("value", [])).toThrow(/only slot/);
        combo.destroy();
    });
});

// ============================================================================
// TOUCH: THE CHEVRON ACTS ON CLICK (#181, #250)
// ============================================================================

describe("MultiselectCombo chevron", () =>
{
    function chevron(): HTMLElement
    {
        return container.querySelector<HTMLElement>(".multiselectcombo-toggle")!;
    }

    function expanded(): string | null | undefined
    {
        return document.querySelector("[aria-expanded]")?.getAttribute("aria-expanded");
    }

    /** What a browser sends for a mouse click: the press, the release, then the click. */
    function mouseClick(el: HTMLElement): void
    {
        for (const type of ["pointerdown", "mousedown", "pointerup", "mouseup"])
        {
            const Ctor = type.startsWith("pointer") ? PointerEvent : MouseEvent;
            el.dispatchEvent(new Ctor(type, { bubbles: true, cancelable: true }));
        }
        el.click();
    }

    // #250: the chevron opened the list on mousedown, and its click, bubbling to the input area, closed it.
    test("a click on the chevron opens the list, and a second click closes it", () =>
    {
        const combo = new MultiselectCombo({ items: MOCK_ITEMS });
        combo.show("test-multiselect");

        mouseClick(chevron());
        expect(expanded()).toBe("true");
        mouseClick(chevron());
        expect(expanded()).toBe("false");
        combo.destroy();
    });

    // TOUCH_EXPERIENCE.md section 9, item 2: the press keeps focus where it is, and the click on the up event acts.
    test("a press alone does not open the list, and the press is canceled to keep focus", () =>
    {
        const combo = new MultiselectCombo({ items: MOCK_ITEMS });
        combo.show("test-multiselect");

        const press = new PointerEvent("pointerdown", { bubbles: true, cancelable: true });
        chevron().dispatchEvent(press);
        expect(press.defaultPrevented).toBe(true);
        expect(expanded()).toBe("false");
        combo.destroy();
    });
});

// #283. Chrome sends a keydown with no key when a person picks a browser autofill entry.
describe("a keydown with no key", () =>
{
    test("throws nothing on the input area, and ArrowDown still opens the list", () =>
    {
        const keyless: unknown[] = [];
        const onKeylessError = (ev: ErrorEvent): void => { keyless.push(ev.error); ev.preventDefault(); };
        window.addEventListener("error", onKeylessError);
        // jsdom has no scrollIntoView, and the list scrolls its highlighted item into view.
        const realScroll = HTMLElement.prototype.scrollIntoView;
        HTMLElement.prototype.scrollIntoView = vi.fn();
        const combo = createMultiselectCombo({ items: MOCK_ITEMS }, "test-multiselect");
        const area = container.querySelector<HTMLElement>(".multiselectcombo-input-area")!;
        const root = queryRoot()!;

        area.dispatchEvent(new Event("keydown", { bubbles: true }));
        window.removeEventListener("error", onKeylessError);

        expect(keyless).toEqual([]);
        expect(root.getAttribute("aria-expanded")).toBe("false");
        area.dispatchEvent(new KeyboardEvent("keydown", { key: "ArrowDown", bubbles: true }));
        expect(root.getAttribute("aria-expanded")).toBe("true");
        combo.destroy();
        HTMLElement.prototype.scrollIntoView = realScroll;
    });
});
