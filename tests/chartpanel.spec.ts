/**
 * SPDX-FileCopyrightText: 2026 Priya Vijai Kalyan <priyavijai.kalyan2007@proton.me>
 * SPDX-License-Identifier: MIT
 */
/**
 * ⚓ TESTS: ChartPanel kinds and choices in a real browser (specs/chartpanel.md, 31.4.1): the real Chart.js draws
 *    each new kind as its own chart type, the axis labels become titles and value labels print (#349), a click on a
 *    bar reaches onSelect through Chart.js's own hit test, and the keyboard moves a highlight and chooses. Lines and
 *    bands (31.4.2) draw through the real annotation plugin, on the axis each names. Markers (31.4.2) show the real
 *    HoverCard, and a click or the keyboard reaches onMarker and not onSelect. A time axis (31.4.3) places points by
 *    their time through the real date adapter, and Chart.js downsamples a long line.
 *
 *    Each test makes its own chart on the demo page, so what it checks is the component, not the page.
 */

import { test, expect, type Page } from "@playwright/test";

/**
 * Makes a chart in a fresh 600 by 300 box, waits until Chart.js has sized it, and returns the box's id. Choices land
 * in window.__chosen, chosen markers in window.__markers, and picked ranges in window.__ranges. The handle is
 * window.__panels[id].
 */
async function make(page: Page, id: string, options: Record<string, unknown>, selectable = false,
    markers = false): Promise<string>
{
    await page.evaluate(({ id, options, selectable, markers }) =>
    {
        const w = window as unknown as Record<string, any>;
        const box = document.createElement("div");

        box.id = id;
        box.style.cssText = "width:600px;height:300px";
        document.querySelector("main")!.prepend(box);
        w.__chosen = [];
        w.__markers = [];
        w.__ranges = [];
        w.__panels = w.__panels ?? {};
        w.__panels[id] = w.createChartPanel({ container: box, ariaLabel: id, ...options,
            ...(options.zoomable ? { onRange: (r: unknown) => w.__ranges.push(r) } : {}),
            ...(selectable ? { onSelect: (s: unknown) => w.__chosen.push(s) } : {}),
            ...(markers ? { onMarker: (m: unknown) => w.__markers.push(m) } : {}) });
    }, { id, options, selectable, markers });

    // Chart.js sizes the chart to its box once the box is laid out, a frame or more later.
    await expect.poll(() => page.evaluate((box) =>
        (window as any).Chart.getChart(document.querySelector(`#${box} canvas`))?.width, id)).toBe(600);

    return id;
}

/** Reads from the Chart.js chart in a box. */
async function chart<T>(page: Page, id: string, read: (c: any) => T): Promise<T>
{
    const handle = await page.evaluateHandle((box) =>
        (window as any).Chart.getChart(document.querySelector(`#${box} canvas`)), id);

    return handle.evaluate(read);
}

/** The canvas of a box as a data URL, to compare two drawings. */
function pixels(page: Page, id: string): Promise<string>
{
    return page.locator(`#${id} canvas`).evaluate((c: HTMLCanvasElement) => c.toDataURL());
}

const T0 = Date.UTC(2026, 11, 1);
const HOUR = 3_600_000;

const TWO = { categories: ["Mon", "Tue", "Wed"], series: [
    { id: "err", label: "Errors", data: [4, 9, 3] },
    { id: "warn", label: "Warnings", data: [12, 15, 10] },
] };

test.describe("ChartPanel kinds and choices", () =>
{
    test.beforeEach(async ({ page }) =>
    {
        // No animation, so a drawing is final as soon as it is made.
        await page.emulateMedia({ reducedMotion: "reduce" });
        await page.goto("/demo/components/chartpanel.html");
    });

    test("each new kind draws as its own Chart.js chart type", async ({ page }) =>
    {
        const slices = { categories: ["A", "B", "C"], series: [{ id: "s", label: "S", data: [1, 2, 3] }] };
        const points = { categories: [], series: [{ id: "p", label: "P", points: [{ x: 1, y: 2, r: 4 }] }] };
        const cases: [string, Record<string, unknown>, string][] = [
            ["pie", slices, "pie"], ["donut", slices, "doughnut"], ["polar", slices, "polarArea"],
            ["radar", slices, "radar"], ["scatter", points, "scatter"], ["bubble", points, "bubble"],
            ["waterfall", { ...slices, totals: [] }, "bar"], ["combo", slices, "bar"],
        ];

        for (const [kind, data, type] of cases)
        {
            const id = await make(page, `kind-${kind}`, { kind, ...data });

            expect(await chart(page, id, (c) => c.config.type), kind).toBe(type);
        }
    });

    test("a waterfall floats its changes and a combo puts its line on the right axis", async ({ page }) =>
    {
        const fall = await make(page, "fall", { kind: "waterfall", categories: ["Start", "Up", "Down", "End"],
            totals: ["End"], series: [{ id: "w", label: "W", data: [10, 5, -3, 0] }] });
        const combo = await make(page, "combo", { kind: "combo", categories: ["A", "B"], series: [
            { id: "c", label: "Count", data: [1, 2] },
            { id: "r", label: "Rate", data: [5, 6], type: "line", axis: "y2" },
        ] });

        expect(await chart(page, fall, (c) => c.data.datasets[0].data)).toEqual([[0, 10], [10, 15], [15, 12], [0, 12]]);
        expect(await chart(page, combo, (c) => [c.data.datasets[1].type, c.scales.y2.position]))
            .toEqual(["line", "right"]);
    });

    test("a horizontal bar chart lays its bars across", async ({ page }) =>
    {
        const id = await make(page, "across", { kind: "bar", horizontal: true, ...TWO });

        expect(await chart(page, id, (c) => [c.options.indexAxis, c.scales.y.type])).toEqual(["y", "category"]);
    });

    test("the axis labels are drawn as titles (#349)", async ({ page }) =>
    {
        const id = await make(page, "titled", { kind: "bar", ...TWO, xAxis: { label: "Day" },
            yAxis: { label: "Count" } });

        expect(await chart(page, id, (c) => [c.scales.x.options.title.display, c.scales.x.options.title.text,
            c.scales.y.options.title.text])).toEqual([true, "Day", "Count"]);
    });

    test("showValueLabels prints the values on the chart (#349)", async ({ page }) =>
    {
        const plain = await make(page, "plain", { kind: "bar", ...TWO });
        const labelled = await make(page, "labelled", { kind: "bar", ...TWO, showValueLabels: true });

        expect(await pixels(page, labelled)).not.toBe(await pixels(page, plain));
    });

    test("a donut writes its center label", async ({ page }) =>
    {
        const data = { categories: ["A", "B"], series: [{ id: "s", label: "S", data: [1, 2] }] };
        const bare = await make(page, "bare", { kind: "donut", ...data });
        const centred = await make(page, "centred", { kind: "donut", ...data, centerLabel: "Total 3" });

        expect(await pixels(page, centred)).not.toBe(await pixels(page, bare));
        await expect(page.locator("#centred .chartpanel-canvas-wrap"))
            .toHaveAttribute("aria-label", "centred. Total 3");
    });

    test("a click on a bar chooses it", async ({ page }) =>
    {
        const id = await make(page, "clicked", { kind: "bar", ...TWO }, true);
        const at = await chart(page, id, (c) =>
        {
            const bar = c.getDatasetMeta(1).data[2];

            return { x: bar.x, y: (bar.y + bar.base) / 2 };
        });

        await page.locator(`#${id} canvas`).click({ position: at });

        // Chart.js handles a pointer event on the next animation frame.
        await expect.poll(() => page.evaluate(() => (window as any).__chosen)).toEqual([{ seriesId: "warn",
            seriesLabel: "Warnings", index: 2, category: "Wed", value: 10, point: null }]);
    });

    test("the keyboard moves a highlight with its tooltip, reads it out, and Enter chooses", async ({ page }) =>
    {
        const id = await make(page, "keyed", { kind: "bar", ...TWO }, true);
        const target = page.getByRole("application", { name: "keyed" });
        const before = await pixels(page, id);

        await target.focus();
        await target.press("ArrowRight");
        await target.press("ArrowDown");

        await expect(page.locator(`#${id} .chartpanel-sr-live`)).toHaveText("Warnings, Tue: 15");
        expect(await chart(page, id, (c) => [c.getActiveElements().map((e: any) => [e.datasetIndex, e.index]),
            c.tooltip.getActiveElements().length, c.tooltip.opacity > 0])).toEqual([[[1, 1]], 1, true]);
        expect(await pixels(page, id)).not.toBe(before);

        await target.press("Enter");

        expect(await page.evaluate(() => (window as any).__chosen)).toEqual([{ seriesId: "warn",
            seriesLabel: "Warnings", index: 1, category: "Tue", value: 15, point: null }]);
    });

    test("the keyboard moves across the slices of a pie", async ({ page }) =>
    {
        await make(page, "sliced", { kind: "pie", categories: ["A", "B", "C"],
            series: [{ id: "s", label: "Share", data: [1, 2, 3] }] }, true);
        const target = page.getByRole("application", { name: "sliced" });

        await target.focus();
        await target.press("ArrowRight");

        await expect(page.locator("#sliced .chartpanel-sr-live")).toHaveText("Share, B: 2");
        expect(await chart(page, "sliced", (c) => [c.getActiveElements().map((e: any) => [e.datasetIndex, e.index]),
            c.tooltip.opacity > 0])).toEqual([[[0, 1]], true]);
    });

    test("a line above every value stretches the value axis, and a band draws with it", async ({ page }) =>
    {
        const id = await make(page, "lined", { kind: "line", categories: ["Mon", "Tue", "Wed"],
            series: [{ id: "p", label: "p95", data: [210, 240, 260] }],
            lines: [{ id: "slo", value: 300, label: "SLO" }], bands: [{ id: "normal", from: 150, to: 250 }] });

        expect(await chart(page, id, (c) => [c.scales.y.max >= 300,
            (window as any)["chartjs-plugin-annotation"].getAnnotations(c).map((e: any) => e.options.id)]))
            .toEqual([true, ["band-normal", "line-slo"]]);
    });

    test("a band over one category covers its bars whole", async ({ page }) =>
    {
        const id = await make(page, "banded", { kind: "bar", ...TWO,
            bands: [{ id: "tue", from: "Tue", to: "Tue", axis: "x" }] });

        expect(await chart(page, id, (c) =>
        {
            const band = (window as any)["chartjs-plugin-annotation"].getAnnotations(c)[0];
            const bars = [c.getDatasetMeta(0).data[1], c.getDatasetMeta(1).data[1]];

            return bars.every((b: any) => band.x <= b.x - b.width / 2 && b.x + b.width / 2 <= band.x2);
        })).toBe(true);
    });

    test("a band on the first category covers it and leaves the axis as it was", async ({ page }) =>
    {
        const bars = (c: any): number[] => c.getDatasetMeta(0).data.map((b: any) => Math.round(b.x));
        const plain = await make(page, "unbanded", { kind: "bar", ...TWO });
        const edged = await make(page, "edged", { kind: "bar", ...TWO,
            bands: [{ id: "mon", from: "Mon", to: "Mon", axis: "x" }] });
        const covered = await chart(page, edged, (c) =>
        {
            const band = (window as any)["chartjs-plugin-annotation"].getAnnotations(c)[0];
            const bar = c.getDatasetMeta(0).data[0];

            return band.x <= bar.x - bar.width / 2 && bar.x + bar.width / 2 <= band.x2;
        });

        expect(covered).toBe(true);
        expect(await chart(page, edged, bars)).toEqual(await chart(page, plain, bars));
    });

    test("on a horizontal bar chart a line on the value axis stands upright", async ({ page }) =>
    {
        const id = await make(page, "upright", { kind: "bar", horizontal: true, ...TWO,
            lines: [{ id: "cap", value: 10 }] });

        const [x, x2, at] = await chart(page, id, (c) =>
        {
            const line = (window as any)["chartjs-plugin-annotation"].getAnnotations(c)[0];

            return [line.x, line.x2, c.scales.x.getPixelForValue(10)].map(Math.round);
        });

        expect([x, x2]).toEqual([at, at]);
    });

    test("a line at a category the chart does not have adds nothing to the axis", async ({ page }) =>
    {
        const id = await make(page, "rolled", { kind: "bar", ...TWO, lines: [
            { id: "tue", value: "Tue", axis: "x" }, { id: "sun", value: "Sun", axis: "x" }] });

        expect(await chart(page, id, (c) => [c.scales.x.getLabels(),
            (window as any)["chartjs-plugin-annotation"].getAnnotations(c).map((e: any) => e.options.id)]))
            .toEqual([["Mon", "Tue", "Wed"], ["line-tue"]]);
    });

    test("the pointer on a marker shows its card, even with a band under it", async ({ page }) =>
    {
        const id = await make(page, "hovered", { kind: "bar", ...TWO,
            bands: [{ id: "tue", from: "Tue", to: "Tue", axis: "x" }],
            markers: [{ id: "deploy", at: "Tue", label: "Deploy", description: "Rolled out v2" }] });
        const at = await chart(page, id, (c) =>
        {
            const line = (window as any)["chartjs-plugin-annotation"].getAnnotations(c)
                .find((e: any) => e.options.id === "marker-deploy");

            return { x: line.x, y: (line.y + line.y2) / 2 };
        });

        await page.locator(`#${id} canvas`).hover({ position: at });

        await expect(page.locator(".hovercard-title")).toHaveText("Deploy");
        await expect(page.locator(".hovercard")).toContainText("Rolled out v2");
    });

    test("a click on a marker over a bar chooses the marker and not the bar", async ({ page }) =>
    {
        // One series, so the bar is centred on its category, where the marker is.
        const id = await make(page, "pinned", { kind: "bar", categories: TWO.categories, series: [TWO.series[1]],
            markers: [{ id: "deploy", at: "Wed", label: "Deploy" }] }, true, true);
        const at = await chart(page, id, (c) =>
        {
            const bar = c.getDatasetMeta(0).data[2];
            const line = (window as any)["chartjs-plugin-annotation"].getAnnotations(c)[0];

            return { x: line.x, y: (bar.y + bar.base) / 2, onBar: Math.abs(line.x - bar.x) < 1 };
        });

        expect(at.onBar).toBe(true);

        await page.locator(`#${id} canvas`).click({ position: { x: at.x, y: at.y } });

        await expect.poll(() => page.evaluate(() => (window as any).__markers)).toEqual([
            { id: "deploy", at: "Wed", label: "Deploy" }]);
        expect(await page.evaluate(() => (window as any).__chosen)).toEqual([]);
    });

    test("ArrowDown past the last series reaches a marker, shows its card, and Enter chooses it", async ({ page }) =>
    {
        await make(page, "walked", { kind: "bar", ...TWO,
            markers: [{ id: "deploy", at: "Tue", label: "Deploy" }] }, false, true);
        const target = page.getByRole("application", { name: "walked" });

        await target.focus();
        await target.press("ArrowDown");
        await target.press("ArrowDown");

        await expect(page.locator("#walked .chartpanel-sr-live")).toHaveText("Marker: Deploy, Tue");
        await expect(page.locator(".hovercard-title")).toHaveText("Deploy");

        await target.press("Enter");

        expect(await page.evaluate(() => (window as any).__markers)).toEqual([
            { id: "deploy", at: "Tue", label: "Deploy" }]);
    });

    test("on a horizontal bar chart a marker lies across, at its category", async ({ page }) =>
    {
        const id = await make(page, "across", { kind: "bar", horizontal: true, ...TWO,
            markers: [{ id: "deploy", at: "Tue", label: "Deploy" }] });

        const [y, y2, at] = await chart(page, id, (c) =>
        {
            const line = (window as any)["chartjs-plugin-annotation"].getAnnotations(c)[0];

            return [line.y, line.y2, c.scales.y.getPixelForValue(1)].map(Math.round);
        });

        expect([y, y2]).toEqual([at, at]);
    });

    test("a marker at a category the chart does not have adds nothing to the axis", async ({ page }) =>
    {
        const id = await make(page, "later", { kind: "bar", ...TWO, markers: [
            { id: "tue", at: "Tue", label: "Deploy" }, { id: "sun", at: "Sun", label: "Later" }] });

        expect(await chart(page, id, (c) => [c.scales.x.getLabels(),
            (window as any)["chartjs-plugin-annotation"].getAnnotations(c).map((e: any) => e.options.id)]))
            .toEqual([["Mon", "Tue", "Wed"], ["marker-tue"]]);
    });

    test("a time axis places points by their time, so a long gap shows as distance", async ({ page }) =>
    {
        const id = await make(page, "spaced", { kind: "line", categories: [], xAxis: { type: "time" },
            series: [{ id: "p", label: "p95", points: [{ x: T0, y: 1 }, { x: T0 + HOUR, y: 2 },
                { x: T0 + 25 * HOUR, y: 3 }] }] });

        const [a, b, c] = await chart(page, id, (ch) => ch.getDatasetMeta(0).data.map((e: any) => e.x));

        expect(Math.round((c - b) / (b - a))).toBe(24);
    });

    test("a time axis labels a few times, not each of 200 points", async ({ page }) =>
    {
        const points = Array.from({ length: 200 }, (_, i) => ({ x: T0 + i * HOUR, y: i % 7 }));
        const id = await make(page, "ticked", { kind: "line", categories: [], xAxis: { type: "time" },
            series: [{ id: "p", label: "p95", points }] });

        expect(await chart(page, id, (c) => [c.scales.x.type, c.scales.x.ticks.length < 30])).toEqual(["time", true]);
    });

    test("maxGap breaks the line where two points are further apart", async ({ page }) =>
    {
        const id = await make(page, "broken", { kind: "line", categories: [], xAxis: { type: "time", maxGap: 2 * HOUR },
            series: [{ id: "p", label: "p95", points: [{ x: T0, y: 1 }, { x: T0 + HOUR, y: 2 },
                { x: T0 + 25 * HOUR, y: 3 }, { x: T0 + 26 * HOUR, y: 2 }] }] });

        expect(await chart(page, id, (c) => c.getDatasetMeta(0).dataset.segments.length)).toBe(2);
    });

    test("a line of 10000 points is downsampled, and End then Enter chooses the host last point", async ({ page }) =>
    {
        const points = Array.from({ length: 10000 }, (_, i) => ({ x: T0 + i * 60000, y: (i * 37) % 101 }));
        await make(page, "dense", { kind: "line", categories: [], xAxis: { type: "time" },
            series: [{ id: "p", label: "rps", points }] }, true);
        const target = page.getByRole("application", { name: "dense" });

        expect(await chart(page, "dense", (c) => c.data.datasets[0].data.length)).toBeLessThan(10000);
        await target.focus();
        await target.press("End");
        await target.press("Enter");

        expect(await page.evaluate(() => (window as any).__chosen)).toEqual([{ seriesId: "p", seriesLabel: "rps",
            index: 9999, category: null, value: points[9999].y, point: points[9999] }]);
    });

    test("a click on a downsampled line chooses a point of the host series", async ({ page }) =>
    {
        const points = Array.from({ length: 10000 }, (_, i) => ({ x: T0 + i * 60000, y: (i * 37) % 101 }));
        const id = await make(page, "clicked-dense", { kind: "line", categories: [], xAxis: { type: "time" },
            series: [{ id: "p", label: "rps", points }] }, true);
        const at = await chart(page, id, (c) =>
        {
            const el = c.getDatasetMeta(0).data[40];

            return { x: el.x, y: el.y };
        });

        await page.locator(`#${id} canvas`).click({ position: at });

        await expect.poll(() => page.evaluate(() => (window as any).__chosen.length)).toBe(1);
        const chosen = await page.evaluate(() => (window as any).__chosen[0]);
        expect(chosen.point).toEqual(points[chosen.index]);
    });

    test("bars on a time axis of uneven days do not overlap, are whole, and each has its own label", async ({ page }) =>
    {
        const id = await make(page, "time-bars", { kind: "bar", categories: [], xAxis: { type: "time" },
            series: [{ id: "d", label: "Deploys", points: [{ x: T0, y: 3 }, { x: T0 + 24 * HOUR, y: 5 },
                { x: T0 + 72 * HOUR, y: 2 }, { x: T0 + 168 * HOUR, y: 6 }] }] });

        const [bars, area, labels] = await chart(page, id, (c) => [
            c.getDatasetMeta(0).data.map((b: any) => [b.x, b.width]), [c.chartArea.left, c.chartArea.right],
            c.scales.x.ticks.map((t: any) => t.label)]);

        expect(bars.slice(1).every(([x, w], k) => bars[k][0] + bars[k][1] / 2 <= x - w / 2)).toBe(true);
        expect(bars.every(([, w]) => w > 2)).toBe(true);
        // The first and the last bar are whole, inside the plot.
        expect(bars[0][0] - bars[0][1] / 2 >= area[0] && bars.at(-1)![0] + bars.at(-1)![1] / 2 <= area[1]).toBe(true);
        // Bars days apart are labelled by their day, not each by the same hour.
        expect(new Set(labels).size).toBe(labels.length);
    });

    test("a chart with no onSelect stays an image out of the tab order", async ({ page }) =>
    {
        await make(page, "still", { kind: "bar", ...TWO });

        await expect(page.locator("#still .chartpanel-canvas-wrap")).toHaveAttribute("role", "img");
        await expect(page.locator("#still .chartpanel-canvas-wrap")).not.toHaveAttribute("tabindex", /.*/);
    });
});

test.describe("ChartPanel time zones, for a viewer in India", () =>
{
    // The viewer's zone is not UTC, so a tick in UTC and a tick in the viewer's zone fall at different instants.
    test.use({ timezoneId: "Asia/Kolkata" });

    test.beforeEach(async ({ page }) =>
    {
        await page.emulateMedia({ reducedMotion: "reduce" });
        await page.goto("/demo/components/chartpanel.html");
    });

    const SAMPLES = Array.from({ length: 12 }, (_, i) => ({ x: new Date(T0 + i * HOUR).toISOString(), y: i % 5 }));

    test("an ISO string, a string with an offset and a zone-less SQL string land at one instant", async ({ page }) =>
    {
        const id = await make(page, "instant", { kind: "line", categories: [], xAxis: { type: "time" },
            series: [{ id: "p", label: "p95", points: [{ x: "2026-12-01T10:00:00Z", y: 1 },
                { x: "2026-12-01T15:30:00+05:30", y: 2 }, { x: "2026-12-01 10:00:00", y: 3 },
                { x: "2026-12-01T12:00:00Z", y: 4 }] }] });

        const [a, b, c] = await chart(page, id, (ch) => ch.getDatasetMeta(0).data.map((e: any) => Math.round(e.x)));

        expect([b, c]).toEqual([a, a]);
    });

    test("timeZone UTC puts the ticks on UTC hours, and the viewer zone puts them on India hours", async ({ page }) =>
    {
        const utc = await make(page, "in-utc", { kind: "line", categories: [], xAxis: { type: "time", timeZone: "UTC" },
            series: [{ id: "p", label: "p95", points: SAMPLES }] });
        const local = await make(page, "in-local", { kind: "line", categories: [], xAxis: { type: "time" },
            series: [{ id: "p", label: "p95", points: SAMPLES }] });
        const offsets = (c: any): number[] => [...new Set(c.scales.x.ticks.map((t: any) => t.value % 3_600_000))];

        expect(await chart(page, utc, offsets)).toEqual([0]);
        expect(await chart(page, local, offsets)).toEqual([1_800_000]);
    });

    test("with timeZone set, the table names the zone", async ({ page }) =>
    {
        await make(page, "named", { kind: "line", categories: [], xAxis: { type: "time", timeZone: "UTC" },
            series: [{ id: "p", label: "p95", points: SAMPLES.slice(0, 2) }] });

        await expect(page.locator("#named .chartpanel-sr-table tbody td").first()).toHaveText(/^Dec 1, 2026, 12:00:00\sAM UTC$/);
    });
});

test.describe("ChartPanel zoom and pan", () =>
{
    test.beforeEach(async ({ page }) =>
    {
        await page.emulateMedia({ reducedMotion: "reduce" });
        await page.goto("/demo/components/chartpanel.html");
    });

    /** Five days of hourly samples, on a chart that zooms. */
    const HOURLY = { kind: "line", categories: [], xAxis: { type: "time" }, zoomable: true,
        series: [{ id: "p", label: "p95", points: Array.from({ length: 120 }, (_, i) => ({ x: T0 + i * HOUR,
            y: 10 + (i % 9) })) }] };

    /** The times a chart in a box shows, as its handle gives them. */
    function range(page: Page, id: string): Promise<{ from: number; to: number }>
    {
        return page.evaluate((box) => (window as any).__panels[box].getRange(), id);
    }

    /** Waits two frames: Chart.js hands a click to the chart in the next one. */
    function frames(page: Page): Promise<void>
    {
        return page.evaluate(() => new Promise<void>((done) =>
            requestAnimationFrame(() => requestAnimationFrame(() => done()))));
    }

    /** The middle of a box's canvas, in page pixels. */
    async function middle(page: Page, id: string): Promise<{ x: number; y: number }>
    {
        const b = (await page.locator(`#${id} canvas`).boundingBox())!;

        return { x: b.x + b.width / 2, y: b.y + b.height / 2 };
    }

    test("the zoom buttons halve and double the span around its middle, and Show all times goes back",
        async ({ page }) =>
    {
        const id = await make(page, "buttons", HOURLY);
        const all = await range(page, id);
        const bar = page.locator(`#${id}`).getByRole("group", { name: "Zoom" });

        await bar.getByRole("button", { name: "Zoom in" }).click();
        const half = await range(page, id);

        expect(half.to - half.from).toBe((all.to - all.from) / 2);
        expect(half.from + half.to).toBe(all.from + all.to);
        await bar.getByRole("button", { name: "Zoom out" }).click();
        expect(await range(page, id)).toEqual(all);
        await bar.getByRole("button", { name: "Zoom in" }).click();
        await bar.getByRole("button", { name: "Show all times" }).click();
        expect(await range(page, id)).toEqual(all);
        await expect(bar.getByRole("button", { name: "Show all times" })).toHaveAttribute("aria-disabled", "true");
    });

    test("dragging a thumb of the range slider zooms the chart, and the zoom buttons move the thumbs",
        async ({ page }) =>
    {
        const id = await make(page, "slid", HOURLY);
        const all = await range(page, id);
        const start = page.locator(`#${id}`).getByRole("slider", { name: "Start of the times shown" });
        const end = page.locator(`#${id}`).getByRole("slider", { name: "End of the times shown" });
        const track = (await page.locator(`#${id} .slider-track-wrap`).boundingBox())!;
        const b = (await start.boundingBox())!;

        await page.mouse.move(b.x + b.width / 2, b.y + b.height / 2);
        await page.mouse.down();
        await page.mouse.move(track.x + track.width / 2, b.y + b.height / 2, { steps: 5 });
        await page.mouse.up();
        const slid = await range(page, id);

        expect(slid.to).toBe(all.to);
        expect(Math.abs(slid.from - (all.from + all.to) / 2)).toBeLessThan((all.to - all.from) / 50);
        await expect(start).toHaveAttribute("aria-valuetext", /2026/);
        await page.locator(`#${id}`).getByRole("button", { name: "Show all times" }).click();
        await expect(start).toHaveAttribute("aria-valuenow", String(all.from));
        await expect(end).toHaveAttribute("aria-valuenow", String(all.to));
    });

    test("a drag pans a zoomed chart to later times, and the click that ends it chooses nothing", async ({ page }) =>
    {
        const id = await make(page, "panned", HOURLY, true);
        await page.locator(`#${id}`).getByRole("button", { name: "Zoom in" }).click();
        const before = await range(page, id);
        const at = await middle(page, id);

        await page.mouse.move(at.x, at.y);
        await page.mouse.down();
        await page.mouse.move(at.x - 150, at.y, { steps: 10 });
        await page.mouse.up();
        await frames(page);
        const after = await range(page, id);

        expect(after.from).toBeGreaterThan(before.from);
        expect(after.to - after.from).toBeCloseTo(before.to - before.from, -3);
        expect(await page.evaluate(() => (window as any).__chosen)).toEqual([]);
        expect(await page.evaluate(() => (window as any).__ranges)).toEqual([]);
    });

    test("Shift and a drag picks a range, the chart zooms to it, and onRange hears it", async ({ page }) =>
    {
        const id = await make(page, "brushed", HOURLY);
        const at = await middle(page, id);
        const box = (await page.locator(`#${id} canvas`).boundingBox())!;
        const want = await chart(page, id, (c) => [c.scales.x.getValueForPixel(c.width / 2 - 100),
            c.scales.x.getValueForPixel(c.width / 2 + 100)]);

        await page.keyboard.down("Shift");
        await page.mouse.move(at.x - 100, at.y);
        await page.mouse.down();
        await page.mouse.move(at.x + 100, at.y, { steps: 10 });
        await page.mouse.up();
        await page.keyboard.up("Shift");
        const picked = await range(page, id);

        expect(box.width).toBe(600);
        expect(Math.abs(picked.from - want[0])).toBeLessThan(HOUR);
        expect(Math.abs(picked.to - want[1])).toBeLessThan(HOUR);
        expect(await page.evaluate(() => (window as any).__ranges)).toEqual([picked]);
        await expect(page.locator(`#${id} .chartpanel-sr-live`)).toHaveText(/^Showing .+ to .+$/);
    });

    test("with buttons alone, a person zooms in and picks the times shown", async ({ page }) =>
    {
        const id = await make(page, "picked", HOURLY);
        const bar = page.locator(`#${id}`).getByRole("group", { name: "Zoom" });

        await bar.getByRole("button", { name: "Zoom in" }).click();
        await bar.getByRole("button", { name: "Pick the times shown" }).click();

        expect(await page.evaluate(() => (window as any).__ranges)).toEqual([await range(page, id)]);
    });

    test("the wheel scrolls the page past an embedded chart, and Ctrl with the wheel zooms it expanded",
        async ({ page }) =>
    {
        const id = await make(page, "wheeled", HOURLY);
        const all = await range(page, id);
        const at = await middle(page, id);

        await page.mouse.move(at.x, at.y);
        await page.mouse.wheel(0, 200);
        await expect.poll(() => page.evaluate(() => window.scrollY)).toBeGreaterThan(0);
        expect(await range(page, id)).toEqual(all);

        await page.evaluate((box) => (window as any).__panels[box].expand(), id);
        const big = await middle(page, id);
        await page.mouse.move(big.x, big.y);
        await page.keyboard.down("Control");
        await page.mouse.wheel(0, -200);
        await page.keyboard.up("Control");

        await expect.poll(async () => { const r = await range(page, id); return r.to - r.from; })
            .toBeLessThan(all.to - all.from);
    });

    test("the plus, minus and 0 keys zoom, and End pans a zoomed chart to its last point", async ({ page }) =>
    {
        const id = await make(page, "keyed", HOURLY);
        const all = await range(page, id);
        const target = page.getByRole("application", { name: id });

        await target.focus();
        await target.press("+");
        await target.press("+");
        const quarter = await range(page, id);
        expect(quarter.to - quarter.from).toBe((all.to - all.from) / 4);
        await target.press("End");
        expect((await range(page, id)).to).toBe(T0 + 119 * HOUR);
        await target.press("-");
        expect((await range(page, id)).to - (await range(page, id)).from).toBe((all.to - all.from) / 2);
        await target.press("0");
        expect(await range(page, id)).toEqual(all);
    });

    test("a pan that ends with the pointer on a marker does not choose the marker", async ({ page }) =>
    {
        const id = await make(page, "marked-pan", { ...HOURLY,
            markers: [{ id: "deploy", at: T0 + 60 * HOUR, label: "Deploy" }] }, false, true);
        await page.locator(`#${id}`).getByRole("button", { name: "Zoom in" }).click();
        const box = (await page.locator(`#${id} canvas`).boundingBox())!;
        const x = await chart(page, id, (c) => c.scales.x.getPixelForValue(c.scales.x.min + (c.scales.x.max
            - c.scales.x.min) / 2));
        const y = box.y + box.height / 2;

        // The marker sits in the middle of the zoomed span. A drag from it carries it along under the pointer.
        await page.mouse.move(box.x + x, y);
        await page.mouse.down();
        await page.mouse.move(box.x + x - 120, y, { steps: 10 });
        await page.mouse.up();
        await frames(page);
        expect(await page.evaluate(() => (window as any).__markers)).toEqual([]);

        // A click there, with no drag, does choose it, so the pan ended on the marker.
        await page.mouse.click(box.x + x - 120, y);
        await expect.poll(() => page.evaluate(() => (window as any).__markers.length)).toBe(1);
    });

    test("a new theme keeps the zoom", async ({ page }) =>
    {
        const id = await make(page, "themed", HOURLY);
        await page.locator(`#${id}`).getByRole("button", { name: "Zoom in" }).click();
        const zoomed = await range(page, id);

        await page.evaluate(() => document.documentElement.setAttribute("data-bs-theme",
            document.documentElement.getAttribute("data-bs-theme") === "dark" ? "light" : "dark"));
        await expect.poll(() => chart(page, id, (c) => c.options.scales.x.min)).toBe(zoomed.from);

        expect(await range(page, id)).toEqual(zoomed);
    });
});

test.describe("ChartPanel linked charts", () =>
{
    test.beforeEach(async ({ page }) =>
    {
        await page.emulateMedia({ reducedMotion: "reduce" });
        await page.goto("/demo/components/chartpanel.html");
    });

    /** Five days of hourly samples, in one link group. */
    const LINKED = { kind: "line", categories: [], xAxis: { type: "time" }, linkGroup: "pair",
        series: [{ id: "p", label: "p95", points: Array.from({ length: 120 }, (_, i) => ({ x: T0 + i * HOUR,
            y: 10 + (i % 9) })) }] };

    test("a pointer on one linked chart shows the tooltip of the nearest point on the other, and leaving clears it",
        async ({ page }) =>
    {
        await make(page, "link-a", LINKED);
        await make(page, "link-b", LINKED);
        const tips = (): Promise<number> => chart(page, "link-b", (c) => c.tooltip.getActiveElements().length);

        await page.locator("#link-a canvas").hover();
        await expect.poll(tips).toBe(1);
        await page.mouse.move(1, 1);
        await expect.poll(tips).toBe(0);
    });

    test("zooming one linked chart shows the same span on the other", async ({ page }) =>
    {
        await make(page, "zoom-a", { ...LINKED, zoomable: true });
        await make(page, "zoom-b", { ...LINKED, zoomable: true });

        await page.locator("#zoom-a").getByRole("button", { name: "Zoom in" }).click();
        const a = await page.evaluate(() => (window as any).__panels["zoom-a"].getRange());

        expect(a.to - a.from).toBe(60 * HOUR - HOUR / 2);
        expect(await page.evaluate(() => (window as any).__panels["zoom-b"].getRange())).toEqual(a);
    });
});

test.describe("ChartPanel zoom and pan with a finger", () =>
{
    test.use({ hasTouch: true });

    test.beforeEach(async ({ page }) =>
    {
        await page.emulateMedia({ reducedMotion: "reduce" });
        await page.goto("/demo/components/chartpanel.html");
    });

    const HOURLY = { kind: "line", categories: [], xAxis: { type: "time" }, zoomable: true,
        series: [{ id: "p", label: "p95", points: Array.from({ length: 120 }, (_, i) => ({ x: T0 + i * HOUR,
            y: 10 + (i % 9) })) }] };

    function range(page: Page, id: string): Promise<{ from: number; to: number }>
    {
        return page.evaluate((box) => (window as any).__panels[box].getRange(), id);
    }

    /** Moves fingers from their start points by dx each, as the browser hears a touch screen (TOUCH_EXPERIENCE 11). */
    async function touch(page: Page, starts: Array<{ x: number; y: number }>, dxs: number[]): Promise<void>
    {
        const cdp = await page.context().newCDPSession(page);
        const at = (k: number): Array<{ x: number; y: number; id: number }> =>
            starts.map((p, i) => ({ x: p.x + (dxs[i] * k) / 10, y: p.y, id: i }));

        await cdp.send("Input.dispatchTouchEvent", { type: "touchStart", touchPoints: at(0) });
        for (let k = 1; k <= 10; k++)
        {
            await cdp.send("Input.dispatchTouchEvent", { type: "touchMove", touchPoints: at(k) });
        }
        await cdp.send("Input.dispatchTouchEvent", { type: "touchEnd", touchPoints: [] });
    }

    async function zoomedIn(page: Page, id: string): Promise<{ x: number; y: number }>
    {
        await make(page, id, HOURLY);
        await page.locator(`#${id}`).getByRole("button", { name: "Zoom in" }).tap();
        const b = (await page.locator(`#${id} canvas`).boundingBox())!;

        return { x: b.x + b.width / 2, y: b.y + b.height / 2 };
    }

    test("an embedded chart leaves a pinch and a vertical drag to the page, and a sideways drag does not pan",
        async ({ page }) =>
    {
        const at = await zoomedIn(page, "finger-embedded");
        const before = await range(page, "finger-embedded");

        await expect(page.locator("#finger-embedded canvas")).toHaveCSS("touch-action", "pan-y pinch-zoom");
        await touch(page, [at], [-150]);

        expect(await range(page, "finger-embedded")).toEqual(before);
    });

    test("a finger moves a thumb of the range slider under an embedded chart", async ({ page }) =>
    {
        await make(page, "finger-slider", HOURLY);
        const all = await range(page, "finger-slider");
        const b = (await page.locator("#finger-slider .slider-thumb-high").boundingBox())!;

        await touch(page, [{ x: b.x + b.width / 2, y: b.y + b.height / 2 }], [-100]);
        const slid = await range(page, "finger-slider");

        expect([slid.from, slid.to < all.to]).toEqual([all.from, true]);
    });

    test("an expanded chart pans with one finger and zooms with a pinch", async ({ page }) =>
    {
        await zoomedIn(page, "finger-expanded");
        await page.evaluate(() => (window as any).__panels["finger-expanded"].expand());
        await expect(page.locator("#finger-expanded canvas")).toHaveCSS("touch-action", "none");
        const b = (await page.locator("#finger-expanded canvas").boundingBox())!;
        const at = { x: b.x + b.width / 2, y: b.y + b.height / 2 };
        const before = await range(page, "finger-expanded");

        await touch(page, [at], [-150]);
        const panned = await range(page, "finger-expanded");
        expect(panned.from).toBeGreaterThan(before.from);

        await touch(page, [{ x: at.x - 40, y: at.y }, { x: at.x + 40, y: at.y }], [-120, 120]);
        const pinched = await range(page, "finger-expanded");
        expect(pinched.to - pinched.from).toBeLessThan(panned.to - panned.from);
    });
});
