/**
 * SPDX-FileCopyrightText: 2026 Priya Vijai Kalyan <priyavijai.kalyan2007@proton.me>
 * SPDX-FileCopyrightText: 2026 Outcrop Inc
 * SPDX-License-Identifier: MIT
 */
/**
 * ⚓ TESTS: FeatureRow (end to end)
 *
 * What jsdom cannot see: the media's column and side at each width, equal
 * columns, the text above the media when stacked, the check marks, and the
 * layout at 320 pixels. specs/featurerow.prd.md R2 to R4 and R9.
 */

import { test, expect, type Page } from "@playwright/test";

const DEMO = "/demo/components/featurerow.html";

/** The text and media columns of a row: their left edges, tops and widths. */
function columns(page: Page, row: string): Promise<{ text: DOMRect; media: DOMRect }>
{
    return page.evaluate((r) =>
    {
        const el = document.getElementById(r) as HTMLElement;
        const box = (s: string) => (el.querySelector(s) as HTMLElement).getBoundingClientRect().toJSON() as DOMRect;
        return { text: box(":scope > .featurerow-text"), media: box(":scope > .featurerow-media") };
    }, row);
}

test.describe("FeatureRow at 1440 pixels", () =>
{
    test.use({ viewport: { width: 1440, height: 900 } });

    test("the media is wider than the text and to its right, and a reversed row puts it on the left",
        async ({ page }) =>
    {
        await page.goto(DEMO);
        const plain = await columns(page, "row-one-row");
        const reversed = await columns(page, "row-two-row");

        expect(plain.media.width).toBeGreaterThan(plain.text.width);
        expect(plain.media.left).toBeGreaterThan(plain.text.left);
        expect(reversed.media.left).toBeLessThan(reversed.text.left);
    });

    test("equal columns have one width", async ({ page }) =>
    {
        await page.goto(DEMO);
        const equal = await columns(page, "row-three-row");

        expect(equal.media.width).toBeCloseTo(equal.text.width, 0);
    });

    test("each point has a check mark", async ({ page }) =>
    {
        await page.goto(DEMO);
        const marks = await page.evaluate(() =>
            Array.from(document.querySelectorAll("#row-one-row .featurerow-points > li"))
                .map(li => getComputedStyle(li, "::before").content));

        expect(marks).toEqual(['"✓" / ""', '"✓" / ""']);
    });
});

test.describe("FeatureRow at 800 pixels", () =>
{
    test.use({ viewport: { width: 800, height: 900 } });

    test("the text is above the media, in a plain and a reversed row", async ({ page }) =>
    {
        await page.goto(DEMO);
        const plain = await columns(page, "row-one-row");
        const reversed = await columns(page, "row-two-row");

        expect(plain.media.top).toBeGreaterThan(plain.text.top + plain.text.height - 1);
        expect(reversed.media.top).toBeGreaterThan(reversed.text.top + reversed.text.height - 1);
    });
});

test.describe("FeatureRow at 320 pixels", () =>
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

test.describe("FeatureRow from the factory", () =>
{
    test("a link written as an agent writes it sends action", async ({ page }) =>
    {
        await page.goto(DEMO);
        await page.getByRole("button", { name: "Send the action" }).click();

        await expect(page.locator("#row-factory-heard")).toHaveText("Clicked: Send the action.");
    });
});
