/*
 * SPDX-FileCopyrightText: 2026 Priya Vijai Kalyan <priyavijai.kalyan2007@proton.me>
 * SPDX-FileCopyrightText: 2026 Outcrop Inc
 * SPDX-License-Identifier: MIT
 * Created: 2026-12-18
 */

/**
 * Tests: Heatmap (specs/heatmap.prd.md). Chart.js is stood in, as ChartPanel's
 * tests do: the stand-in keeps the config Heatmap gives it and lays each cell
 * out 20 pixels apart. The browser suite draws with the real plugin. The
 * theme's tokens are set on the page: the tone is pure blue on white. Now is
 * noon UTC on Wednesday 11 March 2026.
 */

import { describe, test, expect, beforeEach, afterEach, vi } from "vitest";
import { destroyProbe } from "../../tests/destroy-probe";
import "../hovercard/hovercard";
import { createHeatmap } from "./heatmap";
import type { HeatmapCell, HeatmapHandle, HeatmapOptions } from "./heatmap";

// ============================================================================
// HELPERS
// ============================================================================

interface Dataset
{
    data: Array<{ x: number; y: number; v: number | null }>;
    backgroundColor: string[];
    borderColor: string[];
}

interface Config
{
    type: string;
    data: { datasets: Dataset[] };
    options: {
        scales: Record<"x" | "y", { max: number; reverse: boolean; ticks: { callback(v: number): string } }>;
        onClick(e: unknown, elements: Array<{ index: number }>): void;
        onHover(e: unknown, elements: Array<{ index: number }>): void;
    };
}

class StandInChart
{
    static instances: StandInChart[] = [];

    destroyed = false;

    constructor(public canvas: HTMLCanvasElement, public config: Config)
    {
        StandInChart.instances.push(this);
    }

    destroy(): void
    {
        this.destroyed = true;
    }

    getDatasetMeta(): { data: Array<{ x: number; y: number; width: number; height: number }> }
    {
        return { data: this.config.data.datasets[0].data.map((p) =>
            ({ x: p.x * 20, y: p.y * 20, width: 18, height: 18 })) };
    }
}

function chart(): StandInChart
{
    return StandInChart.instances[StandInChart.instances.length - 1];
}

/** An axis's labels, as its tick callback gives them for each index. */
function ticks(axis: "x" | "y"): string[]
{
    const scale = chart().config.options.scales[axis];

    return Array.from({ length: scale.max + 0.5 }, (_, i) => scale.ticks.callback(i));
}

function dataset(): Dataset
{
    return chart().config.data.datasets[0];
}

function d(day: number, hour = 0, month = 2): Date
{
    return new Date(Date.UTC(2026, month, day, hour));
}

const ROWS = [{ id: "mon", label: "Mon" }, { id: "tue", label: "Tue" }];
const COLUMNS = [{ id: "h0", label: "00:00" }, { id: "h1", label: "01:00" }, { id: "h2", label: "02:00" }];
const CELLS: HeatmapCell[] = [
    { row: "mon", column: "h0", value: 0 }, { row: "mon", column: "h1", value: 5 },
    { row: "mon", column: "h2", value: 10 }, { row: "tue", column: "h0", value: 2.5 },
    { row: "tue", column: "h1", value: null },
];

let container: HTMLDivElement;
let mounted: HeatmapHandle[] = [];

beforeEach(() =>
{
    vi.useFakeTimers({ now: d(11, 12) });
    StandInChart.instances = [];
    window.Chart = StandInChart as unknown as typeof window.Chart;
    window["chartjs-chart-matrix"] = {};
    for (const [name, value] of [["--bs-body-bg-rgb", "255, 255, 255"], ["--bs-primary-rgb", "0, 0, 255"],
        ["--bs-success-rgb", "0, 255, 0"], ["--bs-border-color", "#dee2e6"]])
    {
        document.documentElement.style.setProperty(name, value);
    }
    container = document.createElement("div");
    container.id = "heatmap-host";
    document.body.appendChild(container);
});

afterEach(() =>
{
    // Each heatmap watches the page's theme, so each is destroyed before the next test changes it.
    for (const h of mounted) { h.destroy(); }
    mounted = [];
    vi.useRealTimers();
    container.remove();
    delete window.Chart;
    delete window["chartjs-chart-matrix"];
    document.documentElement.removeAttribute("style");
    document.documentElement.removeAttribute("data-bs-theme");
    document.querySelectorAll(".hovercard").forEach((n) => n.remove());
});

function mount(options: Partial<HeatmapOptions> = {}): HeatmapHandle
{
    const h = createHeatmap("heatmap-host", {
        label: "Pages by hour", rows: ROWS, columns: COLUMNS, cells: CELLS, locale: "en-US", timezone: "UTC",
        ...options,
    });

    mounted.push(h);

    return h;
}

function calendar(options: Partial<HeatmapOptions> = {}): HeatmapHandle
{
    const h = createHeatmap("heatmap-host", { label: "Activity", form: "calendar", locale: "en-US",
        timezone: "UTC", cells: [], ...options });

    mounted.push(h);

    return h;
}

function area(): HTMLElement
{
    return container.querySelector<HTMLElement>(".heatmap-area")!;
}

function key(k: string, init: KeyboardEventInit = {}): void
{
    area().dispatchEvent(new KeyboardEvent("keydown", { key: k, bubbles: true, cancelable: true, ...init }));
}

function live(): string
{
    return container.querySelector(".heatmap > [aria-live='polite']")!.textContent ?? "";
}

function bands(): HTMLButtonElement[]
{
    return Array.from(container.querySelectorAll<HTMLButtonElement>(".heatmap-band"));
}

// ============================================================================
// CHECKS
// ============================================================================

describe("option checks", () =>
{
    test("a missing container throws", () =>
    {
        expect(() => createHeatmap("nowhere", { label: "x" })).toThrow('container "nowhere" was not found');
    });

    test.each([
        ["no label", { label: " " }, "label is required"],
        ["an unknown form", { form: "radar" }, 'form is "radar"'],
        ["an unknown scale", { scale: "log" }, 'scale is "log"'],
        ["an unknown tone", { tone: "pink" }, 'tone is "pink"'],
        ["a matrix with no rows", { rows: undefined }, "the matrix form needs rows"],
        ["a matrix with no columns", { columns: undefined }, "the matrix form needs columns"],
        ["two rows with one id", { rows: [ROWS[0], { id: "mon", label: "Again" }] }, 'two rows have the id "mon"'],
        ["a cell on no row", { cells: [{ row: "sun", column: "h0", value: 1 }] }, 'it names row "sun"'],
        ["a matrix cell with a date", { cells: [{ row: "mon", column: "h0", date: d(1), value: 1 }] },
            "a matrix cell names one of the rows"],
        ["two values for one cell", { cells: [CELLS[0], { ...CELLS[0], value: 3 }] },
            "cells[1] is a second value for one cell"],
        ["a value that is not a number", { cells: [{ row: "mon", column: "h0", value: "3" }] },
            'cells[0].value is 3; pass a finite number'],
        ["an infinite value", { cells: [{ row: "mon", column: "h0", value: Infinity }] }, "cells[0].value is Infinity"],
        ["min not below max", { min: 5, max: 5 }, "min 5 is not below max 5"],
        ["steps out of order", { steps: [5, 2] }, "steps must be finite numbers in ascending order"],
        ["an unknown zone", { timezone: "Mars/Base" }, 'timezone "Mars/Base" is not a known IANA zone'],
        ["a week start out of range", { weekStart: 7 }, "weekStart is 7"],
    ])("%s throws", (_name, options, message) =>
    {
        expect(() => mount(options as Partial<HeatmapOptions>)).toThrow(message);
    });

    test.each([
        ["a calendar cell with no date", { cells: [{ value: 1 }] }, "a calendar cell has a valid date"],
        ["a calendar cell with a row", { cells: [{ row: "mon", date: d(1), value: 1 }] },
            "a calendar cell has a valid date and no row"],
        ["two values on one day", { cells: [{ date: d(1, 1), value: 1 }, { date: d(1, 20), value: 2 }] },
            "cells[1] is a second value for one cell"],
        ["a start that is not a Date", { start: "2026-03-01" }, "start is 2026-03-01; pass a valid Date"],
        ["an end before the start", { start: d(10), end: d(1) }, "end is before start"],
    ])("in the calendar form, %s throws", (_name, options, message) =>
    {
        expect(() => calendar(options as Partial<HeatmapOptions>)).toThrow(message);
    });

    test.each([
        ["Chart.js", "Chart"], ["the matrix plugin", "chartjs-chart-matrix"], ["HoverCard", "createHoverCard"],
    ])("a page without %s throws and names it", (_name, global) =>
    {
        const w = window as unknown as Record<string, unknown>;
        const before = w[global];

        delete w[global];

        try
        {
            expect(() => mount()).toThrow(`the heatmap needs ${global}`);
        }
        finally
        {
            w[global] = before;
        }
    });
});

// ============================================================================
// THE MATRIX (M2)
// ============================================================================

describe("the matrix form", () =>
{
    test("a cell for each row and column, with the labels on the axes, and no data for a missing cell", () =>
    {
        mount();

        expect(chart().config.type).toBe("matrix");
        expect(ticks("x")).toEqual(["00:00", "01:00", "02:00"]);
        expect(ticks("y")).toEqual(["Mon", "Tue"]);
        expect(chart().config.options.scales.y.reverse).toBe(true);
        expect(dataset().data).toEqual([
            { x: 0, y: 0, v: 0 }, { x: 1, y: 0, v: 5 }, { x: 2, y: 0, v: 10 },
            { x: 0, y: 1, v: 2.5 }, { x: 1, y: 1, v: null }, { x: 2, y: 1, v: null },
        ]);
        expect(dataset().backgroundColor[4]).toBe("transparent");
        expect(dataset().borderColor[4]).toBe("#dee2e6");
        expect(dataset().borderColor[0]).toBe("transparent");
    });

    test("the canvas is hidden from a screen reader, and the hidden table holds every value", () =>
    {
        mount({ unit: "pages" });

        expect(container.querySelector("canvas")!.getAttribute("aria-hidden")).toBe("true");
        expect(area().getAttribute("role")).toBe("application");
        expect(area().getAttribute("aria-label")).toBe("Pages by hour");

        const rows = Array.from(container.querySelectorAll(".heatmap-table tr"))
            .map((tr) => Array.from(tr.children).map((c) => c.textContent));

        expect(rows).toEqual([
            ["", "00:00", "01:00", "02:00"],
            ["Mon", "0 pages", "5 pages", "10 pages"],
            ["Tue", "2.5 pages", "No data", "No data"],
        ]);
    });

    test("empty rows and columns are an empty grid, whose keys do nothing", () =>
    {
        mount({ rows: [], columns: [], cells: [] });
        area().focus();
        key("ArrowRight");
        key("Enter");

        expect(dataset().data).toEqual([]);
        expect(live()).toBe("");
    });

    test("setCells draws a new chart, and checks the cells", () =>
    {
        const h = mount();

        h.setCells([{ row: "tue", column: "h2", value: 4 }]);

        expect(StandInChart.instances[0].destroyed).toBe(true);
        expect(dataset().data[5]).toEqual({ x: 2, y: 1, v: 4 });
        expect(() => h.setCells([{ row: "x", column: "h0", value: 1 }])).toThrow('it names row "x"');
    });
});

// ============================================================================
// THE CALENDAR (M3)
// ============================================================================

describe("the calendar form", () =>
{
    test("by default, the 53 weeks that end with this week, from Monday, and only the days up to today", () =>
    {
        calendar();

        const labels = ticks("x");

        expect(labels).toHaveLength(53);
        expect(labels[0]).toBe("Mar");
        expect(labels.filter((l) => l !== "")).toEqual(["Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct",
            "Nov", "Dec", "Jan", "Feb", "Mar"]);
        expect(ticks("y")).toEqual(["Mon", "", "Wed", "", "Fri", "", "Sun"]);
        expect(dataset().data).toHaveLength(367);
        expect(dataset().data[366]).toEqual({ x: 52, y: 2, v: null });
    });

    test("the first week names its month only when no month starts in the next two weeks", () =>
    {
        // From Wednesday 18 February; 1 March falls in the second week shown.
        calendar({ start: d(18, 0, 1), end: d(10) });

        expect(ticks("x")).toEqual(["", "Mar", "", ""]);

        mounted.pop()!.destroy();
        calendar({ start: d(4), end: d(29) });

        expect(ticks("x")).toEqual(["Mar", "", "", ""]);
    });

    test("a span from start to end, with the weeks from Sunday", () =>
    {
        calendar({ start: d(4), end: d(15), weekStart: 0, cells: [{ date: d(4), value: 3 }] });

        expect(dataset().data).toHaveLength(12);
        expect(dataset().data[0]).toEqual({ x: 0, y: 3, v: 3 });
        expect(ticks("y")).toEqual(["Sun", "", "Tue", "", "Thu", "", "Sat"]);
    });

    test("a day is counted in the zone", () =>
    {
        // 02:00 UTC on the 10th is 22:00 on Monday the 9th in New York.
        calendar({ start: d(2, 12), end: d(8, 12), timezone: "America/New_York",
            cells: [{ date: d(10, 2), value: 1 }] });

        expect(dataset().data.find((p) => p.v === 1)).toBeUndefined();

        mounted.pop()!.destroy();
        calendar({ start: d(2, 12), end: d(9, 12), timezone: "America/New_York",
            cells: [{ date: d(10, 2), value: 1 }] });

        expect(dataset().data.find((p) => p.v === 1)).toEqual({ x: 1, y: 0, v: 1 });
    });

    test("the hidden table has a row per day and a column per week", () =>
    {
        calendar({ start: d(2), end: d(10), cells: [{ date: d(3), value: 4 }] });

        const rows = Array.from(container.querySelectorAll(".heatmap-table tr"))
            .map((tr) => Array.from(tr.children).map((c) => c.textContent));

        expect(rows[0]).toEqual(["Day", "Week of Mon, Mar 2, 2026", "Week of Mon, Mar 9, 2026"]);
        expect(rows[2]).toEqual(["Tue", "4", "No data"]);
        expect(rows[3]).toEqual(["Wed", "No data", ""]);
    });
});

// ============================================================================
// COLORS (M4, M5)
// ============================================================================

describe("colors", () =>
{
    test("continuous: from a light tint at the smallest value to the full tone at the largest", () =>
    {
        mount();

        expect(dataset().backgroundColor.slice(0, 4)).toEqual([
            "rgb(224, 224, 255)", "rgb(112, 112, 255)", "rgb(0, 0, 255)", "rgb(168, 168, 255)",
        ]);

        const ramp = container.querySelector<HTMLElement>(".heatmap-ramp")!;

        expect(ramp.style.background).toContain("rgb(224, 224, 255)");
        expect(Array.from(container.querySelectorAll(".heatmap-legend-value")).map((n) => n.textContent))
            .toEqual(["0", "10"]);
    });

    test("min and max set the domain, and a value past it takes the end color", () =>
    {
        mount({ min: 5, max: 6 });

        expect(dataset().backgroundColor.slice(0, 3)).toEqual(["rgb(224, 224, 255)", "rgb(224, 224, 255)",
            "rgb(0, 0, 255)"]);
    });

    test("the tone picks the token", () =>
    {
        mount({ tone: "success" });

        expect(dataset().backgroundColor[2]).toBe("rgb(0, 255, 0)");
    });

    test("stepped: five even bands by default, each a button with its range", () =>
    {
        mount({ scale: "stepped" });

        expect(bands().map((b) => b.textContent)).toEqual(["below 2", "2 to under 4", "4 to under 6",
            "6 to under 8", "8 and over"]);
        expect(dataset().backgroundColor.slice(0, 4)).toEqual([
            "rgb(224, 224, 255)", "rgb(112, 112, 255)", "rgb(0, 0, 255)", "rgb(168, 168, 255)",
        ]);
    });

    test("stepped with the host's steps", () =>
    {
        mount({ scale: "stepped", steps: [1, 9] });

        expect(bands().map((b) => b.textContent)).toEqual(["below 1", "1 to under 9", "9 and over"]);
        expect(dataset().backgroundColor[1]).toBe("rgb(112, 112, 255)");
    });

    test("a change of theme draws again with the new tokens", async () =>
    {
        mount();
        document.documentElement.style.setProperty("--bs-primary-rgb", "255, 0, 0");
        document.documentElement.setAttribute("data-bs-theme", "dark");
        await Promise.resolve();

        expect(StandInChart.instances).toHaveLength(2);
        expect(dataset().backgroundColor[2]).toBe("rgb(255, 0, 0)");
    });
});

// ============================================================================
// THE FILTER (M6)
// ============================================================================

describe("the filter", () =>
{
    test("a band shows only its cells, tells the host, and a second press clears it", () =>
    {
        const onFilter = vi.fn();
        const h = mount({ scale: "stepped", onFilter });
        const heard = vi.fn();

        h.on("filter", heard);
        bands()[1].click();

        expect(onFilter).toHaveBeenLastCalledWith({ min: 2, max: 4 });
        expect(heard).toHaveBeenLastCalledWith({ min: 2, max: 4 });
        expect(bands()[1].getAttribute("aria-pressed")).toBe("true");
        expect(dataset().backgroundColor.slice(0, 4)).toEqual([
            "rgba(224, 224, 255, 0.15)", "rgba(112, 112, 255, 0.15)", "rgba(0, 0, 255, 0.15)",
            "rgb(168, 168, 255)",
        ]);
        expect(h.getState()).toEqual({ filter: { min: 2, max: 4 } });

        bands()[1].click();

        expect(onFilter).toHaveBeenLastCalledWith(null);
        expect(bands()[1].getAttribute("aria-pressed")).toBe("false");
    });

    test("setFilter and setState filter by any range, without telling the host", () =>
    {
        const onFilter = vi.fn();
        const h = mount({ onFilter });

        h.setFilter({ min: 5 });
        expect(dataset().backgroundColor[0]).toBe("rgba(224, 224, 255, 0.15)");
        expect(dataset().backgroundColor[1]).toBe("rgb(112, 112, 255)");

        h.setState({ filter: null });
        expect(h.getFilter()).toBeNull();
        expect(onFilter).not.toHaveBeenCalled();
        expect(() => h.setFilter({ min: 4, max: 2 })).toThrow("min below max");
    });
});

// ============================================================================
// KEYBOARD, CARD AND SELECTION (M7 to M10)
// ============================================================================

describe("keyboard, card and selection", () =>
{
    test("the arrows move the ring, read the cell out and open its card", () =>
    {
        mount({ unit: "pages" });
        area().focus();

        expect(live()).toBe("Mon, 00:00: 0 pages");

        key("ArrowRight");
        key("ArrowDown");

        expect(live()).toBe("Tue, 01:00: No data");

        const ring = container.querySelector<HTMLElement>(".heatmap-ring")!;

        expect(ring.hidden).toBe(false);
        expect([ring.style.left, ring.style.top]).toEqual(["20px", "20px"]);

        vi.advanceTimersByTime(300);
        expect(document.querySelector(".hovercard-title")!.textContent).toBe("No data");
        expect(document.querySelector(".hovercard")!.textContent).toContain("Tue, 01:00");
    });

    test("Home, End and Ctrl with them go to the ends, and an edge stops a move", () =>
    {
        mount();
        area().focus();

        key("End");
        expect(live()).toBe("Mon, 02:00: 10");
        key("ArrowRight");
        expect(live()).toBe("Mon, 02:00: 10");
        key("End", { ctrlKey: true });
        expect(live()).toBe("Tue, 02:00: No data");
        key("Home");
        expect(live()).toBe("Tue, 00:00: 2.5");
        key("Home", { ctrlKey: true });
        expect(live()).toBe("Mon, 00:00: 0");
    });

    test("in the calendar a move to a day outside the span stays put", () =>
    {
        calendar({ start: d(4), end: d(12) });
        area().focus();

        expect(live()).toBe("Wed, Mar 4, 2026: No data");
        key("ArrowUp");
        key("ArrowLeft");
        expect(live()).toBe("Wed, Mar 4, 2026: No data");
        key("ArrowRight");
        expect(live()).toBe("Wed, Mar 11, 2026: No data");
    });

    test("Enter and Space select the focused cell, and a click selects the cell under it", () =>
    {
        const onSelect = vi.fn();
        const h = mount({ onSelect });
        const heard = vi.fn();

        h.on("select", heard);
        area().focus();
        key("ArrowRight");
        key("Enter");
        key(" ");
        chart().config.options.onClick(null, [{ index: 3 }]);

        expect(onSelect.mock.calls.map(([c]) => c)).toEqual([
            { row: "mon", column: "h1", value: 5 }, { row: "mon", column: "h1", value: 5 },
            { row: "tue", column: "h0", value: 2.5 },
        ]);
        expect(heard).toHaveBeenCalledTimes(3);
    });

    test("a calendar cell carries its date", () =>
    {
        const onSelect = vi.fn();

        calendar({ start: d(4), end: d(10), cells: [{ date: d(4, 9), value: 2 }], onSelect });
        area().focus();
        key("Enter");

        expect(onSelect).toHaveBeenCalledWith({ date: d(4, 9), value: 2 });
    });

    test("a hover opens the card, and the host's card and words replace the default", () =>
    {
        mount({ describeCell: (c) => ({ title: `Cell ${c.row}` }), format: (v) => `${v}!` });

        chart().config.options.onHover(null, [{ index: 1 }]);
        vi.advanceTimersByTime(300);

        expect(document.querySelector(".hovercard-title")!.textContent).toBe("Cell mon");
        expect(container.querySelector(".heatmap-table tbody td")!.textContent).toBe("0!");
    });

    test("a keydown with no key does nothing", () =>
    {
        mount();
        area().focus();
        area().dispatchEvent(new KeyboardEvent("keydown", { bubbles: true }));
        key("ArrowRight");

        expect(live()).toBe("Mon, 01:00: 5");
    });
});

// ============================================================================
// SURFACE (M12)
// ============================================================================

describe("surface", () =>
{
    test("the figure is named, the slot is the cells, and an unknown channel throws", () =>
    {
        const h = mount();

        expect(h.getElement().tagName).toBe("FIGURE");
        expect(h.getElement().getAttribute("aria-label")).toBe("Pages by hour");

        h.setData("cells", []);
        expect(dataset().data.every((p) => p.v === null)).toBe(true);
        expect(() => h.setData("rows", [])).toThrow('the one slot is "cells"');
        expect(() => h.on("hover", () => undefined)).toThrow('the channels are "select" and "filter"');
    });

    test("on returns an unsubscribe", () =>
    {
        const h = mount({ scale: "stepped" });
        const heard = vi.fn();
        const off = h.on("filter", heard);

        off();
        bands()[0].click();

        expect(heard).not.toHaveBeenCalled();
    });

    test("destroy removes the heatmap and its chart, stops watching the theme, and a second destroy does nothing",
        async () =>
        {
            const h = mount();
            const probe = destroyProbe();

            h.destroy();
            const first = probe.total();
            h.destroy();
            document.documentElement.setAttribute("data-bs-theme", "dark");
            await Promise.resolve();

            expect(first).toBeGreaterThan(0);
            expect(probe.total()).toBe(first);
            expect(chart().destroyed).toBe(true);
            expect(StandInChart.instances).toHaveLength(1);
            expect(container.children.length).toBe(0);
            probe.restore();
        });
});
