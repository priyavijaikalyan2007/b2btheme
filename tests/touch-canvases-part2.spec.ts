/**
 * SPDX-FileCopyrightText: 2026 Priya Vijai Kalyan <priyavijai.kalyan2007@proton.me>
 * SPDX-License-Identifier: MIT
 */
/**
 * ⚓ TESTS: the canvases family on a touch screen, part 2 of 2 (#181)
 *
 * SpineMap, DynamicCanvas, CommentOverlay and Magnifier. jsdom has no layout and no touch input, so
 * these run in a browser (TOUCH_EXPERIENCE.md sections 6.2 and 9). The drags send real touch events through the
 * Chrome DevTools Protocol, so the touch tests run in Chromium only. Each page is taller than the window, so a
 * finger the component did not take would scroll it:
 *   - one finger on SpineMap's background pans the map, and two fingers zoom it, not the page;
 *   - one finger on a DynamicCanvas title bar drags the frame, not the page;
 *   - one finger that holds a CommentOverlay pin and then drags moves the pin, not the page;
 *   - a long press shows Magnifier's lens above the finger, the finger moves it, and the lift hides it. A swipe
 *     then scrolls the page again.
 */

import { expect, test, type CDPSession, type Page } from "@playwright/test";

const PAGE = "/__touch_canvases_part2.html";

const HTML = `<!doctype html>
<html><head><meta charset="utf-8">
<link rel="stylesheet" href="/css/custom.css">
<link rel="stylesheet" href="/components/spinemap/spinemap.css">
<link rel="stylesheet" href="/components/magnifier/magnifier.css">
<style>body { margin: 0; height: 3000px; } #host { position: absolute; left: 50px; top: 50px;
width: 600px; height: 400px; } #target { position: absolute; left: 50px; top: 500px; width: 600px;
height: 300px; background: #eef; }</style>
</head><body>
<div id="host"></div><div id="owner"></div><div id="target">Content to magnify</div>
<script>window.__ebt_debug_logging = false;</script>
<script src="/components/gesturerecognizer/gesturerecognizer.js"></script>
<script src="/components/spinemap/spinemap.js"></script>
<script src="/components/magnifier/magnifier.js"></script>
</body></html>`;

type View = { tx: number; ty: number; scale: number };

/** Opens the page, with a SpineMap when one is asked for, and returns a reader of the map's view. */
async function open(page: Page, withMap: boolean): Promise<() => Promise<View>>
{
    await page.route(`**${PAGE}`, (route) => route.fulfill({ contentType: "text/html", body: HTML }));
    await page.goto(PAGE);
    if (withMap)
    {
        await page.evaluate(() =>
        {
            const win = window as unknown as Record<string, any>;

            win.__map = win.createSpineMap({ container: document.getElementById("host"),
                data: { hubs: [{ id: "h", label: "Hub", status: "available",
                    branches: [{ id: "b1", label: "Branch", status: "planned" }] }] } });
        });
    }

    return () => page.evaluate(() => (window as unknown as Record<string, any>).__map.getState().zoom as View);
}

/** Touch points through CDP. Playwright's touchscreen can only tap. */
async function touch(cdp: CDPSession, type: string, points: Array<{ x: number; y: number }>): Promise<void>
{
    await cdp.send("Input.dispatchTouchEvent", { type, touchPoints: points.map((p, i) => ({ ...p, id: i + 1 })) });
}

/** One finger down at `from`, eight moves to `to`, and the lift. */
async function swipe(cdp: CDPSession, from: { x: number; y: number }, to: { x: number; y: number },
    holdMs = 0): Promise<void>
{
    await touch(cdp, "touchStart", [from]);
    if (holdMs > 0) { await new Promise((r) => setTimeout(r, holdMs)); }
    for (let i = 1; i <= 8; i++)
    {
        await touch(cdp, "touchMove", [{ x: from.x + (to.x - from.x) * i / 8, y: from.y + (to.y - from.y) * i / 8 }]);
    }
    await touch(cdp, "touchEnd", []);
}

test.describe("with a touch screen", () =>
{
    test.use({ hasTouch: true });

    test("one finger on the SpineMap background pans the map, not the page", async ({ page }) =>
    {
        const view = await open(page, true);
        await expect(page.locator(".spinemap-canvas")).toHaveCSS("touch-action", "none");
        const start = await view();
        const box = (await page.locator(".spinemap-canvas").boundingBox())!;
        // The bottom right of the canvas. The legend sits at the bottom left.
        const at = { x: box.x + box.width - 40, y: box.y + box.height - 40 };
        const cdp = await page.context().newCDPSession(page);

        await swipe(cdp, at, { x: at.x, y: at.y - 120 });

        await expect.poll(async () => (await view()).ty).toBeCloseTo(start.ty - 120, 5);
        expect(await page.evaluate(() => window.scrollY)).toBe(0);
    });

    test("two fingers that spread apart zoom SpineMap, not the page", async ({ page }) =>
    {
        const view = await open(page, true);
        const start = await view();
        const box = (await page.locator(".spinemap-canvas").boundingBox())!;
        const at = { x: box.x + box.width / 2, y: box.y + box.height / 2 };
        const cdp = await page.context().newCDPSession(page);

        await touch(cdp, "touchStart", [{ x: at.x - 40, y: at.y }]);
        await touch(cdp, "touchStart", [{ x: at.x - 40, y: at.y }, { x: at.x + 40, y: at.y }]);
        for (let i = 1; i <= 8; i++)
        {
            await touch(cdp, "touchMove", [{ x: at.x - 40 - 5 * i, y: at.y }, { x: at.x + 40 + 5 * i, y: at.y }]);
        }
        await touch(cdp, "touchEnd", []);

        // The fingers went from 80px apart to 160px. The map's zoom limits allow it.
        await expect.poll(async () => (await view()).scale).toBeCloseTo(Math.min(start.scale * 2, 3), 5);
        expect(await page.evaluate(() => window.visualViewport?.scale)).toBe(1);
        expect(await page.evaluate(() => window.scrollY)).toBe(0);
    });

    test("one finger on a DynamicCanvas title bar drags the frame, not the page", async ({ page }) =>
    {
        await page.goto("/demo/components/dynamiccanvas.html");
        await page.waitForFunction(() => (window as unknown as Record<string, any>).dcCanvas);
        await page.evaluate(() =>
        {
            document.body.style.minHeight = "3000px";
            window.scrollTo(0, 0);
            const canvas = (window as unknown as Record<string, any>).dcCanvas;
            canvas.apply({ turnId: "x", revision: canvas.getDocument().revision + 1, ops: [{ op: "addNode",
                node: { id: "note-x", component: "stickynote", placement: { kind: "intent", region: "main",
                    size: "compact" }, options: { text: "drag me" }, source: null, state: {},
                anchor: { kind: "canvas" }, provenance: { turnId: "x", lastTouched: 1 }, pinned: false,
                grants: [] } }] });
        });
        const frame = page.locator(".dyncanvas-frame[data-node-id='note-x']");
        const bar = frame.locator(".dyncanvas-titlebar");
        await expect(bar).toHaveCSS("touch-action", "none");
        await bar.scrollIntoViewIfNeeded();
        const scrolled = await page.evaluate(() => window.scrollY);
        const before = (await frame.boundingBox())!;
        const box = (await bar.boundingBox())!;
        const at = { x: box.x + 20, y: box.y + box.height / 2 };
        const cdp = await page.context().newCDPSession(page);

        await swipe(cdp, at, { x: at.x + 40, y: at.y + 80 });

        await expect.poll(async () => (await frame.boundingBox())!.y).toBeGreaterThan(before.y + 40);
        expect(await page.evaluate(() => window.scrollY)).toBe(scrolled);
    });

    test("one finger that holds a CommentOverlay pin and then drags moves the pin, not the page", async ({ page }) =>
    {
        await page.goto("/demo/components/commentoverlay.html");
        await page.evaluate(() => { document.body.style.minHeight = "3000px"; });
        const pin = page.locator(".commentoverlay-pin").first();
        await expect(pin).toHaveCSS("touch-action", "none");
        await pin.scrollIntoViewIfNeeded();
        const scrolled = await page.evaluate(() => window.scrollY);
        const before = (await pin.boundingBox())!;
        const at = { x: before.x + before.width / 2, y: before.y + before.height / 2 };
        const cdp = await page.context().newCDPSession(page);

        await swipe(cdp, at, { x: at.x + 30, y: at.y + 60 }, 250);

        await expect.poll(async () => (await pin.boundingBox())!.y).toBeGreaterThan(before.y + 30);
        expect(await page.evaluate(() => window.scrollY)).toBe(scrolled);
    });

    test("a long press shows the Magnifier lens above the finger, which moves it, and the lift hides it",
        async ({ page }) =>
        {
            await open(page, false);
            await page.evaluate(() => (window as unknown as Record<string, any>)
                .createMagnifier("owner", { target: "target", diameter: 100 }));
            const lens = page.locator(".magnifier-lens");
            const at = { x: 300, y: 650 };
            const cdp = await page.context().newCDPSession(page);

            await touch(cdp, "touchStart", [at]);
            await page.waitForTimeout(700);

            await expect(lens).toBeVisible();
            expect((await lens.boundingBox())!.y + 100).toBeLessThan(at.y);

            for (let i = 1; i <= 8; i++) { await touch(cdp, "touchMove", [{ x: at.x + 10 * i, y: at.y - 10 * i }]); }

            await expect.poll(async () => (await lens.boundingBox())!.x).toBeGreaterThan(at.x - 50 + 60);
            expect(await page.evaluate(() => window.scrollY)).toBe(0);

            await touch(cdp, "touchEnd", []);

            await expect(lens).toBeHidden();

            // With the lens down, a swipe on the target scrolls the page again and shows no lens.
            await swipe(cdp, { x: 300, y: 700 }, { x: 300, y: 550 });

            await expect.poll(() => page.evaluate(() => window.scrollY)).toBeGreaterThan(0);
            await expect(lens).toBeHidden();
        });
});

test.describe("with a touch screen, the lift after the lens", () =>
{
    test.use({ hasTouch: true });

    test("a long press on the Magnifier target and a lift without a move send the target no click", async ({ page }) =>
    {
        await open(page, false);
        await page.evaluate(() =>
        {
            const win = window as unknown as Record<string, any>;

            win.__clicks = 0;
            document.getElementById("target")!.addEventListener("click", () => { win.__clicks += 1; });
            win.createMagnifier("owner", { target: "target" });
        });
        const cdp = await page.context().newCDPSession(page);

        await touch(cdp, "touchStart", [{ x: 300, y: 650 }]);
        await page.waitForTimeout(700);
        await expect(page.locator(".magnifier-lens")).toBeVisible();
        await touch(cdp, "touchEnd", []);
        await page.waitForTimeout(300);

        expect(await page.evaluate(() => (window as unknown as Record<string, any>).__clicks)).toBe(0);
    });
});
