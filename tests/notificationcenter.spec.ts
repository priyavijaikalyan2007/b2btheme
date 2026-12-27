/**
 * SPDX-FileCopyrightText: 2026 Priya Vijai Kalyan <priyavijai.kalyan2007@proton.me>
 * SPDX-FileCopyrightText: 2026 Outcrop Inc
 * SPDX-License-Identifier: MIT
 */
/**
 * ⚓ TESTS: NotificationCenter in a real browser, on its demo page
 *    (specs/notificationcenter.prd.md section 7): the bell's severity counts,
 *    Acknowledge, Shelve and Accept, and Enter on a row's dismiss button.
 */

import { test, expect } from "@playwright/test";

test.describe("NotificationCenter", () =>
{
    test.beforeEach(async ({ page }) =>
    {
        await page.goto("/demo/components/notificationcenter.html");
    });

    test("Enter on the dismiss button of a notification dismisses it", async ({ page }) =>
    {
        await page.locator("#demo-notificationcenter-bell .notificationcenter-bell").click();
        const row = page.locator(".notificationcenter-item[data-id=\"n1\"]");

        await row.locator(".notificationcenter-item-dismiss").focus();
        await page.keyboard.press("Enter");

        await expect(page.locator("#demo-nc-output")).toHaveText("Dismissed: n1");
        await expect(row).toHaveCount(0);
    });

    test("the bell counts each severity, and Acknowledge takes the alarm off it", async ({ page }) =>
    {
        const bell = page.locator("#demo-nc-alerts-bell .notificationcenter-bell");

        await expect(bell).toHaveAttribute("aria-label", "Notifications, 1 alarm, 1 warning, 1 caution");
        await expect(bell.locator(".notificationcenter-severity")).toHaveText(["1", "1", "1"]);

        await bell.click();
        const alarm = page.locator(".notificationcenter-item[data-id=\"a1\"]");
        await alarm.getByRole("button", { name: "Acknowledge", exact: true }).click();

        await expect(page.locator("#demo-nc-alerts-log")).toHaveText("acknowledge [\"a1\"]");
        await expect(alarm.locator(".notificationcenter-item-state")).toHaveText("Alarm, acknowledged");
        await expect(bell).toHaveAttribute("aria-label", "Notifications, 1 warning, 1 caution");
        await expect(alarm).toBeFocused();
    });

    test("Shelve hides an alert, and the Shelved line lists it with Unshelve", async ({ page }) =>
    {
        await page.locator("#demo-nc-alerts-bell .notificationcenter-bell").click();
        const warning = page.locator(".notificationcenter-item[data-id=\"a2\"]");

        await warning.getByRole("button", { name: "Shelve", exact: true }).click();
        await expect(warning.getByRole("button", { name: "Shelve for 15 minutes" })).toBeFocused();
        await page.keyboard.press("Enter");

        await expect(page.locator("#demo-nc-alerts-log")).toHaveText(/^shelve a2 until /);
        await expect(warning).toHaveCount(0);

        await page.getByRole("button", { name: "Shelved (1)" }).click();
        await expect(warning.locator(".notificationcenter-item-state")).toHaveText(/^Warning, back at /);

        await warning.getByRole("button", { name: "Unshelve" }).click();
        await expect(page.locator("#demo-nc-alerts-log")).toHaveText("shelve a2 ended");
        await expect(warning.getByRole("button", { name: "Acknowledge", exact: true })).toBeVisible();
    });

    test("Accept on advice removes it and sends it to the host", async ({ page }) =>
    {
        await page.locator("#demo-nc-alerts-bell .notificationcenter-bell").click();
        const advice = page.locator(".notificationcenter-item[data-id=\"v1\"]");

        await expect(advice.locator(".bi-stars")).toBeVisible();
        await advice.getByRole("button", { name: "Accept" }).click();

        await expect(page.locator("#demo-nc-alerts-log")).toHaveText("accept v1");
        await expect(advice).toHaveCount(0);
    });
});
