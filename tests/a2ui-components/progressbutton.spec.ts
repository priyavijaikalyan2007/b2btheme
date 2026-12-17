/**
 * SPDX-FileCopyrightText: 2026 Priya Vijai Kalyan <priyavijai.kalyan2007@proton.me>
 * SPDX-FileCopyrightText: 2026 Outcrop Inc
 * SPDX-License-Identifier: MIT
 */
/**
 * ⚓ TESTS: ProgressButton under @a2ui/lit, driven like a user (specs/progressbutton.prd.md P11).
 *    A press sends onRun and shows running; the agent then reports the
 *    progress and the end through the status and progress props.
 */

import { expect, test, type Page } from "@playwright/test";

import { actions, errors, open, send, surface, useHarness, V } from "../a2ui/adapter-page";

useHarness();

/** Mounts ProgressButton with `props` and `data`, and waits for its handle. */
async function mount(page: Page, props: Record<string, unknown>, data: Record<string, unknown>): Promise<void>
{
    await open(page, "lit");
    await send(page, surface("s", { id: "root", component: "ProgressButton", ...props }, data));
    await page.waitForFunction(() =>
        (window as unknown as { handleOf(x: string): unknown }).handleOf("outcrop-progress-button") !== undefined);
}

/** The agent writes one value into the surface's data model. */
function write(page: Page, path: string, value: unknown): Promise<void>
{
    return send(page, [{ version: V, updateDataModel: { surfaceId: "s", path, value } }]);
}

const EV = { eventData: { path: "/ev" } };
const ON_RUN = { onRun: { event: { name: "export", context: { p: { path: "/ev/run" } } } } };

test.describe("ProgressButton under @a2ui/lit", () =>
{
    test("ProgressButton: a press sends onRun, and the agent reports progress and done", async ({ page }) =>
    {
        await mount(page, { ...EV, ...ON_RUN, label: "Export", labels: { running: "Exporting", done: "Exported" },
            status: { path: "/status" }, progress: { path: "/progress" } }, { status: "idle", progress: null });

        await page.getByRole("button", { name: "Export" }).click();

        await expect.poll(() => actions(page)).toEqual([
            expect.objectContaining({ name: "export", context: { p: {} } }),
        ]);
        await expect(page.getByRole("button", { name: "Exporting" })).toHaveAttribute("aria-disabled", "true");

        await write(page, "/progress", 50);
        await expect(page.getByRole("progressbar", { name: "Exporting" })).toHaveAttribute("aria-valuenow", "50");

        await write(page, "/status", "done");
        await expect(page.getByRole("button", { name: "Exported" })).toBeVisible();
        expect(await errors(page)).toEqual([]);
    });
});
