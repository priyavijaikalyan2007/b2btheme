/**
 * SPDX-FileCopyrightText: 2026 Priya Vijai Kalyan <priyavijai.kalyan2007@proton.me>
 * SPDX-FileCopyrightText: 2026 Outcrop Inc
 * SPDX-License-Identifier: MIT
 */
/**
 * ⚓ TESTS: SlaTimer in a real browser, on its demo page
 *    (specs/slatimer.prd.md section 7): the tick, a change into warning with
 *    its announcement, a met target, the stacked columns, and business hours.
 *    The browser clock is set, so the demo's times are the same on every run.
 */

import { test, expect, type Page } from "@playwright/test";

/** Tuesday 10 March 2026, 15:00 UTC: inside New York's working hours. */
const TUESDAY = new Date("2026-03-10T15:00:00Z");

/** Saturday 14 March 2026, 15:00 UTC. */
const SATURDAY = new Date("2026-03-14T15:00:00Z");

async function openAt(page: Page, time: Date): Promise<void>
{
    await page.clock.install({ time });
    await page.goto("/demo/components/slatimer.html");
}

test.describe("SlaTimer", () =>
{
    test("the time ticks once a second", async ({ page }) =>
    {
        await openAt(page, TUESDAY);
        const time = page.locator("#slatimer-demo-states .slatimer-item[data-state=\"running\"] .slatimer-time");

        await expect(time).toHaveText("42m");
        await page.clock.runFor(1000);
        await expect(time).toHaveText("42m 1s");
    });

    test("a change into warning is reported and announced", async ({ page }) =>
    {
        await openAt(page, TUESDAY);
        const first = page.getByRole("timer", { name: "First response" });

        await expect(first).toHaveAttribute("data-state", "within");
        await page.clock.runFor(21_000);

        await expect(first).toHaveAttribute("data-state", "warning");
        await expect(first.locator(".slatimer-state")).toHaveText("Warning");
        await expect(page.locator("#slatimer-demo-ticket > .slatimer > [aria-live=\"polite\"]"))
            .toHaveText(/^First response: Warning, 1 hour, 9 minutes/);
        await expect(page.locator("#slatimer-log")).toHaveText("first-response: within to warning");
    });

    test("sending the first reply meets the target", async ({ page }) =>
    {
        await openAt(page, TUESDAY);

        await page.getByRole("button", { name: "Send the first reply" }).click();

        const first = page.getByRole("timer", { name: "First response" });
        await expect(first).toHaveAttribute("data-state", "met");
        await expect(first.locator(".slatimer-state")).toHaveText("Met");
        await expect(page.locator("#slatimer-log")).toHaveText("first-response: within to met");
    });

    test("stacked timers line up their times in one column", async ({ page }) =>
    {
        await openAt(page, TUESDAY);
        const times = page.locator("#slatimer-demo-states .slatimer-time");

        await expect(times).toHaveCount(7);
        const lefts = await times.evaluateAll((els) => els.map((el) => Math.round(el.getBoundingClientRect().left)));

        expect(new Set(lefts).size).toBe(1);
    });

    test("outside the working hours a business-time clock waits and says so", async ({ page }) =>
    {
        await openAt(page, SATURDAY);
        const reply = page.getByRole("timer", { name: "Reply", exact: true });

        await expect(reply.locator(".slatimer-note")).toHaveText("Outside hours");
        const before = await reply.locator(".slatimer-time").textContent();
        await page.clock.runFor(5000);
        await expect(reply.locator(".slatimer-time")).toHaveText(before ?? "");
    });
});
