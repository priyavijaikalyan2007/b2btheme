/**
 * SPDX-FileCopyrightText: 2026 Priya Vijai Kalyan <priyavijai.kalyan2007@proton.me>
 * SPDX-FileCopyrightText: 2026 Outcrop Inc
 * SPDX-License-Identifier: MIT
 */
/**
 * ⚓ TESTS: Testimonials (end to end)
 *
 * What jsdom cannot see: the quotation marks the stylesheet adds, the grid's
 * equal tiles at each width, the featured size, and the layout at 320
 * pixels. specs/testimonials.prd.md Q1, Q2, Q4 and Q5.
 */

import { test, expect, type Page } from "@playwright/test";

const DEMO = "/demo/components/testimonials.html";

/** The boxes of a grid's tiles. */
function tiles(page: Page): Promise<Array<{ left: number; top: number; width: number }>>
{
    return page.evaluate(() => Array.from(document.querySelectorAll("#quotes-grid > .testimonials-item"))
        .map(el => { const r = el.getBoundingClientRect(); return { left: r.left, top: r.top, width: r.width }; }));
}

test.describe("Testimonials at 1440 pixels", () =>
{
    test.use({ viewport: { width: 1440, height: 900 } });

    test("the stylesheet adds the quotation marks, and the text has none", async ({ page }) =>
    {
        await page.goto(DEMO);
        const found = await page.evaluate(() =>
        {
            const p = document.querySelector("#quotes-featured .testimonials-quote > p") as HTMLElement;
            return { text: p.textContent?.slice(0, 1), before: getComputedStyle(p, "::before").content,
                after: getComputedStyle(p, "::after").content };
        });

        expect(found).toEqual({ text: "E", before: "open-quote", after: "close-quote" });
    });

    test("a grid of three has equal tiles in one row, and the featured quote is larger", async ({ page }) =>
    {
        await page.goto(DEMO);
        const boxes = await tiles(page);
        const sizes = await page.evaluate(() => [
            parseFloat(getComputedStyle(document.querySelector("#quotes-featured .testimonials-quote") as HTMLElement)
                .fontSize),
            parseFloat(getComputedStyle(document.querySelector("#quotes-grid .testimonials-quote") as HTMLElement)
                .fontSize)]);

        expect(new Set(boxes.map(b => Math.round(b.top))).size).toBe(1);
        expect(boxes[1].width).toBeCloseTo(boxes[0].width, 0);
        expect(boxes[2].width).toBeCloseTo(boxes[0].width, 0);
        expect(sizes[0]).toBeGreaterThan(sizes[1]);
    });

    test("the photo has no name for a screen reader, and the caption names the person", async ({ page }) =>
    {
        await page.goto(DEMO);
        const featured = page.locator("#quotes-featured");

        await expect(featured.locator(".testimonials-photo")).toHaveAttribute("alt", "");
        await expect(featured.getByRole("figure")).toContainText("Sample Person");
    });
});

test.describe("Testimonials at 600 pixels", () =>
{
    test.use({ viewport: { width: 600, height: 900 } });

    test("the grid stacks in one column", async ({ page }) =>
    {
        await page.goto(DEMO);
        const boxes = await tiles(page);

        expect(new Set(boxes.map(b => Math.round(b.left))).size).toBe(1);
    });
});

test.describe("Testimonials at 320 pixels", () =>
{
    test.use({ viewport: { width: 320, height: 800 } });

    test("nothing scrolls sideways", async ({ page }) =>
    {
        await page.goto(DEMO);
        const overflow = await page.evaluate(() =>
            document.documentElement.scrollWidth - document.documentElement.clientWidth);

        expect(overflow).toBeLessThanOrEqual(0);
    });
});
