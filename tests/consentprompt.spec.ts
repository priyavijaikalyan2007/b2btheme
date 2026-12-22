/**
 * SPDX-FileCopyrightText: 2026 Priya Vijai Kalyan <priyavijai.kalyan2007@proton.me>
 * SPDX-FileCopyrightText: 2026 Outcrop Inc
 * SPDX-License-Identifier: MIT
 */
/**
 * ⚓ TESTS: ConsentPrompt (end to end)
 *
 * On the demo page: the spinner while the loader runs, the equal choices as a
 * real engine lays them out, Withdraw, and "Try again" when the recorder fails.
 */

import { test, expect } from "@playwright/test";

const DEMO = "/demo/components/consentprompt.html";

test.describe("ConsentPrompt", () =>
{
    test.beforeEach(async ({ page }) =>
    {
        await page.goto(DEMO);
        await page.evaluate(() => { localStorage.removeItem("demo-consent-prompt"); });
        await page.reload();
    });

    test("a spinner shows while the loader runs, then Allow and Do not allow of one size", async ({ page }) =>
    {
        await expect(page.getByRole("status")).toHaveText("Checking your choice");
        const allow = page.getByRole("button", { name: "Allow", exact: true });
        await expect(allow).toBeVisible();
        const a = await allow.boundingBox();
        const d = await page.getByRole("button", { name: "Do not allow" }).boundingBox();

        expect([Math.round(a!.width), Math.round(a!.height)]).toEqual([Math.round(d!.width), Math.round(d!.height)]);
    });

    test("Allow is recorded, then Withdraw shows and withdraws", async ({ page }) =>
    {
        await page.getByRole("button", { name: "Allow", exact: true }).click();
        await expect(page.getByRole("button", { name: "Withdraw" })).toBeVisible();
        await expect(page.locator("#prompt-sent")).toHaveText("1");

        await page.getByRole("button", { name: "Withdraw" }).click();
        await expect(page.getByText("You withdrew this.")).toBeVisible();
    });

    test("when the recorder fails, Try again shows, and it records once the recorder works", async ({ page }) =>
    {
        await page.getByLabel("Make the recorder fail").check();
        await page.getByRole("button", { name: "Allow", exact: true }).click();
        await expect(page.getByRole("alert")).toContainText("Your choice was not saved.");

        await page.getByLabel("Make the recorder fail").uncheck();
        await page.getByRole("button", { name: "Try again" }).click();
        await expect(page.getByRole("button", { name: "Withdraw" })).toBeVisible();
    });
});
