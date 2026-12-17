/**
 * SPDX-FileCopyrightText: 2026 Priya Vijai Kalyan <priyavijai.kalyan2007@proton.me>
 * SPDX-FileCopyrightText: 2026 Outcrop Inc
 * SPDX-License-Identifier: MIT
 */
/**
 * ⚓ TESTS: RichButton in a real browser, on its demo page
 *    (specs/richbutton.prd.md section 6): a press, the description read in
 *    full, a disabled button with its reason, and a tile grid of even heights.
 */

import { test, expect } from "@playwright/test";

test.describe("RichButton", () =>
{
    test.beforeEach(async ({ page }) =>
    {
        await page.goto("/demo/components/richbutton.html");
    });

    test("a press runs the action, by pointer and by keyboard", async ({ page }) =>
    {
        const blank = page.getByRole("button", { name: "Start from a blank project" });

        await blank.click();
        await expect(page.locator("#richbutton-log")).toHaveText("blank");

        await page.getByRole("button", { name: "Use a template" }).focus();
        await page.keyboard.press("Space");
        await expect(page.locator("#richbutton-log")).toHaveText("template");
    });

    test("a long description is cut to two lines on screen and read in full", async ({ page }) =>
    {
        const csv = page.getByRole("button", { name: "Import from CSV" });
        const description = page.locator("#richbutton-demo-csv .richbutton-description");

        await expect(csv).toHaveAccessibleDescription(/so the file can be fixed and imported again\.$/);

        const lines = await description.evaluate((el) =>
            el.clientHeight / parseFloat(getComputedStyle(el).lineHeight));
        expect(Math.round(lines)).toBe(2);
        expect(await description.evaluate((el) => el.scrollHeight > el.clientHeight)).toBe(true);
    });

    test("a disabled button keeps the focus, does nothing, and gives its reason", async ({ page }) =>
    {
        const sync = page.getByRole("button", { name: "Sync with the warehouse" });

        await sync.focus();
        await expect(sync).toBeFocused();
        await expect(sync).toHaveAttribute("aria-disabled", "true");
        await expect(sync).toHaveAccessibleDescription(
            "Brings in the tables the warehouse shares with this workspace. "
            + "An administrator has to connect the warehouse first.");

        await sync.click({ force: true });
        await expect(page.locator("#richbutton-log")).toHaveText("none");
        await expect(page.locator("#richbutton-demo-sync .helptooltip-icon")).toBeVisible();
    });

    test("the tiles in a grid row have even heights, and a tile can be a link", async ({ page }) =>
    {
        const heights = await page.locator("#richbutton-demo-grid .richbutton-control").evaluateAll((els) =>
            els.map((el) => Math.round(el.getBoundingClientRect().height)));

        expect(heights).toHaveLength(4);
        expect(new Set(heights).size).toBe(1);
        await expect(page.getByRole("link", { name: "Read the guide" })).toHaveAttribute("href", "#richbutton-section");
    });
});
