/**
 * SPDX-FileCopyrightText: 2026 Priya Vijai Kalyan <priyavijai.kalyan2007@proton.me>
 * SPDX-FileCopyrightText: 2026 Outcrop Inc
 * SPDX-License-Identifier: MIT
 */
/**
 * ⚓ TESTS: ControlLock in a real browser, on its demo page
 *    (specs/controllock.prd.md section 7): take and release through a host,
 *    a request answered with Hand over, the announcement, and take over.
 *    Two views share the demo's made-up server, as two people would.
 */

import { test, expect } from "@playwright/test";

test.describe("ControlLock", () =>
{
    test.beforeEach(async ({ page }) =>
    {
        await page.goto("/demo/components/controllock.html");
    });

    test("take and release go through the host, and both views follow", async ({ page }) =>
    {
        const ana = page.locator("#controllock-demo-ana .controllock");
        const sam = page.locator("#controllock-demo-sam .controllock");

        await expect(ana).toHaveAttribute("data-status", "free");
        await ana.getByRole("button", { name: "Take" }).click();

        await expect(ana).toHaveAttribute("data-status", "mine");
        await expect(ana.locator(".controllock-you")).toHaveText("You");
        await expect(sam).toHaveAttribute("data-status", "other");
        await expect(sam.locator(".controllock-holder")).toContainText("Ana Diaz");

        await ana.getByRole("button", { name: "Release" }).click();

        await expect(ana).toHaveAttribute("data-status", "free");
        await expect(sam).toHaveAttribute("data-status", "free");
    });

    test("a request is answered with Hand over, and the new holder is announced", async ({ page }) =>
    {
        const ana = page.locator("#controllock-demo-ana .controllock");
        const sam = page.locator("#controllock-demo-sam .controllock");

        await ana.getByRole("button", { name: "Take" }).click();
        await expect(sam).toHaveAttribute("data-status", "other");
        await sam.getByRole("button", { name: "Request" }).click();

        await expect(sam).toHaveAttribute("data-status", "requested");
        await expect(ana.locator(".controllock-note")).toHaveText("Sam Lee asks for control");
        await expect(ana.locator("[aria-live=\"polite\"]")).toHaveText("Sam Lee asks for Editing the refund policy");

        await ana.getByRole("button", { name: "Hand over" }).click();

        await expect(sam).toHaveAttribute("data-status", "mine");
        await expect(ana).toHaveAttribute("data-status", "other");
        await expect(ana.locator("[aria-live=\"polite\"]")).toHaveText("Editing the refund policy: Sam Lee holds it now");
    });

    test("take over keeps the buttons busy until the host answers", async ({ page }) =>
    {
        const role = page.locator("#controllock-demo-role .controllock");
        const takeOver = role.getByRole("button", { name: "Take over" });

        await takeOver.click();

        await expect(takeOver).toHaveAttribute("aria-disabled", "true");
        await expect(role).toHaveAttribute("data-status", "mine");
        await expect(role.getByRole("button", { name: "Release" })).not.toHaveAttribute("aria-disabled", "true");
    });

    test("the focus stays on a button when the host answers", async ({ page }) =>
    {
        const ana = page.locator("#controllock-demo-ana .controllock");

        await ana.getByRole("button", { name: "Take" }).focus();
        await page.keyboard.press("Enter");

        await expect(ana).toHaveAttribute("data-status", "mine");
        await expect(ana.getByRole("button", { name: "Release" })).toBeFocused();
    });
});
