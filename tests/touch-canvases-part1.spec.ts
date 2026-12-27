/**
 * SPDX-FileCopyrightText: 2026 Priya Vijai Kalyan <priyavijai.kalyan2007@proton.me>
 * SPDX-License-Identifier: MIT
 */
/**
 * ⚓ TESTS: the canvases family on a touch screen, part 1 of 2: GraphCanvas, GraphMinimap and GraphLegend (#181)
 *
 * jsdom has no layout and no touch input, so these run in a browser (TOUCH_EXPERIENCE.md sections 6.2 and 9).
 * The drags and the pinch send real touch events through the Chrome DevTools Protocol, so the touch tests run in
 * Chromium only. The page is taller than the window, so a finger the canvas did not take would scroll it:
 *   - with a mouse, a click on a menu item runs it (#308), and "Create edge from here" ends on the clicked node;
 *   - with a mouse, a node dragged past the canvas edge follows the pointer, and the lift out there ends the drag;
 *   - one finger on the background pans the canvas, not the page;
 *   - two fingers that spread apart zoom the canvas, not the page;
 *   - a long press on a node opens its menu;
 *   - one finger dragged on GraphMinimap moves the canvas's view, not the page. Its demo passes a stand-in canvas,
 *     which counts its panTo calls. graphminimap-graphcanvas.spec.ts covers a real GraphCanvas (#309).
 */

import { expect, test, type CDPSession, type Page } from "@playwright/test";

const PAGE = "/__touch_canvases_part1.html";

const HTML = `<!doctype html>
<html><head><meta charset="utf-8">
<link rel="stylesheet" href="/css/custom.css">
<link rel="stylesheet" href="/components/graphcanvas/graphcanvas.css">
<style>body { margin: 0; height: 3000px; } #host { position: absolute; left: 50px; top: 50px;
width: 400px; height: 300px; }</style>
</head><body>
<div id="host"></div>
<script>window.__ebt_debug_logging = false;</script>
<script src="/components/gesturerecognizer/gesturerecognizer.js"></script>
<script src="/components/graphcanvas/graphcanvas.js"></script>
</body></html>`;

type View = { tx: number; ty: number; scale: number };

/** Opens the page with one canvas of three nodes, and returns a reader of its view. */
async function open(page: Page): Promise<() => Promise<View>>
{
    await page.route(`**${PAGE}`, (route) => route.fulfill({ contentType: "text/html", body: HTML }));
    await page.goto(PAGE);
    await page.evaluate(() =>
    {
        const win = window as unknown as Record<string, any>;
        const heard: string[] = [];

        win.__heard = heard;
        win.__canvas = win.createGraphCanvas({ container: document.getElementById("host"), layout: "grid",
            edgeCreationEnabled: true,
            nodes: [{ id: "a", label: "A", type: "t" }, { id: "b", label: "B", type: "t" },
                { id: "c", label: "C", type: "t" }],
            edges: [] });
        win.__canvas.on("edgeCreated", (p: unknown) => heard.push(JSON.stringify(p)));
        win.__canvas.zoomToFit();
    });

    return () => page.evaluate(() =>
    {
        const t = document.querySelector(".gc-transform")!.getAttribute("transform")!;
        const [tx, ty, scale] = (t.match(/-?[\d.]+(e-?\d+)?/g) ?? []).map(Number);

        return { tx, ty, scale };
    });
}

/** The centre of a node on the screen. */
async function centre(page: Page, id: string): Promise<{ x: number; y: number }>
{
    const box = (await page.locator(`.gc-node[data-node-id="${id}"] rect`).first().boundingBox())!;
    return { x: box.x + box.width / 2, y: box.y + box.height / 2 };
}

/** Touch points through CDP. Playwright's touchscreen can only tap. */
async function touch(cdp: CDPSession, type: string, points: Array<{ x: number; y: number }>): Promise<void>
{
    await cdp.send("Input.dispatchTouchEvent", { type, touchPoints: points.map((p, i) => ({ ...p, id: i + 1 })) });
}

test.describe("with a mouse", () =>
{
    test("a click on a menu item runs it, and Create edge from here ends on the clicked node", async ({ page }) =>
    {
        await open(page);

        await page.locator(".gc-node[data-node-id=a]").click({ button: "right" });
        await page.locator(".gc-context-menu-item", { hasText: "Create edge from here" }).click();

        await expect(page.locator(".gc-context-menu")).toBeHidden();
        await expect(page.locator(".gc-overlay line")).toHaveCount(1);

        await page.locator(".gc-node[data-node-id=c]").click();

        expect(await page.evaluate(() => (window as unknown as { __heard: string[] }).__heard))
            .toEqual([JSON.stringify({ sourceId: "a", targetId: "c" })]);
        await expect(page.locator(".gc-overlay line")).toHaveCount(0);
    });

    test("a node dragged past the canvas edge follows the pointer, and the lift there ends the drag",
        async ({ page }) =>
        {
            await open(page);
            const from = await centre(page, "a");

            await page.mouse.move(from.x, from.y);
            await page.mouse.down();
            for (let i = 1; i <= 10; i++) { await page.mouse.move(from.x + 60 * i, from.y); }

            // The canvas ends at x = 450. The node's centre follows the pointer to its last place, well past it.
            // Chrome delivers mouse moves with its frames, so the last ones can arrive after the read (#322).
            await expect.poll(async () => (await centre(page, "a")).x).toBeCloseTo(from.x + 600, 0);
            const out = await centre(page, "a");

            await page.mouse.up();
            await page.mouse.move(from.x, from.y + 40);
            await page.evaluate(() => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r))));

            expect(await centre(page, "a")).toEqual(out);
        });
});

test.describe("with a touch screen", () =>
{
    test.use({ hasTouch: true });

    test("one finger on the background pans the canvas, not the page", async ({ page }) =>
    {
        const view = await open(page);
        // The bottom left of the canvas, below the grid's nodes.
        const at = { x: 80, y: 320 };
        expect(await page.evaluate(({ x, y }) => document.elementFromPoint(x, y)?.closest(".gc-node"), at)).toBeNull();
        await expect(page.locator(".gc-svg")).toHaveCSS("touch-action", "none");
        const start = await view();
        const cdp = await page.context().newCDPSession(page);

        await touch(cdp, "touchStart", [at]);
        for (let i = 1; i <= 8; i++) { await touch(cdp, "touchMove", [{ x: at.x, y: at.y - 15 * i }]); }
        await touch(cdp, "touchEnd", []);

        await expect.poll(async () => (await view()).ty).toBeCloseTo(start.ty - 120, 5);
        expect(await page.evaluate(() => window.scrollY)).toBe(0);
    });

    test("two fingers that spread apart zoom the canvas, not the page", async ({ page }) =>
    {
        const view = await open(page);
        const at = { x: 250, y: 200 };
        const start = await view();
        const cdp = await page.context().newCDPSession(page);

        await touch(cdp, "touchStart", [{ x: at.x - 40, y: at.y }]);
        await touch(cdp, "touchStart", [{ x: at.x - 40, y: at.y }, { x: at.x + 40, y: at.y }]);
        for (let i = 1; i <= 8; i++)
        {
            await touch(cdp, "touchMove", [{ x: at.x - 40 - 5 * i, y: at.y }, { x: at.x + 40 + 5 * i, y: at.y }]);
        }
        await touch(cdp, "touchEnd", []);

        // The fingers went from 80px apart to 160px.
        await expect.poll(async () => (await view()).scale).toBeCloseTo(start.scale * 2, 5);
        expect(await page.evaluate(() => window.visualViewport?.scale)).toBe(1);
        expect(await page.evaluate(() => window.scrollY)).toBe(0);
    });

    test("a long press on a node opens its menu", async ({ page }) =>
    {
        await open(page);
        const at = await centre(page, "b");
        const cdp = await page.context().newCDPSession(page);

        await touch(cdp, "touchStart", [at]);
        await page.waitForTimeout(700);
        await touch(cdp, "touchEnd", []);

        await expect(page.locator(".gc-context-menu")).toBeVisible();
        await expect(page.locator(".gc-context-menu-item").first()).toHaveText("Center on node");
        expect(await page.locator(".gc-context-menu-item").first().evaluate((b) => b.getBoundingClientRect().height))
            .toBeGreaterThanOrEqual(44);
    });

    test("one finger dragged on the minimap moves the view, not the page", async ({ page }) =>
    {
        await page.goto("/demo/components/graphminimap.html");
        await page.evaluate(() => { document.body.style.minHeight = "3000px"; window.scrollTo(0, 0); });
        const minimap = page.locator(".graphminimap-svg");
        await expect(minimap).toHaveCSS("touch-action", "none");
        const box = (await minimap.boundingBox())!;
        const at = { x: box.x + box.width / 2, y: box.y + box.height - 20 };
        const scrolled = await page.evaluate(() => window.scrollY);
        const cdp = await page.context().newCDPSession(page);

        await touch(cdp, "touchStart", [at]);
        for (let i = 1; i <= 8; i++) { await touch(cdp, "touchMove", [{ x: at.x, y: at.y - 15 * i }]); }
        await touch(cdp, "touchEnd", []);

        // The press pans once, and each of the eight moves pans again.
        await expect.poll(async () => ((await page.locator("#demo-output").textContent()) ?? "")
            .split("panTo(").length - 1).toBe(9);
        expect(await page.evaluate(() => window.scrollY)).toBe(scrolled);
    });
});
