/**
 * SPDX-FileCopyrightText: 2026 Priya Vijai Kalyan <priyavijai.kalyan2007@proton.me>
 * SPDX-FileCopyrightText: 2026 Outcrop Inc
 * SPDX-License-Identifier: MIT
 */
/**
 * ⚓ TESTS: ConfirmDialog's slide to confirm in a real browser, on its demo
 *    page (specs/confirmdialog-slide.prd.md section 6): a real drag to the
 *    end, a short drag, two key presses, and a single press that runs out.
 */

import { test, expect, type Page } from "@playwright/test";

async function open(page: Page)
{
    await page.getByRole("button", { name: "Slide to purge" }).click();
    return page.getByRole("button", { name: "Purge", exact: true });
}

async function dragBy(page: Page, fraction: number): Promise<void>
{
    const handle = page.locator(".confirmdialog-slide-handle");
    const track = await page.locator(".confirmdialog-slide").boundingBox();
    const box = await handle.boundingBox();

    if (!track || !box) { throw new Error("The slide is not laid out."); }

    const startX = box.x + box.width / 2;
    const y = box.y + box.height / 2;
    const travel = track.width - box.width - 8;

    await page.mouse.move(startX, y);
    await page.mouse.down();
    await page.mouse.move(startX + travel * fraction, y, { steps: 10 });
    await page.mouse.up();
}

test.describe("ConfirmDialog slide to confirm", () =>
{
    test.beforeEach(async ({ page }) =>
    {
        await page.clock.install();
        await page.goto("/demo/components/confirmdialog.html");
    });

    test("a drag to the end confirms", async ({ page }) =>
    {
        await open(page);
        await dragBy(page, 1);

        await expect(page.locator("#cd-demo-output")).toHaveText("Slide dialog result: Purged");
    });

    test("a short drag springs back and confirms nothing", async ({ page }) =>
    {
        const handle = await open(page);
        await dragBy(page, 0.5);

        await expect(handle).toBeVisible();
        await expect(handle).not.toHaveAttribute("style", /translateX/);
        await expect(page.locator(".confirmdialog-slide-live")).toHaveText("");
    });

    test("the handle has the focus, and two Enter presses confirm", async ({ page }) =>
    {
        const handle = await open(page);

        await expect(handle).toBeFocused();
        await page.keyboard.press("Enter");
        await expect(page.locator(".confirmdialog-slide-live")).toHaveText("Press again to purge");
        await expect(handle).toBeVisible();

        await page.keyboard.press("Enter");
        await expect(page.locator("#cd-demo-output")).toHaveText("Slide dialog result: Purged");
    });

    test("a single press runs out after 3 seconds", async ({ page }) =>
    {
        const handle = await open(page);

        await page.keyboard.press("Space");
        await expect(page.locator(".confirmdialog-slide-label")).toHaveText("Press again to purge");

        await page.clock.fastForward(3000);
        await expect(page.locator(".confirmdialog-slide-label")).toHaveText("Slide to purge 12 records");

        await page.keyboard.press("Space");
        await expect(handle).toBeVisible();
        await expect(page.locator(".confirmdialog-slide-live")).toHaveText("Press again to purge");
    });
});
