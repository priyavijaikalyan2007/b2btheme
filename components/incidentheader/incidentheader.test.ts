/*
 * SPDX-FileCopyrightText: 2026 Priya Vijai Kalyan <priyavijai.kalyan2007@proton.me>
 * SPDX-FileCopyrightText: 2026 Outcrop Inc
 * SPDX-License-Identifier: MIT
 * Created: 2026-12-17
 */

/**
 * Tests: IncidentHeader (specs/incidentheader.prd.md). The clocks, pills and
 * menus are the real SlaTimer, Pill and ContextMenu; the clock is Vitest's.
 */

import { describe, test, expect, beforeEach, afterEach, vi } from "vitest";
import { destroyProbe } from "../../tests/destroy-probe";
import "../slatimer/slatimer";
import "../pill/pill";
import "../contextmenu/contextmenu";
import { createIncidentHeader } from "./incidentheader";
import type { IncidentHeaderHandle, IncidentHeaderOptions } from "./incidentheader";

// ============================================================================
// HELPERS
// ============================================================================

const MIN = 60_000;
const NOW = Date.UTC(2026, 2, 10, 14, 0, 0);

function ago(ms: number): Date
{
    return new Date(NOW - ms);
}

let container: HTMLDivElement;

beforeEach(() =>
{
    vi.useFakeTimers({ now: NOW });
    container = document.createElement("div");
    container.id = "ih-host";
    document.body.appendChild(container);
});

afterEach(() =>
{
    vi.useRealTimers();
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
    container.remove();
    document.querySelectorAll(".contextmenu, [class*='contextmenu'], .incidentheader-marker")
        .forEach((n) => n.remove());
});

function mount(options: Partial<IncidentHeaderOptions> = {}): IncidentHeaderHandle
{
    return createIncidentHeader("ih-host", {
        reference: "INC-1042", title: "Checkout errors", state: "investigating", severity: "sev1", priority: "p2",
        startedAt: ago(137 * MIN), lastUpdateAt: ago(24 * MIN), services: ["Checkout", "Payments"],
        locale: "en-US", ...options,
    });
}

function field(name: string): HTMLElement
{
    return container.querySelector<HTMLElement>(`.incidentheader-field[data-field="${name}"]`)!;
}

function actionNames(): string[]
{
    return [...container.querySelectorAll(".incidentheader-actions button")].map((b) => b.textContent ?? "");
}

function timer(id: string): HTMLElement | null
{
    return container.querySelector<HTMLElement>(`.slatimer-item[data-id="${id}"]`);
}

function menuItems(): HTMLElement[]
{
    return [...document.querySelectorAll<HTMLElement>("[role='menuitem'], [role='menuitemradio']")];
}

function live(): string
{
    return container.querySelector(".incidentheader > [aria-live='polite']")!.textContent ?? "";
}

// ============================================================================
// CHECKS
// ============================================================================

describe("option checks", () =>
{
    test("a missing container throws", () =>
    {
        expect(() => createIncidentHeader("nowhere", { title: "X", state: "triggered", startedAt: ago(0) }))
            .toThrow('container "nowhere" was not found');
    });

    test.each([
        ["no title", { title: " " }, "title is required"],
        ["a bad startedAt", { startedAt: new Date("x") }, "startedAt is Invalid Date"],
        ["a string lastUpdateAt", { lastUpdateAt: "2026-03-10" }, "lastUpdateAt is 2026-03-10"],
        ["a zero updateEvery", { updateEvery: 0 }, "updateEvery is 0"],
        ["an unknown state", { state: "open" }, 'state is "open", which is not one of its choices'],
        ["an unknown severity", { severity: "critical" }, 'severity is "critical"'],
        ["an empty choice list", { stateChoices: [] }, "stateChoices must be a list of at least one"],
        ["a repeated choice", { stateChoices: [{ value: "a", label: "A" }, { value: "a", label: "B" }], state: "a" },
            'stateChoices has "a" twice'],
        ["an unknown tone", { severityChoices: [{ value: "x", label: "X", tone: "pink" }], severity: "x" },
            'tone is "pink"'],
        ["an unknown action", { actions: ["page"] }, 'the action "page" is not known'],
        ["a bad heading level", { headingLevel: 7 }, "headingLevel is 7"],
    ])("%s throws", (_name, options, message) =>
    {
        expect(() => mount(options as Partial<IncidentHeaderOptions>)).toThrow(message);
    });

    test("without its parts the factory names them", () =>
    {
        const saved = window.createPill;
        window.createPill = undefined;

        try
        {
            expect(() => mount()).toThrow("the header needs createPill");
        }
        finally
        {
            window.createPill = saved;
        }
    });

    test("the order of the dates is not checked, since the host decides them", () =>
    {
        mount({ resolvedAt: ago(200 * MIN) });

        // Resolved before it began: the clock stops at nothing rather than refusing the host's dates.
        expect(timer("elapsed")!.dataset.state).toBe("stopped");
        expect(timer("elapsed")!.querySelector(".slatimer-time")!.textContent).toBe("0s");
    });
});

// ============================================================================
// CONTENT
// ============================================================================

describe("content", () =>
{
    test("the reference, the title as a heading, and the header named by the title", () =>
    {
        const h = mount({ headingLevel: 2 });

        expect(container.querySelector(".incidentheader-reference")!.textContent).toBe("INC-1042");
        expect(container.querySelector("h2.incidentheader-title")!.textContent).toBe("Checkout errors");
        expect(h.getElement().tagName).toBe("HEADER");
        expect(h.getElement().getAttribute("aria-label")).toBe("Checkout errors");
    });

    test("each field is a toned button with its label and a full name", () =>
    {
        mount();

        expect(field("state").textContent).toBe("Investigating");
        expect(field("state").getAttribute("aria-label")).toBe("State: Investigating");
        expect(field("state").classList.contains("incidentheader-tone-warning")).toBe(true);
        expect(field("severity").getAttribute("aria-label")).toBe("Severity: SEV1");
        expect(field("severity").classList.contains("incidentheader-tone-danger")).toBe(true);
        expect(field("priority").textContent).toBe("P2");
        expect(field("state").getAttribute("aria-haspopup")).toBe("menu");
    });

    test("a field without a value is left out, and the host can pass its own choices", () =>
    {
        mount({ severity: undefined, priority: undefined, state: "open",
            stateChoices: [{ value: "open", label: "Open", tone: "danger" }, { value: "closed", label: "Closed" }] });

        expect(field("severity")).toBeNull();
        expect(field("priority")).toBeNull();
        expect(field("state").textContent).toBe("Open");
    });

    test("not editable shows plain labels, read with the field name", () =>
    {
        mount({ editable: false });

        expect(field("state").tagName).toBe("SPAN");
        expect(field("state").textContent).toBe("State: Investigating");
        expect(field("state").querySelector(".visually-hidden")!.textContent).toBe("State: ");
    });

    test("the services are pills in a named list", () =>
    {
        mount();

        const list = container.querySelector(".incidentheader-services")!;
        expect(list.getAttribute("aria-label")).toBe("Affected services");
        expect([...list.querySelectorAll("li")].map((li) => li.textContent?.trim())).toEqual(["Checkout", "Payments"]);
        expect(list.querySelectorAll(".pill").length).toBe(2);
    });

    test("the actions follow the host, the first one primary", () =>
    {
        mount({ actions: ["postUpdate", "resolve"] });

        expect(actionNames()).toEqual(["Post update", "Resolve"]);
        expect(container.querySelector(".incidentheader-actions button")!.classList.contains("btn-primary")).toBe(true);
    });

    test("by default every action shows", () =>
    {
        mount();

        expect(actionNames()).toEqual(["Acknowledge", "Escalate", "Add responders", "Post update", "Resolve"]);
    });
});

// ============================================================================
// CLOCKS
// ============================================================================

describe("clocks", () =>
{
    test("the time since the start and the time since the last update", () =>
    {
        mount();

        expect(timer("elapsed")!.querySelector(".slatimer-label")!.textContent).toBe("Elapsed");
        expect(timer("elapsed")!.querySelector(".slatimer-time")!.textContent).toBe("2h 17m");
        expect(timer("update")!.querySelector(".slatimer-label")!.textContent).toBe("Since update");
        expect(timer("update")!.querySelector(".slatimer-time")!.textContent).toBe("24m");
        expect(timer("update")!.dataset.state).toBe("within");
    });

    test("the update clock says Update due, then Update overdue", () =>
    {
        mount();

        vi.advanceTimersByTime(1 * MIN);
        expect(timer("update")!.dataset.state).toBe("warning");
        expect(timer("update")!.querySelector(".slatimer-state")!.textContent).toBe("Update due");

        vi.advanceTimersByTime(5 * MIN);
        expect(timer("update")!.querySelector(".slatimer-state")!.textContent).toBe("Update overdue");
    });

    test("updateEvery sets when an update is due", () =>
    {
        mount({ updateEvery: 60 });

        expect(timer("update")!.dataset.state).toBe("within");
    });

    test("without a last update the update clock is left out", () =>
    {
        mount({ lastUpdateAt: undefined });

        expect(timer("update")).toBeNull();
        expect(timer("elapsed")).not.toBeNull();
    });

    test("resolvedAt stops the clock, says Resolved, and leaves out the update clock", () =>
    {
        mount({ state: "resolved", resolvedAt: ago(10 * MIN) });

        expect(timer("elapsed")!.querySelector(".slatimer-time")!.textContent).toBe("2h 7m");
        expect(timer("elapsed")!.querySelector(".slatimer-state")!.textContent).toBe("Resolved");
        expect(timer("update")).toBeNull();
    });
});

// ============================================================================
// CHANGES AND ACTIONS
// ============================================================================

describe("changes and actions", () =>
{
    test("a field opens a menu of its choices with the current one marked", () =>
    {
        mount();

        field("severity").click();

        expect(field("severity").getAttribute("aria-expanded")).toBe("true");
        const items = menuItems();
        expect(items.map((i) => i.textContent?.trim())).toEqual(["SEV1", "SEV2", "SEV3", "SEV4"]);
    });

    test("a choice asks the host and sends the event, and does not change the header itself", () =>
    {
        const onChange = vi.fn();
        const h = mount({ onChange });
        const heard = vi.fn();
        h.on("change", heard);

        field("state").click();
        menuItems().find((i) => i.textContent?.trim() === "Identified")!.click();

        expect(onChange).toHaveBeenCalledWith({ field: "state", value: "identified" });
        expect(heard).toHaveBeenCalledWith({ field: "state", value: "identified" });
        expect(field("state").textContent).toBe("Investigating");
    });

    test("choosing the current value asks nothing", () =>
    {
        const onChange = vi.fn();
        mount({ onChange });

        field("state").click();
        menuItems().find((i) => i.textContent?.trim() === "Investigating")!.click();

        expect(onChange).not.toHaveBeenCalled();
    });

    test("the host update changes the state and announces it, and nothing is announced at creation", () =>
    {
        const h = mount();

        expect(live()).toBe("");
        h.update({ state: "identified" });

        expect(field("state").textContent).toBe("Identified");
        expect(field("state").classList.contains("incidentheader-tone-info")).toBe(true);
        expect(live()).toBe("State: Identified");
    });

    test("an update keeps the focus on the same field", () =>
    {
        const h = mount();

        field("severity").focus();
        h.update({ severity: "sev2" });

        expect(document.activeElement).toBe(field("severity"));
        expect(field("severity").textContent).toBe("SEV2");
    });

    test("an update checks what it is given", () =>
    {
        const h = mount();

        expect(() => h.update({ state: "gone" })).toThrow('update: state is "gone"');
        expect(() => h.update({ stateChoices: [] })).toThrow("update: stateChoices must be a list");
    });

    test("an update of the last update restarts the update clock", () =>
    {
        const h = mount();

        h.update({ lastUpdateAt: new Date(NOW) });

        expect(timer("update")!.querySelector(".slatimer-time")!.textContent).toBe("0s");
    });

    test("an action asks the host and sends the event", () =>
    {
        const onAction = vi.fn();
        const h = mount({ onAction });
        const heard = vi.fn();
        h.on("action", heard);

        container.querySelector<HTMLElement>('[data-action="escalate"]')!.click();

        expect(onAction).toHaveBeenCalledWith("escalate");
        expect(heard).toHaveBeenCalledWith({ action: "escalate" });
    });
});

// ============================================================================
// STICKY
// ============================================================================

describe("sticky", () =>
{
    type Callback = (entries: Partial<IntersectionObserverEntry>[]) => void;
    let fire: Callback;
    let observed: Element | null;

    beforeEach(() =>
    {
        observed = null;
        vi.stubGlobal("IntersectionObserver", class
        {
            constructor(cb: Callback) { fire = cb; }
            observe(target: Element): void { observed = target; }
            disconnect(): void { observed = null; }
        });
    });

    test("the header shrinks once the marker above it has scrolled away, and grows back", () =>
    {
        const h = mount({ sticky: true });

        expect(h.getElement().classList.contains("incidentheader-sticky")).toBe(true);
        expect(observed).toBe(container.previousElementSibling);
        expect(observed!.classList.contains("incidentheader-marker")).toBe(true);
        expect(container.classList.contains("incidentheader-sticky-host")).toBe(true);

        fire([{ isIntersecting: false, boundingClientRect: { top: -20 } as DOMRectReadOnly }]);
        expect(h.isCompact()).toBe(true);
        expect(h.getElement().classList.contains("incidentheader-compact")).toBe(true);

        fire([{ isIntersecting: true, boundingClientRect: { top: 10 } as DOMRectReadOnly }]);
        expect(h.isCompact()).toBe(false);
    });

    test("a marker below the screen does not shrink the header", () =>
    {
        const h = mount({ sticky: true });

        fire([{ isIntersecting: false, boundingClientRect: { top: 2000 } as DOMRectReadOnly }]);

        expect(h.isCompact()).toBe(false);
    });

    test("stickyTop sets where the header stops and the line it is measured against", () =>
    {
        let options: IntersectionObserverInit | undefined;
        vi.stubGlobal("IntersectionObserver", class
        {
            constructor(cb: Callback, init?: IntersectionObserverInit) { fire = cb; options = init; }
            observe(): void { /* no-op */ }
            disconnect(): void { /* no-op */ }
        });
        const h = mount({ sticky: true, stickyTop: 56 });

        expect(container.style.top).toBe("56px");
        expect(options?.rootMargin).toBe("-56px 0px 0px 0px");

        fire([{ isIntersecting: false, boundingClientRect: { top: 40 } as DOMRectReadOnly }]);
        expect(h.isCompact()).toBe(true);
    });

    test("a negative stickyTop throws", () =>
    {
        expect(() => mount({ sticky: true, stickyTop: -1 })).toThrow("stickyTop is -1");
    });

    test("without sticky nothing is observed", () =>
    {
        mount();

        expect(observed).toBeNull();
    });

    test("destroy stops watching, and gives the container and the page back as they were", () =>
    {
        const h = mount({ sticky: true });

        h.destroy();

        expect(observed).toBeNull();
        expect(container.classList.contains("incidentheader-sticky-host")).toBe(false);
        expect(container.style.top).toBe("");
        expect(container.previousElementSibling?.classList.contains("incidentheader-marker") ?? false).toBe(false);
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
        container.querySelector<HTMLElement>('[data-action="resolve"]')!.click();

        expect(heard).not.toHaveBeenCalled();
        expect(h.getState()).toEqual({});
        expect(() => h.setData("state", "x")).toThrow("IncidentHeader has no data slots");
        expect(() => h.on("select", () => undefined)).toThrow('the channels are "change" and "action"');
    });

    test("destroy removes the header, its marker, clocks and pills, and a second destroy does nothing", () =>
    {
        const h = mount();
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
