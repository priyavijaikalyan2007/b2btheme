/**
 * SPDX-FileCopyrightText: 2026 Priya Vijai Kalyan <priyavijai.kalyan2007@proton.me>
 * SPDX-License-Identifier: MIT
 */
/**
 * ⚓ TESTS: the analytics family on a touch screen, part 2 of 2: Timeline (#181)
 *
 * jsdom has no layout and no touch input, so these run in a browser (TOUCH_EXPERIENCE.md sections 6.5, 8 and 9).
 * The drags and the pinch send real touch events through the Chrome DevTools Protocol, so this file runs in
 * Chromium only. The demo's pannable timeline prints its viewport, which these read:
 *   - with a touch screen, the view buttons are 44px, and a tap on Zoom in narrows the view;
 *   - one finger dragged sideways pans the view, and one dragged down scrolls the page;
 *   - two fingers that spread apart zoom the timeline, not the page;
 *   - with a mouse, Ctrl + wheel zooms around the pointer: the time under it stays under it.
 */

import { expect, test, type CDPSession, type Locator, type Page } from "@playwright/test";

const PAN = "#demo-tl-pan";

/** The viewport the demo prints, "2026-02-12 00:00  →  2026-02-14 00:00", in epoch milliseconds. */
async function viewport(page: Page): Promise<{ start: number; end: number }>
{
    const text = (await page.locator("#demo-tl-pan-output").textContent()) ?? "";
    const [a, b] = text.split("→").map((s) => Date.parse(s.trim().replace(" ", "T") + ":00Z"));
    return { start: a, end: b };
}

const HOUR = 3600_000;

/** Touch points through CDP. Playwright's touchscreen can only tap. */
async function touch(cdp: CDPSession, type: string, points: Array<{ x: number; y: number }>): Promise<void>
{
    await cdp.send("Input.dispatchTouchEvent", { type, touchPoints: points.map((p, i) => ({ ...p, id: i + 1 })) });
}

/** A point in the middle of the timeline's body, clear of the screen-edge zone. */
async function middle(page: Page, el: Locator): Promise<{ x: number; y: number }>
{
    await el.scrollIntoViewIfNeeded();
    const box = (await el.boundingBox())!;
    return { x: box.x + box.width / 2, y: box.y + box.height / 2 };
}

test.describe("with a touch screen", () =>
{
    test.use({ hasTouch: true });

    test("the view buttons are 44px, and a tap on Zoom in narrows the view", async ({ page }) =>
    {
        await page.goto("/demo/components/timeline.html");
        const buttons = page.locator(`${PAN} .timeline-view-btn`);
        await buttons.first().scrollIntoViewIfNeeded();
        await expect(buttons).toHaveCount(4);
        for (const box of await buttons.evaluateAll((els) => els.map((e) => e.getBoundingClientRect())))
        {
            expect(box.width).toBeGreaterThanOrEqual(44);
            expect(box.height).toBeGreaterThanOrEqual(44);
        }

        await page.locator(`${PAN} [data-view-action="zoomIn"]`).tap();

        const v = await viewport(page);
        expect(v.end - v.start).toBe(24 * HOUR);
    });

    test("one finger dragged sideways pans the view, and one dragged down scrolls the page", async ({ page }) =>
    {
        await page.goto("/demo/components/timeline.html");
        const body = page.locator(`${PAN} .timeline-body`);
        await expect(body).toHaveCSS("touch-action", "pan-y");
        const at = await middle(page, body);
        const cdp = await page.context().newCDPSession(page);
        const before = await viewport(page);

        await touch(cdp, "touchStart", [at]);
        for (let i = 1; i <= 8; i++) { await touch(cdp, "touchMove", [{ x: at.x - 15 * i, y: at.y }]); }
        await touch(cdp, "touchEnd", []);

        await expect.poll(async () => (await viewport(page)).start).toBeGreaterThan(before.start);
        // The demo ends with this timeline, so the page sits at its bottom, and a finger that moves down scrolls it up.
        const scrolled = await page.evaluate(() => window.scrollY);
        await touch(cdp, "touchStart", [at]);
        for (let i = 1; i <= 8; i++) { await touch(cdp, "touchMove", [{ x: at.x, y: at.y + 20 * i }]); }
        await touch(cdp, "touchEnd", []);
        await expect.poll(() => page.evaluate(() => window.scrollY)).toBeLessThan(scrolled - 50);
    });

    test("two fingers that spread apart zoom the timeline, not the page", async ({ page }) =>
    {
        await page.goto("/demo/components/timeline.html");
        const at = await middle(page, page.locator(`${PAN} .timeline-body`));
        const cdp = await page.context().newCDPSession(page);
        const before = await viewport(page);

        await touch(cdp, "touchStart", [{ x: at.x - 40, y: at.y }]);
        await touch(cdp, "touchStart", [{ x: at.x - 40, y: at.y }, { x: at.x + 40, y: at.y }]);
        for (let i = 1; i <= 8; i++)
        {
            await touch(cdp, "touchMove", [{ x: at.x - 40 - 5 * i, y: at.y }, { x: at.x + 40 + 5 * i, y: at.y }]);
        }
        await touch(cdp, "touchEnd", []);

        await expect.poll(async () =>
        {
            const v = await viewport(page);
            return v.end - v.start;
        }).toBeLessThan((before.end - before.start) * 0.75);
        expect(await page.evaluate(() => window.visualViewport?.scale)).toBe(1);
    });
});

test.describe("with a mouse", () =>
{
    test("Ctrl + wheel zooms around the pointer, and the time under it stays under it", async ({ page }) =>
    {
        await page.goto("/demo/components/timeline.html");
        const axis = page.locator(`${PAN} .timeline-axis`);
        await axis.scrollIntoViewIfNeeded();
        const box = (await axis.boundingBox())!;
        // A whole pixel, as the browser reports the pointer. Half a pixel is two minutes of this view.
        const x = Math.round(box.x + box.width * 0.25);
        const ratio = (x - box.x) / box.width;
        const before = await viewport(page);
        const under = before.start + ratio * (before.end - before.start);

        await page.mouse.move(x, box.y + box.height / 2);
        await page.keyboard.down("Control");
        await page.mouse.wheel(0, -200);
        await page.keyboard.up("Control");

        await expect.poll(async () =>
        {
            const v = await viewport(page);
            return v.end - v.start;
        }).toBeLessThan(before.end - before.start);
        const after = await viewport(page);
        // The demo prints whole minutes, so allow a minute.
        expect(Math.abs(after.start + ratio * (after.end - after.start) - under)).toBeLessThanOrEqual(60_000);
    });
});
