/**
 * SPDX-FileCopyrightText: 2026 Priya Vijai Kalyan <priyavijai.kalyan2007@proton.me>
 * SPDX-FileCopyrightText: 2026 Outcrop Inc
 * SPDX-License-Identifier: MIT
 */
/**
 * ⚓ TESTS: ChoiceCards in a real browser, on its demo page
 *    (specs/choicecards.prd.md section 6): the arrow keys among radios,
 *    skipping a disabled card; Space on a checkbox; a form submission and
 *    the required check; and grid rows of even heights.
 */

import { test, expect } from "@playwright/test";

test.describe("ChoiceCards", () =>
{
    test.beforeEach(async ({ page }) =>
    {
        await page.goto("/demo/components/choicecards.html");
    });

    test("the arrow keys choose the next card, skipping a disabled one", async ({ page }) =>
    {
        const plan = page.getByRole("radiogroup", { name: "Plan" });

        await plan.getByRole("radio", { name: "Team" }).focus();
        await page.keyboard.press("ArrowRight");
        await expect(plan.getByRole("radio", { name: "Business" })).toBeChecked();
        await expect(page.locator("#choicecards-log")).toHaveText('plan ["business"]');

        await page.keyboard.press("ArrowRight");
        await expect(plan.getByRole("radio", { name: "Free" })).toBeChecked();
        await expect(plan.getByRole("radio", { name: "Enterprise" })).toBeDisabled();
    });

    test("a disabled card gives its reason", async ({ page }) =>
    {
        await expect(page.getByRole("radio", { name: "Enterprise" })).toHaveAccessibleDescription(
            "For a whole company, with a contract and a support plan. Talk to us "
            + "Enterprise plans are set up by the sales team.");
        await expect(page.locator("#choicecards-demo-plan .helptooltip-icon")).toBeVisible();
    });

    test("Space checks and unchecks a card of several", async ({ page }) =>
    {
        const replies = page.getByRole("checkbox", { name: "Replies" });

        await replies.focus();
        await page.keyboard.press("Space");
        await expect(replies).toBeChecked();
        await expect(page.locator("#choicecards-log")).toHaveText('notify ["mentions","replies"]');

        await page.keyboard.press("Space");
        await expect(page.locator("#choicecards-log")).toHaveText('notify ["mentions"]');
    });

    test("a required form waits for a choice, then submits it", async ({ page }) =>
    {
        const submit = page.getByRole("button", { name: "Share" });

        await submit.click();
        await expect(page.locator("#choicecards-demo-share .choicecards-error")).toHaveText("Choose who can open it.");
        await expect(page.getByRole("radio", { name: "Only me" })).toHaveAttribute("aria-invalid", "true");

        await page.getByText("My team", { exact: true }).click();
        await expect(page.locator("#choicecards-demo-share .choicecards-error")).toBeHidden();

        await submit.click();
        await expect(page.locator("#choicecards-log")).toHaveText('submitted ["team"]');
    });

    test("the cards in a grid row have even heights", async ({ page }) =>
    {
        const boxes = await page.locator("#choicecards-demo-plan .choicecards-card").evaluateAll((els) =>
            els.map((el) => { const r = el.getBoundingClientRect(); return { top: Math.round(r.top),
                height: Math.round(r.height) }; }));
        const firstRow = boxes.filter((b) => b.top === boxes[0].top);

        expect(firstRow.length).toBeGreaterThan(1);
        expect(new Set(firstRow.map((b) => b.height)).size).toBe(1);
    });
});
