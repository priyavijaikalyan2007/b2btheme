/**
 * SPDX-FileCopyrightText: 2026 Priya Vijai Kalyan <priyavijai.kalyan2007@proton.me>
 * SPDX-FileCopyrightText: 2026 Outcrop Inc
 * SPDX-License-Identifier: MIT
 */
/**
 * ⚓ TESTS: ControlLock under @a2ui/lit, driven like a user (specs/controllock.prd.md C10).
 *    The holder arrives as a person record, and a press sends onAction with
 *    { action } under eventData.
 */

import { expect, test, type Page } from "@playwright/test";

import { actions, errors, open, send, surface, useHarness } from "../a2ui/adapter-page";

useHarness();

/** Mounts ControlLock with `props`, and waits for its handle. */
async function mount(page: Page, props: Record<string, unknown>): Promise<void>
{
    await open(page, "lit");
    await send(page, surface("s", { id: "root", component: "ControlLock", ...props }, {}));
    await page.waitForFunction(() =>
        (window as unknown as { handleOf(x: string): unknown }).handleOf("outcrop-control-lock") !== undefined);
}

const EV = { eventData: { path: "/ev" } };
const ON_ACTION = { onAction: { event: { name: "lock", context: { a: { path: "/ev/action" } } } } };

test.describe("ControlLock under @a2ui/lit", () =>
{
    test("ControlLock: a press on Request sends onAction with the action", async ({ page }) =>
    {
        await mount(page, { ...EV, ...ON_ACTION, label: "Incident commander",
            me: { id: "u1", name: "Ana Diaz" }, holder: { id: "u2", name: "Sam Lee" } });

        await expect(page.getByRole("group", { name: "Incident commander" })).toBeVisible();
        await page.getByRole("button", { name: "Request" }).click();

        await expect.poll(() => actions(page)).toEqual([
            expect.objectContaining({ name: "lock", context: { a: { action: "request" } } }),
        ]);
        expect(await errors(page)).toEqual([]);
    });
});
