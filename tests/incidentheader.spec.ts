/**
 * SPDX-FileCopyrightText: 2026 Priya Vijai Kalyan <priyavijai.kalyan2007@proton.me>
 * SPDX-FileCopyrightText: 2026 Outcrop Inc
 * SPDX-License-Identifier: MIT
 */
/**
 * ⚓ TESTS: IncidentHeader and ResponderRoster in a real browser, on their
 *    demo page (specs/incidentheader.prd.md section 7): a state change through
 *    the menu and the host, the menu by keyboard, the update clock, the sticky
 *    shrink on scroll, a role taken, and a responder asked again.
 */

import { test, expect } from "@playwright/test";

test.describe("IncidentHeader and ResponderRoster", () =>
{
    test("a state chosen from the menu goes through the host and is announced", async ({ page }) =>
    {
        await page.goto("/demo/components/incidentheader.html");
        const header = page.locator("#incidentheader-demo-header .incidentheader");
        const state = header.getByRole("button", { name: "State: Triggered" });

        await state.click();
        await expect(state).toHaveAttribute("aria-expanded", "true");
        await page.getByRole("menuitem", { name: "Identified" }).click();

        await expect(header.getByRole("button", { name: "State: Identified" })).toBeVisible();
        await expect(header.locator(":scope > [aria-live=\"polite\"]")).toHaveText("State: Identified");
        await expect(page.locator("#incidentheader-log")).toHaveText("change state to identified");
    });

    test("a field menu opens with Enter and closes with Escape, back to the field", async ({ page }) =>
    {
        await page.goto("/demo/components/incidentheader.html");
        const severity = page.locator("#incidentheader-demo-header").getByRole("button", { name: "Severity: SEV1" });

        await severity.focus();
        await page.keyboard.press("Enter");
        await expect(page.getByRole("menuitem", { name: "SEV1" })).toBeVisible();
        await expect(page.getByRole("menuitem", { name: "SEV1" })).toHaveAttribute("aria-checked", "true");

        await page.keyboard.press("Escape");

        await expect(page.getByRole("menuitem", { name: "SEV1" })).toHaveCount(0);
        await expect(severity).toBeFocused();
        await expect(severity).toHaveAttribute("aria-expanded", "false");
    });

    test("the update clock says when an update is due", async ({ page }) =>
    {
        await page.clock.install({ time: new Date("2026-03-10T14:00:00Z") });
        await page.goto("/demo/components/incidentheader.html");
        const update = page.locator("#incidentheader-demo-header .slatimer-item[data-id=\"update\"]");

        await expect(update).toHaveAttribute("data-state", "within");
        await page.clock.runFor(21_000);

        await expect(update).toHaveAttribute("data-state", "warning");
        await expect(update.locator(".slatimer-state")).toHaveText("Update due");
    });

    test("the sticky header stops under the page bar and shrinks to one line on scroll", async ({ page }) =>
    {
        await page.goto("/demo/components/incidentheader.html");
        const header = page.locator("#incidentheader-demo-header .incidentheader");
        const host = page.locator("#incidentheader-demo-header");
        const barHeight = await page.locator(".demo-header").evaluate((el) => (el as HTMLElement).offsetHeight);

        await expect(header).not.toHaveClass(/incidentheader-compact/);
        await page.locator("#incidentheader-demo-log li").nth(30).scrollIntoViewIfNeeded();

        await expect(header).toHaveClass(/incidentheader-compact/);
        await expect(header.locator(".incidentheader-actions")).toBeHidden();
        const box = await host.boundingBox();
        expect(Math.round(box?.y ?? -1)).toBe(barHeight);

        await page.evaluate(() => window.scrollTo(0, 0));
        await expect(header).not.toHaveClass(/incidentheader-compact/);
    });

    test("a role is taken through the host", async ({ page }) =>
    {
        await page.goto("/demo/components/incidentheader.html");
        const comms = page.getByRole("group", { name: "Communications lead" });

        await comms.getByRole("button", { name: "Take" }).click();

        await expect(comms).toHaveAttribute("data-status", "mine");
        await expect(page.locator("#incidentheader-log")).toHaveText("role comms take");
    });

    test("a responder with no answer is asked again, and the new answer is announced", async ({ page }) =>
    {
        await page.goto("/demo/components/incidentheader.html");
        const roster = page.locator("#incidentheader-demo-roster .responderroster");
        const row = roster.locator("[data-responder=\"r2\"]");

        await roster.getByRole("button", { name: "Request again: Lee Wong" }).click();

        await expect(row).toHaveAttribute("data-status", "requested");
        await expect(row).toBeFocused();
        await expect(row).toHaveAttribute("data-status", "accepted");
        await expect(roster.locator(":scope > [aria-live=\"polite\"]")).toHaveText("Lee Wong: Accepted");
    });
});
