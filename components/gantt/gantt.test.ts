/*
 * SPDX-FileCopyrightText: 2026 Priya Vijai Kalyan <priyavijai.kalyan2007@proton.me>
 * SPDX-FileCopyrightText: 2026 Outcrop Inc
 * SPDX-License-Identifier: MIT
 * Created: 2026-12-17
 */

/**
 * Tests: Gantt (specs/gantt.prd.md). The pointer is the real GestureRecognizer,
 * the cards are HoverCard's and the Undo toast is Toast's. The axis is a week
 * in UTC, so each day is a seventh of it.
 */

import { describe, test, expect, beforeEach, afterEach, vi } from "vitest";
import { destroyProbe } from "../../tests/destroy-probe";
import "../gesturerecognizer/gesturerecognizer";
import "../hovercard/hovercard";
import { clearAllToasts } from "../toast/toast";
import { createGantt } from "./gantt";
import type { GanttBar, GanttHandle, GanttOptions } from "./gantt";

// ============================================================================
// HELPERS
// ============================================================================

const DAY = 86_400_000;

function d(day: number, hour = 0): Date
{
    return new Date(Date.UTC(2026, 2, day, hour));
}

const NOW = d(5, 12);

const ROWS = [
    { id: "plan", label: "Plan" },
    { id: "design", label: "Design", parentId: "plan" },
    { id: "build", label: "Build", parentId: "plan" },
    { id: "launch", label: "Launch" },
];

const BARS: GanttBar[] = [
    { id: "b1", row: "design", start: d(2), end: d(4), progress: 0.5 },
    { id: "b2", row: "build", start: d(4), end: d(6), tone: "info", label: "Build it" },
    { id: "m1", row: "launch", start: d(7), end: d(7), label: "Go live" },
];

let container: HTMLDivElement;

beforeEach(() =>
{
    vi.useFakeTimers({ now: NOW });
    container = document.createElement("div");
    container.id = "gantt-host";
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

function mount(options: Partial<GanttOptions> = {}): GanttHandle
{
    return createGantt("gantt-host", {
        rows: ROWS.map((r) => ({ ...r })),
        bars: BARS.map((b) => ({ ...b })),
        links: [{ id: "l1", from: "b1", to: "b2" }],
        start: d(1), end: d(8), timezone: "UTC", locale: "en-US",
        ...options,
    });
}

function bar(id: string): HTMLElement
{
    return container.querySelector<HTMLElement>(`[data-bar="${id}"]`)!;
}

function row(id: string): HTMLElement
{
    return container.querySelector<HTMLElement>(`[data-row="${id}"]`)!;
}

function label(id: string): HTMLElement
{
    return row(id).querySelector<HTMLElement>(".gantt-label")!;
}

function tool(name: string): HTMLButtonElement
{
    return container.querySelector<HTMLButtonElement>(`[data-tool="${name}"]`)!;
}

function ticks(tier: "upper" | "lower"): string[]
{
    return Array.from(container.querySelectorAll(`.gantt-tier-${tier} .gantt-tick`)).map((t) => t.textContent ?? "");
}

function live(): string
{
    return container.querySelector(".gantt > [aria-live='polite']")!.textContent ?? "";
}

function key(target: HTMLElement, k: string, init: KeyboardEventInit = {}): void
{
    target.focus();
    target.dispatchEvent(new KeyboardEvent("keydown", { key: k, bubbles: true, cancelable: true, ...init }));
}

function focusKey(): string | undefined
{
    return (document.activeElement as HTMLElement | null)?.dataset.focus;
}

/** A percentage as the style keeps it, to four places. */
const pct = (value: number): string => `${Number(value.toFixed(4))}%`;
const share = (day: number): string => pct(((day - 1) / 7) * 100);

// ============================================================================
// CHECKS
// ============================================================================

describe("option checks", () =>
{
    test("a missing container throws", () =>
    {
        expect(() => createGantt("nowhere", { rows: [] })).toThrow('container "nowhere" was not found');
    });

    test.each([
        ["rows that are not a list", { rows: "x" }, "rows must be a list"],
        ["a row without a label", { rows: [{ id: "a", label: "" }] }, "rows[0].label is required"],
        ["two rows with one id", { rows: [{ id: "a", label: "A" }, { id: "a", label: "B" }] },
            'two rows have the id "a"'],
        ["a parent that names no row", { rows: [{ id: "a", label: "A", parentId: "z" }] }, 'parentId "z"'],
        ["parents in a loop",
            { rows: [{ id: "a", label: "A", parentId: "b" }, { id: "b", label: "B", parentId: "a" }] },
            "form a loop"],
        ["a bar on no row", { bars: [{ ...BARS[0], row: "zz" }] }, 'row is "zz", which names no row'],
        ["a bar on a group row", { bars: [{ ...BARS[0], row: "plan" }] }, 'row is "plan", a group'],
        ["a bar that ends before it starts", { bars: [{ ...BARS[0], start: d(4), end: d(2) }] },
            "ends before it starts"],
        ["a bar with a bad date", { bars: [{ ...BARS[0], start: new Date("x") }] }, "bars[0].start is Invalid Date"],
        ["progress over 1", { bars: [{ ...BARS[0], progress: 2 }] }, "progress is 2"],
        ["an unknown tone", { bars: [{ ...BARS[0], tone: "pink" }] }, 'tone is "pink"'],
        ["two bars with one id", { bars: [BARS[0], { ...BARS[1], id: "b1" }], links: [] }, 'two bars have the id "b1"'],
        ["a link to no bar", { links: [{ id: "l", from: "b1", to: "zz" }] }, 'links[0].to is "zz"'],
        ["a link from a bar to itself", { links: [{ id: "l", from: "b1", to: "b1" }] }, "links a bar to itself"],
        ["an unknown link type", { links: [{ id: "l", from: "b1", to: "b2", type: "x" }] }, 'type is "x"'],
        ["an end before the start", { start: d(8), end: d(1) }, "end must be after start"],
        ["a start without an end", { start: d(1), end: undefined }, "start and end go together"],
        ["an unknown scale", { scale: "decade" }, 'scale is "decade"'],
        ["an unknown mode", { interactionMode: "draw" }, 'interactionMode is "draw"'],
        ["an unknown zone", { timezone: "Mars/Olympus" }, 'timezone "Mars/Olympus"'],
        ["a weekStart of 7", { weekStart: 7 }, "weekStart is 7"],
        ["a snap of two days", { snap: 2880 }, "snap is 2880"],
        ["a labelWidth of 0", { labelWidth: 0 }, "labelWidth is 0"],
    ])("%s throws", (_name, options, message) =>
    {
        expect(() => mount(options as Partial<GanttOptions>)).toThrow(message);
    });

    test("without its parts the factory names them", () =>
    {
        const saved = window.showToast;
        window.showToast = undefined;

        try
        {
            expect(() => mount()).toThrow("the chart needs showToast");
        }
        finally
        {
            window.showToast = saved;
        }
    });
});

// ============================================================================
// ROWS
// ============================================================================

describe("rows", () =>
{
    test("the rows show in order under their parents, with their levels", () =>
    {
        mount();

        const rows = Array.from(container.querySelectorAll<HTMLElement>(".gantt-body .gantt-row"));

        expect(rows.map((r) => r.dataset.row)).toEqual(["plan", "design", "build", "launch"]);
        expect(rows.map((r) => r.getAttribute("aria-level"))).toEqual(["1", "2", "2", "1"]);
        expect(row("plan").getAttribute("aria-expanded")).toBe("true");
        expect(row("launch").hasAttribute("aria-expanded")).toBe(false);
        expect(container.querySelector(".gantt-grid")!.getAttribute("role")).toBe("treegrid");
    });

    test("a group shows a summary bar over every bar beneath it", () =>
    {
        mount();

        const summary = row("plan").querySelector<HTMLElement>(".gantt-summary")!;

        expect(summary.style.left).toBe(share(2));
        expect(summary.style.width).toBe(pct((4 / 7) * 100));
    });

    test("a press on a group label collapses it, and toggleRow expands it", () =>
    {
        const h = mount();

        label("plan").click();

        expect(row("design")).toBeNull();
        expect(row("plan").getAttribute("aria-expanded")).toBe("false");
        expect(h.getState().collapsedRows).toEqual(["plan"]);

        h.toggleRow("plan", true);

        expect(row("design")).not.toBeNull();
        expect(() => h.toggleRow("zz")).toThrow('toggleRow("zz"): no row has that id');
    });

    test("setRows keeps a group collapsed unless the row says otherwise", () =>
    {
        const h = mount({ rows: ROWS.map((r) => (r.id === "plan" ? { ...r, collapsed: true } : { ...r })) });

        expect(row("design")).toBeNull();
        h.setRows(ROWS.map((r) => ({ ...r })));
        expect(row("design")).toBeNull();
        h.setRows(ROWS.map((r) => (r.id === "plan" ? { ...r, collapsed: false } : { ...r })));
        expect(row("design")).not.toBeNull();
    });
});

// ============================================================================
// AXIS
// ============================================================================

describe("axis", () =>
{
    test("the day scale shows the days under their month", () =>
    {
        mount();

        expect(ticks("lower")).toEqual(["1", "2", "3", "4", "5", "6", "7"]);
        expect(ticks("upper")).toEqual(["March 2026"]);
        expect(container.querySelectorAll(".gantt-line").length).toBe(6);
    });

    test("without start and end the axis covers the bars with a unit more each side", () =>
    {
        mount({ start: undefined, end: undefined, bars: [BARS[0], BARS[1]] });

        // The bars run from the 2nd to midnight before the 6th, so the axis shows the 1st to the 6th.
        expect(ticks("lower")).toEqual(["1", "2", "3", "4", "5", "6"]);
    });

    test("the hour scale counts a short day in the zone", () =>
    {
        // Clocks in New York go forward on 8 March 2026, so that day has 23 hours.
        const start = new Date("2026-03-08T05:00:00Z");

        mount({ scale: "hour", timezone: "America/New_York", start, end: new Date(start.getTime() + 23 * 3_600_000),
            bars: [], links: [] });

        expect(ticks("lower").length).toBe(23);
        expect(ticks("upper")).toEqual(["Sun, Mar 8"]);
    });

    test("weeks start on weekStart", () =>
    {
        // 1 March 2026 is a Sunday.
        mount({ scale: "week", start: d(1), end: d(15), weekStart: 0 });
        expect(ticks("lower")[0]).toBe("Mar 1");
    });

    test("by default weeks start on Monday", () =>
    {
        mount({ scale: "week", start: d(1), end: d(15) });
        expect(ticks("lower")[0]).toBe("Feb 23");
    });

    test("the quarter scale names its quarters", () =>
    {
        mount({ scale: "quarter", start: new Date(Date.UTC(2026, 0, 1)), end: new Date(Date.UTC(2027, 0, 1)) });

        expect(ticks("lower")).toEqual(["Q1", "Q2", "Q3", "Q4"]);
        expect(ticks("upper")).toEqual(["2026"]);
    });

    test("fit stretches the axis and leaves out the zoom", () =>
    {
        mount({ fit: true });

        expect(container.querySelector(".gantt")!.classList.contains("gantt-fit")).toBe(true);
        expect(container.querySelector(".gantt-toolbar")).toBeNull();
    });

    test("the line for now sits at its share, and moves each minute", () =>
    {
        mount();

        const now = container.querySelector<HTMLElement>(".gantt-now")!;

        expect(now.style.left).toBe(pct((4.5 / 7) * 100));
        vi.advanceTimersByTime(7 * DAY / 100);
        expect(now.style.left).not.toBe(pct((4.5 / 7) * 100));
    });

    test("setRange moves the axis", () =>
    {
        const h = mount();

        h.setRange(d(8), d(15));

        expect(ticks("lower")[0]).toBe("8");
        expect(() => h.setRange(d(8), d(8))).toThrow("end must be after start");
    });
});

// ============================================================================
// BARS AND LINKS
// ============================================================================

describe("bars", () =>
{
    test("a bar sits at its share, with its progress, tone and label", () =>
    {
        mount();

        expect(bar("b1").style.left).toBe(share(2));
        expect(bar("b1").style.width).toBe(pct((2 / 7) * 100));
        expect(bar("b1").querySelector<HTMLElement>(".gantt-progress")!.style.width).toBe("50%");
        expect(bar("b1").textContent).toBe("Design");
        expect(bar("b2").classList.contains("gantt-tone-info")).toBe(true);
        expect(bar("b2").textContent).toBe("Build it");
    });

    test("a bar with no length is a milestone, named as one", () =>
    {
        mount();

        expect(bar("m1").classList.contains("gantt-milestone")).toBe(true);
        expect(bar("m1").getAttribute("aria-label")).toBe("Go live, milestone, Mar 7, 2026");
        expect(bar("b1").getAttribute("aria-label")).toBe("Design, Mar 2, 2026 to Mar 4, 2026, 50% done");
    });

    test("renderBar fills a bar with content from the host", () =>
    {
        const renderBar = vi.fn((b: GanttBar, element: HTMLElement) => { element.textContent = `[${b.id}]`; });

        mount({ renderBar });

        expect(bar("b2").textContent).toBe("[b2]");
        expect(renderBar).toHaveBeenCalledTimes(3);
    });

    test("the hover card gives the start, the end and the zone", () =>
    {
        mount();

        bar("b1").dispatchEvent(new Event("pointerenter"));
        vi.advanceTimersByTime(300);

        const card = document.querySelector(".hovercard")!;

        expect(card.querySelector(".hovercard-title")!.textContent).toBe("Design");
        expect(card.textContent).toContain("Mar 4, 2026");
        expect(card.textContent).toContain("UTC");
    });

    test("describeBar gives a card from the host", () =>
    {
        mount({ describeBar: (b) => ({ title: `Shift ${b.id}` }) });

        bar("b2").dispatchEvent(new Event("pointerenter"));
        vi.advanceTimersByTime(300);

        expect(document.querySelector(".hovercard-title")!.textContent).toBe("Shift b2");
    });

    test("each link is an arrow, and a link into a collapsed group ends at the group", () =>
    {
        const h = mount();

        expect(container.querySelectorAll(".gantt-links path[data-link]").length).toBe(1);

        h.toggleRow("plan", false);

        expect(container.querySelector(".gantt-links path[data-link='l1']")!.getAttribute("d")).not.toBeNull();
    });

    test("setBars drops the links to bars that are gone, and updateBar checks what it is given", () =>
    {
        const h = mount();

        h.setBars([BARS[1], BARS[2]]);

        expect(container.querySelectorAll(".gantt-links path[data-link]").length).toBe(0);
        expect(() => h.updateBar("b9", { start: d(1) })).toThrow('updateBar("b9"): no bar has that id');
        expect(() => h.updateBar("b2", { end: d(1) })).toThrow("ends before it starts");
    });
});

// ============================================================================
// ZOOM
// ============================================================================

describe("zoom", () =>
{
    test("the buttons step through the scales, and reset returns to the scale the host gave", () =>
    {
        const h = mount();

        expect(tool("resetZoom").disabled).toBe(true);
        tool("zoomIn").click();
        expect(h.getScale()).toBe("hour");
        expect(tool("zoomIn").disabled).toBe(true);
        tool("resetZoom").click();
        tool("zoomOut").click();
        expect(h.getScale()).toBe("week");
        tool("resetZoom").click();
        expect(h.getScale()).toBe("day");
    });

    test("the keys zoom too", () =>
    {
        const h = mount();

        key(label("plan"), "+");
        expect(h.getScale()).toBe("hour");
        key(label("plan"), "0");
        key(label("plan"), "-");
        expect(h.getScale()).toBe("week");
    });

    test("Today is off when today is outside the axis", () =>
    {
        const h = mount();

        expect(tool("today").disabled).toBe(false);
        h.setRange(d(10), d(17));
        expect(tool("today").disabled).toBe(true);
    });
});

// ============================================================================
// KEYBOARD
// ============================================================================

describe("keyboard", () =>
{
    test("one tab stop moves across the labels and the bars", () =>
    {
        mount();

        expect(Array.from(container.querySelectorAll("[tabindex='0']")).length).toBe(1);
        key(label("design"), "ArrowRight");
        expect(focusKey()).toBe("bar:b1");
        key(bar("b1"), "ArrowDown");
        expect(focusKey()).toBe("bar:b2");
        key(bar("b2"), "ArrowLeft");
        expect(focusKey()).toBe("row:build");
        key(label("build"), "ArrowUp");
        expect(focusKey()).toBe("row:design");
        expect(Array.from(container.querySelectorAll("[tabindex='0']")).length).toBe(1);
    });

    test("Left collapses a group, Right expands it, and Left on a child goes to its parent", () =>
    {
        mount();

        key(label("design"), "ArrowLeft");
        expect(focusKey()).toBe("row:plan");
        key(label("plan"), "ArrowLeft");
        expect(row("design")).toBeNull();
        key(label("plan"), "ArrowRight");
        expect(row("design")).not.toBeNull();
    });

    test("Space selects a bar and Enter opens it", () =>
    {
        const onSelect = vi.fn();
        const onOpen = vi.fn();
        const h = mount({ onSelect, onOpen });

        key(bar("b2"), " ");
        expect(onSelect).toHaveBeenCalledWith(expect.objectContaining({ id: "b2" }));
        expect(bar("b2").getAttribute("aria-current")).toBe("true");
        expect(h.getSelectedBar()!.id).toBe("b2");

        key(bar("b2"), "Enter");
        expect(onOpen).toHaveBeenCalledWith(expect.objectContaining({ id: "b2" }));
    });
});

// ============================================================================
// CHANGES (G16, G17)
// ============================================================================

describe("changes", () =>
{
    test("Alt and an arrow ask the host to move a bar, which stays until the host answers", () =>
    {
        const onChange = vi.fn();
        const h = mount({ interactionMode: "edit", onChange });
        const heard = vi.fn();
        h.on("change", heard);

        key(bar("b1"), "ArrowRight", { altKey: true });

        expect(onChange).toHaveBeenCalledWith({ bar: "b1", start: d(3), end: d(5) });
        expect(heard).toHaveBeenCalledWith({ bar: "b1", start: d(3), end: d(5) });
        expect(bar("b1").style.left).toBe(share(2));
        expect(live()).toBe("");
    });

    test("Alt, Shift and an arrow move only the end, and the host accepts with updateBar", () =>
    {
        let h: GanttHandle | null = null;
        const onChange = vi.fn((c: { bar: string; start: Date; end: Date }) =>
        {
            h!.updateBar(c.bar, { start: c.start, end: c.end });
        });

        h = mount({ interactionMode: "edit", onChange });
        key(bar("b1"), "ArrowRight", { altKey: true, shiftKey: true });

        expect(bar("b1").style.width).toBe(pct((3 / 7) * 100));
        expect(live()).toBe("Design: Mar 2, 2026 to Mar 5, 2026");
        expect(document.querySelector(".pvk-toast-action")).toBeNull();
    });

    test("a promise keeps the bar at its new place, busy, until it settles", async () =>
    {
        let finish: () => void = () => undefined;
        const warn = vi.spyOn(console, "warn").mockImplementation(() => undefined);

        const pending = (): Promise<void> => new Promise((_, reject) => { finish = () => reject(new Error("no")); });

        mount({ interactionMode: "edit", onChange: pending });
        key(bar("b1"), "ArrowRight", { altKey: true });

        expect(bar("b1").getAttribute("aria-busy")).toBe("true");
        expect(bar("b1").style.left).toBe(share(3));

        finish();
        await vi.advanceTimersByTimeAsync(1);

        expect(bar("b1").hasAttribute("aria-busy")).toBe(false);
        expect(bar("b1").style.left).toBe(share(2));
        expect(warn).toHaveBeenCalled();
    });

    test("view mode and draggable false keep a bar where it is", () =>
    {
        const onChange = vi.fn();

        mount({ onChange });
        key(bar("b1"), "ArrowRight", { altKey: true });
        container.replaceChildren();
        mount({ interactionMode: "edit", onChange, bars: BARS.map((b) => ({ ...b, draggable: false })) });
        key(bar("b1"), "ArrowRight", { altKey: true });

        expect(onChange).not.toHaveBeenCalled();
    });

    test("L, then Enter on another bar, asks the host for a link", () =>
    {
        const onLink = vi.fn();
        const h = mount({ interactionMode: "edit", onLink });
        const heard = vi.fn();
        h.on("link", heard);

        key(bar("b2"), "l");
        expect(live()).toContain("Linking from Build it");
        key(bar("b2"), "ArrowDown");
        key(bar("m1"), "Enter");

        expect(onLink).toHaveBeenCalledWith({ from: "b2", to: "m1", type: "finishToStart" });
        expect(heard).toHaveBeenCalledTimes(1);
        expect(live()).toBe("Link asked: Build it to Go live");
    });

    test("Escape stops a keyboard link", () =>
    {
        const onLink = vi.fn();

        mount({ interactionMode: "edit", onLink });
        key(bar("b2"), "l");
        key(bar("b2"), "Escape");
        key(bar("b2"), "Enter");

        expect(live()).toBe("Linking stopped.");
        expect(onLink).not.toHaveBeenCalled();
    });

    test("with linkable false, edit mode shows no link handles and L starts no link", () =>
    {
        const onLink = vi.fn();
        const onOpen = vi.fn();

        mount({ interactionMode: "edit", linkable: false, onLink, onOpen });
        expect(container.querySelectorAll("[data-link-from]").length).toBe(0);
        expect(container.querySelectorAll("[data-edge]").length).toBeGreaterThan(0);

        key(bar("b2"), "l");
        key(bar("m1"), "Enter");

        expect(onLink).not.toHaveBeenCalled();
        expect(onOpen).toHaveBeenCalledWith(expect.objectContaining({ id: "m1" }));
        expect(live()).toBe("");
    });
});

// ============================================================================
// POINTER (G13, G14, G17)
// ============================================================================

describe("pointer", () =>
{
    // The lane is 700 pixels wide from x 200, so a day is 100 pixels.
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

    function drag(target: HTMLElement, from: number, to: number, pointerType = "mouse"): void
    {
        const fire = (type: string, x: number): void =>
        {
            target.dispatchEvent(new PointerEvent(type, {
                bubbles: true, cancelable: true, button: 0, pointerId: 1, pointerType, clientX: x, clientY: 50,
            }));
        };

        fire("pointerdown", from);
        fire("pointermove", (from + to) / 2);
        fire("pointermove", to);
        fire("pointerup", to);
    }

    test("a drag on a bar asks the host to move it by whole days, and Undo asks again", () =>
    {
        let h: GanttHandle | null = null;
        const onChange = vi.fn((c: { bar: string; start: Date; end: Date }) =>
        {
            h!.updateBar(c.bar, { start: c.start, end: c.end });
        });

        h = mount({ interactionMode: "edit", onChange });
        drag(bar("b1").querySelector<HTMLElement>(".gantt-bar-content")!, 350, 540);

        expect(onChange).toHaveBeenCalledWith({ bar: "b1", start: d(4), end: d(6) });
        expect(bar("b1").style.left).toBe(share(4));

        document.querySelector<HTMLElement>(".pvk-toast-action")!.click();

        expect(onChange).toHaveBeenLastCalledWith({ bar: "b1", start: d(2), end: d(4) });
        expect(bar("b1").style.left).toBe(share(2));
    });

    test("a drag on the end of a bar changes only its end", () =>
    {
        const onChange = vi.fn();

        mount({ interactionMode: "edit", onChange });
        drag(bar("b1").querySelector<HTMLElement>("[data-edge='end']")!, 495, 610);

        expect(onChange).toHaveBeenCalledWith({ bar: "b1", start: d(2), end: d(5) });
    });

    test("a drag that leaves a small handle at once still starts from the handle", () =>
    {
        const onChange = vi.fn();

        mount({ interactionMode: "edit", onChange });

        const edge = bar("b1").querySelector<HTMLElement>("[data-edge='end']")!;
        const lane = row("design").querySelector<HTMLElement>(".gantt-lane")!;
        const fire = (target: HTMLElement, type: string, x: number): void =>
        {
            target.dispatchEvent(new PointerEvent(type, {
                bubbles: true, cancelable: true, button: 0, pointerId: 1, pointerType: "mouse", clientX: x, clientY: 50,
            }));
        };

        fire(edge, "pointerdown", 495);
        fire(lane, "pointermove", 560);
        fire(lane, "pointermove", 610);
        fire(lane, "pointerup", 610);

        expect(onChange).toHaveBeenCalledWith({ bar: "b1", start: d(2), end: d(5) });
    });

    test("a drag across a row gives the host a range", () =>
    {
        const onRangeSelect = vi.fn();

        mount({ interactionMode: "edit", onRangeSelect });
        drag(row("launch").querySelector<HTMLElement>(".gantt-lane")!, 210, 420);

        expect(onRangeSelect).toHaveBeenCalledWith({ row: "launch", start: d(1), end: d(3) });
        expect(live()).toBe("Launch: Mar 1, 2026 to Mar 3, 2026");
    });

    test("in view mode a range zooms in to the finest scale that shows it", () =>
    {
        const h = mount({ scale: "week" });

        Object.defineProperty(container.querySelector(".gantt-scroller"), "clientWidth", { value: 1000 });
        drag(row("launch").querySelector<HTMLElement>(".gantt-lane")!, 210, 420);

        // Two days are 72 pixels at the day scale, and 2304 at the hour scale, in a view of 800.
        expect(h.getScale()).toBe("day");
    });

    test("a drag from a link handle to another bar asks for a link", () =>
    {
        const onLink = vi.fn();

        mount({ interactionMode: "edit", onLink });
        document.elementFromPoint = vi.fn(() => bar("m1"));
        drag(bar("b1").querySelector<HTMLElement>("[data-link-from='start']")!, 300, 800);

        expect(onLink).toHaveBeenCalledWith({ from: "b1", to: "m1", type: "startToStart" });
    });

    test("in view mode a mouse drag on a bar moves nothing", () =>
    {
        const onChange = vi.fn();

        mount({ onChange });
        drag(bar("b1").querySelector<HTMLElement>(".gantt-bar-content")!, 350, 540);

        expect(onChange).not.toHaveBeenCalled();
        expect(bar("b1").style.left).toBe(share(2));
    });

    test("a click after a drag selects nothing", () =>
    {
        const onSelect = vi.fn();

        mount({ interactionMode: "edit", onChange: vi.fn(), onSelect });
        drag(bar("b1").querySelector<HTMLElement>(".gantt-bar-content")!, 350, 540);
        bar("b1").click();

        expect(onSelect).not.toHaveBeenCalled();
    });
});

// ============================================================================
// SURFACE
// ============================================================================

describe("surface", () =>
{
    test("the slots replace the data, and an unknown slot or channel throws", () =>
    {
        const h = mount();

        h.setData("bars", [BARS[2]]);
        expect(container.querySelectorAll(".gantt-bar").length).toBe(1);
        expect(() => h.setData("items", [])).toThrow('the slots are "rows", "bars" and "links"');
        expect(() => h.on("move", () => undefined)).toThrow('"select", "open", "change", "rangeSelect", "link"');
    });

    test("setState restores the selection, the scale and the collapsed rows", () =>
    {
        const h = mount();

        h.setState({ selectedBarId: "b2", scale: "week", collapsedRows: ["plan"] });

        expect(h.getState()).toEqual({ selectedBarId: "b2", scale: "week", collapsedRows: ["plan"] });
    });

    test("a click selects a bar and sends the event", () =>
    {
        const h = mount();
        const heard = vi.fn();
        const off = h.on("select", heard);

        bar("m1").click();
        off();
        bar("b2").click();

        expect(heard).toHaveBeenCalledTimes(1);
        expect(heard).toHaveBeenCalledWith(expect.objectContaining({ id: "m1" }));
    });

    test("destroy removes the chart, stops the clock, and a second destroy does nothing", () =>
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
