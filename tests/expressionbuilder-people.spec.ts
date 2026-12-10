/**
 * SPDX-FileCopyrightText: 2026 Priya Vijai Kalyan <priyavijai.kalyan2007@proton.me>
 * SPDX-License-Identifier: MIT
 */
/**
 * ⚓ TESTS: ExpressionBuilder's person and item cells (specs/search-person-item-date.prd.md, Part B2)
 *
 * jsdom has no layout and no real pointer, so these run in a browser, on the demo's People and items section:
 *   - an item's answers are drawn under its input, in view, though the grid scrolls sideways, and a pick puts
 *     the item's name in the input and its id in the tree;
 *   - a person is picked through PeoplePicker in the row, and the tree holds the id;
 *   - with a touch screen, a tap picks an item, and the answers are 44 CSS pixels high (TOUCH_EXPERIENCE.md 7).
 */

import { expect, test, type Page } from "@playwright/test";

const BUILDER = "#eb-demo-people";

// The section is far down the demo page. A window tall enough to show it unscrolled leaves room under each row
// for its list.
test.use({ viewport: { width: 1280, height: 3200 } });
const TREE = "#eb-demo-people-tree";

/** Types into the Within row's search, and waits for its answers. */
async function searchItems(page: Page, text: string): Promise<void>
{
    await page.goto("/demo/components/expressionbuilder.html");
    const input = page.locator(`${BUILDER} [data-item="1"] [data-role="value-0"]`);
    await expect(input).toHaveValue("Docs");
    await input.fill(text);
    await expect(page.locator(`${BUILDER} .expressionbuilder-lookup-option`).first()).toBeVisible();
}

test.describe("with a mouse", () =>
{
    test.use({ hasTouch: false });

    test("an item's answers show under its input, in view, and a pick shows the name and holds the id",
        async ({ page }) =>
        {
            await searchItems(page, "plan");
            const input = page.locator(`${BUILDER} [data-item="1"] [data-role="value-0"]`);
            const list = page.locator(`${BUILDER} .expressionbuilder-lookup-list`);
            const ib = (await input.boundingBox())!;
            const lb = (await list.boundingBox())!;
            expect(lb.y).toBeGreaterThanOrEqual(ib.y + ib.height - 1);
            expect(Math.abs(lb.x - ib.x)).toBeLessThan(1);
            const viewport = page.viewportSize()!;
            expect(lb.y + lb.height).toBeLessThanOrEqual(viewport.height);

            await expect(list.locator(".expressionbuilder-lookup-detail"))
                .toHaveText(["/Docs/Plans", "/Docs/Plans/Budget 2027"]);
            await list.locator(".expressionbuilder-lookup-option", { hasText: "/Docs/Plans/Budget" }).click();

            await expect(input).toHaveValue("Budget 2027");
            await expect(page.locator(TREE)).toContainText("f-budget");
        });

    test("a person is picked through PeoplePicker in the row, and the tree holds the id", async ({ page }) =>
    {
        await page.goto("/demo/components/expressionbuilder.html");
        const row = page.locator(`${BUILDER} [data-item="0"]`);
        await expect(row.locator(".peoplepicker")).toContainText("Ben Ito");

        // Two people named Asha Rao, told apart by their emails.
        await row.locator(".peoplepicker-input").fill("asha");
        await expect(page.locator(".peoplepicker-row-email"))
            .toHaveText(["asha@example.com", "asha.rao@contoso.com"]);
        await page.locator(".peoplepicker-row", { hasText: "asha.rao@contoso.com" }).click();

        await expect(page.locator(TREE)).toContainText("u-asha-2");
        await expect(row.locator(".peoplepicker")).toContainText("Asha Rao");
    });
});

test.describe("with a touch screen", () =>
{
    test.use({ hasTouch: true });

    test("a tap picks an item, and its answers are 44px high", async ({ page }) =>
    {
        await searchItems(page, "plan");
        const options = page.locator(`${BUILDER} .expressionbuilder-lookup-option`);
        const heights = await options.evaluateAll((els) => els.map((e) => e.getBoundingClientRect().height));
        expect(heights.filter((h) => h < 43.5)).toEqual([]);

        await options.filter({ hasText: "/Docs/Plans/Budget" }).tap();
        await expect(page.locator(TREE)).toContainText("f-budget");
    });
});
