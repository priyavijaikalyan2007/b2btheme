/**
 * SPDX-FileCopyrightText: 2026 Priya Vijai Kalyan <priyavijai.kalyan2007@proton.me>
 * SPDX-FileCopyrightText: 2026 Outcrop Inc
 * SPDX-License-Identifier: MIT
 */
/**
 * ⚓ TESTS: StatBand (end to end)
 *
 * What jsdom cannot see: the figure shown above its label, the row at each
 * width, the sizes, the source link, and the layout at 320 pixels.
 * specs/statband.prd.md B1 to B4.
 */

import { test, expect, type Page } from "@playwright/test";

const DEMO = "/demo/components/statband.html";

/** How many distinct lines the first band's figures sit on. */
function lines(page: Page): Promise<number>
{
    return page.evaluate(() => new Set(Array.from(document.querySelectorAll("#stats-one .statband-item"))
        .map(el => Math.round(el.getBoundingClientRect().top))).size);
}

test.describe("StatBand at 1440 pixels", () =>
{
    test.use({ viewport: { width: 1440, height: 900 } });

    test("four figures sit in one row, each above its label and larger than it", async ({ page }) =>
    {
        await page.goto(DEMO);
        const found = await page.evaluate(() =>
        {
            const item = document.querySelector("#stats-one .statband-item") as HTMLElement;
            const value = item.querySelector(".statband-value") as HTMLElement;
            const label = item.querySelector(".statband-label") as HTMLElement;
            return { above: value.getBoundingClientRect().bottom <= label.getBoundingClientRect().top + 1,
                larger: parseFloat(getComputedStyle(value).fontSize) > parseFloat(getComputedStyle(label).fontSize) };
        });

        expect(await lines(page)).toBe(1);
        expect(found).toEqual({ above: true, larger: true });
    });

    test("a source mark reaches its source", async ({ page }) =>
    {
        await page.goto(DEMO);
        await page.locator("#stats-one .statband-ref").first().click();

        await expect(page).toHaveURL(/#stats-one-source-1$/);
    });
});

test.describe("StatBand at 600 pixels", () =>
{
    test.use({ viewport: { width: 600, height: 900 } });

    test("four figures sit two to a line", async ({ page }) =>
    {
        await page.goto(DEMO);

        expect(await lines(page)).toBe(2);
    });
});

test.describe("StatBand at 320 pixels", () =>
{
    test.use({ viewport: { width: 320, height: 800 } });

    test("each figure has its own line, and nothing scrolls sideways", async ({ page }) =>
    {
        await page.goto(DEMO);
        const overflow = await page.evaluate(() =>
            document.documentElement.scrollWidth - document.documentElement.clientWidth);

        expect(await lines(page)).toBe(4);
        expect(overflow).toBeLessThanOrEqual(0);
    });
});
