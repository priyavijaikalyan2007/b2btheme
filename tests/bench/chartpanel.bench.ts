/**
 * SPDX-FileCopyrightText: 2026 Priya Vijai Kalyan <priyavijai.kalyan2007@proton.me>
 * SPDX-License-Identifier: MIT
 */
/**
 * ⚓ BENCHMARK: ChartPanel on a slow CPU (Part 1 of #347). For each kind it
 *    draws 1, 5 and 20 series of 100 to 100,000 points with the CPU slowed
 *    1, 4 and 6 times, and records the time to draw, update, resize and
 *    destroy, the main thread time lost to long tasks, the heap and the DOM
 *    size. It asserts no budget: #347 sets the budgets. A size that takes
 *    longer than STEP_LIMIT_MS ends its row, and the larger sizes are not run.
 *
 *    Run: npm run build && npm run bench:chartpanel
 *    Results: bench-results/chartpanel/<kind>.md and <kind>.json. Not under
 *    test-results/, which Playwright empties at the start of every run, so a
 *    later `npm run test:e2e` keeps them (#354).
 */

import { test, type Page, type CDPSession } from "@playwright/test";
import * as fs from "node:fs";
import * as path from "node:path";

const KINDS = ["bar", "line", "area", "sparkline"];
const SERIES = [1, 5, 20];
const POINTS = [100, 1000, 10_000, 100_000];
const CPU_RATES = [1, 4, 6];

/** A single step (draw, update, resize, destroy) slower than this ends the row. */
const STEP_LIMIT_MS = 60_000;

/** How long to watch long tasks after the first draw, to catch the animation. */
const SETTLE_MS = 1500;

const OUT_DIR = path.join("bench-results", "chartpanel");

interface Row
{
    kind: string;
    series: number;
    points: number;
    cpu: number;
    createMs?: number;
    firstFrameMs?: number;
    blockedMs?: number;
    updateSameMs?: number;
    updateNewMs?: number;
    resizeMs?: number;
    destroyMs?: number;
    heapMb?: number;
    domNodes?: number;
    heapLeftMb?: number;
    stopped?: string;
}

/** The page side: build the data, then time each step. Kept on `window.__bench`. */
function installBench(): void
{
    const w = window as unknown as Record<string, unknown>;
    let seed = 1;
    const rand = (): number =>
    {
        seed = (seed * 1103515245 + 12345) % 2147483648;
        return seed / 2147483648;
    };
    const twoFrames = (): Promise<void> =>
        new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(() => r())));
    const longTasks: { start: number; duration: number }[] = [];

    new PerformanceObserver((list) =>
    {
        for (const e of list.getEntries()) { longTasks.push({ start: e.startTime, duration: e.duration }); }
    }).observe({ type: "longtask" });

    const makeData = (series: number, points: number, idPrefix: string) =>
    {
        const categories: string[] = [];

        for (let i = 0; i < points; i++) { categories.push("c" + i); }

        const list = [];

        for (let s = 0; s < series; s++)
        {
            const data: number[] = [];

            for (let i = 0; i < points; i++) { data.push(Math.round(rand() * 1000)); }

            list.push({ id: idPrefix + s, label: "Series " + s, data });
        }

        return { categories, series: list };
    };

    /** Time a step through two frames, so the drawing it schedules is counted. */
    const timed = async (step: () => void): Promise<number> =>
    {
        const t0 = performance.now();

        step();
        await twoFrames();

        return performance.now() - t0;
    };

    let handle: Record<string, (...a: unknown[]) => void> | null = null;
    let host: HTMLElement | null = null;
    let next: { categories: string[]; series: unknown[] } | null = null;
    let renamed: { categories: string[]; series: unknown[] } | null = null;

    w.__bench = {
        prepare(series: number, points: number): void
        {
            host = document.createElement("div");
            host.style.width = "800px";
            document.body.appendChild(host);
            w.__benchFirst = makeData(series, points, "s");
            next = makeData(series, points, "s");
            renamed = makeData(series, points, "r");
        },

        async create(kind: string, settleMs: number): Promise<Record<string, number>>
        {
            const first = w.__benchFirst as { categories: string[]; series: unknown[] };
            const factory = w.createChartPanel as (o: unknown) => typeof handle;
            const t0 = performance.now();

            handle = factory({ container: host, kind, ariaLabel: "Benchmark", ...first });

            const createMs = performance.now() - t0;

            await twoFrames();

            const firstFrameMs = performance.now() - t0;

            await new Promise((r) => setTimeout(r, settleMs));

            // Each long task blocks input for its time over 50 ms (the Total Blocking Time rule).
            const blockedMs = longTasks
                .filter((t) => t.start >= t0)
                .reduce((sum, t) => sum + Math.max(0, t.duration - 50), 0);

            return { createMs, firstFrameMs, blockedMs };
        },

        updateSame(): Promise<number>
        {
            return timed(() => handle!.setData(next!.categories, next!.series));
        },

        updateNew(): Promise<number>
        {
            return timed(() => handle!.setData(renamed!.categories, renamed!.series));
        },

        resize(): Promise<number>
        {
            return timed(() =>
            {
                host!.style.width = "600px";
                handle!.resize();
            });
        },

        destroy(): Promise<number>
        {
            return timed(() =>
            {
                handle!.destroy();
                host!.remove();
                handle = null;
                host = null;
            });
        },
    };
}

/** The page's JavaScript heap in MB and its DOM node count, from the DevTools protocol. */
async function metrics(cdp: CDPSession): Promise<{ heapMb: number; nodes: number }>
{
    const { metrics: list } = await cdp.send("Performance.getMetrics");
    const get = (name: string): number => list.find((m) => m.name === name)?.value ?? 0;

    return { heapMb: get("JSHeapUsedSize") / 1048576, nodes: get("Nodes") };
}

/** Run one page call, or give up after STEP_LIMIT_MS. */
async function step<T>(page: Page, fn: () => Promise<T>): Promise<T | "timeout">
{
    let timer: ReturnType<typeof setTimeout> | undefined;
    const limit = new Promise<"timeout">((r) => { timer = setTimeout(() => r("timeout"), STEP_LIMIT_MS); });

    try
    {
        return await Promise.race([fn(), limit]);
    }
    finally
    {
        clearTimeout(timer);
    }
}

/** Measure one size. Returns the row, with `stopped` set when a step ran too long. */
async function measure(page: Page, row: Row): Promise<Row>
{
    const cdp = await page.context().newCDPSession(page);

    await cdp.send("Performance.enable");
    await page.goto("/demo/components/chartpanel.html");
    await page.evaluate(installBench);
    await page.evaluate(([s, p]) => (window as any).__bench.prepare(s, p), [row.series, row.points]);
    await cdp.send("HeapProfiler.collectGarbage");

    const before = await metrics(cdp);

    await cdp.send("Emulation.setCPUThrottlingRate", { rate: row.cpu });

    const created = await step(page, () =>
        page.evaluate(([k, ms]) => (window as any).__bench.create(k, ms), [row.kind, SETTLE_MS] as const));

    if (created === "timeout") { return { ...row, stopped: "draw" }; }

    Object.assign(row, created);

    const drawn = await metrics(cdp);

    row.heapMb = drawn.heapMb - before.heapMb;
    row.domNodes = drawn.nodes - before.nodes;

    const steps: [keyof Row, string][] = [
        ["updateSameMs", "updateSame"], ["updateNewMs", "updateNew"], ["resizeMs", "resize"], ["destroyMs", "destroy"],
    ];

    for (const [field, name] of steps)
    {
        const ms = await step(page, () => page.evaluate((n) => (window as any).__bench[n](), name));

        if (ms === "timeout") { return { ...row, stopped: name }; }

        (row as unknown as Record<string, number>)[field] = ms;
    }

    await cdp.send("Emulation.setCPUThrottlingRate", { rate: 1 });
    await cdp.send("HeapProfiler.collectGarbage");
    row.heapLeftMb = (await metrics(cdp)).heapMb - before.heapMb;
    await cdp.detach();

    return row;
}

/** Whether a measured row is too slow to try the next size up. */
function tooSlow(row: Row): boolean
{
    return row.stopped !== undefined || (row.firstFrameMs ?? 0) > STEP_LIMIT_MS / 6;
}

function cell(n: number | undefined, digits = 0): string
{
    return n === undefined ? "" : n.toFixed(digits);
}

function toMarkdown(rows: Row[]): string
{
    const head = "| Kind | Series | Points | CPU | Create ms | First frame ms | Blocked ms | Update ms "
        + "| Update new ids ms | Resize ms | Destroy ms | Heap MB | DOM nodes | Heap left MB | Stopped at |";
    const lines = [head, "|" + " --- |".repeat(15)];

    for (const r of rows)
    {
        lines.push("| " + [
            r.kind, r.series, r.points, r.cpu + "x", cell(r.createMs), cell(r.firstFrameMs), cell(r.blockedMs),
            cell(r.updateSameMs), cell(r.updateNewMs), cell(r.resizeMs), cell(r.destroyMs), cell(r.heapMb, 1),
            cell(r.domNodes), cell(r.heapLeftMb, 1), r.stopped ?? "",
        ].join(" | ") + " |");
    }

    return lines.join("\n") + "\n";
}

for (const kind of KINDS)
{
    test("ChartPanel " + kind, async ({ browser, baseURL }) =>
    {
        const rows: Row[] = [];

        for (const cpu of CPU_RATES)
        {
            for (const series of SERIES)
            {
                for (const points of POINTS)
                {
                    const context = await browser.newContext({ baseURL, viewport: { width: 1280, height: 900 } });
                    const page = await context.newPage();
                    const row = await measure(page, { kind, series, points, cpu });

                    rows.push(row);
                    await context.close();

                    if (tooSlow(row)) { break; }
                }
            }
        }

        fs.mkdirSync(OUT_DIR, { recursive: true });
        fs.writeFileSync(path.join(OUT_DIR, kind + ".json"), JSON.stringify(rows, null, 2));
        fs.writeFileSync(path.join(OUT_DIR, kind + ".md"), toMarkdown(rows));
    });
}
