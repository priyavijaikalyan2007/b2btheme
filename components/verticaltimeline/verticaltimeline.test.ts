/**
 * SPDX-FileCopyrightText: 2026 Priya Vijai Kalyan <priyavijai.kalyan2007@proton.me>
 * SPDX-License-Identifier: MIT
 */
/**
 * ⚓ TESTS: VerticalTimeline
 * Unit tests for the VerticalTimeline component. Covers the markup of each
 * layout, label, marker, state and tone, what the factory refuses, the data
 * methods, setCurrent and the status fill, the keyboard and the surface
 * contract, the scroll measurement with stubbed rectangles, and teardown.
 * Layout and real scrolling are in tests/verticaltimeline.spec.ts.
 */

import { describe, test, expect, beforeEach, afterEach, vi } from "vitest";
import { destroyProbe } from "../../tests/destroy-probe";
import { createVerticalTimeline } from "./verticaltimeline";
import type { VerticalTimelineEntry, VerticalTimelineOptions } from "./verticaltimeline";

let container: HTMLElement;

beforeEach(() =>
{
    container = document.createElement("div");
    container.id = "vtl-test-container";
    document.body.appendChild(container);
});

afterEach(() =>
{
    container.remove();
    vi.restoreAllMocks();
});

const ABC: VerticalTimelineEntry[] = [
    { id: "a", title: "A" },
    { id: "b", title: "B" },
    { id: "c", title: "C" },
];

/** A fresh copy of three entries, so no test shares state with another. */
function abc(): VerticalTimelineEntry[]
{
    return ABC.map(e => ({ ...e }));
}

function make(options: Partial<VerticalTimelineOptions> = {}): ReturnType<typeof createVerticalTimeline>
{
    return createVerticalTimeline(container, { entries: abc(), ...options });
}

function entry(id: string): HTMLLIElement
{
    return container.querySelector(`li[data-id="${id}"]`) as HTMLLIElement;
}

function ids(): string[]
{
    return Array.from(container.querySelectorAll("li.vtl-entry")).map(li => li.getAttribute("data-id") ?? "");
}

function root(): HTMLElement
{
    return container.querySelector(".vtl") as HTMLElement;
}

/** Stubs an element's rectangle to a vertical span. */
function stubRect(el: Element, top: number, bottom: number): void
{
    vi.spyOn(el, "getBoundingClientRect").mockReturnValue(
        { top, bottom, height: bottom - top, left: 0, right: 10, width: 10, x: 0, y: top, toJSON: () => ({}) });
}

/** Stubs prefers-reduced-motion. */
function stubReducedMotion(reduce: boolean): void
{
    vi.spyOn(window, "matchMedia").mockImplementation((query: string) => ({
        matches: reduce && query.includes("prefers-reduced-motion"), media: query, onchange: null,
        addListener: () => {}, removeListener: () => {}, addEventListener: () => {},
        removeEventListener: () => {}, dispatchEvent: () => false,
    }) as MediaQueryList);
}

// ============================================================================
// RENDERING
// ============================================================================

describe("VerticalTimeline rendering", () =>
{
    test("renders an ordered list named Timeline with one entry per item in order", () =>
    {
        make();

        const list = container.querySelector("ol.vtl-list") as HTMLElement;
        expect(list.getAttribute("aria-label")).toBe("Timeline");
        expect(ids()).toEqual(["a", "b", "c"]);
    });

    test("puts the default root classes", () =>
    {
        make();

        expect(Array.from(root().classList)).toEqual(["vtl", "vtl-gutter", "vtl-md", "vtl-progress-none"]);
    });

    test("puts the classes for a centered large scroll timeline with a host class", () =>
    {
        make({ layout: "center", size: "lg", progress: "scroll", cssClass: "x" });

        expect(Array.from(root().classList)).toEqual(
            ["vtl", "vtl-center", "vtl-lg", "vtl-progress-scroll", "vtl-alternate", "x"]);
    });

    test("leaves out vtl-alternate when alternate is false", () =>
    {
        make({ layout: "center", alternate: false });

        expect(root().classList.contains("vtl-alternate")).toBe(false);
    });

    test("alternates sides in the center layout starting on the right", () =>
    {
        make({ layout: "center" });

        expect(["a", "b", "c"].map(id => entry(id).classList.contains("vtl-side-left")))
            .toEqual([false, true, false]);
        expect(["a", "b", "c"].map(id => entry(id).classList.contains("vtl-side-right")))
            .toEqual([true, false, true]);
    });

    test("keeps every entry on the right without alternate", () =>
    {
        make({ layout: "center", alternate: false });

        expect(container.querySelectorAll(".vtl-side-right").length).toBe(3);
    });

    test("formats a date label in a time element", () =>
    {
        const day = new Date(2021, 4, 15);
        createVerticalTimeline(container, { entries: [{ id: "a", title: "A", label: day }], locale: "en-US",
            dateFormat: { year: "numeric", month: "long" } });

        const time = entry("a").querySelector(".vtl-label time") as HTMLTimeElement;
        expect(time.textContent).toBe("May 2021");
        expect(time.getAttribute("datetime")).toBe(day.toISOString());
    });

    test("writes a text label as text", () =>
    {
        createVerticalTimeline(container, { entries: [{ id: "a", title: "A", label: "01. Design" }] });

        const label = entry("a").querySelector(".vtl-label") as HTMLElement;
        expect(label.textContent).toBe("01. Design");
        expect(label.querySelector("time")).toBeNull();
    });

    test("renders every field in order and the image in the media column", () =>
    {
        const extra = document.createElement("div");
        extra.className = "host-extra";
        createVerticalTimeline(container, { entries: [{ id: "a", title: "T", eyebrow: "E", body: "B",
            items: ["i1", "i2"], tags: ["t1"], image: { src: "pic.png", alt: "A picture" }, content: extra }] });

        const content = entry("a").querySelector(".vtl-content") as HTMLElement;
        const order = Array.from(content.children).map(c => c.className);
        const img = entry("a").querySelector(".vtl-media img") as HTMLImageElement;
        expect(order).toEqual(["vtl-eyebrow", "vtl-title", "vtl-body", "vtl-items", "vtl-tags", "host-extra"]);
        expect(content.querySelectorAll(".vtl-items li").length).toBe(2);
        expect([img.getAttribute("src"), img.alt]).toEqual(["pic.png", "A picture"]);
    });

    test("writes markup in a title as text", () =>
    {
        createVerticalTimeline(container, { entries: [{ id: "a", title: "<b>x</b>" }] });

        const title = entry("a").querySelector(".vtl-title") as HTMLElement;
        expect(title.textContent).toBe("<b>x</b>");
        expect(title.children.length).toBe(0);
    });

    test("makes the title a paragraph by default and a heading at the level asked", () =>
    {
        make();
        const plain = entry("a").querySelector(".vtl-title")?.tagName;
        container.replaceChildren();
        make({ headingLevel: 4 });

        expect([plain, entry("a").querySelector(".vtl-title")?.tagName]).toEqual(["P", "H4"]);
    });

    test("numbers the markers and marks the root for the larger marker", () =>
    {
        make({ marker: "number" });

        expect(root().classList.contains("vtl-marker-number")).toBe(true);

        expect(Array.from(container.querySelectorAll(".vtl-marker")).map(m => m.textContent))
            .toEqual(["1", "2", "3"]);
    });

    test("puts the icon class in the marker exactly and leaves a marker without an icon empty", () =>
    {
        createVerticalTimeline(container, { marker: "icon", entries: [
            { id: "a", title: "A", icon: "fluent-ui-flag-16-regular" }, { id: "b", title: "B" }] });

        expect(entry("a").querySelector(".vtl-marker i")?.className).toBe("fluent-ui-flag-16-regular");
        expect(entry("b").querySelector(".vtl-marker")?.childNodes.length).toBe(0);
    });

    test("gives every entry but the last one segment", () =>
    {
        make();

        expect(["a", "b", "c"].map(id => entry(id).querySelectorAll(".vtl-segment").length)).toEqual([1, 1, 0]);
    });
});

// ============================================================================
// CHECKS
// ============================================================================

describe("VerticalTimeline checks", () =>
{
    test("refuses a container id that is not in the page", () =>
    {
        expect(() => createVerticalTimeline("missing", { entries: [] })).toThrow(/not found/);
    });

    test("refuses a duplicate id", () =>
    {
        expect(() => createVerticalTimeline(container, { entries: [{ id: "a", title: "A" }, { id: "a", title: "B" }] }))
            .toThrow(/more than once/);
    });

    test("refuses an empty title", () =>
    {
        expect(() => createVerticalTimeline(container, { entries: [{ id: "a", title: "" }] })).toThrow(/title/);
    });

    test("refuses two current entries", () =>
    {
        expect(() => createVerticalTimeline(container, { entries: [{ id: "a", title: "A", state: "current" },
            { id: "b", title: "B", state: "current" }] })).toThrow(/current/);
    });

    test("refuses an unknown state", () =>
    {
        const bad = [{ id: "a", title: "A", state: "late" }] as unknown as VerticalTimelineEntry[];
        expect(() => createVerticalTimeline(container, { entries: bad })).toThrow(/state/);
    });

    test("refuses an unknown tone", () =>
    {
        const bad = [{ id: "a", title: "A", tone: "pink" }] as unknown as VerticalTimelineEntry[];
        expect(() => createVerticalTimeline(container, { entries: bad })).toThrow(/tone/);
    });

    test("refuses an invalid date", () =>
    {
        expect(() => createVerticalTimeline(container, { entries: [{ id: "a", title: "A", label: new Date("x") }] }))
            .toThrow(/date/);
    });

    test("refuses an unknown layout", () =>
    {
        expect(() => make({ layout: "grid" as never })).toThrow(/layout/);
    });

    test("refuses an unknown marker", () =>
    {
        expect(() => make({ marker: "star" as never })).toThrow(/marker/);
    });

    test("refuses an unknown progress", () =>
    {
        expect(() => make({ progress: "all" as never })).toThrow(/progress/);
    });

    test("refuses an unknown size", () =>
    {
        expect(() => make({ size: "xl" as never })).toThrow(/size/);
    });

    test("refuses heading level 1", () =>
    {
        expect(() => make({ headingLevel: 1 as never })).toThrow(/headingLevel/);
    });

    test("refuses a height together with a scroll container", () =>
    {
        expect(() => make({ height: "300px", scrollContainer: document.body })).toThrow(/height/);
    });
});

// ============================================================================
// DATA METHODS
// ============================================================================

describe("VerticalTimeline data methods", () =>
{
    test("setEntries replaces the entries", () =>
    {
        const vt = make();
        vt.setEntries([{ id: "x", title: "X" }]);

        expect(ids()).toEqual(["x"]);
    });

    test("appendEntries adds at the end and gives the old last entry a segment", () =>
    {
        const vt = make();
        vt.appendEntries([{ id: "d", title: "D" }]);

        expect(ids()).toEqual(["a", "b", "c", "d"]);
        expect([entry("c").querySelectorAll(".vtl-segment").length, entry("d").querySelectorAll(".vtl-segment").length])
            .toEqual([1, 0]);
    });

    test("appendEntries refuses an id that is already there", () =>
    {
        const vt = make();

        expect(() => vt.appendEntries([{ id: "a", title: "Again" }])).toThrow(/more than once/);
    });

    test("updateEntry changes one entry and keeps the elements of the others", () =>
    {
        const vt = make();
        const a = entry("a");
        const c = entry("c");
        vt.updateEntry("b", { title: "Bee" });

        expect(entry("b").querySelector(".vtl-title")?.textContent).toBe("Bee");
        expect(entry("a")).toBe(a);
        expect(entry("c")).toBe(c);
    });

    test("updateEntry refuses an unknown id", () =>
    {
        const vt = make();

        expect(() => vt.updateEntry("z", { title: "Z" })).toThrow(/z/);
    });

    test("updateEntry refuses a patch that changes the id", () =>
    {
        const vt = make();

        expect(() => vt.updateEntry("a", { id: "q" })).toThrow(/id/);
    });

    test("getEntries returns a copy", () =>
    {
        const vt = make();
        vt.getEntries().push({ id: "z", title: "Z" });

        expect(vt.getEntries().length).toBe(3);
    });
});

// ============================================================================
// STATES
// ============================================================================

describe("VerticalTimeline states", () =>
{
    const STATES: VerticalTimelineEntry[] = [
        { id: "a", title: "A", state: "done" },
        { id: "b", title: "B", state: "current", tone: "warning" },
        { id: "c", title: "C", state: "upcoming" },
        { id: "d", title: "D" },
    ];

    test("adds a class and hidden text for each state", () =>
    {
        createVerticalTimeline(container, { entries: STATES });

        expect(["a", "b", "c"].map(id => entry(id).querySelector(".visually-hidden")?.textContent))
            .toEqual(["Done", "Current step", "Upcoming"]);
        expect(["a", "b", "c"].map(id => entry(id).className.match(/vtl-state-\w+/)?.[0]))
            .toEqual(["vtl-state-done", "vtl-state-current", "vtl-state-upcoming"]);
        expect(entry("d").querySelector(".visually-hidden")).toBeNull();
    });

    test("marks only the current entry with aria-current step", () =>
    {
        createVerticalTimeline(container, { entries: STATES });

        expect(Array.from(container.querySelectorAll("[aria-current]")).map(li => li.getAttribute("data-id")))
            .toEqual(["b"]);
        expect(entry("b").getAttribute("aria-current")).toBe("step");
    });

    test("adds the tone class", () =>
    {
        createVerticalTimeline(container, { entries: STATES });

        expect(entry("b").classList.contains("vtl-tone-warning")).toBe(true);
    });

    test("setCurrent makes earlier entries done and later ones upcoming", () =>
    {
        const vt = make();
        vt.setCurrent("b");

        expect(vt.getEntries().map(e => e.state)).toEqual(["done", "current", "upcoming"]);
        expect(entry("c").classList.contains("vtl-state-upcoming")).toBe(true);
    });

    test("setCurrent null clears every state", () =>
    {
        const vt = make();
        vt.setCurrent("b");
        vt.setCurrent(null);

        expect(vt.getEntries().map(e => e.state)).toEqual([undefined, undefined, undefined]);
        expect(container.querySelectorAll("[class*=vtl-state-]").length).toBe(0);
    });

    test("setCurrent refuses an unknown id", () =>
    {
        const vt = make();

        expect(() => vt.setCurrent("z")).toThrow(/z/);
    });

    test("the status progress marks the entries before the current one as reached", () =>
    {
        const vt = make({ progress: "status" });
        vt.setCurrent("b");

        expect(["a", "b", "c"].map(id => entry(id).classList.contains("vtl-reached"))).toEqual([true, false, false]);
    });

    test("no progress marks no entry as reached", () =>
    {
        const vt = make();
        vt.setCurrent("b");

        expect(container.querySelectorAll(".vtl-reached").length).toBe(0);
    });
});

// ============================================================================
// INTERACTION AND THE SURFACE CONTRACT
// ============================================================================

describe("VerticalTimeline interaction", () =>
{
    function hits(): HTMLButtonElement[]
    {
        return Array.from(container.querySelectorAll<HTMLButtonElement>("button.vtl-hit"));
    }

    function press(key: string): void
    {
        (document.activeElement as HTMLElement).dispatchEvent(new KeyboardEvent("keydown", { key, bubbles: true }));
    }

    test("puts a button with the title in each interactive entry, with one tab stop", () =>
    {
        make({ interactive: true });

        expect(hits().map(b => [b.type, b.textContent, b.tabIndex])).toEqual(
            [["button", "A", 0], ["button", "B", -1], ["button", "C", -1]]);
    });

    test("puts no buttons in a timeline that is not interactive", () =>
    {
        make();

        expect(hits().length).toBe(0);
    });

    test("a click calls onEntryClick with the entry and then the entryClick channel", () =>
    {
        const calls: unknown[] = [];
        const vt = make({ interactive: true, onEntryClick: e => calls.push(["option", e.id]) });
        vt.on("entryClick", p => calls.push(["channel", p]));
        hits()[1].click();

        expect(calls).toEqual([["option", "b"], ["channel", { id: "b", title: "B" }]]);
    });

    test("ArrowDown ArrowUp End and Home move focus and the tab stop", () =>
    {
        make({ interactive: true });
        hits()[0].focus();
        const seen: string[] = [];
        for (const key of ["ArrowDown", "ArrowUp", "End", "Home"])
        {
            press(key);
            seen.push(document.activeElement?.textContent ?? "");
        }

        expect(seen).toEqual(["B", "A", "C", "A"]);
        expect(hits().map(b => b.tabIndex)).toEqual([0, -1, -1]);
    });

    test("on refuses an unknown channel", () =>
    {
        const vt = make();

        expect(() => vt.on("other", () => {})).toThrow(/other/);
    });

    test("the unsubscribe stops the handler", () =>
    {
        const got: unknown[] = [];
        const vt = make({ interactive: true });
        vt.on("entryClick", p => got.push(p))();
        hits()[0].click();

        expect(got).toEqual([]);
    });

    test("setData entries replaces the entries and another slot is refused", () =>
    {
        const vt = make();
        vt.setData("entries", [{ id: "x", title: "X" }]);

        expect(ids()).toEqual(["x"]);
        expect(() => vt.setData("other", [])).toThrow(/other/);
    });

    test("getState reports the current id and setState restores it", () =>
    {
        const first = make();
        const empty = first.getState();
        first.setCurrent("b");
        const other = document.createElement("div");
        document.body.appendChild(other);
        const second = createVerticalTimeline(other, { entries: abc() });
        second.setState(first.getState());

        expect([empty, first.getState(), second.getState()]).toEqual(
            [{ currentId: null }, { currentId: "b" }, { currentId: "b" }]);
        other.remove();
    });
});

// ============================================================================
// SCROLL MODE
// ============================================================================

describe("VerticalTimeline scroll mode", () =>
{
    beforeEach(() =>
    {
        vi.spyOn(window, "innerHeight", "get").mockReturnValue(800);
    });

    /** Runs the next animation frame at once and sends a window scroll, which measures again. */
    function scrollNow(): void
    {
        vi.spyOn(window, "requestAnimationFrame").mockImplementation((cb: FrameRequestCallback) =>
        {
            cb(0);
            return 1;
        });
        window.dispatchEvent(new Event("scroll"));
    }

    /** Stubs the markers at 100, 380 and 900 and the two segments, then scrolls. */
    function stub(): void
    {
        [100, 380, 900].forEach((c, i) => stubRect(container.querySelectorAll(".vtl-marker")[i], c - 5, c + 5));
        const segments = container.querySelectorAll(".vtl-segment");
        stubRect(segments[0], 100, 380);
        stubRect(segments[1], 380, 420);
        scrollNow();
    }

    test("the entry whose marker last passed the reading line is active and reported", () =>
    {
        const got: unknown[] = [];
        const vt = make({ progress: "scroll", onActiveChange: e => got.push(["option", e?.id]) });
        vt.on("activeChange", p => got.push(["channel", p]));
        got.length = 0;
        stub();

        expect(got).toEqual([["option", "b"], ["channel", { id: "b", title: "B" }]]);
        expect(entry("b").classList.contains("vtl-entry-active")).toBe(true);
        expect(vt.getActiveEntry()?.id).toBe("b");
    });

    test("a segment half above the reading line is half filled", () =>
    {
        make({ progress: "scroll" });
        stub();

        expect(container.querySelectorAll<HTMLElement>(".vtl-segment")[1].style.getPropertyValue("--vtl-seg"))
            .toBe("0.5");
    });

    test("entries wait to be revealed in scroll mode", () =>
    {
        stubReducedMotion(false);
        make({ progress: "scroll" });

        expect(container.querySelectorAll(".vtl-pending").length).toBe(3);
    });

    test("entries do not wait to be revealed when the reader asks for reduced motion", () =>
    {
        stubReducedMotion(true);
        make({ progress: "scroll" });

        expect(container.querySelectorAll(".vtl-pending").length).toBe(0);
    });

    test("destroy removes the window scroll listener", () =>
    {
        const vt = make({ progress: "scroll" });
        const spy = vi.spyOn(window, "removeEventListener");
        vt.destroy();

        expect(spy.mock.calls.map(c => c[0])).toContain("scroll");
    });

    test("scrollToEntry scrolls the window so the marker is on the reading line", () =>
    {
        const vt = make({ progress: "scroll" });
        stub();
        const spy = vi.spyOn(window, "scrollBy").mockImplementation(() => {});
        vt.scrollToEntry("c");

        expect(spy.mock.calls[0][0]).toMatchObject({ top: 500 });
    });

    test("a height makes the timeline scroll inside itself", () =>
    {
        make({ progress: "scroll", height: "300px" });
        const area = container.querySelector(".vtl-scroll") as HTMLElement;

        expect(area.style.height).toBe("300px");
        expect(area.getAttribute("data-dui-region")).toBe("verticaltimeline:vtl-scroll");
        expect(area.querySelector("ol.vtl-list")).not.toBeNull();
    });
});

// ============================================================================
// TEARDOWN
// ============================================================================

describe("VerticalTimeline teardown", () =>
{
    test("destroy removes the timeline once and a second call does nothing", () =>
    {
        const vt = make({ interactive: true, progress: "scroll" });
        const probe = destroyProbe();

        vt.destroy();
        const first = probe.total();
        vt.destroy();
        const second = probe.total();
        probe.restore();

        expect(first).toBeGreaterThan(0);
        expect(second).toBe(first);
        expect(container.querySelector(".vtl")).toBeNull();
        expect(vt.getElement()).toBeNull();
    });
});
