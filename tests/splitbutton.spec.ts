/**
 * SPDX-FileCopyrightText: 2026 Priya Vijai Kalyan <priyavijai.kalyan2007@proton.me>
 * SPDX-FileCopyrightText: 2026 Outcrop Inc
 * SPDX-License-Identifier: MIT
 */
/**
 * ⚓ TESTS: SplitButton in a real browser, on its demo page
 *    (specs/splitbutton.prd.md section 6): a click on each part, the keys and
 *    the focus, a remembered choice, and options.
 */

import { test, expect, type Page } from "@playwright/test";

function part(page: Page, id: string, name: string | RegExp)
{
    return page.locator(`#${id}`).getByRole("button", { name, exact: typeof name === "string" });
}

test.describe("SplitButton", () =>
{
    test.beforeEach(async ({ page }) =>
    {
        await page.goto("/demo/components/splitbutton.html");
    });

    test("the main part runs the default action", async ({ page }) =>
    {
        await part(page, "splitbutton-demo-save", "Save").click();

        await expect(page.locator("#splitbutton-log")).toHaveText("save {}");
    });

    test("the arrow part opens a menu of the other actions, and a pick runs one", async ({ page }) =>
    {
        const toggle = part(page, "splitbutton-demo-save", "More actions");

        await toggle.click();
        await expect(toggle).toHaveAttribute("aria-expanded", "true");
        await expect(page.getByRole("menuitem")).toHaveText(["Save as", "Save a copy"]);

        await page.getByRole("menuitem", { name: "Save a copy" }).click();

        await expect(page.locator("#splitbutton-log")).toHaveText("copy {}");
        await expect(toggle).toHaveAttribute("aria-expanded", "false");
        await expect(toggle).toBeFocused();
    });

    test("Alt and ArrowDown on the main part open the menu, and Escape closes it", async ({ page }) =>
    {
        const main = part(page, "splitbutton-demo-save", "Save");

        await main.focus();
        await page.keyboard.press("Alt+ArrowDown");
        await expect(page.getByRole("menuitem", { name: "Save as" })).toBeFocused();

        await page.keyboard.press("Escape");
        await expect(page.getByRole("menuitem")).toHaveCount(0);
        await expect(part(page, "splitbutton-demo-save", "More actions")).toBeFocused();
    });

    test("a remembered pick becomes the main action, and options go with it", async ({ page }) =>
    {
        const toggle = part(page, "splitbutton-demo-export", "Other formats and options");

        await toggle.click();
        await page.getByRole("menuitem", { name: "With comments" }).click();
        await toggle.click();
        await page.getByRole("menuitem", { name: "Export as CSV" }).click();

        await expect(page.locator("#splitbutton-log")).toHaveText('csv {"comments":true,"hidden":true}');

        await part(page, "splitbutton-demo-export", "Export as CSV").click();
        await expect(page.locator("#splitbutton-log")).toHaveText('csv {"comments":true,"hidden":true}');
        await expect(part(page, "splitbutton-demo-export", "Export as PDF")).toHaveCount(0);
    });

    test("a second press on the arrow part closes the menu", async ({ page }) =>
    {
        const toggle = part(page, "splitbutton-demo-save", "More actions");

        await toggle.click();
        await expect(page.getByRole("menuitem")).toHaveCount(2);

        await toggle.click();
        await expect(page.getByRole("menuitem")).toHaveCount(0);
    });

    test("each part can be disabled on its own", async ({ page }) =>
    {
        await expect(part(page, "splitbutton-demo-main-off", "Send")).toBeDisabled();
        await expect(part(page, "splitbutton-demo-main-off", "More actions")).toBeEnabled();
        await expect(part(page, "splitbutton-demo-menu-off", "Send")).toBeEnabled();
        await expect(part(page, "splitbutton-demo-menu-off", "More actions")).toBeDisabled();
        await expect(part(page, "splitbutton-demo-all-off", "Send")).toBeDisabled();
        await expect(part(page, "splitbutton-demo-all-off", "More actions")).toBeDisabled();
    });
});
