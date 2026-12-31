/**
 * SPDX-FileCopyrightText: 2026 Priya Vijai Kalyan <priyavijai.kalyan2007@proton.me>
 * SPDX-FileCopyrightText: 2026 Outcrop Inc
 * SPDX-License-Identifier: MIT
 */
/**
 * ⚓ TESTS: BusySpinner under @a2ui/lit, driven like a user (specs/busyspinner.prd.md section 6).
 *    The agent shows a region spinner through busy, a press on Cancel sends
 *    onCancel, and the agent hides the spinner by writing busy false.
 */

import { expect, test, type Page } from "@playwright/test";

import { actions, errors, open, send, surface, useHarness, V } from "../a2ui/adapter-page";

useHarness();

/** Mounts BusySpinner with `props` and `data`. */
async function mount(page: Page, props: Record<string, unknown>, data: Record<string, unknown>): Promise<void>
{
    await open(page, "lit");
    await send(page, surface("s", { id: "root", component: "BusySpinner", ...props }, data));
}

/** The agent writes one value into the surface's data model. */
function write(page: Page, path: string, value: unknown): Promise<void>
{
    return send(page, [{ version: V, updateDataModel: { surfaceId: "s", path, value } }]);
}

test.describe("BusySpinner under @a2ui/lit", () =>
{
    test("BusySpinner: Cancel sends onCancel, and busy false from the agent hides the spinner", async ({ page }) =>
    {
        await mount(page, { mode: "region", label: "Loading orders", cancelLabel: "Cancel", minDuration: 0,
            busy: { path: "/busy" }, onCancel: { event: { name: "stop" } } }, { busy: true });

        await page.getByRole("button", { name: "Cancel" }).click();
        await expect.poll(() => actions(page)).toEqual([expect.objectContaining({ name: "stop" })]);

        await write(page, "/busy", false);
        await expect(page.getByRole("button", { name: "Cancel" })).toBeHidden();
        expect(await errors(page)).toEqual([]);
    });
});
