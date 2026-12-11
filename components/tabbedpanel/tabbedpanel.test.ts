/**
 * SPDX-FileCopyrightText: 2026 Priya Vijai Kalyan <priyavijai.kalyan2007@proton.me>
 * SPDX-License-Identifier: MIT
 */
/**
 * ⚓ TESTS: TabbedPanel
 * Comprehensive Vitest unit tests for the TabbedPanel component.
 * Covers: factory, options, tab rendering, tab switching, close tab,
 * addTab, removeTab, setActiveTab, ARIA roles, collapse, and destroy.
 */

import { describe, test, expect, beforeEach, afterEach, vi } from "vitest";
import { destroyProbe } from "../../tests/destroy-probe";
import
{
    TabbedPanel,
    createTabbedPanel,
} from "./tabbedpanel";
// The tab menu draws with ContextMenu and takes its long press from
// GestureRecognizer. Importing the real ones registers them on window and
// keeps this suite out of the stand-in census (ADR-203).
import "../contextmenu/contextmenu";
import "../gesturerecognizer/gesturerecognizer";
import type
{
    TabbedPanelOptions,
    TabDefinition,
} from "./tabbedpanel";

// ============================================================================
// HELPERS
// ============================================================================

let container: HTMLElement;

function makeTabs(): TabDefinition[]
{
    return [
        { id: "tab-output", title: "Output", icon: "bi-terminal" },
        { id: "tab-errors", title: "Errors", icon: "bi-exclamation-triangle" },
        { id: "tab-debug", title: "Debug", closable: true },
    ];
}

function makeOptions(overrides?: Partial<TabbedPanelOptions>): TabbedPanelOptions
{
    return {
        tabs: makeTabs(),
        contained: true,
        ...overrides,
    };
}

// ============================================================================
// SETUP / TEARDOWN
// ============================================================================

beforeEach(() =>
{
    container = document.createElement("div");
    container.id = "tabbed-test-container";
    document.body.appendChild(container);
});

afterEach(() =>
{
    container.remove();
});

// ============================================================================
// FACTORY — createTabbedPanel
// ============================================================================

describe("createTabbedPanel", () =>
{
    test("createTabbedPanel_ValidOptions_ReturnsTabbedPanelInstance", () =>
    {
        const panel = createTabbedPanel(makeOptions(), container);
        expect(panel).toBeInstanceOf(TabbedPanel);
        panel.destroy();
    });

    test("createTabbedPanel_ValidOptions_IsVisible", () =>
    {
        const panel = createTabbedPanel(makeOptions(), container);
        expect(panel.isVisible()).toBe(true);
        panel.destroy();
    });

    test("createTabbedPanel_ValidOptions_HasRootElement", () =>
    {
        const panel = createTabbedPanel(makeOptions(), container);
        expect(panel.getRootElement()).toBeInstanceOf(HTMLElement);
        panel.destroy();
    });
});

// ============================================================================
// CONSTRUCTOR OPTIONS
// ============================================================================

describe("TabbedPanel constructor options", () =>
{
    test("Constructor_DefaultMode_IsDocked", () =>
    {
        const panel = new TabbedPanel(makeOptions());
        expect(panel.getMode()).toBe("docked");
        panel.destroy();
    });

    test("Constructor_FloatingMode_SetsFloating", () =>
    {
        const panel = new TabbedPanel(makeOptions({ mode: "floating" }));
        expect(panel.getMode()).toBe("floating");
        panel.destroy();
    });

    test("Constructor_BottomDock_SetsBottom", () =>
    {
        const panel = new TabbedPanel(makeOptions({ dockPosition: "bottom" }));
        expect(panel.getDockPosition()).toBe("bottom");
        panel.destroy();
    });

    test("Constructor_WithId_SetsCustomId", () =>
    {
        const panel = new TabbedPanel(makeOptions({ id: "my-panel" }));
        expect(panel.getId()).toBe("my-panel");
        panel.destroy();
    });

    test("Constructor_WithTitle_SetsTitle", () =>
    {
        const panel = new TabbedPanel(makeOptions({ title: "Console" }));
        expect(panel.getTitle()).toBe("Console");
        panel.destroy();
    });
});

// ============================================================================
// TAB RENDERING
// ============================================================================

describe("TabbedPanel tab rendering", () =>
{
    test("Show_ThreeTabs_RendersThreeTabButtons", () =>
    {
        const panel = new TabbedPanel(makeOptions());
        panel.show(container);
        const root = panel.getRootElement()!;
        const tabBtns = root.querySelectorAll("[role='tab']");
        expect(tabBtns.length).toBe(3);
        panel.destroy();
    });

    test("Show_FirstTab_IsActiveByDefault", () =>
    {
        const panel = new TabbedPanel(makeOptions());
        panel.show(container);
        expect(panel.getActiveTabId()).toBe("tab-output");
        panel.destroy();
    });

    test("Show_TabCount_ReturnsCorrectCount", () =>
    {
        const panel = new TabbedPanel(makeOptions());
        panel.show(container);
        expect(panel.getTabCount()).toBe(3);
        panel.destroy();
    });
});

// ============================================================================
// TAB SWITCHING
// ============================================================================

describe("TabbedPanel tab switching", () =>
{
    test("SelectTab_SecondTab_ChangesActiveTab", () =>
    {
        const panel = new TabbedPanel(makeOptions());
        panel.show(container);
        panel.selectTab("tab-errors");
        expect(panel.getActiveTabId()).toBe("tab-errors");
        panel.destroy();
    });

    test("SelectTab_SameTab_NoError", () =>
    {
        const panel = new TabbedPanel(makeOptions());
        panel.show(container);
        panel.selectTab("tab-output");
        expect(panel.getActiveTabId()).toBe("tab-output");
        panel.destroy();
    });

    test("OnTabSelect_SwitchTab_FiresCallback", () =>
    {
        const onTabSelect = vi.fn();
        const panel = new TabbedPanel(makeOptions({ onTabSelect }));
        panel.show(container);
        panel.selectTab("tab-errors");
        expect(onTabSelect).toHaveBeenCalledWith("tab-errors", panel);
        panel.destroy();
    });
});

// ============================================================================
// CLOSE TAB
// ============================================================================

describe("TabbedPanel close tab", () =>
{
    test("RemoveTab_ClosableTab_DecreasesTabCount", () =>
    {
        const panel = new TabbedPanel(makeOptions());
        panel.show(container);
        panel.removeTab("tab-debug");
        expect(panel.getTabCount()).toBe(2);
        panel.destroy();
    });

    test("RemoveTab_ActiveTab_SwitchesToAnother", () =>
    {
        const panel = new TabbedPanel(makeOptions());
        panel.show(container);
        panel.selectTab("tab-debug");
        panel.removeTab("tab-debug");
        expect(panel.getActiveTabId()).not.toBe("tab-debug");
        panel.destroy();
    });
});

// ============================================================================
// HANDLE — addTab
// ============================================================================

describe("TabbedPanel addTab", () =>
{
    test("AddTab_NewTab_IncreasesTabCount", () =>
    {
        const panel = new TabbedPanel(makeOptions());
        panel.show(container);
        panel.addTab({ id: "tab-new", title: "New" });
        expect(panel.getTabCount()).toBe(4);
        panel.destroy();
    });

    test("AddTab_WithContent_ContentIsAccessible", () =>
    {
        const panel = new TabbedPanel(makeOptions());
        panel.show(container);
        const content = document.createElement("div");
        content.textContent = "New tab content";
        panel.addTab({ id: "tab-new", title: "New", content });
        panel.selectTab("tab-new");
        const panelEl = panel.getTabContentElement("tab-new");
        expect(panelEl?.textContent).toContain("New tab content");
        panel.destroy();
    });
});

// ============================================================================
// HANDLE — removeTab
// ============================================================================

describe("TabbedPanel removeTab", () =>
{
    test("RemoveTab_ValidId_ReducesCount", () =>
    {
        const panel = new TabbedPanel(makeOptions());
        panel.show(container);
        const before = panel.getTabCount();
        panel.removeTab("tab-errors");
        expect(panel.getTabCount()).toBe(before - 1);
        panel.destroy();
    });
});

// ============================================================================
// HANDLE — setTabTitle / setTabIcon / setTabDisabled
// ============================================================================

describe("TabbedPanel tab property updates", () =>
{
    test("SetTabTitle_ValidId_UpdatesTitle", () =>
    {
        const panel = new TabbedPanel(makeOptions());
        panel.show(container);
        panel.setTabTitle("tab-output", "Console Output");
        const def = panel.getTabDefinition("tab-output");
        expect(def?.title).toBe("Console Output");
        panel.destroy();
    });

    test("SetTabDisabled_True_DisablesTab", () =>
    {
        const panel = new TabbedPanel(makeOptions());
        panel.show(container);
        panel.setTabDisabled("tab-errors", true);
        const def = panel.getTabDefinition("tab-errors");
        expect(def?.disabled).toBe(true);
        panel.destroy();
    });
});

// ============================================================================
// ARIA ROLES
// ============================================================================

describe("TabbedPanel ARIA", () =>
{
    test("TabBar_HasTablistRole", () =>
    {
        const panel = new TabbedPanel(makeOptions());
        panel.show(container);
        const root = panel.getRootElement()!;
        const tablist = root.querySelector("[role='tablist']");
        expect(tablist).not.toBeNull();
        panel.destroy();
    });

    test("TabButtons_HaveTabRole", () =>
    {
        const panel = new TabbedPanel(makeOptions());
        panel.show(container);
        const root = panel.getRootElement()!;
        const tabs = root.querySelectorAll("[role='tab']");
        expect(tabs.length).toBe(3);
        panel.destroy();
    });

    test("TabPanels_HaveTabpanelRole", () =>
    {
        const panel = new TabbedPanel(makeOptions());
        panel.show(container);
        const root = panel.getRootElement()!;
        const panels = root.querySelectorAll("[role='tabpanel']");
        expect(panels.length).toBeGreaterThan(0);
        panel.destroy();
    });
});

// ============================================================================
// COLLAPSE / EXPAND
// ============================================================================

describe("TabbedPanel collapse", () =>
{
    test("Collapse_WhenExpanded_SetsCollapsed", () =>
    {
        const panel = new TabbedPanel(makeOptions({ collapsible: true }));
        panel.show(container);
        panel.collapse();
        expect(panel.isCollapsed()).toBe(true);
        panel.destroy();
    });

    test("Expand_WhenCollapsed_SetsExpanded", () =>
    {
        const panel = new TabbedPanel(makeOptions({ collapsed: true }));
        panel.show(container);
        panel.expand();
        expect(panel.isCollapsed()).toBe(false);
        panel.destroy();
    });

    test("ToggleCollapse_WhenExpanded_Collapses", () =>
    {
        const panel = new TabbedPanel(makeOptions({ collapsible: true }));
        panel.show(container);
        panel.toggleCollapse();
        expect(panel.isCollapsed()).toBe(true);
        panel.destroy();
    });
});

// ============================================================================
// DESTROY
// ============================================================================

describe("TabbedPanel destroy", () =>
{
    test("Destroy_AfterShow_RemovesFromDOM", () =>
    {
        const panel = new TabbedPanel(makeOptions());
        panel.show(container);
        expect(panel.isVisible()).toBe(true);
        panel.destroy();
        expect(panel.isVisible()).toBe(false);
    });

    test("Destroy_GetRootElement_ReturnsNull", () =>
    {
        const panel = new TabbedPanel(makeOptions());
        panel.show(container);
        panel.destroy();
        expect(panel.getRootElement()).toBeNull();
    });

    test("Destroy_CalledTwice_IsIdempotent", () =>
    {
        const onBeforeClose = vi.fn(() => true);
        const onClose = vi.fn();
        const panel = new TabbedPanel(makeOptions({ onBeforeClose, onClose }));
        panel.show(container);
        const probe = destroyProbe();

        panel.destroy();
        const first = probe.total();
        panel.destroy();

        expect(onClose).toHaveBeenCalledTimes(1);
        expect(onBeforeClose).toHaveBeenCalledTimes(1);
        expect(first).toBeGreaterThan(0);
        expect(probe.total()).toBe(first);
        probe.restore();
    });
});

// ============================================================================
// SURFACE — on(), getState/setState, setData (readiness step 4 L1, ADR-239)
// ============================================================================

describe("TabbedPanel surface", () =>
{
    const q = <T extends HTMLElement>(sel: string) => container.querySelector<T>(sel)!;

    test("tabClose_ReachesTheChannelAfterOnTabClose", () =>
    {
        const order: string[] = [];
        const panel = createTabbedPanel(makeOptions({ onTabClose: () => { order.push("callback"); } }), container);
        panel.on("tabClose", (p) => order.push(`channel:${JSON.stringify(p)}`));

        q(".tabbedpanel-tab-close").click();

        expect(order).toEqual(["callback", 'channel:{"tabId":"tab-debug"}']);
        panel.destroy();
    });

    test("tabClose_VetoedByOnTabClose_ReachesNoChannel", () =>
    {
        const panel = createTabbedPanel(makeOptions({ onTabClose: () => false }), container);
        const heard = vi.fn();
        panel.on("tabClose", heard);

        q(".tabbedpanel-tab-close").click();

        expect(heard).not.toHaveBeenCalled();
        expect(panel.getTabCount()).toBe(3);
        panel.destroy();
    });

    test("collapse_AndResize_ReachTheirChannelsAfterTheirCallbacks", () =>
    {
        const order: string[] = [];
        const panel = createTabbedPanel(makeOptions({ showTitleBar: false,
            onCollapse: (c) => order.push(`onCollapse:${c}`), onResize: (_w, h) => order.push(`onResize:${h}`) }),
            container);
        panel.on("collapse", (p) => order.push(`collapse:${JSON.stringify(p)}`));
        panel.on("resize", (p) => order.push(`resize:${(p as { height: number }).height}`));

        q(".tabbedpanel-resize-handle-v")
            .dispatchEvent(new KeyboardEvent("keydown", { key: "ArrowUp", bubbles: true }));
        q(".tabbedpanel-tabbar .tabbedpanel-collapse-btn").click();

        expect(order).toEqual(["onResize:260", "resize:260", "onCollapse:true", 'collapse:{"collapsed":true}']);
        panel.destroy();
    });

    // #283. Chrome sends a keydown with no key when a person picks a browser autofill entry.
    test("collapse_AndResize_ReachTheirChannelsAfterTheirCallbacks after a keydown with no key", () =>
    {
        const keyless: unknown[] = [];
        const onKeylessError = (ev: ErrorEvent): void => { keyless.push(ev.error); ev.preventDefault(); };
        window.addEventListener("error", onKeylessError);
        const order: string[] = [];
        const panel = createTabbedPanel(makeOptions({ showTitleBar: false,
            onCollapse: (c) => order.push(`onCollapse:${c}`), onResize: (_w, h) => order.push(`onResize:${h}`) }),
            container);
        panel.on("collapse", (p) => order.push(`collapse:${JSON.stringify(p)}`));
        panel.on("resize", (p) => order.push(`resize:${(p as { height: number }).height}`));

        q(".tabbedpanel-resize-handle-v").dispatchEvent(new Event("keydown", { bubbles: true }));
        window.removeEventListener("error", onKeylessError);
        expect(keyless).toEqual([]);
        q(".tabbedpanel-resize-handle-v")
            .dispatchEvent(new KeyboardEvent("keydown", { key: "ArrowUp", bubbles: true }));
        q(".tabbedpanel-tabbar .tabbedpanel-collapse-btn").click();

        expect(order).toEqual(["onResize:260", "resize:260", "onCollapse:true", 'collapse:{"collapsed":true}']);
        panel.destroy();
    });

    test("on_AnUnknownChannelThrows_AndTabSelectIsViewStateNotAChannel", () =>
    {
        const panel = createTabbedPanel(makeOptions(), container);

        expect(() => panel.on("tabSelect", () => undefined)).toThrow(/"tabClose", "collapse", "resize"/);
        panel.destroy();
    });

    test("getState_IsTheActiveTabCollapsedAndHeight_AndSetStateRoundTrips", () =>
    {
        const panel = createTabbedPanel(makeOptions(), container);
        panel.selectTab("tab-errors");
        panel.setHeight(300);
        panel.collapse();
        const state = panel.getState();
        panel.destroy();

        expect(state).toEqual({ activeTabId: "tab-errors", collapsed: true, height: 300 });

        const again = createTabbedPanel(makeOptions(), container);
        again.setState(JSON.parse(JSON.stringify(state)));

        expect(again.getState()).toEqual(state);
        again.destroy();
    });

    test("setState_FiresNoCallbackOrChannel_ButDockLayoutListenersStillHear", () =>
    {
        const onTabSelect = vi.fn();
        const onTabDeselect = vi.fn();
        const onCollapse = vi.fn();
        const panel = createTabbedPanel(makeOptions({ onTabSelect, onTabDeselect, onCollapse }), container);
        onTabSelect.mockClear();
        const heard = vi.fn();
        const listener = vi.fn();
        panel.on("collapse", heard);
        panel.addCollapseListener(listener);

        panel.setState({ activeTabId: "tab-errors", collapsed: true });

        expect(panel.getActiveTabId()).toBe("tab-errors");
        expect(onTabSelect).not.toHaveBeenCalled();
        expect(onTabDeselect).not.toHaveBeenCalled();
        expect(onCollapse).not.toHaveBeenCalled();
        expect(heard).not.toHaveBeenCalled();
        expect(listener).toHaveBeenCalledWith(true, panel);
        panel.destroy();
    });

    test("setState_IgnoresATabThatIsGone", () =>
    {
        const panel = createTabbedPanel(makeOptions(), container);

        panel.setState({ activeTabId: "closed-earlier" });

        expect(panel.getActiveTabId()).toBe("tab-output");
        panel.destroy();
    });

    test("setData_Throws_BecauseTheTabsAreAnOption", () =>
    {
        const panel = createTabbedPanel(makeOptions(), container);

        expect(() => panel.setData("tabs", [])).toThrow(/no data slots/);
        panel.destroy();
    });
});

// ============================================================================
// POINTER — a cancelled drag or resize (TOUCH_EXPERIENCE.md section 9, item 5)
// ============================================================================

describe("TabbedPanel floating pointer", () =>
{
    beforeEach(() =>
    {
        // jsdom has no pointer capture.
        HTMLElement.prototype.setPointerCapture = vi.fn();
        HTMLElement.prototype.releasePointerCapture = vi.fn();
    });

    function press(el: Element, type: string, clientX: number, clientY = 10): void
    {
        el.dispatchEvent(new PointerEvent(type, {
            bubbles: true, cancelable: true, pointerId: 1, pointerType: "touch", button: 0, clientX, clientY,
        }));
    }

    function floating(overrides?: Partial<TabbedPanelOptions>): { panel: TabbedPanel; root: HTMLElement }
    {
        const panel = createTabbedPanel(makeOptions({
            contained: false, mode: "floating", floatX: 400, floatY: 200, ...overrides,
        }), container);
        return { panel, root: panel.getRootElement()! };
    }

    test("titleBarDrag_pointercancel_PutsThePanelBack", () =>
    {
        const { panel, root } = floating();
        const bar = root.querySelector(".tabbedpanel-titlebar")!;

        press(bar, "pointerdown", 450, 210);
        press(bar, "pointermove", 600, 300);
        expect(root.style.left).toBe("550px");

        press(bar, "pointercancel", 600, 300);

        expect(root.style.left).toBe("400px");
        expect(root.style.top).toBe("200px");
        press(bar, "pointermove", 700, 400);
        expect(root.style.left).toBe("400px");
        panel.destroy();
    });

    test("resize_pointercancel_PutsTheSizeBack_AndReportsNothing", () =>
    {
        const onResize = vi.fn();
        const { panel, root } = floating({ onResize });
        const width = panel.getWidth();
        const handle = root.querySelector(".tabbedpanel-resize-handle-h-right")!;

        press(handle, "pointerdown", 700);
        press(handle, "pointermove", 760);
        expect(panel.getWidth()).toBe(width + 60);

        press(handle, "pointercancel", 760);

        expect(panel.getWidth()).toBe(width);
        expect(root.style.width).toBe(`${width}px`);
        expect(onResize).not.toHaveBeenCalled();
        panel.destroy();
    });

    // #233. The left edge was placed from the last title bar drag, which
    // for a panel never dragged is 0.
    test("leftEdgeResize_KeepsTheRightEdgeWhereItWas_ForAPanelNeverDragged", () =>
    {
        const { panel, root } = floating();
        const width = panel.getWidth();
        const handle = root.querySelector(".tabbedpanel-resize-handle-h-left")!;

        press(handle, "pointerdown", 400);
        press(handle, "pointermove", 380);

        expect(panel.getWidth()).toBe(width + 20);
        expect(root.style.left).toBe("380px");
        panel.destroy();
    });

    test("leftEdgeResize_AfterATitleBarDrag_StartsFromWhereThePanelIsNow", () =>
    {
        const { panel, root } = floating();
        const bar = root.querySelector(".tabbedpanel-titlebar")!;
        press(bar, "pointerdown", 450, 210);
        press(bar, "pointermove", 650, 210);
        press(bar, "pointerup", 650, 210);
        expect(root.style.left).toBe("600px");

        const handle = root.querySelector(".tabbedpanel-resize-handle-h-left")!;
        press(handle, "pointerdown", 600);
        press(handle, "pointermove", 590);

        expect(root.style.left).toBe("590px");
        press(handle, "pointercancel", 590);
        expect(root.style.left).toBe("600px");
        panel.destroy();
    });
});

// ============================================================================
// TAB ACTIONS — middle click and the tab menu (TOUCH_EXPERIENCE.md 6.1)
// ============================================================================

describe("TabbedPanel tab actions", () =>
{
    afterEach(() =>
    {
        document.querySelectorAll(".contextmenu").forEach((m) => m.remove());
        vi.useRealTimers();
    });

    function tabButton(panel: TabbedPanel, id: string): HTMLElement
    {
        return panel.getRootElement()!.querySelector<HTMLElement>(`[id$='-tab-${id}']`)!;
    }

    function menuItems(): HTMLElement[]
    {
        return [...document.querySelectorAll<HTMLElement>(".contextmenu .contextmenu-item")];
    }

    function closableTabs(): TabDefinition[]
    {
        return [
            { id: "a", title: "A", closable: true },
            { id: "b", title: "B" },
            { id: "c", title: "C", closable: true },
            { id: "d", title: "D", closable: true },
        ];
    }

    const ids = (panel: TabbedPanel) => ["a", "b", "c", "d"].filter((id) => panel.getTabDefinition(id) !== undefined);

    test("middleClick_ClosesAClosableTab_ThroughOnTabClose", () =>
    {
        const onTabClose = vi.fn();
        const panel = createTabbedPanel(makeOptions({ tabs: closableTabs(), onTabClose }), container);

        tabButton(panel, "a").dispatchEvent(new MouseEvent("auxclick", { button: 1, bubbles: true, cancelable: true }));
        tabButton(panel, "b").dispatchEvent(new MouseEvent("auxclick", { button: 1, bubbles: true, cancelable: true }));

        expect(onTabClose).toHaveBeenCalledWith("a", panel);
        expect(ids(panel)).toEqual(["b", "c", "d"]);
        panel.destroy();
    });

    test("middleClick_ARefusingOnTabClose_KeepsTheTab", () =>
    {
        const panel = createTabbedPanel(makeOptions({ tabs: closableTabs(), onTabClose: () => false }), container);

        tabButton(panel, "a").dispatchEvent(new MouseEvent("auxclick", { button: 1, bubbles: true, cancelable: true }));

        expect(ids(panel)).toEqual(["a", "b", "c", "d"]);
        panel.destroy();
    });

    test("withoutTabMenu_ASecondaryClickOpensNoMenu", () =>
    {
        const panel = createTabbedPanel(makeOptions({ tabs: closableTabs() }), container);
        const e = new MouseEvent("contextmenu", { bubbles: true, cancelable: true });

        tabButton(panel, "a").dispatchEvent(e);

        expect(e.defaultPrevented).toBe(false);
        expect(menuItems()).toEqual([]);
        panel.destroy();
    });

    test("tabMenu_WithoutGestureRecognizer_ThrowsAtCreation_NamingTheScript", () =>
    {
        const saved = window.createGestureRecognizer;
        delete window.createGestureRecognizer;
        try
        {
            expect(() => createTabbedPanel(makeOptions({ tabMenu: true }), container))
                .toThrow(/gesturerecognizer\.js/);
        }
        finally
        {
            window.createGestureRecognizer = saved;
        }
    });

    test("tabMenu_SecondaryClick_OpensCloseOthersAndCloseToTheRight", () =>
    {
        const panel = createTabbedPanel(makeOptions({ tabs: closableTabs(), tabMenu: true }), container);
        tabButton(panel, "b").dispatchEvent(new PointerEvent("pointerdown", { pointerType: "mouse", bubbles: true }));
        const e = new MouseEvent("contextmenu", { bubbles: true, cancelable: true, clientX: 50, clientY: 20 });

        tabButton(panel, "b").dispatchEvent(e);

        expect(e.defaultPrevented).toBe(true);
        const [close, , right] = menuItems();
        expect(menuItems().map((m) => m.textContent?.trim())).toEqual(["Close", "Close others", "Close to the right"]);
        // B is not closable, so Close is off and the others still act.
        expect(close.classList.contains("contextmenu-item-disabled")).toBe(true);
        right.click();
        expect(ids(panel)).toEqual(["a", "b"]);
        panel.destroy();
    });

    test("tabMenu_CloseOthers_ClosesOnlyTheClosableOthers", () =>
    {
        const panel = createTabbedPanel(makeOptions({ tabs: closableTabs(), tabMenu: true }), container);
        tabButton(panel, "c").dispatchEvent(new MouseEvent("contextmenu", { bubbles: true, cancelable: true }));

        menuItems()[1].click();

        expect(ids(panel)).toEqual(["b", "c"]);
        panel.destroy();
    });

    test("tabMenu_LongPress_OpensTheMenu_AndTheTouchContextmenuOpensNoSecond", () =>
    {
        vi.useFakeTimers();
        HTMLElement.prototype.setPointerCapture = vi.fn();
        const panel = createTabbedPanel(makeOptions({ tabs: closableTabs(), tabMenu: true }), container);
        const tab = tabButton(panel, "d");

        tab.dispatchEvent(new PointerEvent("pointerdown", {
            pointerType: "touch", pointerId: 3, isPrimary: true, button: 0, clientX: 40, clientY: 10, bubbles: true,
        }));
        vi.advanceTimersByTime(600);
        expect(menuItems().map((m) => m.textContent?.trim())).toEqual(["Close", "Close others", "Close to the right"]);

        // A browser that also sends contextmenu for the long press opens no second menu.
        const opened = vi.spyOn(window as unknown as { createContextMenu: () => unknown }, "createContextMenu");
        const e = new MouseEvent("contextmenu", { bubbles: true, cancelable: true });
        tab.dispatchEvent(e);
        expect(e.defaultPrevented).toBe(true);
        expect(opened).not.toHaveBeenCalled();
        opened.mockRestore();
        panel.destroy();
    });
});
