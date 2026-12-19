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

// ============================================================================
// CHART.JS MOCK
// ============================================================================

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

    public static reset(): void
    {
        MockChart.instances = [];
        MockChart.lastCanvas = null;
        MockChart.updateAnimateCalls = [];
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
