/**
 * SPDX-FileCopyrightText: 2026 Priya Vijai Kalyan <priyavijai.kalyan2007@proton.me>
 * SPDX-FileCopyrightText: 2026 Outcrop Inc
 * SPDX-License-Identifier: MIT
 */
/**
 * ⚓ TESTS: NumberInput in a real browser, on its demo page
 *    (specs/numberinput.prd.md section 6): typing and committing, the keys,
 *    holding a button, a German number, the native form and the host error.
 */

import { test, expect, type Page } from "@playwright/test";

function field(page: Page, id: string)
{
    return page.locator(`#${id}`).getByRole("spinbutton");
}

test.describe("NumberInput", () =>
{
    test.beforeEach(async ({ page }) =>
    {
        await page.goto("/demo/components/numberinput.html");
    });

    test("a typed number commits on Enter, moved into the limits", async ({ page }) =>
    {
        const timeout = field(page, "numberinput-demo-timeout");

        await timeout.fill("20000");
        await expect(page.locator("#numberinput-log")).toHaveText("none");

        await timeout.press("Enter");
        await expect(timeout).toHaveValue("10,000");
        await expect(page.locator("#numberinput-log")).toHaveText("timeout = 10000");
        await expect(timeout).toHaveAttribute("aria-valuetext", "10,000 milliseconds");
    });

    test("text that is not a number goes back on blur", async ({ page }) =>
    {
        const timeout = field(page, "numberinput-demo-timeout");

        await timeout.fill("soon");
        await timeout.blur();

        await expect(timeout).toHaveValue("250");
        await expect(page.locator("#numberinput-log")).toHaveText("none");
    });

    test("the keys step, page and go to the limits", async ({ page }) =>
    {
        const percent = field(page, "numberinput-demo-percent");

        await percent.press("ArrowUp");
        await expect(percent).toHaveValue("75.5");

        await percent.press("PageDown");
        await expect(percent).toHaveValue("70.5");

        await percent.press("End");
        await expect(percent).toHaveValue("100.0");

        await percent.press("Home");
        await expect(percent).toHaveValue("0.0");
    });

    test("holding a button repeats the step and keeps the focus in the field", async ({ page }) =>
    {
        const timeout = field(page, "numberinput-demo-timeout");
        const increase = page.locator("#numberinput-demo-timeout").getByRole("button", { name: "Increase" });

        await timeout.focus();
        await increase.hover();
        await page.mouse.down();
        await page.waitForTimeout(800);
        await page.mouse.up();

        const value = Number((await timeout.getAttribute("aria-valuenow")) ?? "0");
        expect(value).toBeGreaterThan(300);
        await expect(timeout).toBeFocused();
    });

    test("a German number reads with its own separators", async ({ page }) =>
    {
        const preis = field(page, "numberinput-demo-german");

        await expect(preis).toHaveValue("1.234,50");
        await preis.fill("2.000,75");
        await preis.press("Enter");

        await expect(page.locator("#numberinput-log")).toHaveText("preis = 2000.75");
    });

    test("the stepper only field takes no typing", async ({ page }) =>
    {
        const seats = field(page, "numberinput-demo-stepper");

        await seats.focus();
        await page.keyboard.type("9");
        await expect(seats).toHaveValue("4");

        await page.locator("#numberinput-demo-stepper").getByRole("button", { name: "Increase" }).click();
        await expect(seats).toHaveValue("5");
    });

    test("a native form submits the plain number", async ({ page }) =>
    {
        await page.locator("#numberinput-demo-form").getByRole("button", { name: "Submit" }).click();

        await expect(page.locator("#numberinput-submitted")).toHaveText("quota=1024");
    });

    test("a value outside the limits shows the range error, and a host error replaces it", async ({ page }) =>
    {
        const replicas = field(page, "numberinput-demo-error");
        const root = page.locator("#numberinput-demo-error");

        await expect(replicas).toHaveAttribute("aria-invalid", "true");
        await expect(root.getByRole("alert")).toHaveText("Enter a number from 0 to 100");

        await page.locator("#numberinput-set-error").click();
        await expect(root.getByRole("alert")).toHaveText("Your plan allows 100 replicas.");

        await replicas.press("ArrowDown");
        await page.locator("#numberinput-clear-error").click();
        await expect(root.getByRole("alert")).toBeHidden();
        await expect(replicas).toHaveValue("100");
    });
});
