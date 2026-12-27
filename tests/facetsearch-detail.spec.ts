/**
 * SPDX-FileCopyrightText: 2026 Priya Vijai Kalyan <priyavijai.kalyan2007@proton.me>
 * SPDX-License-Identifier: MIT
 */
/**
 * ⚓ TESTS: FacetSearch's second line, a value's `detail` (apps request of 9 December 2026)
 *
 * jsdom has no layout, so this runs in a browser: the detail is drawn under the label, in smaller text, and the
 * row stays one target. With a touch screen, the row is still 44 CSS pixels high (TOUCH_EXPERIENCE.md section 7).
 */

import { expect, test, type Page } from "@playwright/test";

const BAR = "#fs-demo-full";

/** Opens the author values, where two people named Alice Park have different emails. */
async function openAuthors(page: Page): Promise<void>
{
    await page.goto("/demo/components/facetsearch.html");
    const input = page.locator(`${BAR} .facetsearch-input`);
    await input.click();
    await input.fill("");
    await input.pressSequentially("author:");
    await expect(page.locator(`${BAR} .facetsearch-dropdown-item-detail`).first()).toBeVisible();
}

/** The label's and the detail's boxes and font sizes in the first dropdown item. */
async function firstItem(page: Page)
{
    return page.locator(`${BAR} .facetsearch-dropdown-item`).first().evaluate((item) =>
    {
        const box = (sel: string) => item.querySelector(sel)!.getBoundingClientRect();
        const size = (sel: string) => parseFloat(getComputedStyle(item.querySelector(sel)!).fontSize);
        const label = box(".facetsearch-dropdown-item-label");
        const detail = box(".facetsearch-dropdown-item-detail");
        return { labelBottom: label.bottom, labelLeft: label.left, detailTop: detail.top, detailLeft: detail.left,
            labelSize: size(".facetsearch-dropdown-item-label"),
            detailSize: size(".facetsearch-dropdown-item-detail"),
            height: item.getBoundingClientRect().height };
    });
}

test("the detail is drawn under the label, in smaller text", async ({ page }) =>
{
    await openAuthors(page);
    const item = await firstItem(page);

    expect(item.detailTop).toBeGreaterThanOrEqual(item.labelBottom - 1);
    expect(Math.abs(item.detailLeft - item.labelLeft)).toBeLessThan(1);
    expect(item.detailSize).toBeLessThan(item.labelSize);
    await expect(page.locator(`${BAR} .facetsearch-dropdown-item-detail`))
        .toHaveText(["alice@example.com", "alice.park@contoso.com", "bob@example.com"]);
});

test.describe("with a touch screen", () =>
{
    test.use({ hasTouch: true });

    test("a row with a detail is still 44px high", async ({ page }) =>
    {
        await openAuthors(page);
        expect((await firstItem(page)).height).toBeGreaterThanOrEqual(43.5);
    });
});
