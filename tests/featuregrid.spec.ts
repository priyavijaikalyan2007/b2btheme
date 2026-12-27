/**
 * SPDX-FileCopyrightText: 2026 Priya Vijai Kalyan <priyavijai.kalyan2007@proton.me>
 * SPDX-FileCopyrightText: 2026 Outcrop Inc
 * SPDX-License-Identifier: MIT
 */
/**
 * ⚓ TESTS: FeatureGrid (end to end)
 *
 * What jsdom cannot see: the columns at each width, the links of a row lined
 * up, a linked tile followed from its text with one tab stop and a ring round
 * the tile, the numbered figures, and the layout at 320 pixels.
 * specs/featuregrid.prd.md F1 to F10.
 */

import { test, expect, type Page } from "@playwright/test";

const DEMO = "/demo/components/featuregrid.html";

/** The number of columns a grid draws now. */
function columns(page: Page, selector: string): Promise<number>
{
    return page.evaluate((s) =>
        getComputedStyle(document.querySelector(s) as HTMLElement).gridTemplateColumns.split(" ").length, selector);
}

test.describe("FeatureGrid columns", () =>
{
    test.describe("at 320 pixels", () =>
    {
        test.use({ viewport: { width: 320, height: 800 } });

        test("every grid has one column, and nothing scrolls sideways", async ({ page }) =>
        {
            await page.goto(DEMO);
            const overflow = await page.evaluate(() =>
                document.documentElement.scrollWidth - document.documentElement.clientWidth);

            expect(await columns(page, "#grid-plain")).toBe(1);
            expect(await columns(page, "#grid-tiles")).toBe(1);
            expect(overflow).toBeLessThanOrEqual(0);
        });
    });

    test.describe("at 800 pixels", () =>
    {
        test.use({ viewport: { width: 800, height: 800 } });

        test("a grid of three or four columns has two", async ({ page }) =>
        {
            await page.goto(DEMO);

            expect(await columns(page, "#grid-plain")).toBe(2);
            expect(await columns(page, "#grid-tiles")).toBe(2);
        });
    });

    test.describe("at 1440 pixels", () =>
    {
        test.use({ viewport: { width: 1440, height: 900 } });

        test("each grid has the columns it names, and the links of a row line up", async ({ page }) =>
        {
            await page.goto(DEMO);
            const bottoms = await page.evaluate(() =>
                Array.from(document.querySelectorAll("#grid-plain .featuregrid-more"))
                    .map(el => Math.round(el.getBoundingClientRect().bottom)));

            expect(await columns(page, "#grid-plain")).toBe(3);
            expect(await columns(page, "#grid-tiles")).toBe(4);
            expect(new Set(bottoms).size).toBe(1);
        });
    });
});

test.describe("FeatureGrid linked tiles", () =>
{
    test.use({ viewport: { width: 1440, height: 900 } });

    test("a click on the text of a linked tile follows its title link", async ({ page }) =>
    {
        await page.goto(DEMO);
        // The title link covers the tile, so the pointer lands on it: a click on the text's place, as a mouse does.
        const place = page.locator("#grid-tiles .featuregrid-item").first().locator(".featuregrid-text");
        await place.scrollIntoViewIfNeeded();
        const text = await place.boundingBox();
        await page.mouse.click((text?.x ?? 0) + 8, (text?.y ?? 0) + 4);

        await expect(page).toHaveURL(/featuregrid\.html#$/);
    });

    test("a linked tile is one tab stop, and its ring goes round the tile", async ({ page }) =>
    {
        await page.goto(DEMO);
        await page.locator("#grid-plain .featuregrid-link").last().focus();
        await page.keyboard.press("Tab");
        const first = await page.evaluate(() => document.activeElement?.textContent);
        await page.keyboard.press("Tab");
        const second = await page.evaluate(() => document.activeElement?.textContent);
        const rings = await page.evaluate(() =>
        {
            const tile = document.querySelector("#grid-tiles .featuregrid-item:nth-child(2)") as HTMLElement;
            return { tile: getComputedStyle(tile).outlineStyle,
                link: getComputedStyle(tile.querySelector("a") as HTMLElement).outlineStyle };
        });

        expect([first, second]).toEqual(["Diagrams", "Checklists"]);
        expect(rings).toEqual({ tile: "solid", link: "none" });
    });
});

test.describe("FeatureGrid parts", () =>
{
    test("a sample section title on the demo page takes no rule from the demo shell", async ({ page }) =>
    {
        await page.goto(DEMO);
        const borders = await page.evaluate(() =>
            Array.from(document.querySelectorAll(".sitesection-title"))
                .map(el => getComputedStyle(el).borderBottomStyle));

        expect(borders.length).toBeGreaterThan(0);
        expect(borders.filter(b => b !== "none")).toEqual([]);
    });

    test("numbered items show their figures, and icons are hidden from assistive technology", async ({ page }) =>
    {
        await page.goto(DEMO);
        const figures = await page.evaluate(() =>
            Array.from(document.querySelectorAll("#grid-numbered .featuregrid-item"))
                .map(el => getComputedStyle(el, "::before").content));

        expect(figures).toEqual(['counter(featuregrid) / ""', 'counter(featuregrid) / ""',
            'counter(featuregrid) / ""']);
        await expect(page.locator("#grid-plain .featuregrid-icon").first()).toHaveAttribute("aria-hidden", "true");
        await expect(page.getByRole("list").filter({ hasText: "People and agents share the work" })
            .getByRole("listitem")).toHaveCount(3);
    });

    test("a factory link written as an agent writes it sends itemClick", async ({ page }) =>
    {
        await page.goto(DEMO);
        await page.getByRole("button", { name: "Read the guides" }).click();

        await expect(page.locator("#grid-factory-heard")).toHaveText("Clicked: Guides.");
    });
});
