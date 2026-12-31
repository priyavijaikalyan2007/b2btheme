/**
 * SPDX-FileCopyrightText: 2026 Priya Vijai Kalyan <priyavijai.kalyan2007@proton.me>
 * SPDX-FileCopyrightText: 2026 Outcrop Inc
 * SPDX-License-Identifier: MIT
 */
/**
 * ⚓ TESTS: BusySpinner (end to end)
 *
 * What jsdom cannot see: the native modal dialog blocking the page and
 * trapping focus, Escape on it, inert content in a region, the overlay
 * covering the region, and the pulse under reduced motion.
 * specs/busyspinner.prd.md sections 2 and 5.
 */

import { test, expect } from "@playwright/test";

const DEMO = "/demo/components/busyspinner.html";

test.describe("BusySpinner modal", () =>
{
    test("the modal blocks a click on the page behind it", async ({ page }) =>
    {
        await page.goto(DEMO);
        await page.locator("#bs-import").click();
        const dialog = page.locator("#bs-modal dialog");
        await expect(dialog).toBeVisible();
        // A forced click lands where Save is drawn, which is the dialog's backdrop. If it reached Save, the inline
        // spinner would show after its 150 ms delay.
        await page.locator("#bs-save").click({ force: true });
        await page.waitForTimeout(400);

        await expect(page.locator("#bs-inline .busyspinner-inline")).toBeHidden();
    });

    test("focus starts on Cancel and Tab never reaches the page behind", async ({ page }) =>
    {
        await page.goto(DEMO);
        await page.locator("#bs-import").click();
        await expect(page.locator("#bs-modal .busyspinner-cancel")).toBeFocused();
        const landed: string[] = [];
        for (let i = 0; i < 3; i++)
        {
            await page.keyboard.press("Tab");
            landed.push(await page.evaluate(() => (document.querySelector("main")?.contains(document.activeElement)
                && !document.querySelector("#bs-modal")?.contains(document.activeElement)) ? "page" : "not page"));
        }

        // The rest of the page is inert. Tab can leave for the browser's own controls, but never reach the page.
        expect(landed).toEqual(["not page", "not page", "not page"]);
    });

    test("Escape on a modal with Cancel sends cancel and the page hides it", async ({ page }) =>
    {
        await page.goto(DEMO);
        await page.locator("#bs-import").click();
        await expect(page.locator("#bs-modal dialog")).toBeVisible();
        await page.keyboard.press("Escape");

        await expect(page.locator("#bs-modal-out")).toHaveText("Cancelled: the import.");
        await expect(page.locator("#bs-modal dialog")).toBeHidden();
    });

    test("Escape on a modal without Cancel leaves it open", async ({ page }) =>
    {
        await page.goto(DEMO);
        await page.locator("#bs-wait").click();
        const dialog = page.locator("#bs-modal-plain dialog");
        await expect(dialog).toBeVisible();
        await page.keyboard.press("Escape");

        await expect(dialog).toBeVisible();
        await expect(page.locator("#bs-modal-out")).toHaveText("Cancelled: never.");
    });
});

test.describe("BusySpinner region", () =>
{
    test("the overlay covers the region and its link cannot take focus", async ({ page }) =>
    {
        await page.goto(DEMO);
        await page.locator("#bs-reload").click();
        const overlay = page.locator("#bs-region .busyspinner-overlay");
        await expect(overlay).toBeVisible();
        // The overlay covers the region inside its border.
        const inner = await page.locator("#bs-region").evaluate((el) => [el.clientWidth, el.clientHeight]);
        const cover = await overlay.evaluate((el) => [el.offsetWidth, el.offsetHeight]);
        await page.locator("#bs-region-link").focus();

        expect(cover).toEqual(inner);
        await expect(page.locator("#bs-region-link")).not.toBeFocused();
        await expect(page.locator("#bs-region")).toHaveAttribute("aria-busy", "true");
    });

    test("Cancel on a region sends cancel", async ({ page }) =>
    {
        await page.goto(DEMO);
        await page.locator("#bs-reload-cancel").click();
        await page.locator("#bs-region-c .busyspinner-cancel").click();

        await expect(page.locator("#bs-region-out")).toHaveText("Cancelled: the invoices.");
        await expect(page.locator("#bs-region-c .busyspinner-overlay")).toBeHidden();
    });
});

test.describe("BusySpinner motion", () =>
{
    test("the ring spins normally and pulses under reduced motion", async ({ page }) =>
    {
        await page.goto(DEMO);
        const ring = page.locator("#bs-inline-sm .busyspinner-ring");
        const normal = await ring.evaluate((el) => getComputedStyle(el).animationName);
        await page.emulateMedia({ reducedMotion: "reduce" });
        const reduced = await ring.evaluate((el) => getComputedStyle(el).animationName);

        expect([normal, reduced]).toEqual(["busyspinner-spin", "busyspinner-pulse"]);
    });
});
