/**
 * SPDX-FileCopyrightText: 2026 Priya Vijai Kalyan <priyavijai.kalyan2007@proton.me>
 * SPDX-FileCopyrightText: 2026 Outcrop Inc
 * SPDX-License-Identifier: MIT
 */
/**
 * ⚓ TESTS: FacetSearch after a fast Enter (#448, apps report of 30 December 2026)
 *
 * The apps report's own steps: type a query and press Enter at once, as Playwright, a paste or autofill do. The
 * dropdown closes on Enter and must stay closed once the refresh that the typing scheduled is due.
 */

import { expect, test } from "@playwright/test";

const BAR = "#fs-demo-full";

test("the dropdown stays closed after typing and pressing Enter at once", async ({ page }) =>
{
    await page.goto("/demo/components/facetsearch.html");
    const input = page.locator(`${BAR} .facetsearch-input`);
    const chips = page.locator(`${BAR} .facetsearch-chip`);
    // The demo bar starts with text and two chips. Its Clear button empties it.
    await page.locator("#fs-demo-clear").click();
    await expect(chips).toHaveCount(0);
    await input.click();
    await input.pressSequentially("status:open");
    await input.press("Enter");
    // The refresh that typing schedules runs 50 ms after the last key. Wait well past it.
    await page.waitForTimeout(300);

    await expect(chips).toHaveCount(1);
    await expect(input).toHaveAttribute("aria-expanded", "false");
});
