/**
 * SPDX-FileCopyrightText: 2026 Priya Vijai Kalyan <priyavijai.kalyan2007@proton.me>
 * SPDX-License-Identifier: MIT
 */
/**
 * ⚓ TESTS: the analytics family on a touch screen, part 1 of 2: ChartPanel, Gauge, MetricCard and ActivityFeed (#181)
 *
 * jsdom has no layout, no media queries and no touch input, so these run in a browser (TOUCH_EXPERIENCE.md section
 * 6.5). The swipes send real touch events through the Chrome DevTools Protocol, so this file runs in Chromium only:
 *   - a vertical swipe on a gauge scrolls the page (#300);
 *   - with a touch screen, ChartPanel's expand button shows and is 44px, a tap fills the window with the chart and
 *     a second tap puts it back, and an embedded chart leaves a vertical swipe to the page;
 *   - with a mouse, the expand button shows on the chart's hover, so a desktop chart keeps its look, and Escape
 *     closes an expanded chart after a click on the chart;
 *   - after a failed load, ActivityFeed shows Retry (#302), 44px with a touch screen, and a tap on it loads again.
 */

import { expect, test, type Locator, type Page } from "@playwright/test";

/** A one-finger vertical swipe up from the middle of an element, through CDP. Playwright's touchscreen can only tap. */
async function swipeUp(page: Page, el: Locator, distance: number): Promise<void>
{
    const box = (await el.boundingBox())!;
    const x = box.x + box.width / 2;
    const y = box.y + box.height / 2;
    const cdp = await page.context().newCDPSession(page);
    await cdp.send("Input.dispatchTouchEvent", { type: "touchStart", touchPoints: [{ x, y, id: 1 }] });
    for (let i = 1; i <= 8; i++)
    {
        await cdp.send("Input.dispatchTouchEvent", { type: "touchMove",
            touchPoints: [{ x, y: y - distance * i / 8, id: 1 }] });
    }
    await cdp.send("Input.dispatchTouchEvent", { type: "touchEnd", touchPoints: [] });
}

test.describe("with a touch screen", () =>
{
    test.use({ hasTouch: true });

    test("gauge: a vertical swipe on a gauge scrolls the page", async ({ page }) =>
    {
        await page.goto("/demo/components/gauge.html");
        const gauge = page.locator("#demo-gauge-tiles .gauge").first();
        await expect(gauge).toBeVisible();

        await swipeUp(page, gauge, 200);

        await expect.poll(() => page.evaluate(() => window.scrollY)).toBeGreaterThan(50);
    });

    test("chartpanel: the expand button is 44px, a tap fills the window, and a second tap puts it back",
        async ({ page }) =>
    {
        await page.goto("/demo/components/chartpanel.html");
        const panel = page.locator("#cp-demo-bar .chartpanel");
        const btn = panel.locator(".chartpanel-expand");
        await expect(btn).toBeVisible();
        const size = (await btn.boundingBox())!;
        expect([size.width, size.height]).toEqual([44, 44]);
        await expect(page.locator("#cp-demo-spark .chartpanel-expand")).toHaveCount(0);

        await btn.tap();

        await expect(panel).toHaveClass(/chartpanel--expanded/);
        const view = page.viewportSize()!;
        const full = (await panel.boundingBox())!;
        expect([full.x, full.y, full.width, full.height]).toEqual([0, 0, view.width, view.height]);
        const canvas = (await panel.locator("canvas").boundingBox())!;
        expect(canvas.height).toBeGreaterThan(view.height / 2);

        await btn.tap();

        await expect(panel).not.toHaveClass(/chartpanel--expanded/);
        expect((await panel.boundingBox())!.height).toBe(240);
    });

    test("chartpanel: an embedded chart leaves a vertical swipe to the page", async ({ page }) =>
    {
        await page.goto("/demo/components/chartpanel.html");
        const wrap = page.locator("#cp-demo-line .chartpanel-canvas-wrap");
        await expect(wrap).toHaveCSS("touch-action", "pan-y pinch-zoom");

        await swipeUp(page, wrap, 200);

        await expect.poll(() => page.evaluate(() => window.scrollY)).toBeGreaterThan(50);
    });

    test("activityfeed: a failed load shows Retry at 44px, and a tap on it loads again", async ({ page }) =>
    {
        // #302. The finally that cleared the loading text cleared the Retry button in the same turn.
        await page.goto("/demo/components/activityfeed.html");
        await page.evaluate(() =>
        {
            const host = document.createElement("div");
            host.id = "af-retry";
            host.style.height = "200px";
            document.body.prepend(host);
            const w = window as unknown as { createActivityFeed: (o: unknown, id: string) => unknown; loads: number };
            w.loads = 0;
            w.createActivityFeed({
                events: [{ id: "1", actor: { id: "u", name: "Ada" }, action: "joined", timestamp: new Date() }],
                maxInitialEvents: 1,
                onLoadMore: () => (++w.loads === 1 ? Promise.reject(new Error("offline")) : Promise.resolve([])),
            }, "af-retry");
        });
        const retry = page.locator("#af-retry .activityfeed-retry-btn");
        await expect(page.locator("#af-retry .activityfeed-error")).toContainText("Failed to load.");
        await expect(retry).toBeVisible();
        const box = (await retry.boundingBox())!;
        expect(box.height).toBeGreaterThanOrEqual(44);
        expect(box.width).toBeGreaterThanOrEqual(44);

        await retry.tap();

        await expect.poll(() => page.evaluate(() => (window as unknown as { loads: number }).loads)).toBe(2);
        await expect(retry).toHaveCount(0);
    });
});

test.describe("with a mouse", () =>
{
    test("chartpanel: the expand button shows on the hover of the chart", async ({ page }) =>
    {
        await page.goto("/demo/components/chartpanel.html");
        const panel = page.locator("#cp-demo-bar .chartpanel");
        const btn = panel.locator(".chartpanel-expand");
        await expect(btn).toHaveCount(1);
        await expect(btn).toHaveCSS("opacity", "0");

        await panel.hover();

        await expect(btn).toHaveCSS("opacity", "1");
    });

    test("chartpanel: Escape closes an expanded chart after a click on the chart", async ({ page }) =>
    {
        // A click on the canvas sends the focus to the body, out of the chart.
        await page.goto("/demo/components/chartpanel.html");
        const panel = page.locator("#cp-demo-bar .chartpanel");
        await panel.hover();
        await panel.locator(".chartpanel-expand").click();
        await expect(panel).toHaveClass(/chartpanel--expanded/);
        await panel.locator("canvas").click({ position: { x: 200, y: 150 } });

        await page.keyboard.press("Escape");

        await expect(panel).not.toHaveClass(/chartpanel--expanded/);
    });
});
