/**
 * SPDX-FileCopyrightText: 2026 Priya Vijai Kalyan <priyavijai.kalyan2007@proton.me>
 * SPDX-License-Identifier: MIT
 */
/**
 * TESTS: StackLayout
 * Vitest unit tests for the StackLayout collapsible stacked panel component.
 * Covers: factory, panel rendering, collapse/expand, divider presence,
 * setSizes, getPanel, destroy, and accessibility attributes.
 */

import { describe, test, expect, beforeEach, afterEach, vi } from "vitest";
import { destroyProbe } from "../../tests/destroy-probe";
import { createStackLayout } from "./stacklayout";
import type { StackLayoutOptions, StackedPanelConfig, StackLayout } from "./stacklayout";

// ============================================================================
// HELPERS
// ============================================================================

let container: HTMLElement;

function makeContent(text: string): HTMLElement
{
    const el = document.createElement("div");
    el.textContent = text;
    return el;
}

function makePanels(): StackedPanelConfig[]
{
    return [
        { id: "props", title: "Properties", content: makeContent("Props content") },
        { id: "rels", title: "Relationships", content: makeContent("Rels content") },
    ];
}

function makeOptions(overrides?: Partial<StackLayoutOptions>): StackLayoutOptions
{
    return {
        container,
        panels: makePanels(),
        ...overrides,
    };
}

// ============================================================================
// SETUP / TEARDOWN
// ============================================================================

beforeEach(() =>
{
    container = document.createElement("div");
    container.id = "stack-test-container";
    container.style.width = "400px";
    container.style.height = "600px";
    document.body.appendChild(container);
});

afterEach(() =>
{
    container.remove();
});

// ============================================================================
// FACTORY — createStackLayout
// ============================================================================

describe("createStackLayout", () =>
{
    // `expect(layout.getElement).toBeDefined()` was true of a
    // property holding a string, and the block below already checks
    // what getElement returns. The surface is what is left.
    test("CreateStackLayout_ValidOptions_ReturnsStackLayout", () =>
    {
        const layout = createStackLayout(makeOptions());

        expect(Object.keys(layout).sort()).toEqual([
            "collapsePanel", "destroy", "expandPanel", "getElement",
            "getPanel", "getState", "on", "setData", "setSizes", "setState",
        ]);

        layout.destroy();
    });

    test("CreateStackLayout_ValidOptions_GetElementReturnsHTMLElement", () =>
    {
        const layout = createStackLayout(makeOptions());
        expect(layout.getElement()).toBeInstanceOf(HTMLElement);
        layout.destroy();
    });

    test("CreateStackLayout_ValidOptions_MountsInContainer", () =>
    {
        const layout = createStackLayout(makeOptions());
        const root = layout.getElement();
        expect(container.contains(root)).toBe(true);
        layout.destroy();
    });
});

// ============================================================================
// PANEL RENDERING
// ============================================================================

describe("StackLayout panel rendering", () =>
{
    test("Render_TwoPanels_RendersTwoPanelElements", () =>
    {
        const layout = createStackLayout(makeOptions());
        const panels = container.querySelectorAll(".stacklayout-panel");
        expect(panels.length).toBe(2);
        layout.destroy();
    });

    test("Render_ThreePanels_RendersThreePanelElements", () =>
    {
        const layout = createStackLayout(makeOptions({
            panels: [
                { id: "a", title: "A", content: makeContent("A") },
                { id: "b", title: "B", content: makeContent("B") },
                { id: "c", title: "C", content: makeContent("C") },
            ],
        }));
        const panels = container.querySelectorAll(".stacklayout-panel");
        expect(panels.length).toBe(3);
        layout.destroy();
    });

    test("Render_PanelContent_ContentIsVisible", () =>
    {
        const layout = createStackLayout(makeOptions());
        const content = container.querySelector(".stacklayout-content");
        expect(content?.textContent).toContain("Props content");
        layout.destroy();
    });

    test("Render_PanelHeader_ShowsTitle", () =>
    {
        const layout = createStackLayout(makeOptions());
        const titles = container.querySelectorAll(".stacklayout-title");
        expect(titles[0]?.textContent).toBe("Properties");
        expect(titles[1]?.textContent).toBe("Relationships");
        layout.destroy();
    });

    test("Render_PanelWithIcon_IconElementPresent", () =>
    {
        const layout = createStackLayout(makeOptions({
            panels: [
                { id: "a", title: "A", icon: "bi-gear", content: makeContent("A") },
                { id: "b", title: "B", content: makeContent("B") },
            ],
        }));
        const icons = container.querySelectorAll(".stacklayout-icon");
        expect(icons.length).toBe(1);
        expect(icons[0]?.classList.contains("bi-gear")).toBe(true);
        layout.destroy();
    });

    test("Render_PanelHeader_HasChevron", () =>
    {
        const layout = createStackLayout(makeOptions());
        const chevrons = container.querySelectorAll(".stacklayout-chevron");
        expect(chevrons.length).toBe(2);
        layout.destroy();
    });
});

// ============================================================================
// ACCESSIBILITY
// ============================================================================

describe("StackLayout accessibility", () =>
{
    test("Panel_HasRegionRole", () =>
    {
        const layout = createStackLayout(makeOptions());
        const regions = container.querySelectorAll("[role='region']");
        expect(regions.length).toBe(2);
        layout.destroy();
    });

    test("Panel_HasAriaLabel", () =>
    {
        const layout = createStackLayout(makeOptions());
        const regions = container.querySelectorAll("[role='region']");
        expect(regions[0]?.getAttribute("aria-label")).toBe("Properties");
        expect(regions[1]?.getAttribute("aria-label")).toBe("Relationships");
        layout.destroy();
    });

    test("Header_IsFocusable", () =>
    {
        const layout = createStackLayout(makeOptions());
        const headers = container.querySelectorAll(".stacklayout-header");
        expect(headers[0]?.getAttribute("tabindex")).toBe("0");
        layout.destroy();
    });

    test("Header_HasAriaExpanded", () =>
    {
        const layout = createStackLayout(makeOptions());
        const headers = container.querySelectorAll(".stacklayout-header");
        expect(headers[0]?.getAttribute("aria-expanded")).toBe("true");
        layout.destroy();
    });

    test("Divider_HasSeparatorRole", () =>
    {
        const layout = createStackLayout(makeOptions());
        const sep = container.querySelector("[role='separator']");
        expect(sep).not.toBeNull();
        layout.destroy();
    });

    test("Divider_HasAriaOrientation", () =>
    {
        const layout = createStackLayout(makeOptions());
        const sep = container.querySelector("[role='separator']");
        expect(sep?.getAttribute("aria-orientation")).toBe("horizontal");
        layout.destroy();
    });

    test("Divider_IsFocusable", () =>
    {
        const layout = createStackLayout(makeOptions());
        const sep = container.querySelector("[role='separator']");
        expect(sep?.getAttribute("tabindex")).toBe("0");
        layout.destroy();
    });

    test("Header_NonCollapsible_NoTabindex", () =>
    {
        const layout = createStackLayout(makeOptions({
            panels: [
                { id: "a", title: "A", content: makeContent("A"), collapsible: false },
                { id: "b", title: "B", content: makeContent("B") },
            ],
        }));
        const headers = container.querySelectorAll(".stacklayout-header");
        expect(headers[0]?.hasAttribute("tabindex")).toBe(false);
        layout.destroy();
    });
});

// ============================================================================
// DIVIDER PRESENCE
// ============================================================================

describe("StackLayout divider", () =>
{
    test("Render_TwoPanels_RendersOneDivider", () =>
    {
        const layout = createStackLayout(makeOptions());
        const dividers = container.querySelectorAll(".stacklayout-divider");
        expect(dividers.length).toBe(1);
        layout.destroy();
    });

    test("Render_ThreePanels_RendersTwoDividers", () =>
    {
        const layout = createStackLayout(makeOptions({
            panels: [
                { id: "a", title: "A", content: makeContent("A") },
                { id: "b", title: "B", content: makeContent("B") },
                { id: "c", title: "C", content: makeContent("C") },
            ],
        }));
        const dividers = container.querySelectorAll(".stacklayout-divider");
        expect(dividers.length).toBe(2);
        layout.destroy();
    });

    test("Render_ResizableFalse_DividerNotFocusable", () =>
    {
        const layout = createStackLayout(makeOptions({ resizable: false }));
        const sep = container.querySelector(".stacklayout-divider");
        expect(sep?.hasAttribute("tabindex")).toBe(false);
        layout.destroy();
    });
});

// ============================================================================
// COLLAPSE / EXPAND
// ============================================================================

describe("StackLayout collapse and expand", () =>
{
    test("CollapsePanel_ById_PanelIsCollapsed", () =>
    {
        const layout = createStackLayout(makeOptions());
        layout.collapsePanel("props");
        const panel = container.querySelector("[data-panel-id='props']");
        expect(panel?.classList.contains("stacklayout-panel-collapsed")).toBe(true);
        layout.destroy();
    });

    test("ExpandPanel_ById_PanelIsExpanded", () =>
    {
        const layout = createStackLayout(makeOptions({
            panels: [
                { id: "props", title: "Properties", content: makeContent("P"), collapsed: true },
                { id: "rels", title: "Relationships", content: makeContent("R") },
            ],
        }));
        layout.expandPanel("props");
        const panel = container.querySelector("[data-panel-id='props']");
        expect(panel?.classList.contains("stacklayout-panel-collapsed")).toBe(false);
        layout.destroy();
    });

    test("CollapsePanel_UpdatesChevron", () =>
    {
        const layout = createStackLayout(makeOptions());
        layout.collapsePanel("props");
        const chevron = container.querySelector("[data-panel-id='props'] .stacklayout-chevron");
        expect(chevron?.textContent).toBe("\u25B8");
        layout.destroy();
    });

    test("ExpandPanel_UpdatesChevron", () =>
    {
        const layout = createStackLayout(makeOptions({
            panels: [
                { id: "props", title: "Properties", content: makeContent("P"), collapsed: true },
                { id: "rels", title: "Relationships", content: makeContent("R") },
            ],
        }));
        layout.expandPanel("props");
        const chevron = container.querySelector("[data-panel-id='props'] .stacklayout-chevron");
        expect(chevron?.textContent).toBe("\u25BE");
        layout.destroy();
    });

    test("CollapsePanel_UpdatesAriaExpanded", () =>
    {
        const layout = createStackLayout(makeOptions());
        layout.collapsePanel("props");
        const header = container.querySelector("[data-panel-id='props'] .stacklayout-header");
        expect(header?.getAttribute("aria-expanded")).toBe("false");
        layout.destroy();
    });

    test("CollapsePanel_OnCollapseCallback_Called", () =>
    {
        const onCollapse = vi.fn();
        const layout = createStackLayout(makeOptions({ onCollapse }));
        layout.collapsePanel("props");
        expect(onCollapse).toHaveBeenCalledWith("props", true);
        layout.destroy();
    });

    test("ExpandPanel_OnCollapseCallback_Called", () =>
    {
        const onCollapse = vi.fn();
        const layout = createStackLayout(makeOptions({
            onCollapse,
            panels: [
                { id: "props", title: "Properties", content: makeContent("P"), collapsed: true },
                { id: "rels", title: "Relationships", content: makeContent("R") },
            ],
        }));
        layout.expandPanel("props");
        expect(onCollapse).toHaveBeenCalledWith("props", false);
        layout.destroy();
    });

    test("InitialCollapsed_PanelStartsCollapsed", () =>
    {
        const layout = createStackLayout(makeOptions({
            panels: [
                { id: "props", title: "Properties", content: makeContent("P"), collapsed: true },
                { id: "rels", title: "Relationships", content: makeContent("R") },
            ],
        }));
        const panel = container.querySelector("[data-panel-id='props']");
        expect(panel?.classList.contains("stacklayout-panel-collapsed")).toBe(true);
        layout.destroy();
    });

    test("HeaderClick_TogglesCollapse", () =>
    {
        const layout = createStackLayout(makeOptions());
        const header = container.querySelector(
            "[data-panel-id='props'] .stacklayout-header"
        ) as HTMLElement;
        header.click();
        const panel = container.querySelector("[data-panel-id='props']");
        expect(panel?.classList.contains("stacklayout-panel-collapsed")).toBe(true);
        layout.destroy();
    });

    test("HeaderEnterKey_TogglesCollapse", () =>
    {
        const layout = createStackLayout(makeOptions());
        const header = container.querySelector(
            "[data-panel-id='props'] .stacklayout-header"
        ) as HTMLElement;
        header.dispatchEvent(new KeyboardEvent("keydown", { key: "Enter", bubbles: true }));
        const panel = container.querySelector("[data-panel-id='props']");
        expect(panel?.classList.contains("stacklayout-panel-collapsed")).toBe(true);
        layout.destroy();
    });

    // #283. Chrome sends a keydown with no key when a person picks a browser autofill entry.
    test("HeaderEnterKey_TogglesCollapse after a keydown with no key", () =>
    {
        const keyless: unknown[] = [];
        const onKeylessError = (ev: ErrorEvent): void => { keyless.push(ev.error); ev.preventDefault(); };
        window.addEventListener("error", onKeylessError);
        const layout = createStackLayout(makeOptions());
        const header = container.querySelector(
            "[data-panel-id='props'] .stacklayout-header"
        ) as HTMLElement;
        header.dispatchEvent(new Event("keydown", { bubbles: true }));
        window.removeEventListener("error", onKeylessError);
        expect(keyless).toEqual([]);
        header.dispatchEvent(new KeyboardEvent("keydown", { key: "Enter", bubbles: true }));
        const panel = container.querySelector("[data-panel-id='props']");
        expect(panel?.classList.contains("stacklayout-panel-collapsed")).toBe(true);
        layout.destroy();
    });

    test("HeaderSpaceKey_TogglesCollapse", () =>
    {
        const layout = createStackLayout(makeOptions());
        const header = container.querySelector(
            "[data-panel-id='props'] .stacklayout-header"
        ) as HTMLElement;
        header.dispatchEvent(new KeyboardEvent("keydown", { key: " ", bubbles: true }));
        const panel = container.querySelector("[data-panel-id='props']");
        expect(panel?.classList.contains("stacklayout-panel-collapsed")).toBe(true);
        layout.destroy();
    });
});

// ============================================================================
// GET PANEL
// ============================================================================

describe("StackLayout getPanel", () =>
{
    test("GetPanel_ValidId_ReturnsHandle", () =>
    {
        const layout = createStackLayout(makeOptions());
        const handle = layout.getPanel("props");
        expect(handle).not.toBeNull();
        expect(handle?.setContent).toBeDefined();
        expect(handle?.collapse).toBeDefined();
        expect(handle?.expand).toBeDefined();
        layout.destroy();
    });

    test("GetPanel_InvalidId_ReturnsNull", () =>
    {
        const spy = vi.spyOn(console, "warn").mockImplementation(() => {});
        const layout = createStackLayout(makeOptions());
        const handle = layout.getPanel("nonexistent");
        expect(handle).toBeNull();
        spy.mockRestore();
        layout.destroy();
    });

    test("GetPanel_SetContent_UpdatesContent", () =>
    {
        const layout = createStackLayout(makeOptions());
        const handle = layout.getPanel("props");
        const newEl = document.createElement("p");
        newEl.textContent = "Updated content";
        handle?.setContent(newEl);
        const content = container.querySelector(
            "[data-panel-id='props'] .stacklayout-content"
        );
        expect(content?.textContent).toContain("Updated content");
        layout.destroy();
    });

    test("GetPanel_Collapse_CollapsesPanel", () =>
    {
        const layout = createStackLayout(makeOptions());
        const handle = layout.getPanel("props");
        handle?.collapse();
        const panel = container.querySelector("[data-panel-id='props']");
        expect(panel?.classList.contains("stacklayout-panel-collapsed")).toBe(true);
        layout.destroy();
    });

    test("GetPanel_Expand_ExpandsPanel", () =>
    {
        const layout = createStackLayout(makeOptions({
            panels: [
                { id: "props", title: "Properties", content: makeContent("P"), collapsed: true },
                { id: "rels", title: "Relationships", content: makeContent("R") },
            ],
        }));
        const handle = layout.getPanel("props");
        handle?.expand();
        const panel = container.querySelector("[data-panel-id='props']");
        expect(panel?.classList.contains("stacklayout-panel-collapsed")).toBe(false);
        layout.destroy();
    });
});

// ============================================================================
// SET SIZES
// ============================================================================

describe("StackLayout setSizes", () =>
{
    test("SetSizes_ValidPercentages_DoesNotThrow", () =>
    {
        // DEBT-TEST-1b. The name leads with SetSizes and the body
        // never looked at a size. The percentages reach the panels as
        // `flex-grow` — NOT flex-basis, which stays at 0px so the
        // grow factors do all the dividing — and a style property is
        // readable in jsdom without layout (ADR-215).
        const layout = createStackLayout(makeOptions());

        layout.setSizes([60, 40]);

        const panels = layout.getElement()
            .querySelectorAll<HTMLElement>(".stacklayout-panel");

        expect(panels.length).toBeGreaterThanOrEqual(2);
        expect(panels[0].style.flexGrow).toBe("60");
        expect(panels[1].style.flexGrow).toBe("40");

        layout.destroy();
    });

    test("SetSizes_AppliesFlexToExpandedPanels", () =>
    {
        const layout = createStackLayout(makeOptions());
        layout.setSizes([70, 30]);
        const panels = container.querySelectorAll(".stacklayout-panel") as NodeListOf<HTMLElement>;
        expect(panels[0].style.flexGrow).toBe("70");
        expect(panels[1].style.flexGrow).toBe("30");
        layout.destroy();
    });
});

// ============================================================================
// DESTROY
// ============================================================================

describe("StackLayout destroy", () =>
{
    test("Destroy_RemovesFromDOM", () =>
    {
        const layout = createStackLayout(makeOptions());
        layout.destroy();
        expect(container.querySelector(".stacklayout")).toBeNull();
    });

    test("Destroy_CalledTwice_IsIdempotent", () =>
    {
        const layout = createStackLayout(makeOptions());
        const probe = destroyProbe();

        layout.destroy();
        const first = probe.total();
        layout.destroy();

        expect(first).toBeGreaterThan(0);
        expect(probe.total()).toBe(first);
        probe.restore();
    });
});

// ============================================================================
// MULTIPLE PANELS
// ============================================================================

describe("StackLayout multiple panels", () =>
{
    test("FourPanels_AllRendered", () =>
    {
        const layout = createStackLayout(makeOptions({
            panels: [
                { id: "a", title: "A", content: makeContent("A") },
                { id: "b", title: "B", content: makeContent("B") },
                { id: "c", title: "C", content: makeContent("C") },
                { id: "d", title: "D", content: makeContent("D") },
            ],
        }));
        const panels = container.querySelectorAll(".stacklayout-panel");
        expect(panels.length).toBe(4);
        const dividers = container.querySelectorAll(".stacklayout-divider");
        expect(dividers.length).toBe(3);
        layout.destroy();
    });

    test("FourPanels_CollapseTwo_RemainingExpand", () =>
    {
        const layout = createStackLayout(makeOptions({
            panels: [
                { id: "a", title: "A", content: makeContent("A") },
                { id: "b", title: "B", content: makeContent("B") },
                { id: "c", title: "C", content: makeContent("C") },
                { id: "d", title: "D", content: makeContent("D") },
            ],
        }));
        layout.collapsePanel("a");
        layout.collapsePanel("c");
        const panelB = container.querySelector("[data-panel-id='b']");
        const panelD = container.querySelector("[data-panel-id='d']");
        expect(panelB?.classList.contains("stacklayout-panel-collapsed")).toBe(false);
        expect(panelD?.classList.contains("stacklayout-panel-collapsed")).toBe(false);
        layout.destroy();
    });
});

// ============================================================================
// HORIZONTAL ORIENTATION
// ============================================================================

describe("StackLayout horizontal orientation", () =>
{
    test("Horizontal_AddsHorizontalClass", () =>
    {
        const layout = createStackLayout(makeOptions({ orientation: "horizontal" }));
        const root = layout.getElement();
        expect(root.classList.contains("stacklayout--horizontal")).toBe(true);
        layout.destroy();
    });

    test("Horizontal_DividerHasVerticalAriaOrientation", () =>
    {
        const layout = createStackLayout(makeOptions({ orientation: "horizontal" }));
        const sep = container.querySelector("[role='separator']");
        expect(sep?.getAttribute("aria-orientation")).toBe("vertical");
        layout.destroy();
    });

    test("Horizontal_DefaultVertical_NoHorizontalClass", () =>
    {
        const layout = createStackLayout(makeOptions());
        const root = layout.getElement();
        expect(root.classList.contains("stacklayout--horizontal")).toBe(false);
        layout.destroy();
    });

    test("Horizontal_DividerDrag_UsesClientX", () =>
    {
        const layout = createStackLayout(makeOptions({ orientation: "horizontal" }));
        const divider = container.querySelector(".stacklayout-divider") as HTMLElement;

        // jsdom does not support setPointerCapture / releasePointerCapture
        divider.setPointerCapture = vi.fn();
        divider.releasePointerCapture = vi.fn();

        // Simulate pointerdown
        const downEvt = new PointerEvent("pointerdown", {
            clientX: 200,
            clientY: 100,
            pointerId: 1,
            bubbles: true,
        });
        divider.dispatchEvent(downEvt);
        expect(divider.classList.contains("stacklayout-divider-active")).toBe(true);

        // Simulate pointerup to clean up
        const upEvt = new PointerEvent("pointerup", {
            clientX: 220,
            clientY: 100,
            pointerId: 1,
            bubbles: true,
        });
        document.dispatchEvent(upEvt);
        layout.destroy();
    });

    test("Horizontal_RendersPanelsAndDividers", () =>
    {
        const layout = createStackLayout(makeOptions({
            orientation: "horizontal",
            panels: [
                { id: "a", title: "A", content: makeContent("A") },
                { id: "b", title: "B", content: makeContent("B") },
                { id: "c", title: "C", content: makeContent("C") },
            ],
        }));
        const panels = container.querySelectorAll(".stacklayout-panel");
        const dividers = container.querySelectorAll(".stacklayout-divider");
        expect(panels.length).toBe(3);
        expect(dividers.length).toBe(2);
        layout.destroy();
    });
});

// ============================================================================
// SURFACE CONTRACT (additive, readiness step 4)
// ============================================================================

describe("StackLayout surface contract", () =>
{
    /** Clicks the header of the panel with `id`. */
    function clickHeader(id: string): void
    {
        const wrapper = [...document.querySelectorAll<HTMLElement>(".stacklayout-panel")]
            .find((w) => w.querySelector(".stacklayout-header")?.textContent?.includes(id));

        wrapper!.querySelector<HTMLElement>(".stacklayout-header")!.click();
    }

    test("collapse_HeaderClick_EmitsAfterOnCollapse", () =>
    {
        const order: unknown[] = [];
        const layout = createStackLayout(makeOptions({ onCollapse: (id, c) => order.push(`legacy:${id}:${c}`) }));
        layout.on("collapse", (p) => order.push(p));
        const first = makeOptions().panels[0];

        clickHeader(first.title);

        expect(order).toEqual([`legacy:${first.id}:true`, { panelId: first.id, collapsed: true }]);
        layout.destroy();
    });

    test("on_UnknownChannel_Throws_AndSetDataHasNoSlots", () =>
    {
        const layout = createStackLayout(makeOptions());

        expect(() => layout.on("select", () => undefined)).toThrow(/valid channels/);
        expect(() => layout.setData("panels", [])).toThrow(/no data slots/);
        layout.destroy();
    });

    test("getState_SetState_RoundTripsFiringNothing", () =>
    {
        const onCollapse = vi.fn();
        const onResize = vi.fn();
        const heard = vi.fn();
        const layout = createStackLayout(makeOptions({ onCollapse, onResize }));
        layout.on("collapse", heard);
        layout.on("resize", heard);
        const ids = makeOptions().panels.map((p) => p.id);

        layout.collapsePanel(ids[0]);
        const captured = layout.getState();
        onCollapse.mockClear();
        heard.mockClear();

        layout.expandPanel(ids[0]);
        onCollapse.mockClear();
        heard.mockClear();
        layout.setState(captured);

        expect(layout.getState()).toEqual(captured);
        expect(captured.collapsed).toEqual([ids[0]]);
        expect(onCollapse).not.toHaveBeenCalled();
        expect(onResize).not.toHaveBeenCalled();
        expect(heard).not.toHaveBeenCalled();
        layout.destroy();
    });
});

// ============================================================================
// POINTER — a cancelled drag and the double click (TOUCH_EXPERIENCE.md 9.5, 6.1)
// ============================================================================

describe("StackLayout divider pointer", () =>
{
    beforeEach(() =>
    {
        // jsdom has no pointer capture and no layout.
        HTMLElement.prototype.setPointerCapture = vi.fn();
        HTMLElement.prototype.releasePointerCapture = vi.fn();
    });

    function press(el: Element, type: string, clientY: number): void
    {
        el.dispatchEvent(new PointerEvent(type, {
            bubbles: true, cancelable: true, pointerId: 1, pointerType: "touch", clientX: 10, clientY,
        }));
    }

    function laidOut(overrides?: Partial<StackLayoutOptions>): { layout: StackLayout; divider: HTMLElement }
    {
        const layout = createStackLayout(makeOptions(overrides));
        const rect = (height: number) => ({ width: 400, height } as DOMRect);
        vi.spyOn(layout.getElement(), "getBoundingClientRect").mockReturnValue(rect(600));
        layout.getElement().querySelectorAll<HTMLElement>(".stacklayout-panel")
            .forEach((p) => vi.spyOn(p, "getBoundingClientRect").mockReturnValue(rect(298)));
        return { layout, divider: layout.getElement().querySelector<HTMLElement>(".stacklayout-divider")! };
    }

    test("pointerup_KeepsTheNewSizes", () =>
    {
        const { layout, divider } = laidOut();
        const before = layout.getState().sizes;

        press(divider, "pointerdown", 300);
        press(divider, "pointermove", 360);
        press(divider, "pointerup", 360);

        expect(layout.getState().sizes).not.toEqual(before);
        layout.destroy();
    });

    test("pointercancel_RestoresTheSizesFromBeforeTheDrag_AndReportsThemOnce", () =>
    {
        const onResize = vi.fn();
        const { layout, divider } = laidOut({ onResize });
        const before = layout.getState().sizes;

        press(divider, "pointerdown", 300);
        press(divider, "pointermove", 360);
        onResize.mockClear();
        press(divider, "pointercancel", 360);

        expect(layout.getState().sizes).toEqual(before);
        expect(onResize).toHaveBeenCalledTimes(1);
        expect(onResize).toHaveBeenCalledWith(before);
        expect(divider.classList.contains("stacklayout-divider-active")).toBe(false);
        layout.destroy();
    });

    test("pointermove_AfterACancel_MovesNothing", () =>
    {
        const { layout, divider } = laidOut();
        const before = layout.getState().sizes;

        press(divider, "pointerdown", 300);
        press(divider, "pointercancel", 300);
        press(divider, "pointermove", 400);

        expect(layout.getState().sizes).toEqual(before);
        layout.destroy();
    });

    test("dblclick_CollapsesTheOnePanelThatCan", () =>
    {
        const panels = makePanels();
        panels[0].collapsible = false;
        const { layout, divider } = laidOut({ panels });

        divider.dispatchEvent(new MouseEvent("dblclick", { bubbles: true }));

        expect(layout.getState().collapsed).toEqual(["rels"]);
        layout.destroy();
    });

    test("dblclick_WhenBothCan_CollapsesTheSmaller_ThenExpandsIt", () =>
    {
        const { layout, divider } = laidOut();
        layout.setSizes([70, 30]);

        divider.dispatchEvent(new MouseEvent("dblclick", { bubbles: true }));
        expect(layout.getState().collapsed).toEqual(["rels"]);

        divider.dispatchEvent(new MouseEvent("dblclick", { bubbles: true }));
        expect(layout.getState().collapsed).toEqual([]);
        layout.destroy();
    });

    test("dblclick_WhenNeitherCan_ChangesNothing", () =>
    {
        const panels = makePanels().map((p) => ({ ...p, collapsible: false }));
        const { layout, divider } = laidOut({ panels });

        divider.dispatchEvent(new MouseEvent("dblclick", { bubbles: true }));

        expect(layout.getState().collapsed).toEqual([]);
        layout.destroy();
    });
});

// ============================================================================
// KEYBOARD — the divider moves without a drag (#232)
// ============================================================================

describe("StackLayout divider keyboard", () =>
{
    function laidOut(overrides?: Partial<StackLayoutOptions>): { layout: StackLayout; divider: HTMLElement }
    {
        const layout = createStackLayout(makeOptions(overrides));
        const rect = (size: number) => ({ width: size, height: size } as DOMRect);
        vi.spyOn(layout.getElement(), "getBoundingClientRect").mockReturnValue(rect(604));
        layout.getElement().querySelectorAll<HTMLElement>(".stacklayout-panel")
            .forEach((p) => vi.spyOn(p, "getBoundingClientRect").mockReturnValue(rect(300)));
        return { layout, divider: layout.getElement().querySelector<HTMLElement>(".stacklayout-divider")! };
    }

    function key(el: HTMLElement, k: string): KeyboardEvent
    {
        const e = new KeyboardEvent("keydown", { key: k, bubbles: true, cancelable: true });
        el.dispatchEvent(e);
        return e;
    }

    test("ArrowDown_MovesTheDividerTenPixelsDown_AndReportsTheSizes", () =>
    {
        const onResize = vi.fn();
        const { layout, divider } = laidOut({ onResize });

        expect(key(divider, "ArrowDown").defaultPrevented).toBe(true);

        const [above, below] = layout.getState().sizes as number[];
        expect(above).toBeCloseTo((310 / 600) * 100);
        expect(below).toBeCloseTo((290 / 600) * 100);
        expect(onResize).toHaveBeenCalledTimes(1);
        layout.destroy();
    });

    test("ArrowUp_MovesTheDividerUp", () =>
    {
        const { layout, divider } = laidOut();

        key(divider, "ArrowUp");

        expect((layout.getState().sizes as number[])[0]).toBeCloseTo((290 / 600) * 100);
        layout.destroy();
    });

    test("ArrowRight_InAVerticalStack_DoesNothing", () =>
    {
        const { layout, divider } = laidOut();
        const before = layout.getState().sizes;

        expect(key(divider, "ArrowRight").defaultPrevented).toBe(false);

        expect(layout.getState().sizes).toEqual(before);
        layout.destroy();
    });

    test("ArrowRight_InAHorizontalStack_MovesTheDivider", () =>
    {
        const { layout, divider } = laidOut({ orientation: "horizontal" });

        key(divider, "ArrowRight");

        expect((layout.getState().sizes as number[])[0]).toBeGreaterThan(50);
        layout.destroy();
    });

    test("Divider_ReportsThePanelBeforeItAsAValue", () =>
    {
        const { layout, divider } = laidOut();

        expect(divider.getAttribute("aria-valuenow")).toBe("50");
        expect(divider.getAttribute("aria-valuemin")).toBe("0");
        expect(divider.getAttribute("aria-valuemax")).toBe("100");

        key(divider, "ArrowDown");
        expect(divider.getAttribute("aria-valuenow")).toBe("52");
        layout.destroy();
    });
});
