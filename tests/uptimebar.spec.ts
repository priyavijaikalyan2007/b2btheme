/**
 * SPDX-FileCopyrightText: 2026 Priya Vijai Kalyan <priyavijai.kalyan2007@proton.me>
 * SPDX-FileCopyrightText: 2026 Outcrop Inc
 * SPDX-License-Identifier: MIT
 */
/**
 * ⚓ TESTS: UptimeBar in a real browser, on its demo page
 *    (specs/uptimebar.prd.md section 7): the hover card on hover and on
 *    focus, the arrow keys, a selection, the patterns, and a narrow bar.
 */

import { test, expect } from "@playwright/test";

test.describe("UptimeBar", () =>
{
    test.beforeEach(async ({ page }) =>
    {
        await page.goto("/demo/components/uptimebar.html");
    });

    test("a pointer over a segment opens its hover card", async ({ page }) =>
    {
        const down = page.locator("#uptimebar-demo-api .uptimebar-down");

        await down.hover();

        const card = page.locator(".hovercard");
        await expect(card).toBeVisible();
        await expect(card).toContainText("Database failover");
        await expect(card).toContainText("96.40%");
    });

    test("the bar is one tab stop, the arrows move, the card follows the focus, and Enter picks", async ({ page }) =>
    {
        const api = page.locator("#uptimebar-demo-api");
        const first = api.locator(".uptimebar-seg").first();

        await first.focus();
        await page.keyboard.press("End");
        const last = api.locator(".uptimebar-seg").last();
        await expect(last).toBeFocused();
        await expect(last).toHaveAttribute("tabindex", "0");
        await expect(first).toHaveAttribute("tabindex", "-1");

        await page.keyboard.press("ArrowLeft");
        await expect(page.locator(".hovercard")).toBeVisible();

        await page.keyboard.press("Enter");
        await expect(page.locator("#uptimebar-log")).toHaveText(/^API \d{4}-\d{2}-\d{2}T\d{2} operational$/);
    });

    test("a click picks a segment", async ({ page }) =>
    {
        await page.locator("#uptimebar-demo-api .uptimebar-down").click();

        await expect(page.locator("#uptimebar-log")).toHaveText(/ down$/);
    });

    test("each status has its own pattern, not color alone", async ({ page }) =>
    {
        const look = (status: string) => page.locator(`#uptimebar-demo-api .uptimebar-${status}`).first()
            .evaluate((el) => { const s = getComputedStyle(el); return `${s.backgroundImage}|${s.borderStyle}`; });

        const looks = await Promise.all(["operational", "degraded", "down", "maintenance"].map(look));
        const unknown = await page.locator("#uptimebar-demo-payments .uptimebar-unknown").first()
            .evaluate((el) => { const s = getComputedStyle(el); return `${s.backgroundImage}|${s.borderStyle}`; });

        expect(new Set([...looks, unknown]).size).toBe(5);
    });

    test("a narrow bar joins days into fewer, wider segments with the worst status", async ({ page }) =>
    {
        const narrow = page.locator("#uptimebar-demo-narrow .uptimebar-seg");
        const count = await narrow.count();

        expect(count).toBeLessThan(90);
        expect(count).toBeGreaterThan(10);
        await expect(page.locator("#uptimebar-demo-narrow .uptimebar-down")).toHaveCount(1);
        await expect(page.locator("#uptimebar-demo-narrow .uptimebar-down")).toHaveAttribute("aria-label", / – /);
    });
});
