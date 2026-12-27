/**
 * SPDX-FileCopyrightText: 2026 Priya Vijai Kalyan <priyavijai.kalyan2007@proton.me>
 * SPDX-License-Identifier: MIT
 */
/**
 * ⚓ TESTS: a tap is not a hover in GraphCanvas and SpineMap (#316)
 *
 * After a tap the browser sends the mouse events a mouse would have sent, including the enter, and no leave until
 * the next tap lands elsewhere. jsdom sends none of them, so these run in a browser. A mouse still hovers, and a
 * finger opens no hover card and calls no hover callback (TOUCH_EXPERIENCE.md section 9, item 6).
 */

import { expect, test, type Page } from "@playwright/test";

const PAGE = "/__hover_on_tap.html";

const HTML = `<!doctype html>
<html><head><meta charset="utf-8">
<link rel="stylesheet" href="/css/custom.css">
<link rel="stylesheet" href="/components/graphcanvas/graphcanvas.css">
<link rel="stylesheet" href="/components/hovercard/hovercard.css">
<link rel="stylesheet" href="/components/spinemap/spinemap.css">
<style>body { margin: 0; } #host { position: absolute; left: 50px; top: 50px; width: 400px; height: 300px; }
#map { position: absolute; left: 50px; top: 400px; width: 600px; height: 400px; }</style>
</head><body><div id="host"></div><div id="map"></div>
<script>window.__ebt_debug_logging = false;</script>
<script src="/components/hovercard/hovercard.js"></script>
<script src="/components/gesturerecognizer/gesturerecognizer.js"></script>
<script src="/components/graphcanvas/graphcanvas.js"></script>
<script src="/components/spinemap/spinemap.js"></script>
</body></html>`;

/** Opens the page with a GraphCanvas and a SpineMap that record each hover callback. */
async function open(page: Page): Promise<void>
{
    await page.route(`**${PAGE}`, (route) => route.fulfill({ contentType: "text/html", body: HTML }));
    await page.goto(PAGE);
    await page.evaluate(() =>
    {
        const win = window as unknown as Record<string, any>;
        const heard: string[] = [];

        win.__heard = heard;
        win.createGraphCanvas({ container: document.getElementById("host"), layout: "grid",
            nodes: [{ id: "a", label: "A", type: "t" }, { id: "b", label: "B", type: "t" }], edges: [],
            onNodeHover: (n: { id: string } | null) => heard.push(`canvas ${n ? n.id : "none"}`) }).zoomToFit();
        win.createSpineMap({ container: document.getElementById("map"),
            onNodeHover: (n: { id: string } | null) => heard.push(`map ${n ? n.id : "none"}`),
            data: { hubs: [{ id: "h", label: "Hub", status: "available",
                branches: [{ id: "b1", label: "Branch", status: "planned" }] }] } });
    });
}

/** The centre of an element on the screen. */
async function centre(page: Page, selector: string): Promise<{ x: number; y: number }>
{
    const box = (await page.locator(selector).first().boundingBox())!;
    return { x: box.x + box.width / 2, y: box.y + box.height / 2 };
}

const heard = (page: Page) => page.evaluate(() => (window as unknown as Record<string, string[]>).__heard);

// A touch screen and a mouse together, as on a laptop with a touch screen. The pointer decides, not the device.
test.use({ hasTouch: true });

test("a tap on a GraphCanvas or SpineMap node is not a hover, and a mouse over one still is", async ({ page }) =>
{
    await open(page);
    const node = await centre(page, '.gc-node[data-node-id="a"] rect');
    const hub = await centre(page, '#map [data-id="h"]');

    await page.touchscreen.tap(node.x, node.y);
    // Longer than HoverCard's open delay.
    await page.waitForTimeout(600);
    await expect(page.locator(".hovercard-open")).toHaveCount(0);
    await page.touchscreen.tap(hub.x, hub.y);
    expect(await heard(page)).toEqual([]);

    await page.mouse.move(node.x, node.y);
    await expect(page.locator(".hovercard-open")).toHaveCount(1);
    await page.mouse.move(hub.x, hub.y);

    await expect(page.locator(".hovercard-open")).toHaveCount(0);
    expect(await heard(page)).toEqual(["canvas a", "canvas none", "map h"]);
});
