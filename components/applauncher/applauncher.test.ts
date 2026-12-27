/**
 * SPDX-FileCopyrightText: 2026 Priya Vijai Kalyan <priyavijai.kalyan2007@proton.me>
 * SPDX-License-Identifier: MIT
 * File GUID: a9b0c1d2-e3f4-4a5b-6c7d-8e9f0a1b2c3d
 *
 * ⚓ TESTS: AppLauncher
 * Vitest unit tests for the AppLauncher component.
 * Covers: factory, trigger, grid rendering, app selection, search,
 * favorites, categories, open/close, callbacks, destroy.
 */

import { describe, test, expect, beforeEach, afterEach, vi } from "vitest";
import { destroyProbe } from "../../tests/destroy-probe";
import
{
    AppLauncher,
    createAppLauncher,
} from "./applauncher";
import type { AppLauncherOptions, AppItem } from "./applauncher";

// ============================================================================
// HELPERS
// ============================================================================

let container: HTMLElement;

function makeApps(): AppItem[]
{
    return [
        { id: "app-1", name: "Dashboard", icon: "bi-speedometer2" },
        { id: "app-2", name: "Projects", icon: "bi-kanban" },
        { id: "app-3", name: "Analytics", icon: "bi-graph-up" },
        { id: "app-4", name: "Settings", icon: "bi-gear" },
    ];
}

function makeOptions(
    overrides?: Partial<AppLauncherOptions>
): AppLauncherOptions
{
    return {
        apps: makeApps(),
        ...overrides,
    };
}

// ============================================================================
// SETUP / TEARDOWN
// ============================================================================

beforeEach(() =>
{
    container = document.createElement("div");
    container.id = "launcher-test-container";
    document.body.appendChild(container);
});

afterEach(() =>
{
    container.remove();
});

// ============================================================================
// FACTORY
// ============================================================================

describe("AppLauncher factory", () =>
{
    test("Constructor_ValidOptions_CreatesInstance", () =>
    {
        const launcher = new AppLauncher(makeOptions());
        expect(launcher).toBeDefined();
        expect(launcher.getElement()).toBeInstanceOf(HTMLElement);
        launcher.destroy();
    });

    test("createAppLauncher_WithContainerId_MountsInContainer", () =>
    {
        const launcher = createAppLauncher(
            makeOptions(), "launcher-test-container"
        );
        expect(
            container.querySelector(".applauncher")
        ).not.toBeNull();
        launcher.destroy();
    });
});

// ============================================================================
// TRIGGER
// ============================================================================

describe("AppLauncher trigger", () =>
{
    test("RendersTriggerButton", () =>
    {
        const launcher = new AppLauncher(makeOptions());
        launcher.show("launcher-test-container");
        const trigger = container.querySelector(
            ".applauncher-trigger"
        );
        expect(trigger).not.toBeNull();
        launcher.destroy();
    });
});

// ============================================================================
// OPEN / CLOSE
// ============================================================================

describe("AppLauncher open/close", () =>
{
    test("InitialState_Closed", () =>
    {
        const launcher = new AppLauncher(makeOptions());
        launcher.show("launcher-test-container");
        expect(launcher.isOpen()).toBe(false);
        launcher.destroy();
    });

    test("Open_ShowsGrid", () =>
    {
        const launcher = new AppLauncher(makeOptions());
        launcher.show("launcher-test-container");
        launcher.open();
        expect(launcher.isOpen()).toBe(true);
        launcher.destroy();
    });

    test("Close_HidesGrid", () =>
    {
        const launcher = new AppLauncher(makeOptions());
        launcher.show("launcher-test-container");
        launcher.open();
        launcher.close();
        expect(launcher.isOpen()).toBe(false);
        launcher.destroy();
    });
});

// ============================================================================
// APPS
// ============================================================================

describe("AppLauncher apps", () =>
{
    test("SetApps_UpdatesAppList", () =>
    {
        const launcher = new AppLauncher(makeOptions());
        launcher.show("launcher-test-container");
        const newApps: AppItem[] = [
            { id: "new-1", name: "New App" },
        ];
        launcher.setApps(newApps);
        // Reopen to see updated content
        launcher.open();
        expect(launcher.isOpen()).toBe(true);
        launcher.destroy();
    });

    // THE ONLY ASSERTION IN THIS BLOCK WAS BEHIND A GUARD THAT NEVER
    // OPENED, AND THE BLOCK WAS INVISIBLE TO BOTH CEILINGS. It
    // queried `.applauncher-app-card`, a class this component has
    // never written -- the tiles carry `applauncher-tile` -- so the
    // NodeList was empty, nothing was clicked and nothing was
    // asserted. `testsWithoutAssertion` counts the text `expect(`
    // and found one; `testsThatCannotFail` read
    // `toHaveBeenCalled()` and called the block honest. A repo-wide
    // guard probe found it: a must-fail assertion placed inside each
    // of 72 guarded bodies, and this was one of two that stayed
    // green. ADR-216.
    test("OnSelect_FiresCallback", () =>
    {
        const onSelect = vi.fn();
        const launcher = new AppLauncher(makeOptions({ onSelect }));
        launcher.show("launcher-test-container");
        launcher.open();

        const tiles = document.querySelectorAll(".applauncher-tile");

        // Unguarded on purpose. An empty NodeList is the defect this
        // block was hiding, so it has to be the thing that fails.
        expect(tiles).toHaveLength(4);
        (tiles[1] as HTMLElement).click();

        // The handler is handed the APP, and naming which one is what
        // separates "a click fired something" from "a click fired the
        // tile the reader is looking at".
        expect(onSelect).toHaveBeenCalledTimes(1);
        expect(onSelect.mock.calls[0][0]).toMatchObject({
            id: "app-2",
            name: "Projects",
        });

        launcher.destroy();
    });
});

// ============================================================================
// ACTIVE APP
// ============================================================================

describe("AppLauncher active app", () =>
{
    test("SetActiveAppId_UpdatesActiveState", () =>
    {
        const launcher = new AppLauncher(makeOptions({
            activeAppId: "app-1",
        }));
        launcher.show("launcher-test-container");
        launcher.setActiveAppId("app-2");
        expect(launcher.getActiveAppId()).toBe("app-2");
        launcher.destroy();
    });
});

// ============================================================================
// DESTROY
// ============================================================================

describe("AppLauncher destroy", () =>
{
    test("Destroy_RemovesFromContainer", () =>
    {
        const launcher = new AppLauncher(makeOptions());
        launcher.show("launcher-test-container");
        launcher.destroy();
        expect(
            container.querySelector(".applauncher")
        ).toBeNull();
    });

    test("Destroy_CalledTwice_IsIdempotent", () =>
    {
        const launcher = new AppLauncher(makeOptions());
        launcher.show("launcher-test-container");
        const probe = destroyProbe();

        launcher.destroy();
        const first = probe.total();
        launcher.destroy();

        expect(first).toBeGreaterThan(0);
        expect(probe.total()).toBe(first);
        probe.restore();
    });
});

// ============================================================================
// SURFACE CONTRACT (additive, readiness step 2 B8)
// ============================================================================

describe("surface contract (B8)", () =>
{
    beforeEach(() => { localStorage.clear(); });

    function tile(id: string): HTMLElement
    {
        return document.querySelector<HTMLElement>(`.applauncher-tile[data-app-id="${id}"]`)!;
    }

    test("on_Select_HearsTheAppWithoutData_AfterOnSelect_ExactlyOnce", () =>
    {
        const order: unknown[] = [];
        const apps = makeApps();
        apps[1].data = { route: "/projects" };
        const launcher = new AppLauncher(makeOptions({ apps, onSelect: (a) => order.push(`option:${a.id}`) }));
        launcher.on("select", (p) => order.push(p));

        launcher.open();
        tile("app-2").click();

        expect(order).toEqual(["option:app-2", { id: "app-2", name: "Projects", icon: "bi-kanban" }]);
        launcher.destroy();
    });

    test("on_FavoriteToggle_HearsTheIdAndState_AfterOnFavoriteToggle", () =>
    {
        const order: unknown[] = [];
        const launcher = new AppLauncher(makeOptions({
            onFavoriteToggle: (id, fav) => order.push(`option:${id}:${fav}`),
        }));
        launcher.on("favoriteToggle", (p) => order.push(p));

        launcher.open();
        tile("app-3").querySelector<HTMLElement>(".applauncher-tile-fav")!.click();
        launcher.toggleFavorite("app-3");

        expect(order).toEqual(["option:app-3:true", { appId: "app-3", isFavorite: true },
            "option:app-3:false", { appId: "app-3", isFavorite: false }]);
        launcher.destroy();
    });

    test("on_UnknownChannel_Throws_AndUnsubscribeStopsDelivery", () =>
    {
        const heard = vi.fn();
        const launcher = new AppLauncher(makeOptions());
        const off = launcher.on("select", heard);

        off();
        launcher.open();
        tile("app-1").click();

        expect(heard).not.toHaveBeenCalled();
        expect(() => launcher.on("open", vi.fn())).toThrow(/"select" and "favoriteToggle"/);
        launcher.destroy();
    });

    test("setData_Throws_GetStateIsEmpty_SetStateDoesNothing", () =>
    {
        const launcher = new AppLauncher(makeOptions());

        launcher.setState({ anything: 1 });

        expect(() => launcher.setData("apps", [])).toThrow(/no data slots/);
        expect(launcher.getState()).toEqual({});
        launcher.destroy();
    });
});

// ============================================================================
// TOUCH: A PRESS OUTSIDE CLOSES IT, FROM ANY POINTER (#181)
// ============================================================================

describe("AppLauncher outside press", () =>
{
    // Safari on iOS sends no mousedown for a tap on blank space, so the popup listens for pointerdown
    // (TOUCH_EXPERIENCE.md section 9, item 1).
    test("a pointerdown outside closes it, and one on the trigger or inside does not", () =>
    {
        const launcher = new AppLauncher(makeOptions());
        launcher.show("launcher-test-container");
        launcher.open();

        container.querySelector(".applauncher-trigger")!.dispatchEvent(
            new PointerEvent("pointerdown", { bubbles: true }));
        expect(launcher.isOpen()).toBe(true);
        document.querySelector(".applauncher-tile, .applauncher-item")!.dispatchEvent(
            new PointerEvent("pointerdown", { bubbles: true }));
        expect(launcher.isOpen()).toBe(true);

        document.body.dispatchEvent(new MouseEvent("mousedown", { bubbles: true }));
        expect(launcher.isOpen()).toBe(true);
        document.body.dispatchEvent(new PointerEvent("pointerdown", { bubbles: true }));
        expect(launcher.isOpen()).toBe(false);
        launcher.destroy();
    });
});

// #283. Chrome sends a keydown with no key when a person picks a browser autofill entry.
describe("a keydown with no key", () =>
{
    test("throws nothing on the page, and Escape still closes the open launcher", () =>
    {
        const keyless: unknown[] = [];
        const onKeylessError = (ev: ErrorEvent): void => { keyless.push(ev.error); ev.preventDefault(); };
        window.addEventListener("error", onKeylessError);
        const launcher = new AppLauncher(makeOptions());
        launcher.open();

        document.dispatchEvent(new Event("keydown", { bubbles: true }));
        window.removeEventListener("error", onKeylessError);

        expect(keyless).toEqual([]);
        expect(launcher.isOpen()).toBe(true);
        document.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape", bubbles: true }));
        expect(launcher.isOpen()).toBe(false);
        launcher.destroy();
    });
});
