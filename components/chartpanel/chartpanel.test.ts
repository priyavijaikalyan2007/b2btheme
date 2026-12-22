/**
 * SPDX-FileCopyrightText: 2026 Priya Vijai Kalyan <priyavijai.kalyan2007@proton.me>
 * SPDX-License-Identifier: MIT
 *
 * TESTS: ChartPanel (ADR-130)
 * Vitest unit tests for the ChartPanel component.
 * Chart.js itself is mocked: tests assert wrapper behaviour, not Chart.js
 * internals.
 */

import { describe, test, expect, beforeEach, afterEach, vi } from "vitest";
import { destroyProbe } from "../../tests/destroy-probe";
// The real HoverCard, which shows a marker's details (ADR-203: a suite tests the dependency it mounts).
import "../hovercard/hovercard";
// The real Slider, the range slider under a zoomable chart.
import "../slider/slider";
// The real Luxon, which reads time strings and zones (Z2, Z4). A test sets window.luxon when it needs it.
import * as luxon from "luxon";

// ============================================================================
// CHART.JS MOCK
// ============================================================================

/** An x scale that spans min to max over pixels 0 to 100, as a drawn scale converts between them. */
interface MockScale
{
    min: number;
    max: number;
    getValueForPixel?: (pixel: number) => number;
    getPixelForValue?: (value: number) => number;
}

function mockScale(r: { min: number; max: number }): MockScale
{
    return { min: r.min, max: r.max, getValueForPixel: (p) => r.min + (p / 100) * (r.max - r.min),
        getPixelForValue: (v) => ((v - r.min) / (r.max - r.min)) * 100 };
}

interface MockChartConfig
{
    type: string;
    data: {
        labels: string[];
        datasets: Array<{
            label: string;
            data: number[];
            borderColor?: string;
            backgroundColor?: string;
            fill?: boolean;
        }>;
    };
    options: Record<string, unknown>;
}

class MockChart
{
    public static instances: MockChart[] = [];
    /** A date adapter, as /lib/chartjs-adapter-luxon sets one. A test replaces it to take it away. */
    public static _adapters: { _date: new (o: object) => { formats(): unknown } } = {
        _date: class { public formats(): unknown { return {}; } },
    };
    public static lastCanvas: HTMLCanvasElement | null = null;
    public static updateAnimateCalls: Array<undefined | string> = [];

    public canvas: HTMLCanvasElement;
    public config: MockChartConfig;
    public destroyed = false;
    public resizes = 0;

    constructor(canvas: HTMLCanvasElement, config: MockChartConfig)
    {
        this.canvas = canvas;
        this.config = config;
        MockChart.lastCanvas = canvas;
        MockChart.instances.push(this);
    }

    public update(mode?: string): void
    {
        MockChart.updateAnimateCalls.push(mode);
    }

    /** The data as Chart.js holds it. A test can shorten a dataset to stand for a downsampled line. */
    public get data(): MockChartConfig["data"]
    {
        return this.config.data;
    }

    public resize(): void
    {
        this.resizes += 1;
    }

    public destroy(): void
    {
        this.destroyed = true;
    }

    public toBase64Image(): string
    {
        return "data:image/png;base64,mock";
    }

    /** The highlighted items, as setActiveElements left them. */
    public active: Array<{ datasetIndex: number; index: number }> = [];

    public tooltip = {
        active: [] as Array<{ datasetIndex: number; index: number }>,
        setActiveElements: (a: Array<{ datasetIndex: number; index: number }>): void => { this.tooltip.active = a; },
    };

    public setActiveElements(a: Array<{ datasetIndex: number; index: number }>): void
    {
        this.active = a;
    }

    public isDatasetVisible(): boolean
    {
        return true;
    }

    /** Redraws without re-reading the data. */
    public renders = 0;

    public render(): void
    {
        this.renders += 1;
    }

    /** The x scale's span, and what chartjs-plugin-zoom adds to a chart, for a zoomable chart. */
    /** The span a new chart starts at. A test sets it before it makes the chart. */
    public static span = { min: 0, max: 100 };
    public scales: { x: MockScale } = { x: mockScale(MockChart.span) };
    public initial = { ...MockChart.span };
    public zooms: Array<{ min: number; max: number }> = [];
    public zoomResets = 0;
    /** True while a pan or a brush is under way, as the plugin reports it. */
    public panning = false;

    public zoomScale(_id: string, r: { min: number; max: number }): void
    {
        this.zooms.push(r);
        this.scales.x = mockScale(r);
    }

    public resetZoom(): void
    {
        this.zoomResets += 1;
        this.scales.x = mockScale(this.initial);
    }

    public getInitialScaleBounds(): Record<string, { min: number; max: number }>
    {
        return { x: { ...this.initial } };
    }

    public isZoomingOrPanning(): boolean
    {
        return this.panning;
    }

    /** One element for each value, 10 px apart. */
    public getDatasetMeta(i: number): { data: Array<{ x: number; y: number;
        tooltipPosition: () => { x: number; y: number } }> }
    {
        const data = (this.config.data.datasets[i]?.data ?? []) as unknown[];
        return { data: data.map((_, j) => ({ x: j * 10, y: 5, tooltipPosition: () => ({ x: j * 10, y: 5 }) })) };
    }

    public static reset(): void
    {
        MockChart.instances = [];
        MockChart.lastCanvas = null;
        MockChart.updateAnimateCalls = [];
        MockChart.span = { min: 0, max: 100 };
    }
}

function installMockChart(): void
{
    (window as unknown as Record<string, unknown>)["Chart"] = MockChart;
}

function uninstallMockChart(): void
{
    delete (window as unknown as Record<string, unknown>)["Chart"];
}

// ============================================================================
// HELPERS
// ============================================================================

let container: HTMLElement;

beforeEach(() =>
{
    container = document.createElement("div");
    container.id = "chart-test-container";
    Object.defineProperty(container, "clientWidth", { value: 400 });
    Object.defineProperty(container, "clientHeight", { value: 200 });
    document.body.appendChild(container);
    MockChart.reset();
    installMockChart();
});

afterEach(() =>
{
    container.remove();
    uninstallMockChart();
    document.documentElement.removeAttribute("data-bs-theme");
});

// Late import so window.Chart stub setup doesn't matter here, but we
// re-import in tests below where we need to verify missing-Chart behaviour.
async function loadModule(): Promise<typeof import("./chartpanel")>
{
    return await import("./chartpanel");
}

// ============================================================================
// LITERATE ERROR — missing window.Chart
// ============================================================================

describe("ChartPanel literate error", () =>
{
    test("MissingChartGlobal_RendersLiterateError_AndDoesNotThrow",
        async () =>
    {
        uninstallMockChart();
        const { createChartPanel } = await loadModule();
        const handle = createChartPanel({
            container,
            kind: "bar",
            ariaLabel: "demo",
            categories: ["A"],
            series: [{ id: "s", label: "S", data: [1] }],
        });
        const root = handle.getRootElement();
        expect(root).not.toBeNull();
        expect(root!.querySelector(".chartpanel-error")).not.toBeNull();
        expect(root!.textContent || "").toMatch(/Chart\.js/i);
        handle.destroy();
    });
});

// ============================================================================
// FACTORY + CANVAS
// ============================================================================

describe("ChartPanel factory", () =>
{
    test("CreateChartPanel_BarKind_MountsCanvasAndCallsChart",
        async () =>
    {
        const { createChartPanel } = await loadModule();
        const handle = createChartPanel({
            container,
            kind: "bar",
            ariaLabel: "Bar demo",
            categories: ["Mon", "Tue"],
            series: [{ id: "v", label: "Visits", data: [10, 20] }],
        });
        expect(container.querySelector(".chartpanel")).not.toBeNull();
        expect(container.querySelector("canvas")).not.toBeNull();
        expect(MockChart.instances.length).toBe(1);
        expect(MockChart.instances[0].config.type).toBe("bar");
        expect(MockChart.instances[0].config.data.labels).toEqual(
            ["Mon", "Tue"]);
        handle.destroy();
    });

    test("CreateChartPanel_Height_SetsTheRootHeight_AndAbsentLeavesItToCss", async () =>
    {
        const { createChartPanel } = await loadModule();
        const base = { kind: "bar" as const, ariaLabel: "Bar demo", categories: ["Mon"],
            series: [{ id: "v", label: "Visits", data: [10] }] };
        const sized = createChartPanel({ ...base, container, height: "240px" });

        expect(container.querySelector<HTMLElement>(".chartpanel")!.style.height).toBe("240px");
        sized.destroy();

        const plain = createChartPanel({ ...base, container });
        expect(container.querySelector<HTMLElement>(".chartpanel")!.style.height).toBe("");
        plain.destroy();
    });

    test("CreateChartPanel_LineKind_MapsToLineType", async () =>
    {
        const { createChartPanel } = await loadModule();
        const handle = createChartPanel({
            container,
            kind: "line",
            ariaLabel: "Line demo",
            categories: ["1", "2"],
            series: [{ id: "s", label: "S", data: [1, 2] }],
        });
        expect(MockChart.instances[0].config.type).toBe("line");
        // Line has fill: false on the dataset
        expect(MockChart.instances[0].config.data.datasets[0].fill)
            .toBe(false);
        handle.destroy();
    });

    test("CreateChartPanel_AreaKind_MapsToLineWithFill", async () =>
    {
        const { createChartPanel } = await loadModule();
        const handle = createChartPanel({
            container,
            kind: "area",
            ariaLabel: "Area demo",
            categories: ["1", "2"],
            series: [{ id: "s", label: "S", data: [1, 2] }],
        });
        expect(MockChart.instances[0].config.type).toBe("line");
        expect(MockChart.instances[0].config.data.datasets[0].fill)
            .toBe(true);
        handle.destroy();
    });

    test("CreateChartPanel_SparklineKind_HidesAxesAndLegend",
        async () =>
    {
        const { createChartPanel } = await loadModule();
        const handle = createChartPanel({
            container,
            kind: "sparkline",
            ariaLabel: "spark",
            categories: ["1", "2"],
            series: [{ id: "s", label: "S", data: [1, 2] }],
        });
        const opts = MockChart.instances[0].config.options as Record<
            string, unknown>;
        const plugins = opts.plugins as Record<string, unknown>;
        expect((plugins.legend as Record<string, unknown>).display)
            .toBe(false);
        const scales = opts.scales as Record<string, Record<
            string, unknown>>;
        expect(scales.x.display).toBe(false);
        expect(scales.y.display).toBe(false);
        handle.destroy();
    });
});

// ============================================================================
// ARIA + FALLBACK TABLE
// ============================================================================

describe("ChartPanel accessibility", () =>
{
    test("AriaLabel_AppliedToRoot", async () =>
    {
        const { createChartPanel } = await loadModule();
        const handle = createChartPanel({
            container,
            kind: "bar",
            ariaLabel: "Quarterly visits",
            categories: ["Q1"],
            series: [{ id: "v", label: "Visits", data: [10] }],
        });
        expect(handle.getRootElement()!.getAttribute("aria-label"))
            .toBe("Quarterly visits");
        handle.destroy();
    });

    test("FallbackTable_RenderedByDefault_AndContainsData", async () =>
    {
        const { createChartPanel } = await loadModule();
        const handle = createChartPanel({
            container,
            kind: "bar",
            ariaLabel: "demo",
            categories: ["A", "B"],
            series: [{ id: "v", label: "Visits", data: [10, 20] }],
        });
        const table = handle.getRootElement()!.querySelector("table");
        expect(table).not.toBeNull();
        expect(table?.classList.contains("chartpanel-sr-table"))
            .toBe(true);
        const cells = table!.querySelectorAll("td");
        const cellText = Array.from(cells).map(c => c.textContent);
        expect(cellText).toContain("10");
        expect(cellText).toContain("20");
        handle.destroy();
    });

    test("FallbackTable_DisabledByOption_OmitsTable", async () =>
    {
        const { createChartPanel } = await loadModule();
        const handle = createChartPanel({
            container,
            kind: "bar",
            ariaLabel: "demo",
            fallbackTable: false,
            categories: ["A"],
            series: [{ id: "v", label: "V", data: [1] }],
        });
        expect(handle.getRootElement()!.querySelector("table")).toBeNull();
        handle.destroy();
    });
});

// ============================================================================
// STATES
// ============================================================================

describe("ChartPanel states", () =>
{
    test("LoadingState_RendersSkeleton_AndDefersChart", async () =>
    {
        const { createChartPanel } = await loadModule();
        const handle = createChartPanel({
            container,
            kind: "bar",
            state: "loading",
            ariaLabel: "demo",
            categories: ["A"],
            series: [],
        });
        expect(handle.getRootElement()!
            .querySelector(".chartpanel-skeleton")).not.toBeNull();
        expect(MockChart.instances.length).toBe(0);
        handle.destroy();
    });

    test("EmptyState_RendersEmptyText_NoChart", async () =>
    {
        const { createChartPanel } = await loadModule();
        const handle = createChartPanel({
            container,
            kind: "bar",
            state: "empty",
            emptyText: "Nothing here yet",
            ariaLabel: "demo",
            categories: [],
            series: [],
        });
        const empty = handle.getRootElement()!
            .querySelector(".chartpanel-empty");
        expect(empty?.textContent).toBe("Nothing here yet");
        expect(MockChart.instances.length).toBe(0);
        handle.destroy();
    });

    test("ErrorState_RendersErrorText", async () =>
    {
        const { createChartPanel } = await loadModule();
        const handle = createChartPanel({
            container,
            kind: "bar",
            state: "error",
            errorText: "Backend timeout",
            ariaLabel: "demo",
            categories: [],
            series: [],
        });
        const err = handle.getRootElement()!
            .querySelector(".chartpanel-error");
        expect(err?.textContent).toContain("Backend timeout");
        handle.destroy();
    });

    test("SetState_LoadingToReady_CreatesChart", async () =>
    {
        const { createChartPanel } = await loadModule();
        const handle = createChartPanel({
            container,
            kind: "bar",
            state: "loading",
            ariaLabel: "demo",
            categories: ["A"],
            series: [{ id: "v", label: "V", data: [1] }],
        });
        expect(MockChart.instances.length).toBe(0);
        handle.setState("ready");
        expect(MockChart.instances.length).toBe(1);
        handle.destroy();
    });

    test("SetState_ReadyToError_DestroysChart", async () =>
    {
        const { createChartPanel } = await loadModule();
        const handle = createChartPanel({
            container,
            kind: "bar",
            ariaLabel: "demo",
            categories: ["A"],
            series: [{ id: "v", label: "V", data: [1] }],
        });
        const inst = MockChart.instances[0];
        handle.setState("error", "x");
        expect(inst.destroyed).toBe(true);
        handle.destroy();
    });
});

// ============================================================================
// setData semantics
// ============================================================================

describe("ChartPanel setData", () =>
{
    test("SetData_SameSeriesIds_UpdatesWithoutAnimation", async () =>
    {
        const { createChartPanel } = await loadModule();
        const handle = createChartPanel({
            container,
            kind: "bar",
            ariaLabel: "demo",
            categories: ["A"],
            series: [{ id: "v", label: "V", data: [1] }],
        });
        const inst = MockChart.instances[0];
        MockChart.updateAnimateCalls = [];
        handle.setData(["A", "B"],
            [{ id: "v", label: "V", data: [10, 20] }]);
        expect(MockChart.updateAnimateCalls.length).toBe(1);
        // "none" tells Chart.js to skip animation
        expect(MockChart.updateAnimateCalls[0]).toBe("none");
        // No new instance created
        expect(MockChart.instances.length).toBe(1);
        expect(inst.config.data.labels).toEqual(["A", "B"]);
        expect(inst.config.data.datasets[0].data).toEqual([10, 20]);
        handle.destroy();
    });

    test("SetData_DifferentSeriesIds_RebuildsChart", async () =>
    {
        const { createChartPanel } = await loadModule();
        const handle = createChartPanel({
            container,
            kind: "bar",
            ariaLabel: "demo",
            categories: ["A"],
            series: [{ id: "v", label: "V", data: [1] }],
        });
        const first = MockChart.instances[0];
        handle.setData(["A"],
            [{ id: "different", label: "D", data: [2] }]);
        expect(first.destroyed).toBe(true);
        expect(MockChart.instances.length).toBe(2);
        handle.destroy();
    });
});

// ============================================================================
// THEME OBSERVER
// ============================================================================

describe("ChartPanel reduced motion", () =>
{
    function stubReducedMotion(reduce: boolean): () => void
    {
        const original = window.matchMedia;
        window.matchMedia = ((q: string) => ({
            matches: reduce && q === "(prefers-reduced-motion: reduce)",
            media: q,
            addEventListener: () => undefined,
            removeEventListener: () => undefined,
        })) as unknown as typeof window.matchMedia;
        return () => { window.matchMedia = original; };
    }

    async function firstChartAnimation(reduce: boolean): Promise<unknown>
    {
        const restore = stubReducedMotion(reduce);
        try
        {
            const { createChartPanel } = await loadModule();
            const handle = createChartPanel({
                container,
                kind: "line",
                ariaLabel: "demo",
                categories: ["A"],
                series: [{ id: "v", label: "V", data: [1] }],
            });
            const animation = MockChart.instances[0].config.options.animation;
            handle.destroy();
            return animation;
        }
        finally
        {
            restore();
        }
    }

    test("Build_ReducedMotion_DisablesAnimation", async () =>
    {
        expect(await firstChartAnimation(true)).toBe(false);
    });

    test("Build_NoPreference_KeepsChartJsDefaultAnimation", async () =>
    {
        expect(await firstChartAnimation(false)).toBeUndefined();
    });
});

describe("ChartPanel theme observer", () =>
{
    test("DataBsThemeChange_TriggersChartUpdate", async () =>
    {
        const { createChartPanel } = await loadModule();
        const handle = createChartPanel({
            container,
            kind: "bar",
            ariaLabel: "demo",
            categories: ["A"],
            series: [{ id: "v", label: "V", data: [1] }],
        });
        MockChart.updateAnimateCalls = [];
        document.documentElement.setAttribute("data-bs-theme", "dark");
        // MutationObserver is async; wait a microtask.
        await Promise.resolve();
        await new Promise(r => setTimeout(r, 0));
        expect(MockChart.updateAnimateCalls.length).toBeGreaterThan(0);
        handle.destroy();
    });
});

// ============================================================================
// HANDLE METHODS
// ============================================================================

describe("ChartPanel handle methods", () =>
{
    test("Resize_DoesNotThrow", async () =>
    {
        const { createChartPanel } = await loadModule();
        const handle = createChartPanel({
            container,
            kind: "bar",
            ariaLabel: "demo",
            categories: ["A"],
            series: [{ id: "v", label: "V", data: [1] }],
        });
        const chart = MockChart.instances[MockChart.instances.length - 1];
        const before = chart.resizes;

        handle.resize();

        // `MockChart` has counted resizes since it was written and
        // nothing had read the counter. The claim is that the panel
        // forwards to Chart.js — surviving the call would also hold
        // for a `resize()` that did nothing at all.
        expect(chart.resizes).toBe(before + 1);
        handle.destroy();
    });

    test("ExportPNG_ReturnsBlob", async () =>
    {
        // Stub canvas.toBlob since jsdom doesn't paint pixels.
        HTMLCanvasElement.prototype.toBlob = function(cb: BlobCallback): void
        {
            cb(new Blob(["mock"], { type: "image/png" }));
        };
        const { createChartPanel } = await loadModule();
        const handle = createChartPanel({
            container,
            kind: "bar",
            ariaLabel: "demo",
            categories: ["A"],
            series: [{ id: "v", label: "V", data: [1] }],
        });
        const blob = await handle.exportPNG();
        expect(blob).toBeInstanceOf(Blob);
        expect(blob.type).toBe("image/png");
        handle.destroy();
    });

    test("Destroy_DestroysChart_AndDetachesRoot", async () =>
    {
        const { createChartPanel } = await loadModule();
        const handle = createChartPanel({
            container,
            kind: "bar",
            ariaLabel: "demo",
            categories: ["A"],
            series: [{ id: "v", label: "V", data: [1] }],
        });
        const inst = MockChart.instances[0];
        handle.destroy();
        expect(inst.destroyed).toBe(true);
        expect(container.querySelector(".chartpanel")).toBeNull();
    });

    test("Destroy_Twice_NoThrow", async () =>
    {
        const { createChartPanel } = await loadModule();
        const handle = createChartPanel({
            container,
            kind: "bar",
            ariaLabel: "demo",
            categories: ["A"],
            series: [{ id: "v", label: "V", data: [1] }],
        });
        const probe = destroyProbe();

        handle.destroy();
        const first = probe.total();
        handle.destroy();

        expect(first).toBeGreaterThan(0);
        expect(probe.total()).toBe(first);
        probe.restore();
    });

    test("DestroyMany_NoMemoryLeak_OneInstancePerCall", async () =>
    {
        const { createChartPanel } = await loadModule();
        const handles = [];
        for (let i = 0; i < 10; i += 1)
        {
            handles.push(createChartPanel({
                container,
                kind: "bar",
                ariaLabel: "demo",
                categories: ["A"],
                series: [{ id: "v", label: "V", data: [i] }],
            }));
        }
        expect(MockChart.instances.length).toBe(10);
        handles.forEach(h => h.destroy());
        for (let i = 0; i < 10; i += 1)
        {
            expect(MockChart.instances[i].destroyed).toBe(true);
        }
    });
});

// ============================================================================
// INTENT PALETTE
// ============================================================================

describe("ChartPanel intent palette", () =>
{
    test("IntentPrimary_AppliesNonEmptyColor", async () =>
    {
        const { createChartPanel } = await loadModule();
        const handle = createChartPanel({
            container,
            kind: "bar",
            ariaLabel: "demo",
            categories: ["A"],
            series: [{ id: "v", label: "V", data: [1],
                intent: "primary" }],
        });
        const ds = MockChart.instances[0].config.data.datasets[0];
        // Some non-empty colour string should be set (resolved from
        // CSS var; jsdom may return empty string, in which case the
        // wrapper falls back to a hard-coded safe value).
        expect(typeof ds.backgroundColor).toBe("string");
        expect((ds.backgroundColor as string).length).toBeGreaterThan(0);
        handle.destroy();
    });

    test("MultipleSeries_NoIntent_GetDistinctColors", async () =>
    {
        const { createChartPanel } = await loadModule();
        const handle = createChartPanel({
            container,
            kind: "line",
            ariaLabel: "demo",
            categories: ["A"],
            series: [
                { id: "a", label: "A", data: [1] },
                { id: "b", label: "B", data: [2] },
                { id: "c", label: "C", data: [3] },
            ],
        });
        const dsList = MockChart.instances[0].config.data.datasets;
        const colours = dsList.map(d => d.borderColor);
        expect(new Set(colours).size).toBe(3);
        handle.destroy();
    });
});

// ============================================================================
// EXPAND (TOUCH_EXPERIENCE.md section 6.5, #181)
// ============================================================================

describe("ChartPanel expand", () =>
{
    async function make(extra: Record<string, unknown> = {})
    {
        const { createChartPanel } = await loadModule();
        return createChartPanel({
            container,
            kind: "bar",
            ariaLabel: "Quarterly visits",
            categories: ["Q1", "Q2"],
            series: [{ id: "v", label: "Visits", data: [10, 20] }],
            ...extra,
        });
    }

    const button = (h: { getRootElement(): HTMLElement | null }): HTMLButtonElement | null =>
        h.getRootElement()!.querySelector<HTMLButtonElement>(".chartpanel-expand");

    test("a chart has an expand button by default, beside the image and not inside it", async () =>
    {
        const handle = await make();
        const btn = button(handle)!;
        const root = handle.getRootElement()!;

        expect(btn.getAttribute("aria-label")).toBe("Expand the chart");
        expect(btn.getAttribute("aria-expanded")).toBe("false");
        expect(root.getAttribute("role")).toBe("figure");
        const img = root.querySelector(".chartpanel-canvas-wrap")!;
        expect(img.getAttribute("role")).toBe("img");
        expect(img.getAttribute("aria-label")).toBe("Quarterly visits");
        expect(img.contains(btn)).toBe(false);
        handle.destroy();
    });

    test("a sparkline and expandable false have no button, and expand throws", async () =>
    {
        const spark = await make({ kind: "sparkline" });
        const off = await make({ expandable: false });

        expect(button(spark)).toBeNull();
        expect(button(off)).toBeNull();
        expect(() => spark.expand()).toThrow(/\[ChartPanel\] expand\(\) needs an expandable chart/);
        expect(() => off.expand()).toThrow(/expandable: false/);
        spark.destroy();
        off.destroy();
    });

    test("a click expands the chart, clears the inline height and resizes it, and a second click closes it",
        async () =>
    {
        const handle = await make({ height: "240px" });
        const root = handle.getRootElement()!;
        const btn = button(handle)!;
        const chart = MockChart.instances[MockChart.instances.length - 1];
        const before = chart.resizes;

        btn.click();

        expect(handle.isExpanded()).toBe(true);
        expect(root.classList.contains("chartpanel--expanded")).toBe(true);
        expect(root.style.height).toBe("");
        expect(btn.getAttribute("aria-label")).toBe("Close the expanded chart");
        expect(btn.getAttribute("aria-expanded")).toBe("true");
        expect(chart.resizes).toBe(before + 1);

        btn.click();

        expect(handle.isExpanded()).toBe(false);
        expect(root.classList.contains("chartpanel--expanded")).toBe(false);
        expect(root.style.height).toBe("240px");
        expect(btn.getAttribute("aria-label")).toBe("Expand the chart");
        expect(chart.resizes).toBe(before + 2);
        handle.destroy();
    });

    test("Escape closes an expanded chart, keeps focus on the button, and does not reach the page", async () =>
    {
        const handle = await make();
        const btn = button(handle)!;
        const heard: string[] = [];
        const onKey = (e: KeyboardEvent): void => { heard.push(e.key); };
        document.addEventListener("keydown", onKey);

        handle.expand();
        expect(document.activeElement).toBe(btn);
        btn.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape", bubbles: true, cancelable: true }));
        document.removeEventListener("keydown", onKey);

        expect(handle.isExpanded()).toBe(false);
        expect(document.activeElement).toBe(btn);
        expect(heard).toEqual([]);
        handle.destroy();
    });

    test("Escape closes an expanded chart when the focus has left the button, and only while expanded",
        async () =>
    {
        // A click on the canvas sends the focus to the body.
        const handle = await make();
        const heard: string[] = [];
        const onKey = (e: KeyboardEvent): void => { heard.push(e.key); };
        document.addEventListener("keydown", onKey);
        const escape = (): void =>
        {
            document.body.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape", bubbles: true }));
        };

        handle.expand();
        button(handle)!.blur();
        escape();
        expect(handle.isExpanded()).toBe(false);
        expect(heard).toEqual([]);
        escape();
        document.removeEventListener("keydown", onKey);

        expect(heard).toEqual(["Escape"]);
        handle.destroy();
    });

    test("destroy while expanded stops listening for Escape", async () =>
    {
        const handle = await make();
        const heard: string[] = [];
        const onKey = (e: KeyboardEvent): void => { heard.push(e.key); };
        document.addEventListener("keydown", onKey);

        handle.expand();
        handle.destroy();
        document.body.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape", bubbles: true }));
        document.removeEventListener("keydown", onKey);

        expect(heard).toEqual(["Escape"]);
    });

    test("Escape on a chart that is not expanded is left to the page", async () =>
    {
        const handle = await make();
        const btn = button(handle)!;
        const heard: string[] = [];
        const onKey = (e: KeyboardEvent): void => { heard.push(e.key); };
        document.addEventListener("keydown", onKey);

        btn.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape", bubbles: true }));
        document.removeEventListener("keydown", onKey);

        expect(heard).toEqual(["Escape"]);
        handle.destroy();
    });

    test("a keydown with no key throws nothing, and Escape still closes", async () =>
    {
        // #283. Chrome sends a keydown with no key when a person picks a browser autofill entry.
        const keyless: unknown[] = [];
        const onKeylessError = (ev: ErrorEvent): void => { keyless.push(ev.error); ev.preventDefault(); };
        window.addEventListener("error", onKeylessError);
        const handle = await make();
        const btn = button(handle)!;
        handle.expand();

        btn.dispatchEvent(new Event("keydown", { bubbles: true }));
        window.removeEventListener("error", onKeylessError);

        expect(keyless).toEqual([]);
        btn.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape", bubbles: true }));
        expect(handle.isExpanded()).toBe(false);
        handle.destroy();
    });
});

// ============================================================================
// LARGE DATA (#347)
// ============================================================================

describe("ChartPanel large data", () =>
{
    /** A series of `n` values, 1, 2, 3 and so on. */
    function series(id: string, n: number): { id: string; label: string; data: number[] }
    {
        return { id, label: "Series " + id, data: Array.from({ length: n }, (_, i) => i + 1) };
    }

    function categories(n: number): string[]
    {
        return Array.from({ length: n }, (_, i) => "c" + i);
    }

    async function make(kind: "bar" | "line", n: number, count = 1): Promise<ReturnType<
        typeof import("./chartpanel")["createChartPanel"]>>
    {
        const { createChartPanel } = await loadModule();
        const list = Array.from({ length: count }, (_, i) => series("s" + i, n));
        return createChartPanel({ container, kind, ariaLabel: "demo", categories: categories(n), series: list });
    }

    function table(handle: { getRootElement(): HTMLElement | null }): HTMLTableElement
    {
        return handle.getRootElement()!.querySelector("table.chartpanel-sr-table") as HTMLTableElement;
    }

    function dataset(i = 0): Record<string, unknown>
    {
        return MockChart.instances[0].config.data.datasets[i] as unknown as Record<string, unknown>;
    }

    test("a table of 1000 values lists every value", async () =>
    {
        const handle = await make("bar", 500, 2);

        expect(table(handle).querySelectorAll("td").length).toBe(1000);
        expect(table(handle).querySelector("caption")).toBeNull();
        handle.destroy();
    });

    test("a table of more than 1000 values lists a summary of each series", async () =>
    {
        const handle = await make("bar", 1001);
        const rows = Array.from(table(handle).querySelectorAll("tr"))
            .map(tr => Array.from(tr.children).map(c => c.textContent));

        expect(table(handle).querySelector("caption")!.textContent)
            .toBe("A summary of each series. The chart has 1001 values, too many to list.");
        expect(rows).toEqual([
            ["Series", "Points", "Lowest", "Highest", "Mean", "First", "Last"],
            ["Series s0", "1001", "1", "1001", "501", "1", "1001"],
        ]);
        handle.destroy();
    });

    test("the summary counts all the series together", async () =>
    {
        const handle = await make("bar", 400, 3);

        expect(table(handle).querySelectorAll("tbody tr").length).toBe(3);
        expect(table(handle).querySelector("caption")!.textContent).toContain("1200 values");
        handle.destroy();
    });

    test("the summary leaves out a gap and rounds the mean", async () =>
    {
        const { createChartPanel } = await loadModule();
        const data = [...Array.from({ length: 1000 }, () => 1), Number.NaN, 2];
        const handle = createChartPanel({ container, kind: "line", ariaLabel: "demo",
            categories: categories(1002), series: [{ id: "g", label: "Gappy", data }] });
        const cells = Array.from(table(handle).querySelectorAll("tbody td")).map(c => c.textContent);

        expect(cells).toEqual(["1001", "1", "2", "1", "1", "2"]);
        handle.destroy();
    });

    test("setData moves between the full table and the summary", async () =>
    {
        const handle = await make("bar", 10);

        handle.setData(categories(2000), [series("s0", 2000)]);
        expect(table(handle).querySelector("caption")).not.toBeNull();
        handle.setData(categories(3), [series("s0", 3)]);
        expect(table(handle).querySelector("caption")).toBeNull();
        expect(table(handle).querySelectorAll("td").length).toBe(3);
        handle.destroy();
    });

    test("a chart of 2000 values animates, and one of more does not", async () =>
    {
        const small = await make("line", 1000, 2);
        expect(MockChart.instances[0].config.options.animation).toBeUndefined();
        small.destroy();
        MockChart.reset();

        const large = await make("line", 667, 3);
        expect(MockChart.instances[0].config.options.animation).toBe(false);
        large.destroy();
    });

    test("a line of 2000 points has dots and a curve, and one of more has neither", async () =>
    {
        const handle = await make("line", 2000);
        expect([dataset().pointRadius, dataset().tension]).toEqual([2, 0.35]);
        handle.destroy();
        MockChart.reset();

        const dense = await make("line", 2001);
        expect([dataset().pointRadius, dataset().tension, dataset().pointHoverRadius]).toEqual([0, 0, 4]);
        dense.destroy();
    });

    test("the dots go only from the dense series", async () =>
    {
        const { createChartPanel } = await loadModule();
        const handle = createChartPanel({ container, kind: "line", ariaLabel: "demo", categories: categories(2001),
            series: [series("long", 2001), { id: "short", label: "Short", data: [1, 2, 3] }] });

        expect([dataset(0).pointRadius, dataset(1).pointRadius]).toEqual([0, 2]);
        handle.destroy();
    });
});

// ============================================================================
// KINDS (31.4.1)
// ============================================================================

type Opts = Parameters<typeof import("./chartpanel")["createChartPanel"]>[0];
type Handle = ReturnType<typeof import("./chartpanel")["createChartPanel"]>;

/** Mounts a chart with the given options over a bar chart of two categories. */
async function mount(extra: Partial<Opts>): Promise<Handle>
{
    const { createChartPanel } = await loadModule();
    return createChartPanel({ container, kind: "bar", ariaLabel: "demo", categories: ["A", "B"],
        series: [{ id: "v", label: "Visits", data: [10, 20] }], ...extra } as Opts);
}

function config(n = 0): { type: string; data: { labels: string[]; datasets: Array<Record<string, unknown>> };
    options: Record<string, any>; plugins: Array<Record<string, any>> }
{
    return MockChart.instances[n].config as never;
}

/** A context that records what a plugin writes. */
function fakeContext(): { texts: string[]; ctx: Record<string, unknown> }
{
    const texts: string[] = [];
    const ctx = { save: () => undefined, restore: () => undefined, fillText: (t: string) => { texts.push(t); } };
    return { texts, ctx };
}

/** Runs a plugin hook over the mock chart, as Chart.js would after drawing. */
function runPlugin(id: string, hook: string): string[]
{
    const chart = MockChart.instances[0];
    const plugin = config().plugins.find(p => p.id === id)!;
    const { texts, ctx } = fakeContext();
    plugin[hook]({ ctx, chartArea: { left: 0, right: 100, top: 0, bottom: 50 },
        getDatasetMeta: (i: number) => chart.getDatasetMeta(i), isDatasetVisible: () => true });
    return texts;
}

describe("ChartPanel kinds", () =>
{
    test.each([
        ["pie", "pie"], ["donut", "doughnut"], ["polar", "polarArea"], ["radar", "radar"],
        ["waterfall", "bar"], ["combo", "bar"],
    ])("kind %s draws as the Chart.js type %s", async (kind, type) =>
    {
        const handle = await mount({ kind: kind as Opts["kind"] });
        expect(config().type).toBe(type);
        handle.destroy();
    });

    test.each([["scatter", "scatter"], ["bubble", "bubble"]])("kind %s draws as the Chart.js type %s",
        async (kind, type) =>
        {
            const handle = await mount({ kind: kind as Opts["kind"], categories: [],
                series: [{ id: "p", label: "P", points: [{ x: 1, y: 2, r: 3 }] }] });
            expect(config().type).toBe(type);
            handle.destroy();
        });

    test("a pie colors each slice, shows a legend for one series, and has no axes", async () =>
    {
        const handle = await mount({ kind: "pie", categories: ["A", "B", "C", "D", "E"],
            series: [{ id: "v", label: "V", data: [1, 2, 3, 4, 5], intent: "danger" }] });
        const colours = config().data.datasets[0].backgroundColor as string[];

        expect(colours).toHaveLength(5);
        expect(new Set(colours).size).toBe(5);
        expect(config().options.plugins.legend.display).toBe(true);
        expect(config().options.scales).toEqual({});
        handle.destroy();
    });

    test("a donut has a hole, draws its center label, and its label says it", async () =>
    {
        const handle = await mount({ kind: "donut", centerLabel: "Total 30" });

        expect(config().options.cutout).toBe("60%");
        expect(runPlugin("chartpanelCenterLabel", "afterDraw")).toEqual(["Total 30"]);
        expect(handle.getRootElement()!.querySelector(".chartpanel-canvas-wrap")!.getAttribute("aria-label"))
            .toBe("demo. Total 30");
        handle.destroy();
    });

    test("a pie ignores a center label", async () =>
    {
        const handle = await mount({ kind: "pie", centerLabel: "Total" });
        expect(config().plugins).toEqual([]);
        handle.destroy();
    });

    test("radar and polar charts have one round axis", async () =>
    {
        const radar = await mount({ kind: "radar", yAxis: { min: 0, max: 5 } });
        expect(Object.keys(config().options.scales)).toEqual(["r"]);
        expect([config().options.scales.r.min, config().options.scales.r.max]).toEqual([0, 5]);
        radar.destroy();
        MockChart.reset();

        const polar = await mount({ kind: "polar" });
        expect(Object.keys(config().options.scales)).toEqual(["r"]);
        polar.destroy();
    });

    test("a scatter chart places its points on two number axes", async () =>
    {
        const handle = await mount({ kind: "scatter", categories: [], xAxis: { label: "Load" },
            series: [{ id: "p", label: "Hosts", points: [{ x: 1, y: 2 }, { x: 3, y: 4, r: 9 }] }] });

        expect(config().data.datasets[0].data).toEqual([{ x: 1, y: 2 }, { x: 3, y: 4 }]);
        expect(config().data.labels).toEqual([]);
        expect(config().options.scales.x.type).toBe("linear");
        expect(config().options.scales.x.title).toMatchObject({ display: true, text: "Load" });
        handle.destroy();
    });

    test("a bubble keeps each radius", async () =>
    {
        const handle = await mount({ kind: "bubble", categories: [],
            series: [{ id: "p", label: "P", points: [{ x: 1, y: 2, r: 5 }] }] });
        expect(config().data.datasets[0].data).toEqual([{ x: 1, y: 2, r: 5 }]);
        handle.destroy();
    });

    test("a bubble with no radius throws", async () =>
    {
        await expect(mount({ kind: "bubble", categories: [],
            series: [{ id: "p", label: "P", points: [{ x: 1, y: 2 }] }] })).rejects.toThrow(/needs r/);
    });

    test("points on a bar chart throw, and values on a scatter chart throw", async () =>
    {
        await expect(mount({ series: [{ id: "p", label: "P", points: [{ x: 1, y: 2 }] }] }))
            .rejects.toThrow(/takes data/);
        await expect(mount({ kind: "scatter" })).rejects.toThrow(/takes points/);
    });
});

describe("ChartPanel stacks and axes", () =>
{
    const two = [{ id: "a", label: "A", data: [1, 3] }, { id: "b", label: "B", data: [3, 1] }];

    test("a stacked bar chart stacks both axes", async () =>
    {
        const handle = await mount({ stack: "stacked", series: two });
        expect([config().options.scales.x.stacked, config().options.scales.y.stacked]).toEqual([true, true]);
        handle.destroy();
    });

    test("a stacked area fills each series down to the one below", async () =>
    {
        const handle = await mount({ kind: "area", stack: "stacked", series: two });
        expect(config().data.datasets.map(d => d.fill)).toEqual(["origin", "-1"]);
        expect(config().options.scales.y.stacked).toBe(true);
        handle.destroy();
    });

    test("a percent stack draws shares from 0 to 100 and the tooltip gives the value too", async () =>
    {
        const handle = await mount({ stack: "percent", series: two });
        const label = config().options.plugins.tooltip.callbacks.label;

        expect(config().data.datasets.map(d => d.data)).toEqual([[25, 75], [75, 25]]);
        expect([config().options.scales.y.min, config().options.scales.y.max]).toEqual([0, 100]);
        expect(config().options.scales.y.ticks.callback(50)).toBe("50%");
        expect(label({ datasetIndex: 0, dataIndex: 1, dataset: { label: "A" } })).toBe("A: 75% (3)");
        handle.destroy();
    });

    test("a percent stack with a negative value throws", async () =>
    {
        await expect(mount({ stack: "percent", series: [{ id: "a", label: "A", data: [1, -1] }] }))
            .rejects.toThrow(/0 or more/);
    });

    test("a line chart ignores stack", async () =>
    {
        const handle = await mount({ kind: "line", stack: "percent", series: two });
        expect(config().data.datasets[0].data).toEqual([1, 3]);
        expect(config().options.scales.y.stacked).toBe(false);
        handle.destroy();
    });

    test("a horizontal bar chart puts the yAxis options on the axis along the bottom", async () =>
    {
        const handle = await mount({ horizontal: true, yAxis: { min: 5, label: "Visits" } });

        expect(config().options.indexAxis).toBe("y");
        expect(config().options.scales.x.min).toBe(5);
        expect(config().options.scales.x.title.text).toBe("Visits");
        expect(config().options.scales.y.min).toBeUndefined();
        handle.destroy();
    });

    test("a combo chart draws bars and lines on two axes", async () =>
    {
        const handle = await mount({ kind: "combo", y2Axis: { label: "Rate" }, series: [
            { id: "a", label: "Count", data: [1, 2] },
            { id: "b", label: "Rate", data: [5, 6], type: "line", axis: "y2" },
        ] });
        const sets = config().data.datasets;

        expect(sets.map(d => [d.type, d.yAxisID])).toEqual([["bar", "y"], ["line", "y2"]]);
        expect(config().options.scales.y2.position).toBe("right");
        expect(config().options.scales.y2.grid.drawOnChartArea).toBe(false);
        expect(config().options.scales.y2.title.text).toBe("Rate");
        handle.destroy();
    });

    test("the axis labels are drawn as axis titles (#349)", async () =>
    {
        const handle = await mount({ yAxis: { label: "Visits" }, xAxis: { label: "Month" } });

        expect(config().options.scales.y.title).toMatchObject({ display: true, text: "Visits" });
        expect(config().options.scales.x.title).toMatchObject({ display: true, text: "Month" });
        handle.destroy();
    });

    test("with no axis label there is no title", async () =>
    {
        const handle = await mount({});
        expect(config().options.scales.y.title.display).toBe(false);
        handle.destroy();
    });

    test("showValueLabels prints each value over its bar (#349)", async () =>
    {
        const handle = await mount({ showValueLabels: true, yAxis: { format: v => `${v} visits` } });
        expect(runPlugin("chartpanelValueLabels", "afterDatasetsDraw")).toEqual(["10 visits", "20 visits"]);
        handle.destroy();
    });

    test("a pie ignores showValueLabels", async () =>
    {
        const handle = await mount({ kind: "pie", showValueLabels: true });
        expect(config().plugins).toEqual([]);
        handle.destroy();
    });
});

describe("ChartPanel waterfall", () =>
{
    const steps = { kind: "waterfall" as const, categories: ["Start", "Sales", "Refunds", "End"], totals: ["End"],
        series: [{ id: "w", label: "Revenue", data: [10, 5, -3, 0] }] };

    test("each change floats from the last total, and a total stands on 0", async () =>
    {
        const handle = await mount(steps);
        const colours = config().data.datasets[0].backgroundColor as string[];

        expect(config().data.datasets[0].data).toEqual([[0, 10], [10, 15], [15, 12], [0, 12]]);
        expect(colours[0]).toBe(colours[1]);
        expect(new Set([colours[1], colours[2], colours[3]]).size).toBe(3);
        expect(config().options.plugins.legend.display).toBe(false);
        handle.destroy();
    });

    test("the tooltip gives the change and the running total", async () =>
    {
        const handle = await mount(steps);
        const label = config().options.plugins.tooltip.callbacks.label;

        expect(label({ datasetIndex: 0, dataIndex: 2, dataset: { label: "Revenue" } })).toBe("Revenue: -3, total 12");
        expect(label({ datasetIndex: 0, dataIndex: 3, dataset: { label: "Revenue" } })).toBe("Revenue: total 12");
        handle.destroy();
    });

    test("the table lists the changes and the running total", async () =>
    {
        const handle = await mount(steps);
        const rows = Array.from(handle.getRootElement()!.querySelectorAll("tbody tr"))
            .map(tr => Array.from(tr.children).map(c => c.textContent));

        expect(rows).toEqual([["Revenue", "10", "5", "-3", "12"], ["Running total", "10", "15", "12", "12"]]);
        handle.destroy();
    });

    test("a total that is not 0 throws", async () =>
    {
        await expect(mount({ ...steps, series: [{ id: "w", label: "R", data: [10, 5, -3, 12] }] }))
            .rejects.toThrow(/value 0/);
    });

    test("a total that is not a category throws", async () =>
    {
        await expect(mount({ ...steps, totals: ["Finish"] })).rejects.toThrow(/not one of the categories/);
    });

    test("setData keeps the totals the chart was made with", async () =>
    {
        const handle = await mount(steps);

        expect(() => handle.setData(["Start", "Sales", "Finish"], [{ id: "w", label: "R", data: [10, 5, 0] }]))
            .toThrow(/totals names "End"/);
        handle.destroy();
    });

    test("a waterfall of two series throws", async () =>
    {
        await expect(mount({ ...steps, series: [...steps.series, { id: "x", label: "X", data: [1, 1, 1, 0] }] }))
            .rejects.toThrow(/one series/);
    });
});

describe("ChartPanel palette (#351)", () =>
{
    test("the first two series with no intent differ when the theme defines its colours", async () =>
    {
        const root = document.documentElement.style;
        const vars: Record<string, string> = { "--theme-primary": "#2563eb", "--theme-success": "#15803d",
            "--theme-warning": "#eab308", "--theme-danger": "#dc2626", "--theme-text-muted": "#6b7280" };
        for (const [k, v] of Object.entries(vars)) { root.setProperty(k, v); }
        try
        {
            const handle = await mount({ series: [{ id: "a", label: "A", data: [1, 2] },
                { id: "b", label: "B", data: [2, 1] }] });
            const [first, second] = config().data.datasets.map(d => d.backgroundColor);

            expect(first).toBe("#2563eb");
            expect(second).not.toBe(first);
            handle.destroy();
        }
        finally
        {
            for (const k of Object.keys(vars)) { root.removeProperty(k); }
        }
    });
});

describe("ChartPanel point and summary tables", () =>
{
    test("a bubble chart lists each point with its measures", async () =>
    {
        const handle = await mount({ kind: "bubble", categories: [],
            series: [{ id: "p", label: "Hosts", points: [{ x: 1, y: 2, r: 3 }, { x: 4, y: 5, r: 6 }] }] });
        const rows = Array.from(handle.getRootElement()!.querySelectorAll("tr"))
            .map(tr => Array.from(tr.children).map(c => c.textContent));

        expect(rows).toEqual([["Series", "x", "y", "r"], ["Hosts", "1", "2", "3"], ["Hosts", "4", "5", "6"]]);
        handle.destroy();
    });

    test("more than 1000 points get a summary of the y values", async () =>
    {
        const points = Array.from({ length: 1001 }, (_, i) => ({ x: i, y: i + 1 }));
        const handle = await mount({ kind: "scatter", categories: [], series: [{ id: "p", label: "P", points }] });

        expect(handle.getRootElement()!.querySelector("caption")!.textContent)
            .toBe("A summary of the y values of each series. The chart has 1001 values, too many to list.");
        handle.destroy();
    });
});

describe("ChartPanel setData shape", () =>
{
    test("a series that changes from bars to a line rebuilds the chart", async () =>
    {
        const handle = await mount({ kind: "combo" });

        handle.setData(["A", "B"], [{ id: "v", label: "Visits", data: [1, 2], type: "line" }]);
        expect(MockChart.instances).toHaveLength(2);
        expect(config(1).data.datasets[0].type).toBe("line");
        handle.destroy();
    });

    test("the same ids and the same kind of series update in place", async () =>
    {
        const handle = await mount({ kind: "combo" });

        handle.setData(["A", "B"], [{ id: "v", label: "Visits", data: [3, 4] }]);
        expect(MockChart.instances).toHaveLength(1);
        handle.destroy();
    });

    test("setData checks the data as the factory does", async () =>
    {
        const handle = await mount({});
        expect(() => handle.setData(["A"], [{ id: "p", label: "P", points: [{ x: 1, y: 1 }] }])).toThrow(/takes data/);
        handle.destroy();
    });
});

// ============================================================================
// SELECTION AND THE SURFACE CONTRACT
// ============================================================================

describe("ChartPanel selection", () =>
{
    const two = [{ id: "a", label: "Errors", data: [1, 2, 3] }, { id: "b", label: "Warnings", data: [4, 5, 6] }];

    function wrap(handle: Handle): HTMLElement
    {
        return handle.getRootElement()!.querySelector(".chartpanel-canvas-wrap") as HTMLElement;
    }

    function key(el: HTMLElement, k: string): void
    {
        el.dispatchEvent(new KeyboardEvent("keydown", { key: k, bubbles: true }));
    }

    test("a click on a bar hands it to onSelect", async () =>
    {
        const chosen: unknown[] = [];
        const handle = await mount({ categories: ["Mon", "Tue", "Wed"], series: two, onSelect: s => chosen.push(s) });

        config().options.onClick({}, [{ datasetIndex: 1, index: 2 }]);
        expect(chosen).toEqual([{ seriesId: "b", seriesLabel: "Warnings", index: 2, category: "Wed", value: 6,
            point: null }]);
        handle.destroy();
    });

    test("a click on empty space chooses nothing", async () =>
    {
        const chosen: unknown[] = [];
        const handle = await mount({ onSelect: s => chosen.push(s) });

        config().options.onClick({}, []);
        expect(chosen).toEqual([]);
        handle.destroy();
    });

    test("onSelect hears a choice first, then each select listener", async () =>
    {
        const heard: string[] = [];
        const handle = await mount({ onSelect: () => heard.push("option") });

        handle.on("select", () => heard.push("listener"));
        config().options.onClick({}, [{ datasetIndex: 0, index: 0 }]);
        expect(heard).toEqual(["option", "listener"]);
        handle.destroy();
    });

    test("a chart that takes a choice is in the tab order as an application", async () =>
    {
        const handle = await mount({ onSelect: () => undefined });

        expect(wrap(handle).tabIndex).toBe(0);
        expect(wrap(handle).getAttribute("role")).toBe("application");
        expect(wrap(handle).getAttribute("aria-roledescription")).toBe("chart");
        handle.destroy();
    });

    test("a chart that takes no choice stays an image out of the tab order", async () =>
    {
        const handle = await mount({});

        expect(wrap(handle).hasAttribute("tabindex")).toBe(false);
        expect(wrap(handle).getAttribute("role")).toBe("img");
        handle.destroy();
    });

    test("selectable makes the chart take choices for the select event, with no onSelect", async () =>
    {
        const heard: unknown[] = [];
        const handle = await mount({ selectable: true });

        handle.on("select", s => heard.push(s));
        expect(wrap(handle).getAttribute("role")).toBe("application");
        key(wrap(handle), "Enter");
        expect(heard).toHaveLength(1);
        handle.destroy();
    });

    test("a select listener alone does not make the chart take choices", async () =>
    {
        // An agent's host listens to every channel, whether or not the agent wants the event.
        const heard: unknown[] = [];
        const handle = await mount({});

        handle.on("select", s => heard.push(s));
        key(wrap(handle), "Enter");
        config().options.onClick({}, [{ datasetIndex: 0, index: 0 }]);
        expect(wrap(handle).getAttribute("role")).toBe("img");
        expect(heard).toEqual([]);
        handle.destroy();
    });

    test("the arrow keys move through items and series, read each out, and Enter chooses", async () =>
    {
        const chosen: Array<{ seriesId: string; index: number }> = [];
        const handle = await mount({ categories: ["Mon", "Tue", "Wed"], series: two,
            onSelect: s => chosen.push(s) });
        const w = wrap(handle);
        const live = handle.getRootElement()!.querySelector(".chartpanel-sr-live")!;

        w.dispatchEvent(new FocusEvent("focus"));
        expect(live.textContent).toBe("Errors, Mon: 1");
        key(w, "ArrowRight");
        key(w, "ArrowDown");
        expect(live.textContent).toBe("Warnings, Tue: 5");
        expect(MockChart.instances[0].active).toEqual([{ datasetIndex: 1, index: 1 }]);
        expect(MockChart.instances[0].tooltip.active).toEqual([{ datasetIndex: 1, index: 1 }]);
        key(w, "End");
        key(w, "Enter");
        expect(chosen.map(c => [c.seriesId, c.index])).toEqual([["b", 2]]);
        handle.destroy();
    });

    test("the keys stop at the ends", async () =>
    {
        const handle = await mount({ categories: ["Mon", "Tue", "Wed"], series: two, onSelect: () => undefined });
        const w = wrap(handle);
        const live = handle.getRootElement()!.querySelector(".chartpanel-sr-live")!;

        w.dispatchEvent(new FocusEvent("focus"));
        key(w, "ArrowLeft");
        key(w, "ArrowUp");
        expect(live.textContent).toBe("Errors, Mon: 1");
        handle.destroy();
    });

    test("leaving the chart clears the highlight", async () =>
    {
        const handle = await mount({ onSelect: () => undefined });
        const w = wrap(handle);

        w.dispatchEvent(new FocusEvent("focus"));
        expect(MockChart.instances[0].active).toEqual([{ datasetIndex: 0, index: 0 }]);
        w.dispatchEvent(new FocusEvent("blur"));
        expect(MockChart.instances[0].active).toEqual([]);
        handle.destroy();
    });

    test("a keydown with no key throws nothing, and Enter still chooses", async () =>
    {
        // #283. Chrome sends a keydown with no key when a person picks a browser autofill entry.
        const chosen: unknown[] = [];
        const errors: unknown[] = [];
        const onError = (ev: ErrorEvent): void => { errors.push(ev.error); ev.preventDefault(); };
        window.addEventListener("error", onError);
        const handle = await mount({ onSelect: s => chosen.push(s) });
        const w = wrap(handle);

        w.dispatchEvent(new Event("keydown", { bubbles: true }));
        window.removeEventListener("error", onError);
        key(w, "Enter");
        expect(errors).toEqual([]);
        expect(chosen).toHaveLength(1);
        handle.destroy();
    });

    test("a point chooses with its measures", async () =>
    {
        const chosen: unknown[] = [];
        const handle = await mount({ kind: "bubble", categories: [], onSelect: s => chosen.push(s),
            series: [{ id: "p", label: "Hosts", points: [{ x: 1, y: 2, r: 3 }] }] });

        key(wrap(handle), "Enter");
        expect(chosen).toEqual([{ seriesId: "p", seriesLabel: "Hosts", index: 0, category: null, value: null,
            point: { x: 1, y: 2, r: 3 } }]);
        handle.destroy();
    });

    test("a waterfall total chooses with its running total", async () =>
    {
        const chosen: Array<{ value: number | null }> = [];
        const handle = await mount({ kind: "waterfall", categories: ["A", "End"], totals: ["End"],
            series: [{ id: "w", label: "W", data: [7, 0] }], onSelect: s => chosen.push(s) });

        key(wrap(handle), "End");
        key(wrap(handle), "Enter");
        expect(chosen.map(c => c.value)).toEqual([7]);
        handle.destroy();
    });

    test("new data keeps the cursor on an item that exists", async () =>
    {
        const chosen: Array<{ index: number }> = [];
        const handle = await mount({ categories: ["Mon", "Tue", "Wed"], series: two, onSelect: s => chosen.push(s) });

        key(wrap(handle), "End");
        handle.setData(["Mon"], [{ id: "a", label: "Errors", data: [9] }]);
        key(wrap(handle), "Enter");
        expect(chosen.map(c => c.index)).toEqual([0]);
        handle.destroy();
    });
});

describe("ChartPanel surface contract", () =>
{
    test("setData on the series slot draws over the current categories", async () =>
    {
        const handle = await mount({});

        handle.setData("series", [{ id: "v", label: "Visits", data: [7, 8] }]);
        expect(config().data.datasets[0].data).toEqual([7, 8]);
        expect(config().data.labels).toEqual(["A", "B"]);
        handle.destroy();
    });

    test("setData on another slot throws", async () =>
    {
        const handle = await mount({});
        expect(() => handle.setData("rows", [])).toThrow(/the slots are "series", "lines", "bands" and "markers"/);
        handle.destroy();
    });

    test("on another channel throws", async () =>
    {
        const handle = await mount({});
        expect(() => handle.on("click", () => undefined)).toThrow(/the channels are "select", "marker" and "range"/);
        handle.destroy();
    });

    test("getState is empty, and setState with a record changes nothing", async () =>
    {
        const handle = await mount({});

        expect(handle.getState()).toEqual({});
        handle.setState({});
        expect(handle.getRootElement()!.getAttribute("data-state")).toBe("ready");
        handle.destroy();
    });
});

describe("ChartPanel with no drawing context", () =>
{
    test("a chart Chart.js could not create shows the error, and new data does not throw", async () =>
    {
        // Chart.js logs and returns a chart with no canvas when it gets no 2D context.
        class NoContextChart extends MockChart
        {
            constructor(canvas: HTMLCanvasElement, cfg: MockChartConfig)
            {
                super(canvas, cfg);
                (this as unknown as { canvas: null }).canvas = null;
            }

            public update(): void
            {
                throw new TypeError("Cannot read properties of null (reading 'ownerDocument')");
            }
        }
        (window as unknown as Record<string, unknown>)["Chart"] = NoContextChart;
        const handle = await mount({});

        expect(handle.getRootElement()!.querySelector(".chartpanel-error-detail")!.textContent)
            .toBe("Chart.js could not get a drawing context from the canvas.");
        handle.setData(["A", "B"], [{ id: "v", label: "Visits", data: [3, 4] }]);
        expect(handle.getRootElement()!.querySelectorAll(".chartpanel-error")).toHaveLength(1);
        handle.destroy();
    });
});

describe("ChartPanel slices and the cursor", () =>
{
    test("a pie of two series throws", async () =>
    {
        await expect(mount({ kind: "pie", series: [{ id: "a", label: "A", data: [1, 2] },
            { id: "b", label: "B", data: [3, 4] }] })).rejects.toThrow(/takes one series/);
    });

    test("the arrow keys redraw the highlight without re-reading the data", async () =>
    {
        const handle = await mount({ onSelect: () => undefined });
        const w = handle.getRootElement()!.querySelector(".chartpanel-canvas-wrap") as HTMLElement;
        const chart = MockChart.instances[0];
        const updates = MockChart.updateAnimateCalls.length;

        w.dispatchEvent(new KeyboardEvent("keydown", { key: "ArrowRight", bubbles: true }));
        expect(chart.renders).toBe(1);
        expect(MockChart.updateAnimateCalls.length).toBe(updates);
        handle.destroy();
    });

    test("new data shows the highlight again while the chart has the focus", async () =>
    {
        const handle = await mount({ onSelect: () => undefined });
        const w = handle.getRootElement()!.querySelector(".chartpanel-canvas-wrap") as HTMLElement;

        w.focus();
        handle.setData(["A", "B"], [{ id: "other", label: "Other", data: [5, 6] }]);
        expect(MockChart.instances[1].active).toEqual([{ datasetIndex: 0, index: 0 }]);
        expect(handle.getRootElement()!.querySelector(".chartpanel-sr-live")!.textContent).toBe("Other, A: 5");
        handle.destroy();
    });
});

// ============================================================================
// LINES AND BANDS (31.4.2)
// ============================================================================

describe("ChartPanel lines and bands", () =>
{
    const PLUGIN = "chartjs-plugin-annotation";
    const anns = (n = 0): Record<string, Record<string, any>> => config(n).options.plugins.annotation.annotations;
    const refs = (handle: Handle): string[] => Array.from(
        handle.getRootElement()!.querySelectorAll(".chartpanel-sr-refs tbody tr"), r => r.textContent ?? "");

    beforeEach(() => { (window as unknown as Record<string, unknown>)[PLUGIN] = {}; });
    afterEach(() => { delete (window as unknown as Record<string, unknown>)[PLUGIN]; });

    test("a line and a band become the plugin annotations, the band under the data and the line over it", async () =>
    {
        const handle = await mount({ lines: [{ id: "t", value: 15, label: "Target", intent: "danger" }],
            bands: [{ id: "n", from: 5, to: 12 }] });

        expect(Object.keys(anns())).toEqual(["band-n", "line-t"]);
        expect(anns()["line-t"]).toMatchObject({ type: "line", scaleID: "y", value: 15, drawTime: "afterDatasetsDraw",
            label: { display: true, content: "Target" } });
        expect(anns()["band-n"]).toMatchObject({ type: "box", yScaleID: "y", yMin: 5, yMax: 12,
            drawTime: "beforeDatasetsDraw", label: { display: false } });
        handle.destroy();
    });

    test("a horizontal bar chart keeps y as the value axis and x as the categories", async () =>
    {
        const handle = await mount({ horizontal: true,
            lines: [{ id: "t", value: 15 }, { id: "c", value: "B", axis: "x" }] });

        expect([anns()["line-t"].scaleID, anns()["line-c"].scaleID, anns()["line-c"].value]).toEqual(["x", "y", 1]);
        handle.destroy();
    });

    test("a band over categories covers its first and last whole, in either order", async () =>
    {
        const handle = await mount({ bands: [{ id: "i", from: "B", to: "A", axis: "x" }] });

        expect(anns()["band-i"]).toMatchObject({ xScaleID: "x", xMin: -0.5, xMax: 1.5 });
        handle.destroy();
    });

    test("a combo chart draws a line on its second axis", async () =>
    {
        const handle = await mount({ kind: "combo", y2Axis: {}, lines: [{ id: "r", value: 3, axis: "y2" }] });

        expect(anns()["line-r"].scaleID).toBe("y2");
        handle.destroy();
    });

    test("a scatter chart takes numbers on its x axis", async () =>
    {
        const handle = await mount({ kind: "scatter", categories: [],
            series: [{ id: "p", label: "P", points: [{ x: 1, y: 2 }] }],
            bands: [{ id: "w", from: 0, to: 4, axis: "x" }] });

        expect(anns()["band-w"]).toMatchObject({ xScaleID: "x", xMin: 0, xMax: 4 });
        handle.destroy();
    });

    test("a category the chart does not have is not drawn and not in the table", async () =>
    {
        const handle = await mount({ lines: [{ id: "z", value: "Z", axis: "x" }],
            bands: [{ id: "y", from: "A", to: "Z", axis: "x" }] });

        expect(anns()).toEqual({});
        expect(handle.getRootElement()!.querySelector(".chartpanel-sr-refs")).toBeNull();
        handle.destroy();
    });

    test("positions a kind cannot draw throw", async () =>
    {
        await expect(mount({ lines: [{ id: "a", value: 1, axis: "x" }] })).rejects.toThrow(/a category name/);
        await expect(mount({ lines: [{ id: "a", value: "A" }] })).rejects.toThrow(/a finite number/);
        await expect(mount({ bands: [{ id: "a", from: 0, to: Number.NaN }] })).rejects.toThrow(/a finite number/);
        await expect(mount({ lines: [{ id: "a", value: 1, axis: "y2" }] })).rejects.toThrow(/only a combo chart/);
        await expect(mount({ lines: [{ id: "a", value: 1 }, { id: "a", value: 2 }] }))
            .rejects.toThrow(/two have the id/);
    });

    test("a pie ignores lines and bands, even ones a bar chart would refuse", async () =>
    {
        const handle = await mount({ kind: "pie", lines: [{ id: "a", value: "A" }],
            bands: [{ id: "b", from: 0, to: 1 }] });

        expect(anns()).toEqual({});
        expect(handle.getRootElement()!.querySelector(".chartpanel-sr-refs")).toBeNull();
        handle.destroy();
    });

    test("the table lists each line and band in its axis format, beside a summary table", async () =>
    {
        const many = Array.from({ length: 1001 }, (_, i) => String(i));
        const handle = await mount({ kind: "line", categories: many,
            series: [{ id: "v", label: "Visits", data: many.map(Number) }], yAxis: { format: v => `${v} ms` },
            lines: [{ id: "t", value: 300, label: "Budget" }], bands: [{ id: "n", from: "2", to: "5", axis: "x" }] });

        expect(handle.getRootElement()!.querySelector(".chartpanel-sr-table caption")!.textContent).toMatch(/summary/);
        expect(refs(handle)).toEqual(["BudgetLine300 ms", "Band2 to 5"]);
        handle.destroy();
    });

    test("setData replaces the lines in place with no animation, and the table with them", async () =>
    {
        const handle = await mount({ lines: [{ id: "t", value: 15, label: "Old" }] });

        handle.setData("lines", [{ id: "t", value: 18, label: "New" }]);

        expect(MockChart.instances).toHaveLength(1);
        expect(MockChart.updateAnimateCalls).toEqual(["none"]);
        expect(anns()["line-t"].value).toBe(18);
        expect(refs(handle)).toEqual(["NewLine18"]);

        handle.setData("bands", [{ id: "n", from: 1, to: 2 }]);
        handle.setData("lines", []);
        expect(Object.keys(anns())).toEqual(["band-n"]);
        expect(refs(handle)).toEqual(["Band1 to 2"]);
        handle.destroy();
    });

    test("lines set while loading keep the overlay and draw when the chart is ready", async () =>
    {
        const handle = await mount({ state: "loading" });

        handle.setData("lines", [{ id: "t", value: 15 }]);
        expect(MockChart.instances).toHaveLength(0);
        expect(handle.getRootElement()!.querySelector(".chartpanel-skeleton")).not.toBeNull();

        handle.setState("ready");
        expect(Object.keys(anns())).toEqual(["line-t"]);
        handle.destroy();
    });

    test("setData of lines that are not an array, or that a kind cannot draw, throws", async () =>
    {
        const handle = await mount({});

        expect(() => handle.setData("lines", { id: "t" })).toThrow(/lines must be an array/);
        expect(() => handle.setData("bands", [{ id: "n", from: "A", to: 2 }])).toThrow(/a finite number/);
        handle.destroy();
    });

    test("new categories bring a line onto the chart", async () =>
    {
        const handle = await mount({ lines: [{ id: "c", value: "C", axis: "x", label: "Deploy day" }] });

        expect(anns()).toEqual({});
        handle.setData(["B", "C"], [{ id: "v", label: "Visits", data: [1, 2] }]);

        expect(MockChart.instances).toHaveLength(1);
        expect(anns()["line-c"].value).toBe(1);
        expect(refs(handle)).toEqual(["Deploy dayLineC"]);
        handle.destroy();
    });

    test("without the plugin a chart with lines shows the missing plugin error, and a chart without draws", async () =>
    {
        delete (window as unknown as Record<string, unknown>)[PLUGIN];
        const plain = await mount({});
        const lined = await mount({ lines: [{ id: "t", value: 15 }] });

        expect(MockChart.instances).toHaveLength(1);
        expect(plain.getRootElement()!.querySelector(".chartpanel-error")).toBeNull();
        expect(lined.getRootElement()!.querySelector(".chartpanel-error-missing-dep strong")!.textContent)
            .toBe("The chart annotation plugin is not loaded.");

        plain.setData("bands", [{ id: "n", from: 1, to: 2 }]);
        expect(plain.getRootElement()!.querySelector(".chartpanel-error-missing-dep")).not.toBeNull();
        plain.destroy();
        lined.destroy();
    });

    test("taking the last line off a chart with no plugin drops the error and draws the chart", async () =>
    {
        delete (window as unknown as Record<string, unknown>)[PLUGIN];
        const handle = await mount({ lines: [{ id: "t", value: 15 }] });

        handle.setData("lines", []);
        expect(handle.getRootElement()!.querySelector(".chartpanel-error")).toBeNull();
        expect(MockChart.instances).toHaveLength(1);
        handle.destroy();
    });
});

describe("ChartPanel markers", () =>
{
    const PLUGIN = "chartjs-plugin-annotation";
    const win = window as unknown as Record<string, unknown>;
    const anns = (n = 0): Record<string, Record<string, any>> => config(n).options.plugins.annotation.annotations;
    const refs = (handle: Handle): string[] => Array.from(
        handle.getRootElement()!.querySelectorAll(".chartpanel-sr-refs tbody tr"), r => r.textContent ?? "");
    const wrap = (handle: Handle): HTMLElement =>
        handle.getRootElement()!.querySelector(".chartpanel-canvas-wrap") as HTMLElement;
    const key = (el: HTMLElement, k: string): void =>
    {
        el.dispatchEvent(new KeyboardEvent("keydown", { key: k, bubbles: true }));
    };
    const DAYS = ["Mon", "Tue", "Wed", "Thu"];
    const SERIES = [{ id: "v", label: "Visits", data: [1, 2, 3, 4] }];
    const DEPLOY = { id: "d", at: "Wed", label: "Deploy", description: "Rolled out v2" };
    const INCIDENT = { id: "i", at: "Tue", label: "Incident" };
    /** The line the plugin drew for a marker: from the top of the chart to its bottom, at x 30. */
    const ELEMENT = { x: 30, y: 10, x2: 30, y2: 110, options: { id: "marker-d" } };

    /** The open HoverCard, after its open delay. */
    const openCard = (): Element | null =>
    {
        vi.advanceTimersByTime(300);
        return document.querySelector(".hovercard.hovercard-open");
    };

    beforeEach(() =>
    {
        vi.useFakeTimers();
        win[PLUGIN] = { getAnnotations: () => [ELEMENT] };
    });
    afterEach(() =>
    {
        vi.useRealTimers();
        delete win[PLUGIN];
        document.querySelectorAll(".hovercard").forEach(n => n.remove());
    });

    async function days(extra: Partial<Opts>): Promise<Handle>
    {
        return mount({ categories: DAYS, series: SERIES, ...extra });
    }

    test("a marker becomes a solid line across the categories with its label at the start", async () =>
    {
        const handle = await days({ markers: [DEPLOY] });

        expect(anns()["marker-d"]).toMatchObject({ type: "line", scaleID: "x", value: 2, borderWidth: 2,
            hitTolerance: 8, drawTime: "afterDatasetsDraw",
            label: { display: true, content: "Deploy", position: "start" } });
        expect(anns()["marker-d"].borderDash).toBeUndefined();
        expect(config().options.plugins.annotation.interaction).toEqual({ mode: "point", intersect: true });
        handle.destroy();
    });

    test("on a horizontal bar chart a marker lies across, on the axis of categories", async () =>
    {
        const handle = await days({ horizontal: true, markers: [DEPLOY] });

        expect(anns()["marker-d"].scaleID).toBe("y");
        handle.destroy();
    });

    test("a marker at a category the chart does not have is not drawn and not in the table", async () =>
    {
        const handle = await days({ markers: [{ id: "z", at: "Sun", label: "Later" }, INCIDENT] });

        expect(Object.keys(anns())).toEqual(["marker-i"]);
        expect(refs(handle)).toEqual(["IncidentMarkerTue"]);
        handle.destroy();
    });

    test("scatter and pie charts ignore markers, even ones a bar chart would refuse", async () =>
    {
        const bad = [{ id: "m", at: 3, label: "Deploy" }] as never;
        await expect(days({ markers: bad })).rejects.toThrow(/category name/);
        const pie = await mount({ kind: "pie", markers: bad });
        const scatter = await mount({ kind: "scatter", categories: [], markers: bad,
            series: [{ id: "p", label: "P", points: [{ x: 1, y: 2 }] }] });

        expect([anns(0), anns(1)]).toEqual([{}, {}]);
        pie.destroy();
        scatter.destroy();
    });

    test("markers a kind cannot draw throw, from the factory and from setData", async () =>
    {
        await expect(days({ markers: [{ id: "m", at: 2, label: "Deploy" }] as never }))
            .rejects.toThrow(/category name/);
        await expect(days({ markers: [{ id: "m", at: "Wed" }] as never })).rejects.toThrow(/needs a label/);
        await expect(days({ markers: [DEPLOY, { ...INCIDENT, id: "d" }] })).rejects.toThrow(/two have the id/);
        const handle = await days({});
        expect(() => handle.setData("markers", { id: "m" })).toThrow(/markers must be an array/);
        handle.destroy();
    });

    test("the table lists each marker in the order of its category, with its description", async () =>
    {
        const handle = await days({ markers: [DEPLOY, INCIDENT], lines: [{ id: "t", value: 3, label: "Target" }] });
        const table = handle.getRootElement()!.querySelector(".chartpanel-sr-refs")!;

        expect(table.querySelector("caption")!.textContent).toBe("Reference lines, bands and markers");
        expect(Array.from(table.querySelectorAll("thead th"), th => th.textContent)).toEqual(
            ["Label", "Sort", "Where", "Details"]);
        expect(refs(handle)).toEqual(["TargetLine3", "IncidentMarkerTue", "DeployMarkerWedRolled out v2"]);
        handle.destroy();
    });

    test("the pointer on a marker shows its card, leaving it hides the card, and destroy removes it", async () =>
    {
        const handle = await days({ markers: [DEPLOY] });

        anns()["marker-d"].enter({ element: ELEMENT });
        const card = openCard();
        expect(card!.querySelector(".hovercard-title")!.textContent).toBe("Deploy");
        expect(card!.textContent).toContain("Wed");
        expect(card!.textContent).toContain("Rolled out v2");
        anns()["marker-d"].leave();
        vi.advanceTimersByTime(300);
        expect(document.querySelector(".hovercard.hovercard-open")).toBeNull();
        handle.destroy();
        expect(document.querySelector(".hovercard")).toBeNull();
    });

    test("a click on a marker hands a copy to onMarker, then to each listener, and chooses no bar", async () =>
    {
        const heard: unknown[] = [];
        const chosen: unknown[] = [];
        const handle = await days({ markers: [DEPLOY], onMarker: m => heard.push(m), onSelect: s => chosen.push(s) });
        const off = handle.on("marker", m => heard.push(m));
        const native = new MouseEvent("click");

        anns()["marker-d"].click({ element: ELEMENT }, { native });
        config().options.onClick({ native }, [{ datasetIndex: 0, index: 2 }]);

        expect(heard).toEqual([DEPLOY, DEPLOY]);
        expect(heard[0]).not.toBe(DEPLOY);
        expect(chosen).toEqual([]);
        off();
        anns()["marker-d"].click({ element: ELEMENT }, { native: new MouseEvent("click") });
        expect(heard).toHaveLength(3);
        handle.destroy();
    });

    test("markers alone leave the chart an image, and a click on one does nothing", async () =>
    {
        const heard: unknown[] = [];
        const handle = await days({ markers: [DEPLOY] });

        handle.on("marker", m => heard.push(m));
        anns()["marker-d"].click({ element: ELEMENT }, { native: new MouseEvent("click") });
        expect(heard).toEqual([]);
        expect(wrap(handle).getAttribute("role")).toBe("img");
        handle.destroy();
    });

    test("onMarker makes the chart an application in the tab order, and Enter on a bar chooses nothing", async () =>
    {
        const chosen: unknown[] = [];
        const handle = await days({ markers: [DEPLOY], onMarker: () => undefined });

        handle.on("select", s => chosen.push(s));
        expect(wrap(handle).tabIndex).toBe(0);
        expect(wrap(handle).getAttribute("role")).toBe("application");
        key(wrap(handle), "Enter");
        expect(chosen).toEqual([]);
        handle.destroy();
    });

    test("ArrowDown past the last series reaches the markers, which the arrow keys walk and Enter chooses", async () =>
    {
        const heard: string[] = [];
        const handle = await days({ markers: [DEPLOY, INCIDENT], onMarker: m => heard.push(m.id) });
        const live = handle.getRootElement()!.querySelector(".chartpanel-sr-live")!;

        wrap(handle).focus();
        key(wrap(handle), "ArrowRight");
        key(wrap(handle), "ArrowRight");
        key(wrap(handle), "ArrowDown");
        expect(live.textContent).toBe("Marker: Deploy, Wed");
        expect(openCard()!.querySelector(".hovercard-title")!.textContent).toBe("Deploy");
        expect(MockChart.instances[0].active).toEqual([]);
        key(wrap(handle), "Enter");
        key(wrap(handle), "Home");
        expect(live.textContent).toBe("Marker: Incident, Tue");
        key(wrap(handle), " ");
        expect(heard).toEqual(["d", "i"]);
        handle.destroy();
    });

    test("ArrowUp leaves the markers for the last series, at the marker category", async () =>
    {
        const chosen: unknown[] = [];
        const handle = await days({ markers: [DEPLOY], onMarker: () => undefined,
            onSelect: s => chosen.push((s as { category: string }).category) });

        key(wrap(handle), "ArrowDown");
        key(wrap(handle), "ArrowUp");
        key(wrap(handle), "Enter");
        expect(chosen).toEqual(["Wed"]);
        handle.destroy();
    });

    test("selectable lets a person choose a marker for the marker event, with no onMarker", async () =>
    {
        const heard: unknown[] = [];
        const handle = await days({ markers: [DEPLOY], selectable: true });

        handle.on("marker", m => heard.push(m));
        key(wrap(handle), "ArrowDown");
        key(wrap(handle), "Enter");
        expect(heard).toEqual([DEPLOY]);
        handle.destroy();
    });

    test("setData replaces the markers in place, and the hooks survive new series and a theme change", async () =>
    {
        const heard: string[] = [];
        const handle = await days({ markers: [DEPLOY], onMarker: m => heard.push(m.label) });

        handle.setData("markers", [{ ...DEPLOY, label: "Rollback" }]);
        expect(MockChart.instances).toHaveLength(1);
        expect(MockChart.updateAnimateCalls).toEqual(["none"]);
        expect(refs(handle)).toEqual(["RollbackMarkerWedRolled out v2"]);

        handle.setData("series", [{ id: "v", label: "Visits", data: [4, 3, 2, 1] }]);
        anns()["marker-d"].click({ element: ELEMENT }, { native: new MouseEvent("click") });
        const before = config().options;
        document.documentElement.setAttribute("data-bs-theme", "dark");
        await vi.advanceTimersByTimeAsync(1);
        document.documentElement.removeAttribute("data-bs-theme");
        expect(config().options).not.toBe(before);
        anns()["marker-d"].click({ element: ELEMENT }, { native: new MouseEvent("click") });

        expect(heard).toEqual(["Rollback", "Rollback"]);
        handle.destroy();
    });

    test("a chart made without markers shows the card of a marker set later", async () =>
    {
        const handle = await days({});

        handle.setData("markers", [DEPLOY]);
        anns()["marker-d"].enter({ element: ELEMENT });
        expect(openCard()?.querySelector(".hovercard-title")?.textContent).toBe("Deploy");
        handle.destroy();
    });

    test("without HoverCard a chart with markers shows the missing HoverCard error, and draws once they go", async () =>
    {
        const real = win.createHoverCard;
        delete win.createHoverCard;
        try
        {
            const plain = await days({});
            const marked = await days({ markers: [DEPLOY] });
            const error = (h: Handle): string | null | undefined =>
                h.getRootElement()!.querySelector(".chartpanel-error-missing-dep strong")?.textContent;

            expect(MockChart.instances).toHaveLength(1);
            expect(error(marked)).toBe("HoverCard is not loaded.");
            plain.setData("markers", [DEPLOY]);
            expect(error(plain)).toBe("HoverCard is not loaded.");
            plain.setData("markers", []);
            expect(error(plain)).toBeUndefined();
            expect(MockChart.instances).toHaveLength(2);
            plain.destroy();
            marked.destroy();
        }
        finally { win.createHoverCard = real; }
    });
});

describe("ChartPanel time axis", () =>
{
    const T0 = Date.UTC(2026, 11, 1);
    const HOUR = 3_600_000;
    const POINTS = [{ x: T0, y: 1 }, { x: T0 + HOUR, y: 3 }, { x: T0 + 25 * HOUR, y: 2 }];
    const fmt = (t: number): string => `t+${(t - T0) / HOUR}h`;
    const win = (): Record<string, unknown> => window as unknown as Record<string, unknown>;
    const wrap = (handle: Handle): HTMLElement =>
        handle.getRootElement()!.querySelector(".chartpanel-canvas-wrap") as HTMLElement;
    const key = (el: HTMLElement, k: string): void =>
    {
        el.dispatchEvent(new KeyboardEvent("keydown", { key: k, bubbles: true }));
    };

    async function timed(extra: Partial<Opts>): Promise<Handle>
    {
        return mount({ kind: "line", categories: [], xAxis: { type: "time", format: fmt },
            series: [{ id: "p", label: "p95", points: POINTS }], ...extra });
    }

    test("a time axis hands Chart.js its points ready, in order, for downsampling by min-max", async () =>
    {
        const handle = await timed({});

        expect(config().options.scales.x.type).toBe("time");
        expect([config().options.parsing, config().options.normalized]).toEqual([false, true]);
        expect(config().data.labels).toEqual([]);
        expect(config().data.datasets[0].data).toEqual(POINTS.map((p, i) => ({ ...p, i })));
        expect(config().options.plugins.decimation).toEqual({ enabled: true, algorithm: "min-max", threshold: 2000 });
        handle.destroy();
    });

    test("a time axis bar chart ignores a percent stack, and draws (#369)", async () =>
    {
        const handle = await mount({ kind: "bar", categories: [], xAxis: { type: "time" }, stack: "percent",
            series: [{ id: "p", label: "Deploys", points: POINTS }] });

        expect(config().options.scales.x.type).toBe("time");
        handle.setData([], [{ id: "p", label: "Deploys", points: POINTS.slice(0, 2) }]);
        handle.destroy();
    });

    test("a chart without a time axis keeps its categories and parses its data", async () =>
    {
        const handle = await mount({});

        expect(config().options.scales.x.type).toBeUndefined();
        expect(config().options.parsing).toBeUndefined();
        expect(config().options.plugins.decimation.enabled).toBe(false);
        handle.destroy();
    });

    test("bars sit inside the ends of a time axis, and a sparkline hides it", async () =>
    {
        const bars = await timed({ kind: "bar" });
        const spark = await timed({ kind: "sparkline" });

        expect(config(0).options.scales.x).toMatchObject({ type: "time", offset: true, ticks: { source: "data" } });
        expect(config(1).options.scales.x).toMatchObject({ type: "time", display: false });
        bars.destroy();
        spark.destroy();
    });

    test("maxGap breaks a line where two points are further apart", async () =>
    {
        const handle = await timed({ xAxis: { type: "time", maxGap: 2 * HOUR } });

        expect(config().data.datasets[0].spanGaps).toBe(2 * HOUR);
        handle.destroy();
    });

    test("a time axis ignores stack and horizontal", async () =>
    {
        const handle = await timed({ kind: "bar", stack: "stacked", horizontal: true });

        expect(config().options.indexAxis).toBe("x");
        expect(config().options.scales.x.stacked).toBeUndefined();
        handle.destroy();
    });

    test("combo and scatter charts ignore a time axis that a line chart takes", async () =>
    {
        const combo = await mount({ kind: "combo", xAxis: { type: "time" } });
        const scatter = await mount({ kind: "scatter", categories: [], xAxis: { type: "time" },
            series: [{ id: "s", label: "S", points: [{ x: 2, y: 1 }, { x: 1, y: 2 }] }] });

        expect([config(0).options.scales.x.type, config(1).options.scales.x.type]).toEqual([undefined, "linear"]);
        await expect(mount({ kind: "line", xAxis: { type: "time" } })).rejects.toThrow(/with a time axis takes points/);
        combo.destroy();
        scatter.destroy();
    });

    test("time data a chart cannot draw throws, from the factory and from setData", async () =>
    {
        await expect(timed({ series: [{ id: "p", label: "P", points: [POINTS[1], POINTS[0]] }] }))
            .rejects.toThrow(/must be in time order. Point 1 comes before point 0/);
        await expect(timed({ series: [{ id: "p", label: "P", points: [{ x: Number.NaN, y: 1 }] }] }))
            .rejects.toThrow(/point 0.s x, NaN, is not a time/);
        const handle = await timed({});
        expect(() => handle.setData([], [{ id: "p", label: "P", data: [1] }])).toThrow(/takes points/);
        handle.destroy();
    });

    test("the tooltip gives the point time as its title and the point value", async () =>
    {
        const handle = await timed({ yAxis: { format: v => `${v} ms` } });
        const item = { datasetIndex: 0, dataIndex: 0, dataset: { label: "p95" }, raw: { x: T0 + HOUR, y: 3, i: 1 } };

        expect(config().options.plugins.tooltip.callbacks.title([item])).toBe("t+1h");
        expect(config().options.plugins.tooltip.callbacks.label(item)).toBe("p95: 3 ms");
        handle.destroy();
    });

    test("the table lists each point with its time and value", async () =>
    {
        const handle = await timed({});
        const table = handle.getRootElement()!.querySelector(".chartpanel-sr-table")!;

        expect(Array.from(table.querySelectorAll("thead th"), th => th.textContent))
            .toEqual(["Series", "Time", "Value"]);
        expect(Array.from(table.querySelectorAll("tbody tr"), r => r.textContent)).toEqual(
            ["p95t+0h1", "p95t+1h3", "p95t+25h2"]);
        handle.destroy();
    });

    test("on a downsampled line the keys walk the drawn points and choose the host point", async () =>
    {
        const chosen: unknown[] = [];
        const handle = await timed({ onSelect: s => chosen.push(s) });
        const live = handle.getRootElement()!.querySelector(".chartpanel-sr-live")!;
        // Chart.js drew only the first and the last point.
        MockChart.instances[0].config.data.datasets[0].data =
            [{ x: T0, y: 1, i: 0 }, { x: T0 + 25 * HOUR, y: 2, i: 2 }] as never;

        wrap(handle).focus();
        key(wrap(handle), "ArrowRight");
        expect(live.textContent).toBe("p95, t+25h: 2");
        key(wrap(handle), "ArrowRight");
        key(wrap(handle), "Enter");
        expect(chosen).toEqual([{ seriesId: "p", seriesLabel: "p95", index: 2, category: null, value: 2,
            point: { x: T0 + 25 * HOUR, y: 2 } }]);
        handle.destroy();
    });

    test("markers sit at times, in order, and one outside the data is not drawn", async () =>
    {
        win()["chartjs-plugin-annotation"] = { getAnnotations: () => [] };
        try
        {
            const handle = await timed({ markers: [{ id: "r", at: T0 + 24 * HOUR, label: "Rollback" },
                { id: "d", at: T0 + HOUR, label: "Deploy" }, { id: "old", at: T0 - HOUR, label: "Old" }] });
            const rows = Array.from(handle.getRootElement()!.querySelectorAll(".chartpanel-sr-refs tbody tr"),
                r => r.textContent);

            expect(Object.keys(config().options.plugins.annotation.annotations)).toEqual(["marker-d", "marker-r"]);
            expect(config().options.plugins.annotation.annotations["marker-d"])
                .toMatchObject({ scaleID: "x", value: T0 + HOUR, adjustScaleRange: false });
            expect(rows).toEqual(["DeployMarkert+1h", "RollbackMarkert+24h"]);
            win().luxon = luxon;
            await expect(timed({ markers: [{ id: "m", at: "Tue", label: "M" }] }))
                .rejects.toThrow(/at is a time: milliseconds since 1970, an ISO 8601/);
            handle.destroy();
        }
        finally
        {
            delete win()["chartjs-plugin-annotation"];
            delete win().luxon;
        }
    });

    test("a line on a time axis sits at a time, and a category name throws", async () =>
    {
        win()["chartjs-plugin-annotation"] = {};
        try
        {
            const handle = await timed({ lines: [{ id: "c", value: T0 + HOUR, axis: "x", label: "Cutover" }] });
            const rows = Array.from(handle.getRootElement()!.querySelectorAll(".chartpanel-sr-refs tbody tr"),
                r => r.textContent);

            expect(config().options.plugins.annotation.annotations["line-c"])
                .toMatchObject({ scaleID: "x", value: T0 + HOUR });
            expect(rows).toEqual(["CutoverLinet+1h"]);
            win().luxon = luxon;
            await expect(timed({ lines: [{ id: "c", value: "Tue", axis: "x" }] }))
                .rejects.toThrow(/a time: milliseconds/);
            handle.destroy();
        }
        finally
        {
            delete win()["chartjs-plugin-annotation"];
            delete win().luxon;
        }
    });

    test("without a date adapter a time chart shows the missing adapter error, and another chart draws", async () =>
    {
        const real = MockChart._adapters;
        MockChart._adapters = { _date: class
        {
            public formats(): unknown { throw new Error("This method is not implemented"); }
        } };
        try
        {
            const plain = await mount({});
            const time = await timed({});

            expect(MockChart.instances).toHaveLength(1);
            expect(plain.getRootElement()!.querySelector(".chartpanel-error")).toBeNull();
            expect(time.getRootElement()!.querySelector(".chartpanel-error-missing-dep strong")!.textContent)
                .toBe("The Chart.js date adapter is not loaded.");
            plain.destroy();
            time.destroy();
        }
        finally { MockChart._adapters = real; }
    });
});

describe("ChartPanel dates and time zones", () =>
{
    const T0 = Date.UTC(2026, 11, 1, 10);
    const HOUR = 3_600_000;
    const win = (): Record<string, unknown> => window as unknown as Record<string, unknown>;
    const xs = (): number[] => (config().data.datasets[0].data as Array<{ x: number }>).map(d => d.x);

    beforeEach(() => { win().luxon = luxon; });
    afterEach(() => { delete win().luxon; });

    async function timed(points: unknown[], xAxis: Record<string, unknown> = {}, extra: Partial<Opts> = {}):
        Promise<Handle>
    {
        return mount({ kind: "line", categories: [], xAxis: { type: "time", ...xAxis },
            series: [{ id: "p", label: "p95", points }] as never, ...extra });
    }

    test("a time is read from milliseconds, an ISO string with a zone or offset, an SQL string or a Date", async () =>
    {
        const handle = await timed([{ x: T0, y: 1 }, { x: "2026-12-01T11:00:00Z", y: 2 },
            { x: "2026-12-01T17:30:00+05:30", y: 3 }, { x: "2026-12-01 13:00:00", y: 4 },
            { x: new Date(T0 + 4 * HOUR), y: 5 }]);

        expect(xs()).toEqual([T0, T0 + HOUR, T0 + 2 * HOUR, T0 + 3 * HOUR, T0 + 4 * HOUR]);
        handle.destroy();
    });

    test("a time string with no zone is read in UTC, or in dataTimeZone", async () =>
    {
        const utc = await timed([{ x: "2026-12-01T10:00:00", y: 1 }]);
        const india = await timed([{ x: "2026-12-01T15:30:00", y: 1 }], { dataTimeZone: "Asia/Kolkata" });

        expect([(config(0).data.datasets[0].data[0] as { x: number }).x,
            (config(1).data.datasets[0].data[0] as { x: number }).x]).toEqual([T0, T0]);
        utc.destroy();
        india.destroy();
    });

    test("timeZone puts the ticks in that zone and names it in the tooltip and the table", async () =>
    {
        const shown = await timed([{ x: T0, y: 1 }], { timeZone: "UTC" });
        const viewer = await timed([{ x: T0, y: 1 }]);
        const cell = shown.getRootElement()!.querySelector(".chartpanel-sr-table tbody td")!.textContent;

        expect(config(0).options.scales.x.adapters).toEqual({ date: { zone: "UTC" } });
        expect(config(1).options.scales.x.adapters).toBeUndefined();
        expect(cell).toMatch(/10:00:00\sAM UTC/);
        expect(config(0).options.plugins.tooltip.callbacks.title([{ raw: { x: T0, y: 1, i: 0 } }])).toBe(cell);
        shown.destroy();
        viewer.destroy();
    });

    test("a choice gives the point time in milliseconds, whatever form the host gave", async () =>
    {
        const chosen: unknown[] = [];
        const handle = await timed([{ x: "2026-12-01T10:00:00Z", y: 7 }], {}, { onSelect: s => chosen.push(s) });

        config().options.onClick({}, [{ datasetIndex: 0, index: 0 }]);
        expect(chosen).toEqual([{ seriesId: "p", seriesLabel: "p95", index: 0, category: null, value: 7,
            point: { x: T0, y: 7 } }]);
        handle.destroy();
    });

    test("a string that is not a time, and a time zone Luxon does not know, throw", async () =>
    {
        await expect(timed([{ x: "yesterday", y: 1 }])).rejects.toThrow(/point 0.s x, "yesterday", is not a time/);
        await expect(timed([{ x: T0, y: 1 }], { timeZone: "Mars/Olympus" }))
            .rejects.toThrow(/xAxis.timeZone is "Mars\/Olympus", which is not a time zone/);
        const handle = await timed([{ x: T0, y: 1 }]);
        expect(() => handle.setData([], [{ id: "p", label: "P", points: [{ x: "soon", y: 1 }] }] as never))
            .toThrow(/is not a time/);
        handle.destroy();
    });

    test("a time string or a zone without Luxon throws and names Luxon, and numbers need none", async () =>
    {
        delete win().luxon;
        await expect(timed([{ x: "2026-12-01T10:00:00Z", y: 1 }])).rejects.toThrow(/needs Luxon, which is not loaded/);
        await expect(timed([{ x: T0, y: 1 }], { dataTimeZone: "UTC" }))
            .rejects.toThrow(/xAxis.dataTimeZone needs Luxon/);
        const handle = await timed([{ x: T0, y: 1 }, { x: new Date(T0 + HOUR), y: 2 }]);
        expect(xs()).toEqual([T0, T0 + HOUR]);
        handle.destroy();
    });

    test("markers, lines and bands take times as strings and Dates", async () =>
    {
        win()["chartjs-plugin-annotation"] = { getAnnotations: () => [] };
        try
        {
            const handle = await timed([{ x: T0, y: 1 }, { x: T0 + 2 * HOUR, y: 2 }], {}, {
                markers: [{ id: "d", at: "2026-12-01T11:00:00Z", label: "Deploy" }],
                lines: [{ id: "c", value: new Date(T0 + HOUR), axis: "x" }],
                bands: [{ id: "w", from: "2026-12-01 10:00:00", to: new Date(T0 + HOUR), axis: "x" }] });
            const anns = config().options.plugins.annotation.annotations;

            expect([anns["marker-d"].value, anns["line-c"].value, anns["band-w"].xMin, anns["band-w"].xMax])
                .toEqual([T0 + HOUR, T0 + HOUR, T0, T0 + HOUR]);
            handle.destroy();
        }
        finally
        {
            delete win()["chartjs-plugin-annotation"];
        }
    });
});

// ============================================================================
// ZOOM AND PAN (31.4.3 step 4, V1 to V9)
// ============================================================================

describe("ChartPanel linked charts", () =>
{
    const T0 = Date.UTC(2026, 11, 1);
    const HOUR = 3_600_000;
    const POINTS = Array.from({ length: 5 }, (_, i) => ({ x: T0 + i * HOUR, y: i }));
    const win = (): Record<string, unknown> => window as unknown as Record<string, unknown>;
    const chart = (n: number): MockChart => MockChart.instances[n];
    const plugin = (n: number, id: string): Record<string, any> =>
        config(n).plugins.find(p => p.id === id) as Record<string, any>;
    /** A pointer at pixel x on chart n, or leaving it, as Chart.js hands the event to a plugin. */
    const point = (n: number, x: number | null): void =>
    {
        plugin(n, "chartpanelLink").afterEvent(chart(n), x === null
            ? { event: { type: "mouseout", x: null }, inChartArea: false }
            : { event: { type: "mousemove", x }, inChartArea: true });
    };

    beforeEach(() => { win().ChartZoom = {}; MockChart.span = { min: T0, max: T0 + 4 * HOUR }; });
    afterEach(() => { delete win().ChartZoom; });

    /** A line chart on a time axis, in a link group. */
    async function linked(linkGroup: string, extra: Partial<Opts> = {}): Promise<Handle>
    {
        return mount({ kind: "line", categories: [], xAxis: { type: "time" }, linkGroup,
            series: [{ id: "p", label: "p95", points: POINTS }], ...extra });
    }

    test("zoomable charts in one group share the span, once each, and only the brushed chart sends a range",
        async () =>
    {
        const heard: unknown[] = [];
        const a = await linked("span", { zoomable: true, onRange: (r) => heard.push(["a", r]) });
        const b = await linked("span", { zoomable: true, onRange: (r) => heard.push(["b", r]) });
        const other = await linked("elsewhere", { zoomable: true });

        chart(0).scales.x = mockScale({ min: T0 + HOUR, max: T0 + 3 * HOUR });
        config(0).options.plugins.zoom.zoom.onZoom({ trigger: "drag" });

        expect(chart(1).zooms).toEqual([{ min: T0 + HOUR, max: T0 + 3 * HOUR }]);
        expect(b.getRange()).toEqual({ from: T0 + HOUR, to: T0 + 3 * HOUR });
        expect(chart(0).zooms).toEqual([]);
        expect(chart(2).zooms).toEqual([]);
        expect(heard).toEqual([["a", { from: T0 + HOUR, to: T0 + 3 * HOUR }]]);
        expect(b.getRootElement()!.querySelector(".chartpanel-sr-live")?.textContent ?? "").toBe("");

        b.resetZoom();
        expect([chart(0).zoomResets, a.getRange()]).toEqual([1, { from: T0, to: T0 + 4 * HOUR }]);
        [a, b, other].forEach(h => h.destroy());
    });

    test("a chart that joins a zoomed group shows the span of the group", async () =>
    {
        const a = await linked("late", { zoomable: true });
        a.setRange(T0 + HOUR, T0 + 2 * HOUR);
        const b = await linked("late", { zoomable: true });

        expect(b.getRange()).toEqual({ from: T0 + HOUR, to: T0 + 2 * HOUR });
        [a, b].forEach(h => h.destroy());
    });

    test("a pointer on one chart shows its time, and the nearest point, on the others, and leaving clears it",
        async () =>
    {
        const a = await linked("hair");
        const b = await linked("hair");
        const renders = chart(1).renders;

        // Pixel 50 of 100 is the middle of the four hours.
        point(0, 50);
        expect([chart(1).active, chart(1).tooltip.active]).toEqual([[{ datasetIndex: 0, index: 2 }],
            [{ datasetIndex: 0, index: 2 }]]);
        expect(chart(1).renders).toBeGreaterThan(renders);
        expect(chart(0).active).toEqual([]);

        const lines: number[] = [];
        const ctx = { save: () => undefined, restore: () => undefined, beginPath: () => undefined,
            setLineDash: () => undefined, stroke: () => undefined, lineTo: () => undefined,
            moveTo: (x: number) => { lines.push(x); } };
        const draw = (n: number): void => plugin(n, "chartpanelLink").afterDatasetsDraw(
            { ctx, chartArea: { left: 0, right: 100, top: 0, bottom: 50 }, scales: chart(n).scales });
        draw(0);
        draw(1);
        expect(lines).toEqual([50.5, 50.5]);

        point(0, null);
        expect([chart(1).active, chart(1).tooltip.active]).toEqual([[], []]);
        lines.length = 0;
        draw(1);
        expect(lines).toEqual([]);
        [a, b].forEach(h => h.destroy());
    });

    test("the arrow keys on one chart show the time of the item on the others", async () =>
    {
        const a = await linked("keys", { selectable: true });
        const b = await linked("keys");
        const wrap = a.getRootElement()!.querySelector(".chartpanel-canvas-wrap") as HTMLElement;

        wrap.dispatchEvent(new FocusEvent("focus"));
        wrap.dispatchEvent(new KeyboardEvent("keydown", { key: "ArrowRight", bubbles: true }));
        expect(chart(1).active).toEqual([{ datasetIndex: 0, index: 1 }]);
        wrap.dispatchEvent(new FocusEvent("blur"));
        expect(chart(1).active).toEqual([]);
        [a, b].forEach(h => h.destroy());
    });

    test("a chart of categories ignores its group, and a destroyed chart leaves it", async () =>
    {
        const bars = await mount({ linkGroup: "mixed" });
        const a = await linked("mixed");
        const b = await linked("mixed");
        b.destroy();

        point(1, 50);
        expect(chart(0).active).toEqual([]);
        expect(config(0).plugins.some(p => p.id === "chartpanelLink")).toBe(false);
        expect(chart(2).destroyed).toBe(true);
        [bars, a].forEach(h => h.destroy());
    });
});

describe("ChartPanel zoom and pan", () =>
{
    const T0 = Date.UTC(2026, 11, 1);
    const HOUR = 3_600_000;
    /** Five hourly points, so the smallest gap, and the narrowest span, is an hour. */
    const POINTS = Array.from({ length: 5 }, (_, i) => ({ x: T0 + i * HOUR, y: i }));
    const win = (): Record<string, unknown> => window as unknown as Record<string, unknown>;
    const root = (handle: Handle): HTMLElement => handle.getRootElement() as HTMLElement;
    const key = (handle: Handle, k: string): void =>
    {
        root(handle).querySelector(".chartpanel-canvas-wrap")!
            .dispatchEvent(new KeyboardEvent("keydown", { key: k, bubbles: true }));
    };
    const button = (handle: Handle, name: string): HTMLButtonElement =>
        root(handle).querySelector(`.chartpanel-zoombar button[aria-label="${name}"]`) as HTMLButtonElement;
    const chart = (n = 0): MockChart => MockChart.instances[n];
    const zoom = (n = 0): Record<string, any> => config(n).options.plugins.zoom;

    beforeEach(() => { win().ChartZoom = {}; });
    afterEach(() => { delete win().ChartZoom; });

    /** A zoomable line chart, whose mock x scale spans the five hours. */
    async function zoomable(extra: Partial<Opts> = {}): Promise<Handle>
    {
        MockChart.span = { min: T0, max: T0 + 4 * HOUR };
        return mount({ kind: "line", categories: [], xAxis: { type: "time" }, zoomable: true,
            series: [{ id: "p", label: "p95", points: POINTS }], ...extra });
    }

    test("a zoomable chart pans with a drag and brushes with Shift, and leaves the wheel and a pinch to the page",
        async () =>
    {
        const handle = await zoomable();
        const z = zoom();

        expect([z.pan.enabled, z.pan.mode, z.zoom.mode]).toEqual([true, "x", "x"]);
        expect([z.zoom.drag.enabled, z.zoom.drag.modifierKey]).toEqual([true, "shift"]);
        expect([z.zoom.wheel.enabled, z.zoom.pinch.enabled]).toEqual([false, false]);
        expect(z.limits.x).toEqual({ min: "original", max: "original", minRange: HOUR });
        expect(root(handle).classList.contains("chartpanel--zoomable")).toBe(true);
        handle.destroy();
    });

    test("an embedded chart rejects a pan by a finger and takes one by a mouse, and an expanded one takes both",
        async () =>
    {
        const handle = await zoomable();
        const start = (type: string): boolean => zoom().pan.onPanStart({ event: { pointerType: type } });

        expect([start("touch"), start("mouse"), start("pen")]).toEqual([false, true, true]);
        handle.expand();
        expect([start("touch"), zoom().zoom.wheel.enabled, zoom().zoom.wheel.modifierKey, zoom().zoom.pinch.enabled])
            .toEqual([true, true, "ctrl", true]);
        handle.collapse();
        expect([start("touch"), zoom().zoom.wheel.enabled]).toEqual([false, false]);
        handle.destroy();
    });

    test("after each update the canvas takes the chart touch-action, over the one the zoom plugin writes",
        async () =>
    {
        const handle = await zoomable();
        const plugin = config().plugins.find(p => p.id === "chartpanelTouchAction") as Record<string, any>;
        const canvas = root(handle).querySelector("canvas") as HTMLCanvasElement;

        canvas.style.touchAction = "pan-y";
        plugin.afterUpdate({ canvas });
        expect(canvas.style.touchAction).toBe("pan-y pinch-zoom");
        handle.expand();
        plugin.afterUpdate({ canvas });
        expect(canvas.style.touchAction).toBe("none");
        handle.destroy();
    });

    test("zoom stays off a sparkline, a chart of categories, and a chart not made zoomable", async () =>
    {
        const spark = await mount({ kind: "sparkline", categories: [], xAxis: { type: "time" }, zoomable: true,
            series: [{ id: "p", label: "p95", points: POINTS }] });
        const bars = await mount({ zoomable: true });
        const plain = await mount({ kind: "line", categories: [], xAxis: { type: "time" },
            series: [{ id: "p", label: "p95", points: POINTS }] });

        expect([0, 1, 2].map(n => config(n).options.plugins.zoom)).toEqual([undefined, undefined, undefined]);
        expect([spark, bars, plain].map(h => root(h).querySelector(".chartpanel-zoombar"))).toEqual([null, null, null]);
        expect(bars.getRange()).toBeNull();
        expect(() => plain.setRange(T0, T0 + HOUR)).toThrow(/setRange\(\) needs a zoomable chart/);
        expect(() => plain.resetZoom()).toThrow(/resetZoom\(\) needs a zoomable chart/);
        [spark, bars, plain].forEach(h => h.destroy());
    });

    test("a zoomable chart with no zoom plugin shows what to load", async () =>
    {
        delete win().ChartZoom;
        const handle = await zoomable();

        expect(root(handle).querySelector(".chartpanel-error-missing-dep")?.textContent)
            .toMatch(/The chart zoom plugin is not loaded\..*\/lib\/chartjs-plugin-zoom/);
        expect(MockChart.instances).toHaveLength(0);
        handle.destroy();
    });

    test("the buttons zoom in and out around the middle and show all times, and say when they would do nothing",
        async () =>
    {
        const handle = await zoomable();
        const disabled = (): string[] => ["Zoom in", "Zoom out", "Show all times"]
            .map(n => button(handle, n).getAttribute("aria-disabled") as string);

        expect(disabled()).toEqual(["false", "true", "true"]);
        button(handle, "Zoom in").click();
        expect(handle.getRange()).toEqual({ from: T0 + HOUR, to: T0 + 3 * HOUR });
        expect(disabled()).toEqual(["false", "false", "false"]);
        button(handle, "Zoom in").click();
        expect(handle.getRange()).toEqual({ from: T0 + 1.5 * HOUR, to: T0 + 2.5 * HOUR });
        expect(disabled()).toEqual(["true", "false", "false"]);
        // At an hour, the smallest gap, zoom in does nothing.
        button(handle, "Zoom in").click();
        expect(chart().zooms).toHaveLength(2);
        button(handle, "Zoom out").click();
        expect(handle.getRange()).toEqual({ from: T0 + HOUR, to: T0 + 3 * HOUR });
        button(handle, "Show all times").click();
        expect([chart().zoomResets, handle.getRange(), disabled()])
            .toEqual([1, { from: T0, to: T0 + 4 * HOUR }, ["false", "true", "true"]]);
        expect(root(handle).querySelector(".chartpanel-sr-live")?.textContent).toBe("Showing all times");
        handle.destroy();
    });

    test("the plus, minus and 0 keys zoom, and a zoomable chart takes the keyboard focus", async () =>
    {
        const handle = await zoomable();
        const wrap = root(handle).querySelector(".chartpanel-canvas-wrap") as HTMLElement;

        expect([wrap.tabIndex, wrap.getAttribute("role")]).toEqual([0, "application"]);
        key(handle, "+");
        expect(handle.getRange()).toEqual({ from: T0 + HOUR, to: T0 + 3 * HOUR });
        key(handle, "-");
        expect(handle.getRange()).toEqual({ from: T0, to: T0 + 4 * HOUR });
        key(handle, "+");
        key(handle, "0");
        expect(chart().zoomResets).toBe(1);
        handle.destroy();
    });

    test("an arrow key past the edge of a zoomed chart pans it just enough to show the next point", async () =>
    {
        const handle = await zoomable();
        handle.setRange(T0, T0 + 2 * HOUR);

        key(handle, "End");
        expect(handle.getRange()).toEqual({ from: T0 + 2 * HOUR, to: T0 + 4 * HOUR });
        key(handle, "Home");
        expect(handle.getRange()).toEqual({ from: T0, to: T0 + 2 * HOUR });
        handle.destroy();
    });

    test("a brush sends its range to onRange, then to each range listener, and a pan or a wheel sends nothing",
        async () =>
    {
        const heard: unknown[] = [];
        const handle = await zoomable({ onRange: (r) => heard.push(["onRange", r]) });
        handle.on("range", (r) => heard.push(["on", r]));
        const brush = (from: number, to: number, trigger: string): void =>
        {
            chart().scales.x = { min: from, max: to };
            zoom().zoom.onZoom({ chart: chart(), trigger });
        };

        brush(T0 + HOUR, T0 + 2 * HOUR, "wheel");
        zoom().pan.onPanComplete();
        brush(T0 + HOUR, T0 + 3 * HOUR, "drag");
        // A brush the plugin refuses, such as one narrower than an hour, leaves the span as it was, and sends nothing.
        brush(T0 + HOUR, T0 + 3 * HOUR, "drag");
        brush(T0, T0 + HOUR, "api");

        const range = { from: T0 + HOUR, to: T0 + 3 * HOUR };
        expect(heard).toEqual([["onRange", range], ["on", range]]);
        expect(root(handle).querySelector(".chartpanel-sr-live")?.textContent).toMatch(/^Showing .+ to .+$/);
        handle.destroy();
    });

    test("the pick button sends the times shown, all of them or the zoomed span, as a brush does", async () =>
    {
        const heard: unknown[] = [];
        const handle = await zoomable({ onRange: (r) => heard.push(["onRange", r]) });
        handle.on("range", (r) => heard.push(["on", r]));

        expect(button(handle, "Pick the times shown").getAttribute("aria-disabled")).toBe("false");
        button(handle, "Pick the times shown").click();
        handle.setRange(T0 + HOUR, T0 + 2 * HOUR);
        button(handle, "Pick the times shown").click();

        const all = { from: T0, to: T0 + 4 * HOUR };
        const zoomed = { from: T0 + HOUR, to: T0 + 2 * HOUR };
        expect(heard).toEqual([["onRange", all], ["on", all], ["onRange", zoomed], ["on", zoomed]]);
        handle.setData([], [{ id: "p", label: "p95", points: [] }]);
        expect(button(handle, "Pick the times shown").getAttribute("aria-disabled")).toBe("true");
        handle.destroy();
    });

    test("setRange reads times as the data does, keeps the span within the data, and refuses from after to",
        async () =>
    {
        const handle = await zoomable();

        handle.setRange(new Date(T0 + HOUR), T0 + 2 * HOUR);
        expect(handle.getRange()).toEqual({ from: T0 + HOUR, to: T0 + 2 * HOUR });
        // A span past the last point slides back inside, and one wider than the data shows all of it.
        handle.setRange(T0 + 3 * HOUR, T0 + 5 * HOUR);
        expect(handle.getRange()).toEqual({ from: T0 + 2 * HOUR, to: T0 + 4 * HOUR });
        handle.setRange(T0 - 9 * HOUR, T0 + 9 * HOUR);
        expect(handle.getRange()).toEqual({ from: T0, to: T0 + 4 * HOUR });
        handle.setRange(T0 + 2 * HOUR, T0 + 2 * HOUR + 60_000);
        expect(handle.getRange()).toEqual({ from: T0 + 2 * HOUR, to: T0 + 3 * HOUR });
        expect(() => handle.setRange(T0 + HOUR, T0)).toThrow(/from must be a time before to/);
        handle.destroy();
    });

    test("a rebuild, a new theme and new data in place keep the span", async () =>
    {
        const handle = await zoomable();
        handle.setRange(T0 + HOUR, T0 + 2 * HOUR);

        handle.setState("loading");
        handle.setState("ready");
        const rebuilt = MockChart.instances.at(-1) as MockChart;
        expect(rebuilt.zooms.at(-1)).toEqual({ min: T0 + HOUR, max: T0 + 2 * HOUR });

        rebuilt.zooms = [];
        document.documentElement.setAttribute("data-bs-theme", "dark");
        await Promise.resolve();
        expect(rebuilt.zooms).toEqual([{ min: T0 + HOUR, max: T0 + 2 * HOUR }]);
        expect(zoom(MockChart.instances.length - 1).pan.enabled).toBe(true);

        rebuilt.zooms = [];
        handle.setData([], [{ id: "p", label: "p95", points: [...POINTS, { x: T0 + 5 * HOUR, y: 1 }] }]);
        expect(rebuilt.zooms).toEqual([{ min: T0 + HOUR, max: T0 + 2 * HOUR }]);
        handle.destroy();
    });

    test("setRange before the chart is drawn keeps the span for the first drawing", async () =>
    {
        const handle = await zoomable({ state: "loading" });

        handle.setRange(T0 + HOUR, T0 + 2 * HOUR);
        expect(handle.getRange()).toBeNull();
        handle.setState("ready");
        expect(chart().zooms.at(-1)).toEqual({ min: T0 + HOUR, max: T0 + 2 * HOUR });
        handle.destroy();
    });

    test("a zoomable chart has a range slider of all its times, whose thumbs read and follow the times shown",
        async () =>
    {
        const handle = await zoomable();
        const thumbs = root(handle).querySelectorAll<HTMLElement>(".chartpanel-zoombar .slider-thumb");
        const now = (): string[] => [...thumbs].map(t => t.getAttribute("aria-valuenow") as string);

        expect([...thumbs].map(t => t.getAttribute("aria-label")))
            .toEqual(["Start of the times shown", "End of the times shown"]);
        expect([thumbs[0].getAttribute("aria-valuemin"), thumbs[0].getAttribute("aria-valuemax")])
            .toEqual([String(T0), String(T0 + 4 * HOUR)]);
        expect(now()).toEqual([String(T0), String(T0 + 4 * HOUR)]);
        expect(thumbs[1].getAttribute("aria-valuetext")).toMatch(/2026/);
        button(handle, "Zoom in").click();
        expect(now()).toEqual([String(T0 + HOUR), String(T0 + 3 * HOUR)]);
        handle.setRange(T0 + 2 * HOUR, T0 + 4 * HOUR);
        expect(now()).toEqual([String(T0 + 2 * HOUR), String(T0 + 4 * HOUR)]);
        button(handle, "Show all times").click();
        expect(now()).toEqual([String(T0), String(T0 + 4 * HOUR)]);
        handle.destroy();
    });

    test("after each update the thumbs take the span the chart shows, as when Chart.js sizes its scales late",
        async () =>
    {
        const handle = await zoomable();
        const plugin = config().plugins.find(p => p.id === "chartpanelTouchAction") as Record<string, any>;
        const canvas = root(handle).querySelector("canvas") as HTMLCanvasElement;
        const thumbs = root(handle).querySelectorAll<HTMLElement>(".chartpanel-zoombar .slider-thumb");

        chart().scales.x = { min: T0 + HOUR, max: T0 + 2 * HOUR };
        plugin.afterUpdate({ canvas });
        expect([...thumbs].map(t => t.getAttribute("aria-valuenow")))
            .toEqual([String(T0 + HOUR), String(T0 + 2 * HOUR)]);
        handle.destroy();
    });

    test("a thumb moves the span shown, no narrower than the smallest gap, and sends no range", async () =>
    {
        const heard: unknown[] = [];
        const handle = await zoomable({ onRange: (r) => heard.push(r) });
        const thumbs = root(handle).querySelectorAll<HTMLElement>(".chartpanel-zoombar .slider-thumb");
        const press = (thumb: HTMLElement, k: string): void =>
        {
            thumb.dispatchEvent(new KeyboardEvent("keydown", { key: k, bubbles: true, cancelable: true }));
        };

        press(thumbs[0], "PageUp");
        expect(handle.getRange()).toEqual({ from: T0 + 0.4 * HOUR, to: T0 + 4 * HOUR });
        // The start thumb at the end shows the last hour, and both thumbs move to it.
        press(thumbs[0], "End");
        expect(handle.getRange()).toEqual({ from: T0 + 3 * HOUR, to: T0 + 4 * HOUR });
        expect(thumbs[0].getAttribute("aria-valuenow")).toBe(String(T0 + 3 * HOUR));
        expect(heard).toEqual([]);
        expect(root(handle).querySelector(".chartpanel-sr-live")?.textContent ?? "").toBe("");
        handle.destroy();
    });

    test("a zoomable chart with no Slider shows what to load", async () =>
    {
        const made = win().createSlider;
        delete win().createSlider;
        try
        {
            const handle = await zoomable();
            expect(root(handle).querySelector(".chartpanel-error-missing-dep")?.textContent)
                .toMatch(/Slider is not loaded\..*slider\.js and slider\.css/);
            expect(MockChart.instances).toHaveLength(0);
            handle.destroy();
        }
        finally
        {
            win().createSlider = made;
        }
    });

    test("the click that ends a pan over a marker does not choose the marker", async () =>
    {
        win()["chartjs-plugin-annotation"] = { getAnnotations: () => [] };
        const chosen: unknown[] = [];
        try
        {
            const handle = await zoomable({ markers: [{ id: "d", at: T0 + HOUR, label: "Deploy" }],
                onMarker: (m) => chosen.push(m) });
            const click = config().options.plugins.annotation.annotations["marker-d"].click;

            chart().panning = true;
            click({}, { native: "end of pan" });
            chart().panning = false;
            click({}, { native: "a click" });

            expect(chosen).toEqual([{ id: "d", at: T0 + HOUR, label: "Deploy" }]);
            handle.destroy();
        }
        finally
        {
            delete win()["chartjs-plugin-annotation"];
        }
    });
});
