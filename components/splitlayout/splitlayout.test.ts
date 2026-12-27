/**
 * SPDX-FileCopyrightText: 2026 Priya Vijai Kalyan <priyavijai.kalyan2007@proton.me>
 * SPDX-License-Identifier: MIT
 */
/**
 * ⚓ TESTS: SplitLayout
 * Comprehensive Vitest unit tests for the SplitLayout component.
 * Covers: factory, options, panel rendering, divider presence,
 * getSizes, setSizes, orientation, collapse, addPane, removePane,
 * and destroy.
 */

import { describe, test, expect, beforeEach, afterEach, vi } from "vitest";
import { destroyProbe } from "../../tests/destroy-probe";
import
{
    SplitLayout,
    createSplitLayout,
} from "./splitlayout";
import type
{
    SplitLayoutOptions,
    SplitPaneConfig,
} from "./splitlayout";

// ============================================================================
// HELPERS
// ============================================================================

let container: HTMLElement;

function makePanes(): SplitPaneConfig[]
{
    return [
        { id: "left", initialSize: "50%", minSize: 100 },
        { id: "right", initialSize: "50%", minSize: 100 },
    ];
}

function makeOptions(overrides?: Partial<SplitLayoutOptions>): SplitLayoutOptions
{
    return {
        orientation: "horizontal",
        panes: makePanes(),
        ...overrides,
    };
}

// ============================================================================
// SETUP / TEARDOWN
// ============================================================================

beforeEach(() =>
{
    container = document.createElement("div");
    container.id = "split-test-container";
    container.style.width = "800px";
    container.style.height = "600px";
    document.body.appendChild(container);
});

afterEach(() =>
{
    container.remove();
});

// ============================================================================
// FACTORY — createSplitLayout
// ============================================================================

describe("createSplitLayout", () =>
{
    test("createSplitLayout_ValidOptions_ReturnsSplitLayoutInstance", () =>
    {
        const layout = createSplitLayout(makeOptions(), "split-test-container");
        expect(layout).toBeInstanceOf(SplitLayout);
        layout.destroy();
    });

    test("createSplitLayout_ValidOptions_GetElementReturnsHTMLElement", () =>
    {
        const layout = createSplitLayout(makeOptions(), "split-test-container");
        expect(layout.getElement()).toBeInstanceOf(HTMLElement);
        layout.destroy();
    });
});

// ============================================================================
// CONSTRUCTOR OPTIONS
// ============================================================================

describe("SplitLayout constructor options", () =>
{
    test("Constructor_HorizontalOrientation_SetsHorizontal", () =>
    {
        const layout = new SplitLayout(makeOptions({ orientation: "horizontal" }));
        const el = layout.getElement();
        expect(el?.classList.contains("splitlayout-horizontal")).toBe(true);
        layout.destroy();
    });

    test("Constructor_VerticalOrientation_SetsVertical", () =>
    {
        const layout = new SplitLayout(makeOptions({ orientation: "vertical" }));
        const el = layout.getElement();
        expect(el?.classList.contains("splitlayout-vertical")).toBe(true);
        layout.destroy();
    });

    test("Constructor_WithCssClass_AddsCustomClass", () =>
    {
        const layout = new SplitLayout(makeOptions({ cssClass: "my-split" }));
        const el = layout.getElement();
        expect(el?.classList.contains("my-split")).toBe(true);
        layout.destroy();
    });

    test("Constructor_LessThanTwoPanes_LogsError", () =>
    {
        const spy = vi.spyOn(console, "error").mockImplementation(() => {});
        const layout = new SplitLayout({
            orientation: "horizontal",
            panes: [{ id: "only-one" }],
        });
        expect(spy).toHaveBeenCalledWith(
            expect.any(String),
            "[ERROR]",
            expect.stringContaining("[SplitLayout]"),
            expect.stringContaining("two panes")
        );
        spy.mockRestore();
    });
});

// ============================================================================
// PANEL RENDERING
// ============================================================================

describe("SplitLayout panel rendering", () =>
{
    test("Show_TwoPanes_RendersTwoPaneElements", () =>
    {
        const layout = new SplitLayout(makeOptions());
        layout.show("split-test-container");
        const panes = container.querySelectorAll(".splitlayout-pane");
        expect(panes.length).toBe(2);
        layout.destroy();
    });

    test("Show_ThreePanes_RendersThreePaneElements", () =>
    {
        const layout = new SplitLayout(makeOptions({
            panes: [
                { id: "a", initialSize: "33%" },
                { id: "b", initialSize: "34%" },
                { id: "c", initialSize: "33%" },
            ],
        }));
        layout.show("split-test-container");
        const panes = container.querySelectorAll(".splitlayout-pane");
        expect(panes.length).toBe(3);
        layout.destroy();
    });

    test("Show_PaneWithContent_ContentIsRendered", () =>
    {
        const contentEl = document.createElement("p");
        contentEl.textContent = "Panel content";
        const layout = new SplitLayout(makeOptions({
            panes: [
                { id: "left", content: contentEl },
                { id: "right" },
            ],
        }));
        layout.show("split-test-container");
        const paneEl = layout.getPaneElement("left");
        expect(paneEl?.textContent).toContain("Panel content");
        layout.destroy();
    });

    test("Pane_HasRegionRole", () =>
    {
        const layout = new SplitLayout(makeOptions());
        layout.show("split-test-container");
        const panes = container.querySelectorAll("[role='region']");
        expect(panes.length).toBe(2);
        layout.destroy();
    });
});

// ============================================================================
// DIVIDER PRESENCE
// ============================================================================

describe("SplitLayout divider", () =>
{
    test("Show_TwoPanes_RendersOneDivider", () =>
    {
        const layout = new SplitLayout(makeOptions());
        layout.show("split-test-container");
        const dividers = container.querySelectorAll(".splitlayout-divider");
        expect(dividers.length).toBe(1);
        layout.destroy();
    });

    test("Show_ThreePanes_RendersTwoDividers", () =>
    {
        const layout = new SplitLayout(makeOptions({
            panes: [
                { id: "a" },
                { id: "b" },
                { id: "c" },
            ],
        }));
        layout.show("split-test-container");
        const dividers = container.querySelectorAll(".splitlayout-divider");
        expect(dividers.length).toBe(2);
        layout.destroy();
    });

    test("Divider_HasSeparatorRole", () =>
    {
        const layout = new SplitLayout(makeOptions());
        layout.show("split-test-container");
        const sep = container.querySelector("[role='separator']");
        expect(sep).not.toBeNull();
        layout.destroy();
    });

    test("Divider_IsFocusable", () =>
    {
        const layout = new SplitLayout(makeOptions());
        layout.show("split-test-container");
        const sep = container.querySelector("[role='separator']");
        expect(sep?.getAttribute("tabindex")).toBe("0");
        layout.destroy();
    });
});

// ============================================================================
// HANDLE — getSizes / setSizes
// ============================================================================

describe("SplitLayout getSizes / setSizes", () =>
{
    test("GetSizes_AfterShow_ReturnsRecordWithPaneIds", () =>
    {
        const layout = new SplitLayout(makeOptions());
        layout.show("split-test-container");
        const sizes = layout.getSizes();
        expect(sizes).toHaveProperty("left");
        expect(sizes).toHaveProperty("right");
        layout.destroy();
    });

    test("SetSizes_ValidSizes_UpdatesSizes", () =>
    {
        const layout = new SplitLayout(makeOptions());
        layout.show("split-test-container");
        layout.setSizes({ left: 300, right: 500 });
        const sizes = layout.getSizes();
        expect(sizes["left"]).toBe(300);
        expect(sizes["right"]).toBe(500);
        layout.destroy();
    });
});

// ============================================================================
// HANDLE — getPaneElement / setPaneContent
// ============================================================================

describe("SplitLayout pane access", () =>
{
    test("GetPaneElement_ValidId_ReturnsHTMLElement", () =>
    {
        const layout = new SplitLayout(makeOptions());
        layout.show("split-test-container");
        expect(layout.getPaneElement("left")).toBeInstanceOf(HTMLElement);
        layout.destroy();
    });

    test("GetPaneElement_InvalidId_ReturnsNull", () =>
    {
        const layout = new SplitLayout(makeOptions());
        layout.show("split-test-container");
        expect(layout.getPaneElement("nonexistent")).toBeNull();
        layout.destroy();
    });

    test("SetPaneContent_ValidId_UpdatesContent", () =>
    {
        const layout = new SplitLayout(makeOptions());
        layout.show("split-test-container");
        const newContent = document.createElement("div");
        newContent.textContent = "New content";
        layout.setPaneContent("left", newContent);
        const pane = layout.getPaneElement("left");
        expect(pane?.textContent).toContain("New content");
        layout.destroy();
    });
});

// ============================================================================
// HANDLE — destroy
// ============================================================================

describe("SplitLayout destroy", () =>
{
    test("Destroy_AfterShow_RemovesFromDOM", () =>
    {
        const layout = new SplitLayout(makeOptions());
        layout.show("split-test-container");
        layout.destroy();
        expect(layout.getElement()).toBeNull();
    });

    test("Destroy_CalledTwice_IsIdempotent", () =>
    {
        const layout = new SplitLayout(makeOptions());
        layout.show("split-test-container");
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
// ORIENTATION CHANGE
// ============================================================================

describe("SplitLayout orientation change", () =>
{
    test("SetOrientation_Vertical_ChangesOrientation", () =>
    {
        const layout = new SplitLayout(makeOptions());
        layout.show("split-test-container");
        layout.setOrientation("vertical");
        const el = layout.getElement();
        expect(el?.classList.contains("splitlayout-vertical")).toBe(true);
        layout.destroy();
    });
});

// ============================================================================
// SURFACE — on(), setState, setData (readiness step 4 L1, ADR-239)
// ============================================================================

describe("SplitLayout surface", () =>
{
    /** Presses a key on the first divider. */
    function press(key: string): void
    {
        container.querySelector<HTMLElement>(".splitlayout-divider")!
            .dispatchEvent(new KeyboardEvent("keydown", { key, bubbles: true }));
    }

    test("resize_ReachesTheChannelAfterOnResize", () =>
    {
        const order: string[] = [];
        const layout = createSplitLayout(makeOptions({ onResize: () => order.push("callback") }), container.id);
        const heard: unknown[] = [];
        layout.on("resize", (p) => { order.push("channel"); heard.push(p); });

        press("ArrowRight");

        expect(order).toEqual(["callback", "channel"]);
        expect(Object.keys(heard[0] as object).sort()).toEqual(["left", "right"]);
        layout.destroy();
    });

    // #283. Chrome sends a keydown with no key when a person picks a browser autofill entry.
    test("resize_ReachesTheChannelAfterOnResize after a keydown with no key", () =>
    {
        const keyless: unknown[] = [];
        const onKeylessError = (ev: ErrorEvent): void => { keyless.push(ev.error); ev.preventDefault(); };
        window.addEventListener("error", onKeylessError);
        const order: string[] = [];
        const layout = createSplitLayout(makeOptions({ onResize: () => order.push("callback") }), container.id);
        const heard: unknown[] = [];
        layout.on("resize", (p) => { order.push("channel"); heard.push(p); });

        container.querySelector<HTMLElement>(".splitlayout-divider")!
            .dispatchEvent(new Event("keydown", { bubbles: true }));
        window.removeEventListener("error", onKeylessError);
        expect(keyless).toEqual([]);
        press("ArrowRight");

        expect(order).toEqual(["callback", "channel"]);
        expect(Object.keys(heard[0] as object).sort()).toEqual(["left", "right"]);
        layout.destroy();
    });

    test("collapse_ReachesTheChannelAfterOnCollapse_WithThePaneAndItsState", () =>
    {
        const onCollapse = vi.fn();
        const layout = createSplitLayout(makeOptions({ onCollapse,
            panes: [{ id: "left", initialSize: "50%", collapsible: true }, { id: "right", initialSize: "50%" }] }),
            container.id);
        const heard: unknown[] = [];
        layout.on("collapse", (p) => heard.push(p));

        press("Home");

        expect(onCollapse).toHaveBeenCalledWith("left", true);
        expect(heard).toEqual([{ paneId: "left", collapsed: true }]);
        layout.destroy();
    });

    test("on_TheUnsubscribeStopsTheHandler_AndAnUnknownChannelThrows", () =>
    {
        const layout = createSplitLayout(makeOptions(), container.id);
        const handler = vi.fn();
        const off = layout.on("resize", handler);

        off();
        press("ArrowRight");

        expect(handler).not.toHaveBeenCalled();
        expect(() => layout.on("drag", () => undefined)).toThrow(/"resize" and "collapse"/);
        layout.destroy();
    });

    test("setState_KeepsFiringOnResize_ButTheChannelsStaySilent", () =>
    {
        const onResize = vi.fn();
        const layout = createSplitLayout(makeOptions({ onResize }), container.id);
        const heard = vi.fn();
        layout.on("resize", heard);
        layout.on("collapse", heard);

        layout.setState(layout.getState());

        expect(onResize).toHaveBeenCalledTimes(1);
        expect(heard).not.toHaveBeenCalled();
        layout.destroy();
    });

    test("setState_TakesPartOfAState", () =>
    {
        const layout = createSplitLayout(makeOptions(), container.id);

        expect(() => layout.setState({ collapsed: { left: false } })).not.toThrow();
        layout.setState({ sizes: { left: 300, right: 500 } });

        expect(layout.getState().sizes).toEqual({ left: 300, right: 500 });
        layout.destroy();
    });

    test("setState_AppliesTheOrientationGetStateReports", () =>
    {
        const layout = createSplitLayout(makeOptions(), container.id);

        layout.setState({ orientation: "vertical" });

        expect(layout.getState().orientation).toBe("vertical");
        expect(container.querySelector(".splitlayout-vertical")).not.toBeNull();
        layout.destroy();
    });

    test("setState_RestoresSizesForARestoredOrientation_WithoutRecalculatingThem", async () =>
    {
        const layout = createSplitLayout(makeOptions(), container.id);

        layout.setState({ orientation: "vertical", sizes: { left: 200, right: 400 } });
        await new Promise((r) => requestAnimationFrame(() => r(undefined)));

        expect(layout.getState()).toMatchObject({ orientation: "vertical", sizes: { left: 200, right: 400 } });
        layout.destroy();
    });

    test("setData_Throws_BecauseThePanesAreAnOption", () =>
    {
        const layout = createSplitLayout(makeOptions(), container.id);

        expect(() => layout.setData("panes", [])).toThrow(/no data slots/);
        layout.destroy();
    });
});

// ============================================================================
// POINTER — a cancelled drag (TOUCH_EXPERIENCE.md section 9, item 5)
// ============================================================================

describe("SplitLayout divider drag", () =>
{
    beforeEach(() =>
    {
        // jsdom has no pointer capture.
        HTMLElement.prototype.setPointerCapture = vi.fn();
        HTMLElement.prototype.releasePointerCapture = vi.fn();
    });

    function press(el: Element, type: string, clientX: number): void
    {
        el.dispatchEvent(new PointerEvent(type, {
            bubbles: true, cancelable: true, pointerId: 1, pointerType: "touch", clientX, clientY: 10,
        }));
    }

    function dragged(onResize = vi.fn()): { layout: SplitLayout; divider: Element; onResize: typeof onResize }
    {
        const layout = new SplitLayout(makeOptions({ onResize }));
        layout.show("split-test-container");
        layout.setSizes({ left: 300, right: 500 });
        onResize.mockClear();

        const divider = container.querySelector(".splitlayout-divider")!;
        press(divider, "pointerdown", 300);
        press(divider, "pointermove", 400);
        return { layout, divider, onResize };
    }

    test("pointerup_KeepsTheNewSizes_AndReportsThem", () =>
    {
        const { layout, divider, onResize } = dragged();

        press(divider, "pointerup", 400);

        expect(layout.getSizes()).toEqual({ left: 400, right: 400 });
        expect(onResize).toHaveBeenCalledTimes(1);
        layout.destroy();
    });

    test("pointercancel_RestoresTheSizesFromBeforeTheDrag_AndReportsNothing", () =>
    {
        const { layout, divider, onResize } = dragged();
        expect(layout.getSizes()).toEqual({ left: 400, right: 400 });

        press(divider, "pointercancel", 400);

        expect(layout.getSizes()).toEqual({ left: 300, right: 500 });
        expect(divider.classList.contains("splitlayout-divider-active")).toBe(false);
        expect(onResize).not.toHaveBeenCalled();
        layout.destroy();
    });

    test("pointermove_AfterACancel_MovesNothing", () =>
    {
        const { layout, divider } = dragged();

        press(divider, "pointercancel", 400);
        press(divider, "pointermove", 450);

        expect(layout.getSizes()).toEqual({ left: 300, right: 500 });
        layout.destroy();
    });
});
