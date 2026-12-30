/*
 * SPDX-FileCopyrightText: 2026 Priya Vijai Kalyan <priyavijai.kalyan2007@proton.me>
 * SPDX-FileCopyrightText: 2026 Outcrop Inc
 * SPDX-License-Identifier: MIT
 * Created: 2026-12-16
 */

/**
 * Tests: SplitButton (specs/splitbutton.prd.md). The menu is the real
 * ContextMenu, so each test sees the menu a person would.
 */

import { describe, test, expect, beforeEach, afterEach, vi } from "vitest";
import { destroyProbe } from "../../tests/destroy-probe";
import "../contextmenu/contextmenu";
import { createSplitButton } from "./splitbutton";
import type { SplitButtonHandle, SplitButtonOptions } from "./splitbutton";

// ============================================================================
// HELPERS
// ============================================================================

const SAVE = [
    { id: "save", label: "Save", icon: "save" },
    { id: "save-as", label: "Save as" },
    { id: "copy", label: "Save a copy" },
];

let container: HTMLDivElement;

beforeEach(() =>
{
    container = document.createElement("div");
    container.id = "sb-host";
    document.body.appendChild(container);
});

afterEach(() =>
{
    document.querySelectorAll(".contextmenu").forEach((m) => m.remove());
    container.remove();
});

function mount(options: Partial<SplitButtonOptions> = {}): SplitButtonHandle
{
    return createSplitButton("sb-host", { actions: SAVE, ...options });
}

function main(): HTMLButtonElement
{
    return container.querySelector<HTMLButtonElement>(".splitbutton-main")!;
}

function toggle(): HTMLButtonElement
{
    return container.querySelector<HTMLButtonElement>(".splitbutton-toggle")!;
}

function menuLabels(): string[]
{
    return [...document.querySelectorAll(".contextmenu .contextmenu-item")].map((el) =>
        el.querySelector(".contextmenu-label")!.textContent ?? "");
}

function menuItem(label: string): HTMLElement
{
    return [...document.querySelectorAll<HTMLElement>(".contextmenu .contextmenu-item")]
        .find((el) => el.querySelector(".contextmenu-label")!.textContent === label)!;
}

function key(el: HTMLElement, name: string, init: KeyboardEventInit = {}): KeyboardEvent
{
    const e = new KeyboardEvent("keydown", { key: name, bubbles: true, cancelable: true, ...init });
    el.dispatchEvent(e);
    return e;
}

// ============================================================================
// FACTORY
// ============================================================================

describe("createSplitButton", () =>
{
    test("throws when the container is missing", () =>
    {
        expect(() => createSplitButton("nowhere", { actions: SAVE })).toThrow('container "nowhere" was not found');
    });

    test("throws when ContextMenu is not loaded", () =>
    {
        const create = window.createContextMenu;
        window.createContextMenu = undefined;

        expect(() => mount()).toThrow("the menu needs ContextMenu");

        window.createContextMenu = create;
    });

    test("throws when the menu would be empty", () =>
    {
        expect(() => mount({ actions: [SAVE[0]] })).toThrow("the menu would be empty");
        expect(() => mount({ actions: [] })).toThrow("options.actions is required");
    });

    test("a single action with an option is allowed", () =>
    {
        mount({ actions: [SAVE[0]], options: [{ id: "comments", label: "With comments" }] });

        expect(main().textContent).toBe("Save");
    });

    test("throws on an id used twice", () =>
    {
        expect(() => mount({ actions: [SAVE[0], SAVE[0]] })).toThrow('the id "save" is used twice');
    });

    test("throws on a primary that names no action", () =>
    {
        expect(() => mount({ primary: "print" })).toThrow('primary is "print", which names no action');
    });

    test("throws on an unknown variant", () =>
    {
        expect(() => mount({ variant: "purple" as never })).toThrow('variant is "purple"');
    });

    test("publishes the factory on window", () =>
    {
        expect(window.createSplitButton).toBe(createSplitButton);
    });
});

// ============================================================================
// LOOK AND NAMES (S8, S9)
// ============================================================================

describe("markup", () =>
{
    test("a btn-group of the main part and the arrow part, in the variant color", () =>
    {
        mount({ variant: "outline-secondary", size: "sm" });

        const root = container.querySelector(".splitbutton")!;
        expect(root.classList.contains("btn-group")).toBe(true);
        expect(root.classList.contains("btn-group-sm")).toBe(true);
        expect(main().classList.contains("btn-outline-secondary")).toBe(true);
        expect(toggle().classList.contains("dropdown-toggle-split")).toBe(true);
        expect(main().querySelector(".bi-save")).not.toBeNull();
    });

    test("an outcrop icon class is used as given", () =>
    {
        mount({ actions: [{ id: "paste", label: "Paste", icon: "outcrop-paste-16-color" }, ...SAVE] });

        expect(main().querySelector("i")?.className).toBe("outcrop-paste-16-color splitbutton-icon");
    });

    test("the arrow part is named and says it has a menu", () =>
    {
        mount({ menuLabel: "Other ways to save" });

        expect(toggle().getAttribute("aria-label")).toBe("Other ways to save");
        expect(toggle().getAttribute("aria-haspopup")).toBe("menu");
        expect(toggle().getAttribute("aria-expanded")).toBe("false");
    });

    test("primary picks the main part action", () =>
    {
        mount({ primary: "copy" });

        expect(main().textContent).toBe("Save a copy");
    });
});

// ============================================================================
// ACTIONS (S3, S6)
// ============================================================================

describe("actions", () =>
{
    test("the main part runs the primary action", () =>
    {
        const onAction = vi.fn();
        mount({ onAction });

        main().click();

        expect(onAction).toHaveBeenCalledWith("save", {});
    });

    test("the menu lists the other actions, and a pick runs one and closes the menu", () =>
    {
        const onAction = vi.fn();
        const h = mount({ onAction });

        toggle().click();
        expect(h.isMenuOpen()).toBe(true);
        expect(toggle().getAttribute("aria-expanded")).toBe("true");
        expect(menuLabels()).toEqual(["Save as", "Save a copy"]);

        menuItem("Save as").click();

        expect(onAction).toHaveBeenCalledWith("save-as", {});
        expect(h.isMenuOpen()).toBe(false);
        expect(toggle().getAttribute("aria-expanded")).toBe("false");
        expect(main().textContent).toBe("Save");
    });

    test("the focus goes back to the arrow part when the menu closes", () =>
    {
        mount();

        toggle().click();
        menuItem("Save as").click();

        expect(document.activeElement).toBe(toggle());
    });

    test("a press on the arrow part while the menu is open closes it, and the click does not open it", async () =>
    {
        const h = mount();

        toggle().click();
        // ContextMenu listens for a press outside it from the next tick.
        await new Promise((resolve) => setTimeout(resolve, 0));
        toggle().dispatchEvent(new MouseEvent("pointerdown", { bubbles: true }));
        expect(h.isMenuOpen()).toBe(false);

        toggle().click();
        expect(h.isMenuOpen()).toBe(false);

        toggle().click();
        expect(h.isMenuOpen()).toBe(true);
    });

    test("the action event carries the id and the options", () =>
    {
        const h = mount({ options: [{ id: "comments", label: "With comments", checked: true }] });
        const seen: unknown[] = [];
        const off = h.on("action", (p) => seen.push(p));

        main().click();
        off();
        main().click();

        expect(seen).toEqual([{ id: "save", options: { comments: true } }]);
    });

    test("an action callback that throws does not stop the menu closing", () =>
    {
        const h = mount({ onAction: () => { throw new Error("host broke"); } });

        toggle().click();
        menuItem("Save as").click();

        expect(h.isMenuOpen()).toBe(false);
    });
});

// ============================================================================
// REMEMBER THE LAST CHOICE (S4)
// ============================================================================

describe("rememberLast", () =>
{
    test("a pick runs and becomes the main part action", () =>
    {
        const onAction = vi.fn();
        const onPrimaryChange = vi.fn();
        const h = mount({ rememberLast: true, onAction, onPrimaryChange });

        toggle().click();
        expect(menuLabels()).toEqual(["Save", "Save as", "Save a copy"]);
        expect(menuItem("Save").getAttribute("aria-checked")).toBe("true");

        menuItem("Save a copy").click();

        expect(onAction).toHaveBeenCalledWith("copy", {});
        expect(onPrimaryChange).toHaveBeenCalledWith("copy");
        expect(h.getPrimary()).toBe("copy");
        expect(main().textContent).toBe("Save a copy");
    });

    test("picking the current action does not fire onPrimaryChange", () =>
    {
        const onPrimaryChange = vi.fn();
        mount({ rememberLast: true, onPrimaryChange });

        toggle().click();
        menuItem("Save").click();

        expect(onPrimaryChange).not.toHaveBeenCalled();
    });

    test("without rememberLast a pick leaves the main part alone", () =>
    {
        const h = mount();

        toggle().click();
        menuItem("Save a copy").click();

        expect(h.getPrimary()).toBe("save");
    });
});

// ============================================================================
// OPTIONS (S5)
// ============================================================================

describe("options", () =>
{
    const OPTIONS = [{ id: "comments", label: "With comments" }, { id: "hidden", label: "Hidden rows", checked: true }];

    test("options follow the actions after a separator, with their check marks", () =>
    {
        mount({ options: OPTIONS });

        toggle().click();

        expect(menuLabels()).toEqual(["Save as", "Save a copy", "With comments", "Hidden rows"]);
        expect(document.querySelector(".contextmenu-separator")).not.toBeNull();
        expect(menuItem("Hidden rows").getAttribute("aria-checked")).toBe("true");
        expect(menuItem("With comments").getAttribute("aria-checked")).toBe("false");
    });

    test("a pick flips the option, and the next action receives it", () =>
    {
        const onAction = vi.fn();
        const onOptionChange = vi.fn();
        const h = mount({ options: OPTIONS, onAction, onOptionChange });

        toggle().click();
        menuItem("With comments").click();

        expect(onOptionChange).toHaveBeenCalledWith("comments", true);
        expect(h.isMenuOpen()).toBe(false);
        expect(onAction).not.toHaveBeenCalled();

        main().click();
        expect(onAction).toHaveBeenCalledWith("save", { comments: true, hidden: true });
    });

    test("setOption changes an option and throws on an unknown id", () =>
    {
        const h = mount({ options: OPTIONS });

        h.setOption("hidden", false);

        expect(h.getOptions()).toEqual({ comments: false, hidden: false });
        expect(() => h.setOption("nope", true)).toThrow('no option has the id "nope"');
    });
});

// ============================================================================
// DISABLED (S7)
// ============================================================================

describe("disabled", () =>
{
    test("disabled turns off both parts", () =>
    {
        const h = mount({ disabled: true });

        expect(main().disabled).toBe(true);
        expect(toggle().disabled).toBe(true);

        h.enable();
        expect(main().disabled).toBe(false);
        expect(toggle().disabled).toBe(false);
    });

    test("each part can be disabled on its own", () =>
    {
        const h = mount({ primaryDisabled: true });

        expect(main().disabled).toBe(true);
        expect(toggle().disabled).toBe(false);

        h.setPrimaryDisabled(false);
        h.setMenuDisabled(true);
        expect(main().disabled).toBe(false);
        expect(toggle().disabled).toBe(true);
    });

    test("a disabled primary action disables the main part", () =>
    {
        const h = mount();

        h.setActionDisabled("save", true);

        expect(main().disabled).toBe(true);
    });

    test("a disabled action is greyed in the menu and does not run", () =>
    {
        const onAction = vi.fn();
        const h = mount({ onAction });

        h.setActionDisabled("copy", true);
        toggle().click();
        menuItem("Save a copy").click();

        expect(menuItem("Save a copy").getAttribute("aria-disabled")).toBe("true");
        expect(onAction).not.toHaveBeenCalled();
        expect(() => h.setActionDisabled("print", true)).toThrow('no action has the id "print"');
    });

    test("disabling the menu closes an open menu", () =>
    {
        const h = mount();

        h.openMenu();
        h.setMenuDisabled(true);

        expect(h.isMenuOpen()).toBe(false);
    });
});

// ============================================================================
// KEYS (S8)
// ============================================================================

describe("keys", () =>
{
    test("ArrowDown on the arrow part opens the menu", () =>
    {
        const h = mount();

        expect(key(toggle(), "ArrowDown").defaultPrevented).toBe(true);
        expect(h.isMenuOpen()).toBe(true);
    });

    test("the key that opens the menu leaves the focus on its first item", () =>
    {
        mount();

        key(main(), "ArrowDown", { altKey: true });

        expect(document.activeElement).toBe(menuItem("Save as"));
    });

    test("Alt and ArrowDown on the main part open the menu", () =>
    {
        const h = mount();

        key(main(), "ArrowDown");
        expect(h.isMenuOpen()).toBe(false);

        key(main(), "ArrowDown", { altKey: true });
        expect(h.isMenuOpen()).toBe(true);
    });

    test("a keydown with no key is ignored", () =>
    {
        const h = mount();
        const e = new KeyboardEvent("keydown", { bubbles: true });
        Object.defineProperty(e, "key", { value: undefined });

        toggle().dispatchEvent(e);
        key(toggle(), "ArrowDown");

        expect(h.isMenuOpen()).toBe(true);
    });
});

// ============================================================================
// SURFACE CONTRACT (S10)
// ============================================================================

describe("surface", () =>
{
    test("getState and setState carry the main part action and the options", () =>
    {
        const h = mount({ options: [{ id: "comments", label: "With comments" }] });

        h.setState({ primary: "copy", options: { comments: true } });

        expect(h.getState()).toEqual({ primary: "copy", options: { comments: true } });
        expect(main().textContent).toBe("Save a copy");
    });

    test("setPrimary throws on an unknown id", () =>
    {
        const h = mount();

        expect(() => h.setPrimary("print")).toThrow('no action has the id "print"');
    });

    test("setData and an unknown channel throw", () =>
    {
        const h = mount();

        expect(() => h.setData("items", [])).toThrow("SplitButton has no data slots");
        expect(() => h.on("click", () => undefined)).toThrow('the only channel is "action"');
    });

    test("destroy removes the button and the open menu, and a second destroy does nothing", () =>
    {
        const h = mount();
        h.openMenu();
        const probe = destroyProbe();

        h.destroy();
        const first = probe.total();
        h.destroy();

        expect(first).toBeGreaterThan(0);
        expect(probe.total()).toBe(first);
        expect(container.children.length).toBe(0);
        expect(document.querySelector(".contextmenu")).toBeNull();
        probe.restore();
    });
});
