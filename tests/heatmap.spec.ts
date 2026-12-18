/**
 * SPDX-FileCopyrightText: 2026 Priya Vijai Kalyan <priyavijai.kalyan2007@proton.me>
 * SPDX-FileCopyrightText: 2026 Outcrop Inc
 * SPDX-License-Identifier: MIT
 */
/**
 * ⚓ TESTS: Heatmap in a real browser, on its demo page (specs/heatmap.prd.md
 *    section 7): the real Chart.js and matrix plugin draw both forms, the
 *    keyboard moves the ring and reads each cell out, a hover opens a card,
 *    and a band of the stepped legend filters the calendar.
 */

import { test, expect, type Locator } from "@playwright/test";

/** Whether the canvas has any drawn pixel that is not transparent. */
function drawn(canvas: Locator): Promise<boolean>
{
    return canvas.evaluate((c: HTMLCanvasElement) =>
    {
        const data = c.getContext("2d")!.getImageData(0, 0, c.width, c.height).data;

        for (let i = 3; i < data.length; i += 4)
        {
            if (data[i] !== 0) { return true; }
        }

        return false;
    });
}

test.describe("Heatmap", () =>
{
    test.beforeEach(async ({ page }) =>
    {
        await page.goto("/demo/components/heatmap.html");
    });

    test("the plugin draws the matrix and the calendar", async ({ page }) =>
    {
        await expect.poll(() => drawn(page.locator("#heatmap-demo-pages canvas"))).toBe(true);
        await expect.poll(() => drawn(page.locator("#heatmap-demo-deploys canvas"))).toBe(true);

        const calendar = (await page.locator("#heatmap-demo-deploys canvas").boundingBox())!;

        // The calendar keeps its cells square: about 53 weeks across for 7 days down.
        expect(calendar.width / calendar.height).toBeGreaterThan(4);
    });

    test("the arrow keys move a ring over the cells and read each one out", async ({ page }) =>
    {
        const pages = page.locator("#heatmap-demo-pages");
        const area = pages.locator(".heatmap-area");
        const ring = pages.locator(".heatmap-ring");

        await area.focus();
        await expect(pages.locator(".heatmap > [aria-live=\"polite\"]")).toHaveText(/^Mon, 00:00: \d+ pages$/);
        await expect(ring).toBeVisible();

        const before = (await ring.boundingBox())!;

        await area.press("ArrowRight");
        await area.press("ArrowDown");

        await expect(pages.locator(".heatmap > [aria-live=\"polite\"]")).toHaveText(/^Tue, 01:00: \d+ pages$/);

        const after = (await ring.boundingBox())!;

        expect(after.x).toBeGreaterThan(before.x);
        expect(after.y).toBeGreaterThan(before.y);
        await expect(page.locator(".hovercard-title")).toHaveText(/^\d+ pages$/);
    });

    test("a hover on a cell opens its card", async ({ page }) =>
    {
        const canvas = page.locator("#heatmap-demo-pages canvas");
        const box = (await canvas.boundingBox())!;

        await page.mouse.move(box.x + box.width * 0.5, box.y + box.height * 0.5);

        await expect(page.locator(".hovercard")).toContainText(/(Mon|Tue|Wed|Thu|Fri|Sat|Sun), \d\d:00/);
    });

    test("a band of the legend filters the calendar, and a second press clears it", async ({ page }) =>
    {
        const deploys = page.locator("#heatmap-demo-deploys");
        const band = deploys.getByRole("button", { name: "10 and over" });

        await band.click();

        await expect(band).toHaveAttribute("aria-pressed", "true");
        await expect(page.locator("#heatmap-log")).toHaveText("filter {\"min\":10}");

        await band.click();

        await expect(band).toHaveAttribute("aria-pressed", "false");
        await expect(page.locator("#heatmap-log")).toHaveText("filter null");
    });
});
