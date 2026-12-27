/*
 * SPDX-FileCopyrightText: 2026 Priya Vijai Kalyan <priyavijai.kalyan2007@proton.me>
 * SPDX-FileCopyrightText: 2026 Outcrop Inc
 * SPDX-License-Identifier: MIT
 * Created: 2026-12-18
 */

/**
 * Tests: OnCallSchedule (specs/oncallschedule.prd.md). The chart is the real
 * Gantt, the chips PersonChip's and the summary OnCallNow. Now is noon UTC on
 * Wednesday 11 March 2026, so the week shown runs from Monday 9 March to
 * Monday 16 March.
 */

import { describe, test, expect, beforeEach, afterEach, vi } from "vitest";
import { destroyProbe } from "../../tests/destroy-probe";
import "../gesturerecognizer/gesturerecognizer";
import "../hovercard/hovercard";
import { clearAllToasts } from "../toast/toast";
import "../personchip/personchip";
import "../gantt/gantt";
import "../oncallnow/oncallnow";
import { createOnCallSchedule } from "./oncallschedule";
import type { OnCallLayer, OnCallScheduleHandle, OnCallScheduleOptions, OnCallShift } from "./oncallschedule";

// ============================================================================
// HELPERS
// ============================================================================

function d(day: number, hour = 0): Date
{
    return new Date(Date.UTC(2026, 2, day, hour));
}

const ANA = { id: "u1", name: "Ana Diaz" };
const SAM = { id: "u2", name: "Sam Lee", email: "sam@example.com" };
const KIM = { id: "u3", name: "Kim Park" };

/** Primary leaves a gap on the evening of the 11th; Weekend covers Saturday; one override on the 10th. */
const LAYERS: OnCallLayer[] = [
    { id: "primary", label: "Primary", shifts: [
        { id: "p1", person: ANA, start: d(9), end: d(11, 18) },
        { id: "p2", person: SAM, start: d(12), end: d(16) },
    ] },
    { id: "weekend", label: "Weekend", shifts: [{ id: "w1", person: KIM, start: d(14), end: d(15, 12) }] },
];
const OVERRIDES: OnCallShift[] = [{ id: "o1", person: KIM, start: d(10, 9), end: d(10, 17) }];

let container: HTMLDivElement;

beforeEach(() =>
{
    vi.useFakeTimers({ now: d(11, 12) });
    container = document.createElement("div");
    container.id = "oncall-host";
    document.body.appendChild(container);
});

afterEach(() =>
{
    clearAllToasts();
    vi.useRealTimers();
    vi.restoreAllMocks();
    container.remove();
    document.querySelectorAll(".hovercard").forEach((n) => n.remove());
});

function mount(options: Partial<OnCallScheduleOptions> = {}): OnCallScheduleHandle
{
    return createOnCallSchedule("oncall-host", {
        layers: LAYERS, overrides: OVERRIDES, timezone: "UTC", locale: "en-US", ...options,
    });
}

function bar(id: string): HTMLElement
{
    return container.querySelector<HTMLElement>(`[data-bar="${id}"]`)!;
}

function action(name: string): HTMLButtonElement
{
    return container.querySelector<HTMLButtonElement>(`[data-action="${name}"]`)!;
}

function live(): string
{
    return container.querySelector(".oncallschedule > [aria-live='polite']")!.textContent ?? "";
}

function key(target: HTMLElement, k: string): void
{
    target.focus();
    target.dispatchEvent(new KeyboardEvent("keydown", { key: k, bubbles: true, cancelable: true }));
}

function card(id: string): Element
{
    bar(id).dispatchEvent(new Event("pointerenter"));
    vi.advanceTimersByTime(300);

    return document.querySelector(".hovercard")!;
}

/** The final schedule as "who start-end", with the days and hours of March. */
function final(h: OnCallScheduleHandle): string[]
{
    const t = (x: Date): string => `${x.getUTCDate()}.${x.getUTCHours()}`;

    return h.getFinal().map((i) => `${i.id} ${i.person?.name ?? "-"} ${t(i.start)}-${t(i.end)}`);
}

// ============================================================================
// CHECKS
// ============================================================================

describe("option checks", () =>
{
    test("a missing container throws", () =>
    {
        expect(() => createOnCallSchedule("nowhere", { layers: [] })).toThrow('container "nowhere" was not found');
    });

    test.each([
        ["no layers", { layers: undefined }, "layers must be a list"],
        ["layers that are not a list", { layers: "x" }, "layers must be a list"],
        ["a layer with no label", { layers: [{ id: "a", label: "", shifts: [] }] },
            "layers[0] needs an id and a label"],
        ["a layer with no shift list", { layers: [{ id: "a", label: "A" }] }, "layers[0].shifts must be a list"],
        ["two layers with one id", { layers: [LAYERS[0], { ...LAYERS[1], id: "primary" }] },
            'two layers have the id "primary"'],
        ["a shift with no id",
            { layers: [{ id: "a", label: "A", shifts: [{ person: ANA, start: d(9), end: d(10) }] }] },
            "layers[0].shifts[0].id is required"],
        ["a person with no name",
            { overrides: [{ id: "x", person: { id: "u9", name: " " }, start: d(9), end: d(10) }] },
            "overrides[0].person needs an id and a name"],
        ["a date that is not valid", { overrides: [{ id: "x", person: ANA, start: d(9), end: new Date("x") }] },
            "overrides[0] needs a valid start and end Date"],
        ["a shift that ends before it starts", { overrides: [{ id: "x", person: ANA, start: d(10), end: d(9) }] },
            "overrides[0] ends at or before its start"],
        ["a shift and an override with one id", { overrides: [{ ...OVERRIDES[0], id: "p1" }] },
            'two shifts or overrides have the id "p1"'],
        ["an unknown layout", { layout: "list" }, 'layout is "list"'],
        ["an unknown view", { view: "year" }, 'view is "year"'],
        ["an unknown mode", { interactionMode: "write" }, 'interactionMode is "write"'],
        ["a date that is not a Date", { date: "2026-03-11" }, "date is 2026-03-11; pass a valid Date"],
        ["an unknown zone", { timezone: "Mars/Base" }, 'timezone "Mars/Base" is not a known IANA zone'],
        ["an unknown schedule zone", { scheduleTimezone: "Mars/Base" }, 'scheduleTimezone "Mars/Base"'],
        ["a week start out of range", { weekStart: 7 }, "weekStart is 7"],
    ])("%s throws", (_name, options, message) =>
    {
        expect(() => mount(options as Partial<OnCallScheduleOptions>)).toThrow(message);
    });

    test("the timeline needs Gantt, and the summary needs only OnCallNow", () =>
    {
        const gantt = window.createGantt;
        const now = window.createOnCallNow;

        window.createGantt = undefined;

        try
        {
            expect(() => mount()).toThrow("the timeline layout needs createGantt");
            expect(() => mount({ layout: "summary" })).not.toThrow();

            container.replaceChildren();
            window.createOnCallNow = undefined;
            expect(() => mount({ layout: "summary" })).toThrow("the summary layout needs createOnCallNow");
        }
        finally
        {
            window.createGantt = gantt;
            window.createOnCallNow = now;
        }
    });
});

// ============================================================================
// THE FINAL SCHEDULE (C3)
// ============================================================================

describe("the final schedule", () =>
{
    test("the override beats the layers, a later layer beats an earlier one, and nothing is a gap", () =>
    {
        expect(final(mount())).toEqual([
            "final-1 Ana Diaz 9.0-10.9",
            "final-2 Kim Park 10.9-10.17",
            "final-3 Ana Diaz 10.17-11.18",
            "gap-1 - 11.18-12.0",
            "final-4 Sam Lee 12.0-14.0",
            "final-5 Kim Park 14.0-15.12",
            "final-6 Sam Lee 15.12-16.0",
        ]);
    });

    test("pieces of one person next to each other join into one", () =>
    {
        const h = mount({ overrides: [{ id: "o2", person: ANA, start: d(11, 18), end: d(12) }] });

        expect(final(h).slice(0, 2)).toEqual(["final-1 Ana Diaz 9.0-12.0", "final-2 Sam Lee 12.0-14.0"]);
    });

    test("of two overrides on one moment, the last decides", () =>
    {
        const h = mount({ overrides: [
            { id: "o1", person: KIM, start: d(10, 9), end: d(10, 17) },
            { id: "o2", person: SAM, start: d(10, 12), end: d(10, 14) },
        ] });

        expect(final(h).slice(1, 5)).toEqual([
            "final-2 Kim Park 10.9-10.12", "final-3 Sam Lee 10.12-10.14", "final-4 Kim Park 10.14-10.17",
            "final-5 Ana Diaz 10.17-11.18",
        ]);
    });

    test("the final schedule covers only the span, so a shift past either edge is cut there", () =>
    {
        const shifts = [{ id: "s", person: ANA, start: d(1), end: d(30) }];
        const h = mount({ layers: [{ id: "a", label: "A", shifts }], overrides: [] });

        expect(final(h)).toEqual(["final-1 Ana Diaz 9.0-16.0"]);
    });

    test("with no shifts the whole span is one gap", () =>
    {
        expect(final(mount({ layers: [], overrides: [] }))).toEqual(["gap-1 - 9.0-16.0"]);
    });
});

// ============================================================================
// ROWS AND BARS (C4, C5, C8)
// ============================================================================

describe("rows and bars", () =>
{
    test("a row for each layer, then the overrides, then the final schedule, even with no overrides", () =>
    {
        mount({ overrides: [] });

        const labels = Array.from(container.querySelectorAll(".gantt-label-text")).map((n) => n.textContent);

        expect(labels).toEqual(["Primary", "Weekend", "Overrides", "Final schedule"]);
    });

    test("each shift shows its person chip, and a gap shows red words", () =>
    {
        mount();

        expect(bar("layer:p1").querySelector(".personchip")!.textContent).toContain("Ana Diaz");
        expect(bar("override:o1").querySelector(".personchip")!.textContent).toContain("Kim Park");
        expect(bar("final:final-4").querySelector(".personchip")!.textContent).toContain("Sam Lee");
        expect(bar("gap:gap-1").classList.contains("gantt-tone-danger")).toBe(true);
        expect(bar("gap:gap-1").textContent).toBe("No one on call");
        expect(bar("gap:gap-1").getAttribute("aria-label")).toMatch(/^No one on call, /);
    });

    test("a shift past the span is cut at its edge, and its card gives its own start and end", () =>
    {
        mount({ layers: [{ id: "a", label: "A", shifts: [{ id: "s", person: ANA, start: d(5), end: d(10) }] }] });

        expect(bar("layer:s").style.left).toBe("0%");

        const c = card("layer:s");

        expect(c.querySelector(".hovercard-title")!.textContent).toBe("Ana Diaz");
        expect(c.textContent).toContain("Thu, Mar 5, 12:00 AM");
        expect(c.textContent).toContain("A");
    });

    test("the card gives the times in the schedule zone too, when it differs, and the email", () =>
    {
        mount({ scheduleTimezone: "Europe/London", timezone: "America/New_York" });

        const c = card("layer:p2");

        expect(c.textContent).toContain("America/New_York");
        expect(c.textContent).toContain("Schedule time");
        expect(c.textContent).toContain("Thu, Mar 12, 12:00 AM to Mon, Mar 16, 12:00 AM (Europe/London)");
        expect(c.textContent).toContain("sam@example.com");
    });

    test("a gap card has a Gap badge, and no schedule time when the zones are the same", () =>
    {
        mount({ scheduleTimezone: "UTC" });

        const c = card("gap:gap-1");

        expect(c.querySelector(".hovercard-title")!.textContent).toBe("No one on call");
        expect(c.textContent).toContain("Gap");
        expect(c.textContent).not.toContain("Schedule time");
    });

    test("no shift moves and nothing links, even in edit mode", () =>
    {
        mount({ interactionMode: "edit" });

        expect(container.querySelectorAll("[data-link-from]").length).toBe(0);
        expect(container.querySelectorAll("[data-edge]").length).toBe(0);
    });

    test("setLayers with new rows keeps the chart, and setOverrides replaces the overrides", () =>
    {
        const h = mount();

        h.setLayers([LAYERS[0]]);
        expect(Array.from(container.querySelectorAll(".gantt-label-text")).map((n) => n.textContent))
            .toEqual(["Primary", "Overrides", "Final schedule"]);

        h.setOverrides([]);
        expect(bar("override:o1")).toBeNull();
        expect(() => h.setOverrides([{ ...OVERRIDES[0], id: "p1" }]))
            .toThrow('two shifts or overrides have the id "p1"');
    });
});

// ============================================================================
// THE SPAN AND THE TOOLBAR (C6, C7)
// ============================================================================

describe("the span", () =>
{
    test("a week from Monday by default, by the day, with its dates in the toolbar", () =>
    {
        const h = mount();

        expect(h.getRange()).toEqual({ view: "week", start: d(9), end: d(16) });
        expect(container.querySelector(".gantt")!.getAttribute("data-scale")).toBe("day");
        expect(container.querySelector(".oncallschedule-period")!.textContent).toBe("Mar 9, 2026 to Mar 15, 2026");
        expect(action("week").getAttribute("aria-pressed")).toBe("true");
        expect(action("day").getAttribute("aria-pressed")).toBe("false");
    });

    test("a day by the hour, a month from its first, and a week from Sunday", () =>
    {
        expect(mount({ view: "day" }).getRange()).toEqual({ view: "day", start: d(11), end: d(12) });
        expect(container.querySelector(".gantt")!.getAttribute("data-scale")).toBe("hour");
        expect(container.querySelector(".oncallschedule-period")!.textContent).toBe("Wed, Mar 11, 2026");

        container.replaceChildren();
        expect(mount({ view: "month" }).getRange())
            .toEqual({ view: "month", start: d(1), end: new Date(Date.UTC(2026, 3, 1)) });
        expect(container.querySelector(".oncallschedule-period")!.textContent).toBe("March 2026");

        container.replaceChildren();
        expect(mount({ weekStart: 0 }).getRange().start).toEqual(d(8));
    });

    test("a day in a zone starts at its local midnight", () =>
    {
        const h = mount({ view: "day", timezone: "Asia/Kolkata" });

        expect(h.getRange().start).toEqual(new Date(Date.UTC(2026, 2, 10, 18, 30)));
    });

    test("Next, Previous, Today and a view change the span and tell the host", () =>
    {
        const onRangeChange = vi.fn();
        const h = mount({ onRangeChange });
        const heard = vi.fn();

        h.on("rangeChange", heard);

        action("next").click();
        expect(onRangeChange).toHaveBeenLastCalledWith({ view: "week", start: d(16), end: d(23) });
        expect(heard).toHaveBeenCalledTimes(1);

        action("previous").click();
        action("previous").click();
        expect(onRangeChange).toHaveBeenLastCalledWith({ view: "week", start: d(2), end: d(9) });

        action("today").click();
        expect(onRangeChange).toHaveBeenLastCalledWith({ view: "week", start: d(9), end: d(16) });

        action("day").click();
        expect(onRangeChange).toHaveBeenLastCalledWith({ view: "day", start: d(11), end: d(12) });
        expect(action("day").getAttribute("aria-pressed")).toBe("true");
        expect(onRangeChange).toHaveBeenCalledTimes(5);
    });

    test("setView, setDate and setState move the span without telling the host", () =>
    {
        const onRangeChange = vi.fn();
        const h = mount({ onRangeChange });

        h.setView("month");
        h.setDate(d(20));
        expect(h.getRange().view).toBe("month");

        h.setState({ view: "day", date: d(20, 6).toISOString() });
        expect(h.getRange()).toEqual({ view: "day", start: d(20), end: d(21) });
        expect(h.getState()).toEqual({ view: "day", date: d(20, 6).toISOString() });
        expect(onRangeChange).not.toHaveBeenCalled();

        expect(() => h.setView("year" as "day")).toThrow('view is "year"');
        expect(() => h.setDate(new Date("x"))).toThrow("is not a valid Date");
        expect(() => h.setState({ date: "soon" })).toThrow("date is soon; pass an ISO date-time");
    });
});

// ============================================================================
// REQUESTS (C9 to C12)
// ============================================================================

describe("requests", () =>
{
    test("in view mode the toolbar has no Add override or Request swap", () =>
    {
        mount();

        expect(action("addOverride")).toBeNull();
        expect(action("requestSwap")).toBeNull();
    });

    test("Add override with nothing selected asks with no range, and with a bar selected asks for its range", () =>
    {
        const onOverrideRequest = vi.fn();
        const h = mount({ interactionMode: "edit", onOverrideRequest });
        const heard = vi.fn();

        h.on("overrideRequest", heard);

        action("addOverride").click();
        expect(onOverrideRequest).toHaveBeenLastCalledWith({});

        bar("gap:gap-1").click();
        action("addOverride").click();
        expect(onOverrideRequest).toHaveBeenLastCalledWith({ start: d(11, 18), end: d(12) });
        expect(heard).toHaveBeenCalledTimes(2);
    });

    test("Request swap waits for a shift with a person, then asks the host for the shift", () =>
    {
        const onSwapRequest = vi.fn();
        const h = mount({ interactionMode: "edit", onSwapRequest });
        const heard = vi.fn();

        h.on("swapRequest", heard);
        expect(action("requestSwap").disabled).toBe(true);

        bar("gap:gap-1").click();
        expect(action("requestSwap").disabled).toBe(true);

        bar("layer:p2").click();
        expect(action("requestSwap").disabled).toBe(false);
        action("requestSwap").click();

        expect(onSwapRequest).toHaveBeenCalledWith({ kind: "layer", id: "p2", layer: "primary", person: SAM,
            start: d(12), end: d(16) });
        expect(heard).toHaveBeenCalledTimes(1);
    });

    test("Enter opens a bar, with its kind", () =>
    {
        const onOpen = vi.fn();
        const h = mount({ onOpen });
        const heard = vi.fn();

        h.on("open", heard);
        key(bar("override:o1"), "Enter");
        key(bar("final:final-2"), "Enter");
        key(bar("gap:gap-1"), "Enter");

        expect(onOpen.mock.calls.map(([i]) => [i.kind, i.id])).toEqual([
            ["override", "o1"], ["final", "final-2"], ["gap", "gap-1"],
        ]);
        expect(onOpen.mock.calls[2][0].person).toBeUndefined();
        expect(heard).toHaveBeenCalledTimes(3);
    });

    test("the toolbar counts the gaps, and a new count is announced, but not after a move of the span", () =>
    {
        const h = mount();
        const gaps = container.querySelector<HTMLElement>(".oncallschedule-gaps")!;

        expect(gaps.hidden).toBe(false);
        expect(gaps.textContent).toBe(" 1 gap");
        expect(live()).toBe("");

        h.setOverrides([...OVERRIDES, { id: "o2", person: SAM, start: d(11, 18), end: d(12) }]);
        expect(gaps.hidden).toBe(true);
        expect(live()).toBe("No gaps");

        h.setOverrides([]);
        expect(gaps.textContent).toBe(" 1 gap");
        expect(live()).toBe("1 gap");

        action("next").click();
        expect(gaps.textContent).toBe(" 1 gap");
        h.setLayers([{ id: "primary", label: "Primary", shifts: [
            { id: "n1", person: ANA, start: d(16), end: d(18) }, { id: "n2", person: SAM, start: d(19), end: d(22) },
        ] }]);
        expect(gaps.textContent).toBe(" 2 gaps");
        expect(live()).toBe("1 gap");
    });
});

describe("the range drag", () =>
{
    // The lane is 700 pixels wide from x 200, so a day of the week is 100 pixels.
    beforeEach(() =>
    {
        Element.prototype.setPointerCapture = vi.fn();
        Element.prototype.releasePointerCapture = vi.fn();
        Element.prototype.hasPointerCapture = vi.fn(() => true);

        const rect = HTMLElement.prototype.getBoundingClientRect;

        vi.spyOn(HTMLElement.prototype, "getBoundingClientRect").mockImplementation(function (this: HTMLElement)
        {
            return this.classList.contains("gantt-overlay")
                ? { left: 200, right: 900, width: 700, top: 0, bottom: 200, height: 200, x: 200, y: 0 } as DOMRect
                : rect.call(this);
        });
    });

    afterEach(() =>
    {
        delete (Element.prototype as Partial<Element>).setPointerCapture;
        delete (Element.prototype as Partial<Element>).releasePointerCapture;
        delete (Element.prototype as Partial<Element>).hasPointerCapture;
    });

    test("in edit mode a drag across a row asks for an override over the range, snapped to the hour", () =>
    {
        const onOverrideRequest = vi.fn();

        mount({ interactionMode: "edit", onOverrideRequest });

        const lane = container.querySelector<HTMLElement>("[data-lane=\"@overrides\"]")!;

        const moves = [["pointerdown", 410], ["pointermove", 450], ["pointermove", 560], ["pointerup", 560]] as const;

        for (const [type, x] of moves)
        {
            lane.dispatchEvent(new PointerEvent(type, {
                bubbles: true, cancelable: true, button: 0, pointerId: 1, pointerType: "mouse", clientX: x, clientY: 50,
            }));
        }

        expect(onOverrideRequest).toHaveBeenCalledWith({ start: d(11, 2), end: d(12, 14) });
    });
});

// ============================================================================
// SUMMARY (C1)
// ============================================================================

describe("the summary layout", () =>
{
    test("it shows who is on call now and next from the final schedule, with no chart", () =>
    {
        const h = mount({ layout: "summary" });

        expect(container.querySelector(".gantt")).toBeNull();
        expect(container.querySelector(".oncallschedule-toolbar")).toBeNull();
        expect(container.querySelector<HTMLElement>("[data-slot=\"now\"]")!.dataset.person).toBe("u1");
        expect(container.querySelector<HTMLElement>("[data-slot=\"next\"]")!.dataset.person).toBe("u2");

        h.setOverrides([{ id: "o2", person: KIM, start: d(11, 10), end: d(11, 20) }]);

        expect(container.querySelector<HTMLElement>("[data-slot=\"now\"]")!.dataset.person).toBe("u3");
    });
});

// ============================================================================
// SURFACE (C14)
// ============================================================================

describe("surface", () =>
{
    test("the region is named, and the slots are the layers and the overrides", () =>
    {
        const h = mount();

        expect(h.getElement().getAttribute("role")).toBe("region");
        expect(h.getElement().getAttribute("aria-label")).toBe("On-call schedule");

        h.setData("overrides", []);
        expect(bar("override:o1")).toBeNull();
        h.setData("layers", [LAYERS[1]]);
        expect(bar("layer:p1")).toBeNull();
        expect(() => h.setData("people", [])).toThrow('the slots are "layers" and "overrides"');
        expect(() => h.on("select", () => undefined))
            .toThrow('the channels are "open", "overrideRequest", "swapRequest", "rangeChange"');
    });

    test("on returns an unsubscribe", () =>
    {
        const h = mount();
        const heard = vi.fn();
        const off = h.on("rangeChange", heard);

        off();
        action("next").click();

        expect(heard).not.toHaveBeenCalled();
    });

    test("destroy removes the schedule and its chart, and a second destroy does nothing", () =>
    {
        const h = mount();
        const probe = destroyProbe();

        h.destroy();
        const first = probe.total();
        h.destroy();
        vi.advanceTimersByTime(5 * 60_000);

        expect(first).toBeGreaterThan(0);
        expect(probe.total()).toBe(first);
        expect(container.children.length).toBe(0);
        probe.restore();
    });
});
