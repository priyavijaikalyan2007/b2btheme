/**
 * SPDX-FileCopyrightText: 2026 Priya Vijai Kalyan <priyavijai.kalyan2007@proton.me>
 * SPDX-FileCopyrightText: 2026 Outcrop Inc
 * SPDX-License-Identifier: MIT
 */
/**
 * ⚓ TESTS: OnCallSchedule and OnCallNow in a real browser, on their demo page
 *    (specs/oncallschedule.prd.md section 7): a range dragged for an override,
 *    which the made-up host adds, Add override from a selected gap, Next and
 *    the host's new shifts, Request swap, and the panels of who is on call now.
 */

import { test, expect, type Page } from "@playwright/test";

const LOG = "#oncall-log";

async function editMode(page: Page): Promise<void>
{
    await page.getByRole("switch", { name: "Edit mode" }).check();
}

test.describe("OnCallSchedule", () =>
{
    test.beforeEach(async ({ page }) =>
    {
        await page.goto("/demo/components/oncallschedule.html");
    });

    test("the week shows the layers, the overrides, the final schedule and its gaps", async ({ page }) =>
    {
        const schedule = page.locator("#oncall-demo-schedule");

        await expect(schedule.locator(".gantt-label-text")).toHaveText(["Primary", "Weekend", "Overrides",
            "Final schedule"]);
        await expect(schedule.locator("[data-bar^=\"gap:\"]").first()).toHaveText("No one on call");
        await expect(schedule.locator(".oncallschedule-gaps")).toBeVisible();
        await expect(schedule.locator("[data-bar^=\"layer:\"] .personchip").first()).toBeVisible();
    });

    test("a drag across the overrides row asks the host, which adds an override", async ({ page }) =>
    {
        await editMode(page);

        const schedule = page.locator("#oncall-demo-schedule");
        const lane = schedule.locator("[data-lane=\"@overrides\"]");
        const box = (await lane.boundingBox())!;
        const y = box.y + box.height / 2;

        await expect(schedule.locator("[data-bar^=\"override:\"]")).toHaveCount(1);

        await page.mouse.move(box.x + box.width * 0.45, y);
        await page.mouse.down();
        await page.mouse.move(box.x + box.width * 0.55, y, { steps: 8 });
        await page.mouse.up();

        await expect(page.locator(LOG)).toContainText("override for Kim Park");
        await expect(schedule.locator("[data-bar^=\"override:\"]")).toHaveCount(2);
    });

    test("Add override on a selected gap asks for the gap, and the override fills it", async ({ page }) =>
    {
        await editMode(page);

        const schedule = page.locator("#oncall-demo-schedule");
        const gaps = schedule.locator("[data-bar^=\"gap:\"]");
        // Each week of the made-up rota leaves Monday before 9 AM and Sunday after 9 PM uncovered.
        await expect(gaps).toHaveCount(2);
        await gaps.first().click();
        await schedule.getByRole("button", { name: "Add override" }).click();

        await expect(page.locator(LOG)).toContainText("override for Kim Park");
        await expect(gaps).toHaveCount(1);
        await expect(schedule.locator(".oncallschedule > [aria-live=\"polite\"]")).toHaveText("1 gap");
    });

    test("Next moves the span and the host passes the next week", async ({ page }) =>
    {
        const schedule = page.locator("#oncall-demo-schedule");
        const period = schedule.locator(".oncallschedule-period");
        const before = await period.textContent();

        await schedule.getByRole("button", { name: "Next" }).click();

        await expect(period).not.toHaveText(before!);
        await expect(page.locator(LOG)).toContainText("range week from");
        await expect(schedule.locator("[data-bar^=\"layer:\"]").first()).toBeVisible();
    });

    test("Request swap waits for a selected shift, then asks the host", async ({ page }) =>
    {
        await editMode(page);

        const schedule = page.locator("#oncall-demo-schedule");
        const swap = schedule.getByRole("button", { name: "Request swap" });

        await expect(swap).toBeDisabled();
        await schedule.locator("[data-bar^=\"layer:\"]").first().click();
        await swap.click();

        await expect(page.locator(LOG)).toContainText("swap asked for");
    });

    test("the summary and OnCallNow say who is on call now", async ({ page }) =>
    {
        await expect(page.locator("#oncall-demo-now [data-slot=\"now\"]")).toContainText("Sam Lee");
        await expect(page.locator("#oncall-demo-now [data-slot=\"next\"]")).toContainText("Ana Diaz");
        await expect(page.locator("#oncall-demo-summary [data-slot=\"now\"]")).toBeVisible();
    });
});
