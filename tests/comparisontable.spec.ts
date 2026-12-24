/**
 * SPDX-FileCopyrightText: 2026 Priya Vijai Kalyan <priyavijai.kalyan2007@proton.me>
 * SPDX-FileCopyrightText: 2026 Outcrop Inc
 * SPDX-License-Identifier: MIT
 */
/**
 * ⚓ TESTS: ComparisonTable (end to end)
 *
 * What jsdom cannot see: the table scrolling inside its container while the
 * page stays still, the sticky header row and first column, the container in
 * the tab order, the highlighted column's border, and the footnote links.
 * specs/comparisontable.prd.md T3, T6 to T9.
 */

import { test, expect } from "@playwright/test";

const DEMO = "/demo/components/comparisontable.html";

test.describe("ComparisonTable at 320 pixels", () =>
{
    test.use({ viewport: { width: 320, height: 800 } });

    test("the page does not scroll sideways, and the container does", async ({ page }) =>
    {
        await page.goto(DEMO);
        const found = await page.evaluate(() =>
        {
            const region = document.getElementById("cmp-one-region") as HTMLElement;
            return { page: document.documentElement.scrollWidth - document.documentElement.clientWidth,
                region: region.scrollWidth - region.clientWidth };
        });

        expect(found.page).toBeLessThanOrEqual(0);
        expect(found.region).toBeGreaterThan(0);
    });

    test("the first column stays at the left as the container scrolls sideways", async ({ page }) =>
    {
        await page.goto(DEMO);
        const found = await page.evaluate(() =>
        {
            const region = document.getElementById("cmp-one-region") as HTMLElement;
            const header = region.querySelector("tbody th[scope=row]") as HTMLElement;
            const before = header.getBoundingClientRect().left;
            region.scrollLeft = 200;
            return { before, after: header.getBoundingClientRect().left, scrolled: region.scrollLeft };
        });

        expect(found.scrolled).toBeGreaterThan(0);
        expect(found.after).toBeCloseTo(found.before, 0);
    });
});

test.describe("ComparisonTable at 1440 pixels", () =>
{
    test.use({ viewport: { width: 1440, height: 300 } });

    test("the header row stays at the top as the container scrolls down", async ({ page }) =>
    {
        await page.goto(DEMO);
        const found = await page.evaluate(() =>
        {
            const region = document.getElementById("cmp-one-region") as HTMLElement;
            const header = region.querySelector("thead th") as HTMLElement;
            const top = region.getBoundingClientRect().top;
            region.scrollTop = 100;
            return { offset: header.getBoundingClientRect().top - top, scrolled: region.scrollTop };
        });

        expect(found.scrolled).toBeGreaterThan(0);
        expect(found.offset).toBeLessThanOrEqual(1);
    });

    test("the container is in the tab order and named by its caption, and the highlight has its border",
        async ({ page }) =>
    {
        await page.goto(DEMO);
        const region = page.getByRole("region", { name: "Knobby beside two other tools" });
        await region.focus();
        const border = await page.evaluate(() =>
            getComputedStyle(document.querySelector("#cmp-one-region td.comparisontable-highlight") as HTMLElement)
                .borderLeftWidth);

        await expect(region).toBeFocused();
        expect(border).toBe("2px");
    });

    test("a footnote link reaches its note, and the note links back", async ({ page }) =>
    {
        await page.goto(DEMO);
        await page.locator("#cmp-plans-ref-1").click();
        await expect(page).toHaveURL(/#cmp-plans-note-1$/);
        await page.getByRole("link", { name: "Back to the table" }).first().click();

        await expect(page).toHaveURL(/#cmp-plans-ref-1$/);
    });
});
