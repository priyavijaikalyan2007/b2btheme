/**
 * SPDX-FileCopyrightText: 2026 Priya Vijai Kalyan <priyavijai.kalyan2007@proton.me>
 * SPDX-FileCopyrightText: 2026 Outcrop Inc
 * SPDX-License-Identifier: MIT
 */
/**
 * ⚓ TESTS: LogoCloud (end to end)
 *
 * What jsdom cannot see: which copy of a logo a real engine shows in each
 * theme and on the emphasis band, the names a screen reader hears, the muted
 * tone, the common height, and the row at 320 pixels.
 * specs/logocloud.prd.md L1 to L6.
 */

import { test, expect, type Page } from "@playwright/test";

const DEMO = "/demo/components/logocloud.html";

/** Which copy of the first logo shows in a cloud: "light", "dark" or "both". */
function showing(page: Page, cloud: string): Promise<string>
{
    return page.evaluate((c) =>
    {
        const item = document.querySelector(`#${c} .logocloud-item`) as HTMLElement;
        const shown = (s: string) => getComputedStyle(item.querySelector(s) as HTMLElement).display !== "none";
        const light = shown(".logocloud-light");
        const dark = shown(".logocloud-dark");
        return light && dark ? "both" : light ? "light" : dark ? "dark" : "none";
    }, cloud);
}

test.describe("LogoCloud light and dark", () =>
{
    test("each logo shows its light copy in light mode and its dark copy in dark mode, and the pair swaps the "
        + "other way on the emphasis band", async ({ page }) =>
    {
        await page.goto(DEMO);
        const found: string[] = [];
        for (const mode of ["light", "dark"])
        {
            await page.evaluate((m) => document.documentElement.setAttribute("data-bs-theme", m), mode);
            found.push(await showing(page, "logos-one-cloud"), await showing(page, "logos-three-cloud"));
        }

        expect(found).toEqual(["light", "dark", "dark", "light"]);
    });

    test("a screen reader hears each organization once", async ({ page }) =>
    {
        await page.goto(DEMO);
        await page.evaluate(() => document.documentElement.setAttribute("data-bs-theme", "light"));

        await expect(page.locator("#logos-one-cloud").getByRole("img", { name: "Example Corp" })).toHaveCount(1);
        await expect(page.locator("#logos-two-cloud").getByRole("link", { name: "Sample Org" })).toHaveCount(1);
    });
});

test.describe("LogoCloud tone and size", () =>
{
    test("logos are muted by default and in color with logocloud-color, and every logo is 40 pixels tall",
        async ({ page }) =>
    {
        await page.goto(DEMO);
        const found = await page.evaluate(() =>
        {
            const img = (c: string) => document.querySelector(`#${c} .logocloud-item img`) as HTMLElement;
            const heights = Array.from(document.querySelectorAll("#logos-one-cloud .logocloud-item"))
                .map(el => Math.round(el.getBoundingClientRect().height));
            return { muted: getComputedStyle(img("logos-one-cloud")).filter,
                color: getComputedStyle(img("logos-two-cloud")).filter, heights };
        });

        expect(found.muted).toBe("grayscale(1)");
        expect(found.color).toBe("none");
        expect(found.heights).toEqual([40, 40, 40, 40]);
    });
});

test.describe("LogoCloud at 320 pixels", () =>
{
    test.use({ viewport: { width: 320, height: 800 } });

    test("the row wraps, and nothing scrolls sideways", async ({ page }) =>
    {
        await page.goto(DEMO);
        const found = await page.evaluate(() =>
        {
            const tops = Array.from(document.querySelectorAll("#logos-one-cloud .logocloud-item"))
                .map(el => Math.round(el.getBoundingClientRect().top));
            return { lines: new Set(tops).size,
                overflow: document.documentElement.scrollWidth - document.documentElement.clientWidth };
        });

        expect(found.lines).toBeGreaterThan(1);
        expect(found.overflow).toBeLessThanOrEqual(0);
    });
});
