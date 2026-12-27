/**
 * SPDX-FileCopyrightText: 2026 Priya Vijai Kalyan <priyavijai.kalyan2007@proton.me>
 * SPDX-FileCopyrightText: 2026 Outcrop Inc
 * SPDX-License-Identifier: MIT
 */
/**
 * ⚓ TESTS: PricingTable (end to end)
 *
 * What jsdom cannot see: the stylesheet swapping the prices when the keyboard
 * moves the radio group, the price a screen reader can read, the adopted
 * announcement, the actions on one line, and the layout at 320 pixels.
 * specs/pricingtable.prd.md P1, P5 to P7.
 */

import { test, expect, type Page } from "@playwright/test";

const DEMO = "/demo/components/pricingtable.html";

/** Which of the Team plan's prices shows in a table: its amount text. */
function teamPrice(page: Page, table: string): Promise<string>
{
    return page.locator(`#${table} .pricingtable-highlight .pricingtable-price:visible .pricingtable-amount`)
        .innerText();
}

test.describe("PricingTable billing switch", () =>
{
    test("with no script the arrow keys move the radio group and the yearly prices replace the monthly ones",
        async ({ page }) =>
    {
        await page.goto(DEMO);
        const before = await teamPrice(page, "plans-static");
        await page.locator("#plans-static-monthly").focus();
        await page.keyboard.press("ArrowRight");

        await expect(page.locator("#plans-static-yearly")).toBeChecked();
        expect([before, await teamPrice(page, "plans-static")]).toEqual(["$12", "$120"]);
    });

    test("a screen reader can read only the price that shows", async ({ page }) =>
    {
        await page.goto(DEMO);
        const team = page.locator("#plans-static").getByRole("listitem").filter({ hasText: "Most popular" }).first();

        await expect(team).toContainText("per user per month");
        await expect(team.getByText("per user per year")).toBeHidden();
    });

    test("the adopted table announces each switch, and the plain one stays silent", async ({ page }) =>
    {
        await page.goto(DEMO);
        await page.locator("label[for=plans-adopted-yearly]").click();
        await page.locator("label[for=plans-static-yearly]").click();

        await expect(page.locator("#plans-adopted .pricingtable-status")).toHaveText("Prices are now shown per year.");
        await expect(page.locator("#plans-static .pricingtable-status")).toHaveText("");
    });

    test("a factory action written as an agent writes it sends action", async ({ page }) =>
    {
        await page.goto(DEMO);
        await page.getByRole("button", { name: "Choose Enterprise" }).click();

        await expect(page.locator("#plans-factory-heard")).toHaveText("Clicked: Choose Enterprise.");
    });
});

test.describe("PricingTable at 1440 pixels", () =>
{
    test.use({ viewport: { width: 1440, height: 900 } });

    test("the plans sit in one row with their actions on one line", async ({ page }) =>
    {
        await page.goto(DEMO);
        const found = await page.evaluate(() =>
        {
            const tops = (s: string) => Array.from(document.querySelectorAll(`#plans-static ${s}`))
                .map(el => Math.round(el.getBoundingClientRect().top));
            return { plans: new Set(tops(".pricingtable-plan")).size,
                actions: new Set(tops(".pricingtable-action")).size };
        });

        expect(found).toEqual({ plans: 1, actions: 1 });
    });
});

test.describe("PricingTable at 320 pixels", () =>
{
    test.use({ viewport: { width: 320, height: 800 } });

    test("the plans stack in order, and nothing scrolls sideways", async ({ page }) =>
    {
        await page.goto(DEMO);
        const found = await page.evaluate(() =>
        {
            const lefts = Array.from(document.querySelectorAll("#plans-static .pricingtable-plan"))
                .map(el => Math.round(el.getBoundingClientRect().left));
            return { columns: new Set(lefts).size,
                overflow: document.documentElement.scrollWidth - document.documentElement.clientWidth };
        });

        expect(found.columns).toBe(1);
        expect(found.overflow).toBeLessThanOrEqual(0);
    });
});
