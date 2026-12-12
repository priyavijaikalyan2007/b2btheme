/**
 * SPDX-FileCopyrightText: 2026 Priya Vijai Kalyan <priyavijai.kalyan2007@proton.me>
 * SPDX-License-Identifier: MIT
 */
/**
 * ⚓ TESTS: GraphMinimap with a real GraphCanvas (#309)
 *
 * GraphMinimap threw when it was given a GraphCanvas, so a page that paired them had no minimap. jsdom has no
 * layout, so this runs in a browser:
 *   - the minimap draws the canvas's nodes and edges;
 *   - a click on the minimap pans the canvas there, and the minimap's view box moves with it;
 *   - new data on the canvas redraws the minimap.
 */

import { expect, test, type Page } from "@playwright/test";

const PAGE = "/__graphminimap_graphcanvas.html";

const HTML = `<!doctype html>
<html><head><meta charset="utf-8">
<link rel="stylesheet" href="/css/custom.css">
<link rel="stylesheet" href="/components/graphcanvas/graphcanvas.css">
<link rel="stylesheet" href="/components/graphminimap/graphminimap.css">
<style>body { margin: 0; } #host { position: relative; width: 600px; height: 400px; }</style>
</head><body>
<div id="host"><div id="mini"></div></div>
<script>window.__ebt_debug_logging = false;</script>
<script src="/components/gesturerecognizer/gesturerecognizer.js"></script>
<script src="/components/graphcanvas/graphcanvas.js"></script>
<script src="/components/graphminimap/graphminimap.js"></script>
</body></html>`;

/** Opens a canvas of four nodes with a minimap, and returns any error the minimap threw. */
async function open(page: Page): Promise<string>
{
    await page.route(`**${PAGE}`, (route) => route.fulfill({ contentType: "text/html", body: HTML }));
    await page.goto(PAGE);

    return page.evaluate(() =>
    {
        const win = window as unknown as Record<string, any>;
        const host = document.getElementById("host")!;

        win.__canvas = win.createGraphCanvas({ container: host, layout: "grid",
            nodes: ["a", "b", "c", "d"].map((id) => ({ id, label: id.toUpperCase(), type: "t" })),
            edges: [{ id: "ab", sourceId: "a", targetId: "b", type: "r" },
                { id: "cd", sourceId: "c", targetId: "d", type: "r" }] });
        try
        {
            win.createGraphMinimap({ container: document.getElementById("mini"), graphCanvas: win.__canvas });
            return "";
        }
        catch (err)
        {
            return String(err);
        }
    });
}

test("a minimap given a GraphCanvas draws it, and a click on the minimap pans the canvas", async ({ page }) =>
{
    expect(await open(page)).toBe("");
    await expect(page.locator(".graphminimap-svg circle")).toHaveCount(4);
    await expect(page.locator(".graphminimap-svg line")).toHaveCount(2);

    const view = () => page.evaluate(() => (window as unknown as Record<string, any>).__canvas.getViewport());
    const before = await view();
    const box = (await page.locator(".graphminimap-svg").boundingBox())!;

    await page.mouse.click(box.x + box.width - 5, box.y + box.height - 5);

    const after = await view();
    const rect = page.locator(".graphminimap-viewport");

    expect(after).not.toEqual(before);
    await expect(rect).toHaveAttribute("x", String(after.x));
    await expect(rect).toHaveAttribute("y", String(after.y));
});

test("new data on the canvas redraws the minimap", async ({ page }) =>
{
    expect(await open(page)).toBe("");

    await page.evaluate(() => (window as unknown as Record<string, any>).__canvas
        .setData([{ id: "a", label: "A", type: "t" }, { id: "b", label: "B", type: "t" }], []));

    await expect(page.locator(".graphminimap-svg circle")).toHaveCount(2);
    await expect(page.locator(".graphminimap-svg line")).toHaveCount(0);
});
