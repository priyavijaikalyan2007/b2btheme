/**
 * SPDX-FileCopyrightText: 2026 Priya Vijai Kalyan <priyavijai.kalyan2007@proton.me>
 * SPDX-FileCopyrightText: 2026 Outcrop Inc
 * SPDX-License-Identifier: MIT
 */
/**
 * ⚓ TESTS: RichButton under @a2ui/lit, driven like a user (specs/richbutton.prd.md R10).
 *    A press sends onPress; a disabled button with a reason sends nothing,
 *    and its reason comes through HelpTooltip, which the adapter loads.
 */

import { expect, test, type Page } from "@playwright/test";

import { actions, errors, open, send, surface, useHarness } from "../a2ui/adapter-page";

useHarness();

/** Mounts RichButton with `props`, and waits for its handle. */
async function mount(page: Page, props: Record<string, unknown>): Promise<void>
{
    await open(page, "lit");
    await send(page, surface("s", { id: "root", component: "RichButton", ...props }, {}));
    await page.waitForFunction(() =>
        (window as unknown as { handleOf(x: string): unknown }).handleOf("outcrop-rich-button") !== undefined);
}

const EV = { eventData: { path: "/ev" } };
const ON_PRESS = { onPress: { event: { name: "import", context: { p: { path: "/ev/press" } } } } };

test.describe("RichButton under @a2ui/lit", () =>
{
    test("RichButton: a press sends onPress", async ({ page }) =>
    {
        await mount(page, { ...EV, ...ON_PRESS, label: "Import from CSV", description: "Columns are matched by name." });

        await page.getByRole("button", { name: "Import from CSV" }).click();

        await expect.poll(() => actions(page)).toEqual([
            expect.objectContaining({ name: "import", context: { p: {} } }),
        ]);
        expect(await errors(page)).toEqual([]);
    });

    test("RichButton: a disabled button sends nothing, and shows its reason", async ({ page }) =>
    {
        await mount(page, { ...EV, ...ON_PRESS, label: "Sync", disabled: true, disabledReason: "Not connected." });

        const sync = page.getByRole("button", { name: "Sync" });
        await sync.click({ force: true });

        await expect(sync).toHaveAccessibleDescription("Not connected.");
        await expect(page.locator(".helptooltip-icon")).toBeVisible();
        expect(await actions(page)).toEqual([]);
        expect(await errors(page)).toEqual([]);
    });
});
