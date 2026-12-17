/**
 * SPDX-FileCopyrightText: 2026 Priya Vijai Kalyan <priyavijai.kalyan2007@proton.me>
 * SPDX-FileCopyrightText: 2026 Outcrop Inc
 * SPDX-License-Identifier: MIT
 */
/**
 * ⚓ TESTS: Readout and ReadoutList in a real browser, on their demo page
 *    (specs/readout.prd.md section 7): the list's columns line up, each
 *    quality is read in words, and an alert is announced once.
 */

import { test, expect } from "@playwright/test";

test.describe("Readout and ReadoutList", () =>
{
    test.beforeEach(async ({ page }) =>
    {
        await page.goto("/demo/components/readout.html");
        await page.getByRole("button", { name: "Pause" }).click();
    });

    test("the columns of the list line up across rows", async ({ page }) =>
    {
        const lefts = (part: string) => page.locator(`#readout-demo-sensors .readout-${part}:visible`)
            .evaluateAll((els) => els.map((el) => Math.round(el.getBoundingClientRect().left)));

        for (const part of ["value", "unit", "source"])
        {
            const xs = await lefts(part);
            expect(xs.length, part).toBeGreaterThan(1);
            expect(new Set(xs).size, part).toBe(1);
        }

        const rights = await page.locator("#readout-demo-sensors .readout-value").evaluateAll((els) =>
            els.map((el) => Math.round(el.getBoundingClientRect().right)));
        expect(new Set(rights).size).toBe(1);
    });

    test("each quality is read in words, and a missing value as No value", async ({ page }) =>
    {
        const list = page.getByRole("list", { name: "Sensors" });

        await expect(list.getByRole("group", { name: "CO2" })).toContainText("Estimated");
        await expect(list.getByRole("group", { name: "Pressure" })).toContainText("No value");
        await expect(list.getByRole("group", { name: "Pressure" })).toContainText("Stale");
        await expect(list.getByRole("group", { name: "Water flow" })).toContainText("Invalid");
        await expect(page.getByRole("group", { name: "Disk free" })).toContainText("Critical");
    });

    test("a row going into an alert is announced once, by the list", async ({ page }) =>
    {
        const status = page.locator("#readout-demo-sensors [role=status]");

        await expect(status).toHaveText("");
        await page.getByRole("button", { name: "Raise the temperature" }).click();

        await expect(status).toHaveText("Temperature: Critical");
        await expect(page.locator("#readout-demo-sensors [aria-live]")).toHaveCount(1);
    });
});
