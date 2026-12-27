/**
 * SPDX-FileCopyrightText: 2026 Priya Vijai Kalyan <priyavijai.kalyan2007@proton.me>
 * SPDX-FileCopyrightText: 2026 Outcrop Inc
 * SPDX-License-Identifier: MIT
 */
/**
 * ⚓ TESTS: SplitButton under @a2ui/lit, driven like a user (specs/splitbutton.prd.md S10).
 *    The main part and a menu pick each send onAction with { id, options }
 *    under eventData. The adapter loads ContextMenu, the declared dependency.
 */

import { expect, test, type Page } from "@playwright/test";

import { actions, errors, open, send, surface, useHarness } from "../a2ui/adapter-page";

useHarness();

/** Mounts SplitButton with `props`, and waits for its handle. */
async function mount(page: Page, props: Record<string, unknown>): Promise<void>
{
    await open(page, "lit");
    await send(page, surface("s", { id: "root", component: "SplitButton", ...props }, {}));
    await page.waitForFunction(() =>
        (window as unknown as { handleOf(x: string): unknown }).handleOf("outcrop-split-button") !== undefined);
}

const EV = { eventData: { path: "/ev" } };
const ON_ACTION = { onAction: { event: { name: "run", context: { p: { path: "/ev/action" } } } } };
const ACTIONS = [{ id: "save", label: "Save" }, { id: "save-as", label: "Save as" }];

test.describe("SplitButton under @a2ui/lit", () =>
{
    test("SplitButton: the main part and a menu pick each send onAction with the id and options", async ({ page }) =>
    {
        await mount(page, { ...EV, ...ON_ACTION, actions: ACTIONS, rememberLast: true,
            options: [{ id: "comments", label: "With comments", checked: true }] });

        await page.getByRole("button", { name: "Save", exact: true }).click();
        await page.getByRole("button", { name: "More actions" }).click();
        await page.getByRole("menuitem", { name: "Save as" }).click();

        await expect.poll(() => actions(page)).toEqual([
            expect.objectContaining({ name: "run", context: { p: { id: "save", options: { comments: true } } } }),
            expect.objectContaining({ name: "run", context: { p: { id: "save-as", options: { comments: true } } } }),
        ]);
        await expect(page.getByRole("button", { name: "Save as", exact: true })).toBeVisible();
        expect(await errors(page)).toEqual([]);
    });
});
