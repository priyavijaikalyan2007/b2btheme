/**
 * SPDX-FileCopyrightText: 2026 Priya Vijai Kalyan <priyavijai.kalyan2007@proton.me>
 * SPDX-License-Identifier: MIT
 */
/**
 * TESTS: PropertyInspector
 * Vitest unit tests for the PropertyInspector component.
 * Covers: factory, options, DOM structure, ARIA, open/close,
 * tabs, handle methods, callbacks, and edge cases.
 */

import { describe, test, expect, beforeEach, afterEach, vi } from "vitest";
import
{
    createPropertyInspector,
} from "./propertyinspector";
import type
{
    PropertyInspectorOptions,
    PropertyInspectorHandle,
    InspectorTab,
    InspectorOpenOptions,
} from "./propertyinspector";

// ============================================================================
// HELPERS
// ============================================================================

let container: HTMLElement;

function makeOptions(
    overrides?: Partial<PropertyInspectorOptions>
): PropertyInspectorOptions
{
    return {
        container: container,
        ...overrides,
    };
}

function makeOpenOptions(
    overrides?: Partial<InspectorOpenOptions>
): InspectorOpenOptions
{
    return {
        title: "Inspector Title",
        ...overrides,
    };
}

function makeTabs(): InspectorTab[]
{
    const tab1Content = document.createElement("div");
    tab1Content.textContent = "Tab 1 content";
    const tab2Content = document.createElement("div");
    tab2Content.textContent = "Tab 2 content";

    return [
        { id: "tab1", label: "Details", content: tab1Content },
        { id: "tab2", label: "History", content: tab2Content },
    ];
}

// ============================================================================
// SETUP / TEARDOWN
// ============================================================================

beforeEach(() =>
{
    container = document.createElement("div");
    container.id = "test-propertyinspector";
    container.style.width = "800px";
    container.style.height = "600px";
    container.style.position = "relative";
    document.body.appendChild(container);
});

afterEach(() =>
{
    document.body.innerHTML = "";
});

// ============================================================================
// FACTORY — createPropertyInspector
// ============================================================================

describe("createPropertyInspector", () =>
{
    test("returnsHandle", () =>
    {
        const handle = createPropertyInspector(makeOptions());
        expect(handle).toBeDefined();
        expect(typeof handle.open).toBe("function");
        expect(typeof handle.close).toBe("function");
        handle.destroy();
    });

    test("withoutContainer_ThrowsError", () =>
    {
        expect(() =>
        {
            createPropertyInspector({
                container: null as unknown as HTMLElement,
            });
        }).toThrow();
    });

    test("initiallyNotOpen", () =>
    {
        const handle = createPropertyInspector(makeOptions());
        expect(handle.isOpen()).toBe(false);
        handle.destroy();
    });
});

// ============================================================================
// DOM STRUCTURE
// ============================================================================

describe("DOM structure", () =>
{
    test("getElement_ReturnsDrawerElement", () =>
    {
        const handle = createPropertyInspector(makeOptions());
        const el = handle.getElement();
        expect(el).toBeInstanceOf(HTMLElement);
        handle.destroy();
    });

    test("openWithTitle_RendersTitle", () =>
    {
        const handle = createPropertyInspector(makeOptions());
        handle.open(makeOpenOptions({ title: "My Inspector" }));
        const el = handle.getElement();
        expect(el.textContent).toContain("My Inspector");
        handle.destroy();
    });

    test("openWithSubtitle_RendersSubtitle", () =>
    {
        const handle = createPropertyInspector(makeOptions());
        handle.open(makeOpenOptions({
            title: "Entity",
            subtitle: "Subtitle text",
        }));
        const el = handle.getElement();
        expect(el.textContent).toContain("Subtitle text");
        handle.destroy();
    });
});

// ============================================================================
// ARIA / ACCESSIBILITY
// ============================================================================

describe("accessibility", () =>
{
    test("drawerHasComplementaryRole", () =>
    {
        const handle = createPropertyInspector(makeOptions());
        const el = handle.getElement();
        const role = el.getAttribute("role");
        expect(role === "complementary" || role === "dialog" || role === "region").toBe(true);
        handle.destroy();
    });

    test("closeButtonHasAriaLabel", () =>
    {
        const handle = createPropertyInspector(makeOptions());
        handle.open(makeOpenOptions());
        const closeBtn = handle.getElement().querySelector(
            "[aria-label]"
        );
        expect(closeBtn).not.toBeNull();
        handle.destroy();
    });
});

// ============================================================================
// HANDLE METHODS — OPEN / CLOSE
// ============================================================================

describe("open / close", () =>
{
    test("open_SetsIsOpenTrue", () =>
    {
        const handle = createPropertyInspector(makeOptions());
        handle.open(makeOpenOptions());
        expect(handle.isOpen()).toBe(true);
        handle.destroy();
    });

    test("close_SetsIsOpenFalse", () =>
    {
        const handle = createPropertyInspector(makeOptions());
        handle.open(makeOpenOptions());
        handle.close();
        expect(handle.isOpen()).toBe(false);
        handle.destroy();
    });
});

// ============================================================================
// HANDLE METHODS — setTitle / setContent
// ============================================================================

describe("setTitle and setContent", () =>
{
    test("setTitle_UpdatesTitle", () =>
    {
        const handle = createPropertyInspector(makeOptions());
        handle.open(makeOpenOptions({ title: "Original" }));
        handle.setTitle("Updated Title");
        expect(handle.getElement().textContent).toContain("Updated Title");
        handle.destroy();
    });

    test("setContent_ReplacesBody", () =>
    {
        const handle = createPropertyInspector(makeOptions());
        handle.open(makeOpenOptions());
        const newContent = document.createElement("p");
        newContent.textContent = "New body content";
        handle.setContent(newContent);
        expect(handle.getElement().textContent).toContain("New body content");
        handle.destroy();
    });
});

// ============================================================================
// TABS
// ============================================================================

describe("tabs", () =>
{
    test("openWithTabs_RendersTabButtons", () =>
    {
        const handle = createPropertyInspector(makeOptions());
        handle.open(makeOpenOptions({ tabs: makeTabs() }));
        const tabBtns = handle.getElement().querySelectorAll(
            "[role='tab']"
        );
        expect(tabBtns.length).toBe(2);
        handle.destroy();
    });

    test("setActiveTab_SwitchesTab", () =>
    {
        const handle = createPropertyInspector(makeOptions());
        handle.open(makeOpenOptions({ tabs: makeTabs(), activeTab: "tab1" }));
        handle.setActiveTab("tab2");
        const activeTab = handle.getElement().querySelector(
            "[role='tab'][aria-selected='true']"
        );
        expect(activeTab?.textContent).toContain("History");
        handle.destroy();
    });
});

// ============================================================================
// CALLBACKS
// ============================================================================

describe("callbacks", () =>
{
    test("onClose_FiresWhenDrawerClosed", () =>
    {
        const onClose = vi.fn();
        const handle = createPropertyInspector(makeOptions({ onClose }));
        handle.open(makeOpenOptions());
        handle.close();
        expect(onClose).toHaveBeenCalledOnce();
        handle.destroy();
    });

    test("onTabChange_FiresOnTabSwitch", () =>
    {
        const onTabChange = vi.fn();
        const handle = createPropertyInspector(
            makeOptions({ onTabChange })
        );
        handle.open(makeOpenOptions({ tabs: makeTabs(), activeTab: "tab1" }));
        handle.setActiveTab("tab2");
        expect(onTabChange).toHaveBeenCalledWith("tab2");
        handle.destroy();
    });
});

// ============================================================================
// LIFECYCLE
// ============================================================================

describe("lifecycle", () =>
{
    test("destroy_CleansUpDOM", () =>
    {
        const handle = createPropertyInspector(makeOptions());
        handle.open(makeOpenOptions());
        handle.destroy();
        // After destroy, the drawer element should be removed
        const el = container.querySelector(".propertyinspector");
        expect(el).toBeNull();
    });
});

// ============================================================================
// EDGE CASES
// ============================================================================

describe("edge cases", () =>
{
    test("doubleOpen_DoesNotDuplicateDrawer", () =>
    {
        const handle = createPropertyInspector(makeOptions());
        handle.open(makeOpenOptions({ title: "First" }));
        handle.open(makeOpenOptions({ title: "Second" }));
        // Should still be open and not crash
        expect(handle.isOpen()).toBe(true);
        handle.destroy();
    });

    test("closeWithoutOpen_DoesNotCrash", () =>
    {
        // DEBT-TEST-1b. Closing what was never open must leave it
        // closed, and `isOpen()` is on the handle (ADR-215).
        const handle = createPropertyInspector(makeOptions());

        expect(handle.isOpen()).toBe(false);

        handle.close();

        expect(handle.isOpen()).toBe(false);

        handle.destroy();
    });
});

// ============================================================================
// SURFACE — openWith, keyScope, on(), state (readiness step 4, ADR-242)
// ============================================================================

describe("surface (ADR-242)", () =>
{
    function pressEscape(target: EventTarget): void
    {
        target.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape", bubbles: true }));
    }

    test("openWith_OpensAtCreation", () =>
    {
        const content = document.createElement("div");
        content.textContent = "From openWith";
        const handle = createPropertyInspector(makeOptions({ openWith: makeOpenOptions({ content }) }));

        expect(handle.isOpen()).toBe(true);
        expect(handle.getElement().querySelector(".propertyinspector-title")!.textContent).toBe("Inspector Title");
        expect(handle.getElement().querySelector(".propertyinspector-body")!.textContent).toBe("From openWith");
        handle.destroy();
    });

    test("withoutOpenWith_StartsClosed", () =>
    {
        const handle = createPropertyInspector(makeOptions());
        expect(handle.isOpen()).toBe(false);
        handle.destroy();
    });

    test("keyScopeDocument_EscapeAnywhereCloses", () =>
    {
        const handle = createPropertyInspector(makeOptions({ openWith: makeOpenOptions() }));
        pressEscape(document.body);
        expect(handle.isOpen()).toBe(false);
        handle.destroy();
    });

    test("keyScopeInspector_EscapeOutsideIsThePages", () =>
    {
        const handle = createPropertyInspector(makeOptions({ keyScope: "inspector", openWith: makeOpenOptions() }));
        const outside = new KeyboardEvent("keydown", { key: "Escape", bubbles: true, cancelable: true });
        document.body.dispatchEvent(outside);

        expect(handle.isOpen()).toBe(true);
        expect(outside.defaultPrevented).toBe(false);

        pressEscape(handle.getElement().querySelector(".propertyinspector-close-btn")!);
        expect(handle.isOpen()).toBe(false);
        handle.destroy();
    });

    // #283. Chrome sends a keydown with no key when a person picks a browser autofill entry.
    test("keyScopeInspector_EscapeOutsideIsThePages after a keydown with no key", () =>
    {
        const keyless: unknown[] = [];
        const onKeylessError = (ev: ErrorEvent): void => { keyless.push(ev.error); ev.preventDefault(); };
        window.addEventListener("error", onKeylessError);
        const handle = createPropertyInspector(makeOptions({ keyScope: "inspector", openWith: makeOpenOptions() }));
        const outside = new KeyboardEvent("keydown", { key: "Escape", bubbles: true, cancelable: true });
        document.body.dispatchEvent(new Event("keydown", { bubbles: true }));
        window.removeEventListener("error", onKeylessError);
        expect(keyless).toEqual([]);
        document.body.dispatchEvent(outside);

        expect(handle.isOpen()).toBe(true);
        expect(outside.defaultPrevented).toBe(false);

        pressEscape(handle.getElement().querySelector(".propertyinspector-close-btn")!);
        expect(handle.isOpen()).toBe(false);
        handle.destroy();
    });

    test("onAction_ChannelHearsAfterCallback", () =>
    {
        const order: string[] = [];
        const handle = createPropertyInspector(makeOptions({
            onAction: (id) => order.push(`callback:${id}`),
            openWith: makeOpenOptions({ actions: [{ id: "pin", label: "Pin", icon: "bi-pin" }], data: { x: 1 } }),
        }));
        const off = handle.on("action", (p) => order.push(`channel:${JSON.stringify(p)}`));

        (handle.getElement().querySelector(".propertyinspector-action-btn") as HTMLElement).click();
        off();
        (handle.getElement().querySelector(".propertyinspector-action-btn") as HTMLElement).click();

        expect(order).toEqual(["callback:pin", 'channel:{"actionId":"pin"}', "callback:pin"]);
        handle.destroy();
    });

    test("onClose_ChannelHearsAfterCallback", () =>
    {
        const order: string[] = [];
        const handle = createPropertyInspector(makeOptions({
            onClose: () => order.push("callback"), openWith: makeOpenOptions(),
        }));
        handle.on("close", (p) => order.push(`channel:${JSON.stringify(p)}`));

        (handle.getElement().querySelector(".propertyinspector-close-btn") as HTMLElement).click();

        expect(order).toEqual(["callback", "channel:{}"]);
        handle.destroy();
    });

    test("on_UnknownChannelThrows", () =>
    {
        const handle = createPropertyInspector(makeOptions());
        expect(() => handle.on("tabChange", () => undefined)).toThrow(/"action" and "close"/);
        handle.destroy();
    });

    test("state_RestoresWidthWithoutOnResize", () =>
    {
        const onResize = vi.fn();
        const handle = createPropertyInspector(makeOptions({ width: 300, onResize }));
        expect(handle.getState()).toEqual({ width: 300 });

        handle.setState({ width: 450 });

        expect(handle.getState()).toEqual({ width: 450 });
        expect(handle.getElement().style.width).toBe("450px");
        expect(onResize).not.toHaveBeenCalled();
        handle.destroy();
    });

    test("setData_Throws", () =>
    {
        const handle = createPropertyInspector(makeOptions());
        expect(() => handle.setData("content", null)).toThrow(/no data slots/);
        handle.destroy();
    });
});

// ============================================================================
// TOUCH: A CANCELED RESIZE PUTS THE WIDTH BACK (#181)
// ============================================================================

describe("PropertyInspector resize on touch", () =>
{
    // TOUCH_EXPERIENCE.md section 9, item 5: pointercancel is an abort.
    test("a canceled resize puts the width back, and onResize hears nothing", () =>
    {
        Object.defineProperty(container, "clientWidth", { value: 800, configurable: true });
        HTMLElement.prototype.setPointerCapture = vi.fn();
        HTMLElement.prototype.releasePointerCapture = vi.fn();
        const onResize = vi.fn();
        const handle = createPropertyInspector(makeOptions({ onResize }));
        handle.open(makeOpenOptions());
        const drawer = container.querySelector<HTMLElement>(".propertyinspector")!;
        const edge = container.querySelector<HTMLElement>(".propertyinspector-resize-handle")!;
        const before = drawer.style.width;
        const fire = (type: string, x: number): boolean => edge.dispatchEvent(new PointerEvent(type,
            { bubbles: true, cancelable: true, pointerId: 1, pointerType: "touch", clientX: x }));

        fire("pointerdown", 500);
        fire("pointermove", 400);
        expect(drawer.style.width).not.toBe(before);
        fire("pointercancel", 400);
        expect(drawer.style.width).toBe(before);
        expect(onResize).not.toHaveBeenCalled();

        // A later finished resize still reports.
        fire("pointerdown", 500);
        fire("pointermove", 450);
        fire("pointerup", 450);
        expect(onResize).toHaveBeenCalledTimes(1);
        handle.destroy();
    });
});
