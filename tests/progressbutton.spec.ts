/**
 * SPDX-FileCopyrightText: 2026 Priya Vijai Kalyan <priyavijai.kalyan2007@proton.me>
 * SPDX-FileCopyrightText: 2026 Outcrop Inc
 * SPDX-License-Identifier: MIT
 */
/**
 * ⚓ TESTS: ProgressButton in a real browser, on its demo page
 *    (specs/progressbutton.prd.md section 6): a run to done, a failure and a
 *    retry, Cancel, the focus staying on the button, and reduced motion.
 */

import { test, expect, type Page } from "@playwright/test";

function button(page: Page, id: string)
{
    return page.locator(`#${id} .progressbutton-btn`);
}

test.describe("ProgressButton", () =>
{
    test.beforeEach(async ({ page }) =>
    {
        await page.goto("/demo/components/progressbutton.html");
    });

    test("a press runs with a filling progressbar, keeps the focus, and ends as done", async ({ page }) =>
    {
        const export_ = button(page, "progressbutton-demo-export");

        await export_.click();

        await expect(export_).toHaveText("Exporting");
        await expect(export_).toHaveAttribute("aria-disabled", "true");
        await expect(export_).toBeFocused();
        await expect(page.getByRole("progressbar", { name: "Exporting" })).toHaveAttribute("aria-valuenow", /^[1-9]/);

        await expect(export_).toHaveText("Exported", { timeout: 5000 });
        await expect(page.getByRole("progressbar")).toHaveCount(0);
        await expect(page.locator("#progressbutton-demo-export [role=status]")).toHaveText("Exported");
        await expect(export_).toHaveText("Export", { timeout: 5000 });
    });

    test("a failure shows its reason until a press tries again", async ({ page }) =>
    {
        const sync = button(page, "progressbutton-demo-sync");
        const reason = page.locator("#progressbutton-demo-sync .progressbutton-message");

        await sync.click();
        await expect(sync).toHaveText("Sync failed");
        await expect(reason).toHaveText("The server did not answer.");

        await sync.click();
        await expect(reason).toBeHidden();
        await expect(sync).toHaveText("Synced");
    });

    test("Cancel stops the run, returns the focus to the button, and is not a failure", async ({ page }) =>
    {
        const report = button(page, "progressbutton-demo-report");

        await report.click();
        await expect(report).toHaveText("Generating");
        await page.locator("#progressbutton-demo-report").getByRole("button", { name: "Cancel" }).click();

        await expect(report).toHaveText("Generate report");
        await expect(report).toBeFocused();
        await expect(page.locator("#progressbutton-log")).toHaveText("report cancelled");
        await expect(page.locator("#progressbutton-demo-report .progressbutton-message")).toBeHidden();
    });

    test("the open-ended state moves, and stands still under reduced motion", async ({ page }) =>
    {
        const fill = page.locator("#progressbutton-demo-report .progressbutton-bar-fill");
        const animation = () => fill.evaluate((el) => getComputedStyle(el).animationName);

        await button(page, "progressbutton-demo-report").click();
        await expect(fill).toBeVisible();
        expect(await animation()).toBe("progressbutton-slide");

        await page.emulateMedia({ reducedMotion: "reduce" });
        expect(await animation()).toBe("none");
    });

    test("a circular button names itself by its state and shows a ring", async ({ page }) =>
    {
        const ring = page.locator("#progressbutton-demo-ring");

        await ring.getByRole("button", { name: "Upload" }).click();

        await expect(ring.getByRole("button", { name: "Uploading" })).toBeVisible();
        await expect(ring.getByRole("progressbar", { name: "Uploading" })).toBeVisible();
        await expect(ring.getByRole("button", { name: "Uploaded" })).toBeVisible({ timeout: 5000 });
    });
});
