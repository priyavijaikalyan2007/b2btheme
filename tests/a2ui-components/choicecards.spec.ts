/**
 * SPDX-FileCopyrightText: 2026 Priya Vijai Kalyan <priyavijai.kalyan2007@proton.me>
 * SPDX-FileCopyrightText: 2026 Outcrop Inc
 * SPDX-License-Identifier: MIT
 */
/**
 * ⚓ TESTS: ChoiceCards under @a2ui/lit, driven like a user (specs/choicecards.prd.md C11).
 *    A click on a card writes the chosen ids to the bound value.
 */

import { expect, test, type Page } from "@playwright/test";

import { dm, errors, open, send, surface, useHarness } from "../a2ui/adapter-page";

useHarness();

/** Mounts ChoiceCards with `props` and `data`, and waits for its handle. */
async function mount(page: Page, props: Record<string, unknown>, data: Record<string, unknown>): Promise<void>
{
    await open(page, "lit");
    await send(page, surface("s", { id: "root", component: "ChoiceCards", ...props }, data));
    await page.waitForFunction(() =>
        (window as unknown as { handleOf(x: string): unknown }).handleOf("outcrop-choice-cards") !== undefined);
}

const CHOICES = [
    { id: "free", title: "Free", description: "For one person." },
    { id: "team", title: "Team", description: "For a team of up to 20." },
];

test.describe("ChoiceCards under @a2ui/lit", () =>
{
    test("ChoiceCards: a click on a card writes the chosen ids to the bound value", async ({ page }) =>
    {
        await mount(page, { label: "Plan", choices: CHOICES, value: { path: "/plan" } }, { plan: ["free"] });

        await expect(page.getByRole("radio", { name: "Free" })).toBeChecked();
        await page.getByText("Team", { exact: true }).click();

        await expect.poll(() => dm(page, "s", "/plan")).toEqual(["team"]);
        expect(await errors(page)).toEqual([]);
    });
});
