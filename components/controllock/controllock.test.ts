/*
 * SPDX-FileCopyrightText: 2026 Priya Vijai Kalyan <priyavijai.kalyan2007@proton.me>
 * SPDX-FileCopyrightText: 2026 Outcrop Inc
 * SPDX-License-Identifier: MIT
 * Created: 2026-12-17
 */

/**
 * Tests: ControlLock (specs/controllock.prd.md). The chips are the real
 * PersonChip.
 */

import { describe, test, expect, beforeEach, afterEach, vi } from "vitest";
import { destroyProbe } from "../../tests/destroy-probe";
import "../personchip/personchip";
import { createControlLock } from "./controllock";
import type { ControlLockHandle, ControlLockOptions, ControlLockPerson } from "./controllock";

// ============================================================================
// HELPERS
// ============================================================================

const ME: ControlLockPerson = { id: "u1", name: "Ana Diaz" };
const SAM: ControlLockPerson = { id: "u2", name: "Sam Lee", status: "online" };
const KIM: ControlLockPerson = { id: "u3", name: "Kim Park" };

let container: HTMLDivElement;

beforeEach(() =>
{
    container = document.createElement("div");
    container.id = "cl-host";
    document.body.appendChild(container);
});

afterEach(() =>
{
    vi.restoreAllMocks();
    container.remove();
});

function mount(options: Partial<ControlLockOptions> = {}): ControlLockHandle
{
    return createControlLock("cl-host", { label: "Incident commander", me: ME, ...options });
}

function buttons(): string[]
{
    return [...container.querySelectorAll<HTMLElement>(".controllock-actions button")].map((b) => b.textContent ?? "");
}

function button(name: string): HTMLButtonElement
{
    const found = [...container.querySelectorAll<HTMLButtonElement>(".controllock-actions button")]
        .find((b) => b.textContent === name);

    if (!found) { throw new Error(`no button ${name}`); }

    return found;
}

function live(): string
{
    return container.querySelector(".controllock > .visually-hidden")!.textContent ?? "";
}

function chipNames(): string[]
{
    return [...container.querySelectorAll(".controllock-holder .personchip-name")].map((n) => n.textContent ?? "");
}

// ============================================================================
// CHECKS
// ============================================================================

describe("option checks", () =>
{
    test("a missing container throws", () =>
    {
        expect(() => createControlLock("nowhere", { label: "X", me: ME })).toThrow('container "nowhere" was not found');
    });

    test.each([
        ["no label", { label: " " }, "options.label is required"],
        ["no me", { me: undefined }, "me needs an id and a name"],
        ["a holder without a name", { holder: { id: "u9", name: "" } }, "holder needs an id and a name"],
        ["a request without a person", { request: { by: { id: "", name: "X" } } }, "request.by needs an id and a name"],
        ["a reason that is not text", { reason: 3 as unknown as string }, "reason is 3"],
    ])("%s throws", (_name, options, message) =>
    {
        expect(() => mount(options as Partial<ControlLockOptions>)).toThrow(message);
    });

    test("without PersonChip the factory throws", () =>
    {
        const saved = window.createPersonChip;
        window.createPersonChip = undefined;

        try
        {
            expect(() => mount()).toThrow("the holder needs PersonChip");
        }
        finally
        {
            window.createPersonChip = saved;
        }
    });
});

// ============================================================================
// STATES
// ============================================================================

describe("states", () =>
{
    test("free shows an open lock, the word Free, and Take", () =>
    {
        const h = mount();

        expect(h.getStatus()).toBe("free");
        expect(h.getElement().dataset.status).toBe("free");
        expect(container.querySelector(".controllock-icon")!.classList.contains("bi-unlock")).toBe(true);
        expect(container.querySelector(".controllock-free")!.textContent).toBe("Free");
        expect(buttons()).toEqual(["Take"]);
    });

    test("mine shows my chip, the word You, and Release", () =>
    {
        const h = mount({ holder: ME });

        expect(h.getStatus()).toBe("mine");
        expect(chipNames()).toEqual(["Ana Diaz"]);
        expect(container.querySelector(".controllock-you")!.textContent).toBe("You");
        expect(container.querySelector(".controllock-icon")!.classList.contains("bi-lock-fill")).toBe(true);
        expect(buttons()).toEqual(["Release"]);
    });

    test("other shows the holder and Request, and Take over only when allowed", () =>
    {
        const h = mount({ holder: SAM, reason: "Editing in the London office" });

        expect(h.getStatus()).toBe("other");
        expect(chipNames()).toEqual(["Sam Lee"]);
        expect(container.querySelector(".controllock-you")).toBeNull();
        expect(container.querySelector(".controllock-reason")!.textContent).toBe("Editing in the London office");
        expect(buttons()).toEqual(["Request"]);

        h.destroy();
        mount({ holder: SAM, allowTakeOver: true });

        expect(buttons()).toEqual(["Request", "Take over"]);
    });

    test("my own request is requested, waits on the holder, and can be cancelled", () =>
    {
        const h = mount({ holder: SAM, request: { by: ME } });

        expect(h.getStatus()).toBe("requested");
        expect(container.querySelector(".controllock-note")!.textContent).toBe("You asked Sam Lee for control");
        expect(container.querySelector(".controllock-icon")!.classList.contains("bi-hourglass-split")).toBe(true);
        expect(buttons()).toEqual(["Cancel request"]);
    });

    test("a request for me to answer offers Hand over and Keep", () =>
    {
        const h = mount({ holder: ME, request: { by: KIM } });

        expect(h.getStatus()).toBe("mine");
        expect(container.querySelector(".controllock-note")!.textContent).toBe("Kim Park asks for control");
        expect(buttons()).toEqual(["Hand over", "Keep", "Release"]);
    });

    test("the labels translate the words", () =>
    {
        mount({ labels: { free: "Libre", take: "Prendre" } });

        expect(container.querySelector(".controllock-free")!.textContent).toBe("Libre");
        expect(buttons()).toEqual(["Prendre"]);
    });
});

// ============================================================================
// ACTIONS
// ============================================================================

describe("actions", () =>
{
    test("a press asks the host and sends the event, and does not change the holder itself", () =>
    {
        const onAction = vi.fn();
        const h = mount({ onAction });
        const heard = vi.fn();
        h.on("action", heard);

        button("Take").click();

        expect(onAction).toHaveBeenCalledWith("take");
        expect(heard).toHaveBeenCalledWith({ action: "take" });
        expect(h.getStatus()).toBe("free");
    });

    test.each([
        [{ holder: ME }, "Release", "release"],
        [{ holder: SAM }, "Request", "request"],
        [{ holder: SAM, request: { by: ME } }, "Cancel request", "cancel"],
        [{ holder: ME, request: { by: KIM } }, "Hand over", "handOver"],
        [{ holder: ME, request: { by: KIM } }, "Keep", "keep"],
        [{ holder: SAM, allowTakeOver: true }, "Take over", "takeOver"],
    ])("%o: %s asks for %s", (options, name, action) =>
    {
        const onAction = vi.fn();
        mount({ ...options, onAction } as Partial<ControlLockOptions>);

        button(name).click();

        expect(onAction).toHaveBeenCalledWith(action);
    });

    test("a pending promise keeps the buttons busy, and a second press does nothing", async () =>
    {
        let finish!: () => void;
        const onAction = vi.fn(() => new Promise<void>((resolve) => { finish = resolve; }));
        const h = mount({ onAction });

        button("Take").click();

        expect(button("Take").getAttribute("aria-disabled")).toBe("true");
        expect(h.getElement().getAttribute("aria-busy")).toBe("true");
        button("Take").click();
        expect(onAction).toHaveBeenCalledTimes(1);

        h.update({ holder: ME });
        expect(button("Release").getAttribute("aria-disabled")).toBe("true");

        finish();
        await Promise.resolve();
        await Promise.resolve();

        expect(button("Release").hasAttribute("aria-disabled")).toBe(false);
        expect(h.getElement().getAttribute("aria-busy")).toBe("false");
    });

    test("a rejected promise leaves the control as it was, and logs a warning", async () =>
    {
        const warn = vi.spyOn(console, "warn").mockImplementation(() => undefined);
        const h = mount({ onAction: () => Promise.reject(new Error("taken")) });

        button("Take").click();
        await Promise.resolve();
        await Promise.resolve();

        expect(h.getStatus()).toBe("free");
        expect(button("Take").hasAttribute("aria-disabled")).toBe(false);
        expect(warn.mock.calls.flat().join(" ")).toContain('onAction("take") was rejected');
    });
});

// ============================================================================
// UPDATES
// ============================================================================

describe("updates", () =>
{
    test("a new holder is announced, and the holder at creation is not", () =>
    {
        const h = mount({ holder: SAM });

        expect(live()).toBe("");

        h.update({ holder: ME });
        expect(live()).toBe("Incident commander: you hold it now");
        expect(h.getHolder()).toEqual(ME);

        h.update({ holder: KIM });
        expect(live()).toBe("Incident commander: Kim Park holds it now");

        h.update({ holder: null });
        expect(live()).toBe("Incident commander: nobody holds it now");
        expect(h.getStatus()).toBe("free");
    });

    test("a new request for me is announced", () =>
    {
        const h = mount({ holder: ME });

        h.update({ request: { by: KIM } });

        expect(live()).toBe("Kim Park asks for Incident commander");
        expect(buttons()).toEqual(["Hand over", "Keep", "Release"]);
    });

    test("an update of the reason changes it without an announcement", () =>
    {
        const h = mount({ holder: SAM });

        h.update({ reason: "Presenting" });

        expect(container.querySelector(".controllock-reason")!.textContent).toBe("Presenting");
        expect(live()).toBe("");
    });

    test("an update checks what it is given", () =>
    {
        const h = mount();

        expect(() => h.update({ holder: { id: "", name: "X" } })).toThrow("update: holder needs an id and a name");
    });

    test("the focus stays on the same action, or moves to the first button that is left", () =>
    {
        const h = mount({ holder: ME, request: { by: KIM } });

        button("Release").focus();
        h.update({ reason: "Still here" });
        expect(document.activeElement).toBe(button("Release"));

        button("Hand over").focus();
        h.update({ holder: KIM, request: null });
        expect(document.activeElement).toBe(button("Request"));
    });

    test("old chips are destroyed when the holder changes", () =>
    {
        const h = mount({ holder: SAM });

        h.update({ holder: KIM });

        expect(chipNames()).toEqual(["Kim Park"]);
        expect(container.querySelectorAll(".personchip").length).toBe(1);
    });
});

// ============================================================================
// SURFACE
// ============================================================================

describe("surface", () =>
{
    test("the state is empty, setData throws, an unknown channel throws, and on returns an unsubscribe", () =>
    {
        const h = mount();
        const heard = vi.fn();
        const off = h.on("action", heard);

        off();
        button("Take").click();

        expect(heard).not.toHaveBeenCalled();
        expect(h.getState()).toEqual({});
        expect(() => h.setData("holder", null)).toThrow("ControlLock has no data slots");
        expect(() => h.on("click", () => undefined)).toThrow('the only channel is "action"');
    });

    test("the group is named by the label", () =>
    {
        const h = mount();

        expect(h.getElement().getAttribute("role")).toBe("group");
        expect(h.getElement().getAttribute("aria-label")).toBe("Incident commander");
    });

    test("destroy removes the control and its chips, and a second destroy does nothing", () =>
    {
        const h = mount({ holder: SAM });
        const probe = destroyProbe();

        h.destroy();
        const first = probe.total();
        h.destroy();

        expect(first).toBeGreaterThan(0);
        expect(probe.total()).toBe(first);
        expect(container.children.length).toBe(0);
        probe.restore();
    });
});
