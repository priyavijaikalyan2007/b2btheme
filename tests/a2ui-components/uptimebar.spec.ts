/**
 * SPDX-FileCopyrightText: 2026 Priya Vijai Kalyan <priyavijai.kalyan2007@proton.me>
 * SPDX-FileCopyrightText: 2026 Outcrop Inc
 * SPDX-License-Identifier: MIT
 */
/**
 * ⚓ TESTS: UptimeBar under @a2ui/lit, driven like a user (specs/uptimebar.prd.md U11).
 *    The segments' dates arrive as date-time strings, and a click sends
 *    onSelect with the segment under eventData.
 */

import { expect, test, type Page } from "@playwright/test";

import { actions, errors, open, send, surface, useHarness } from "../a2ui/adapter-page";

useHarness();

/** Mounts UptimeBar with `props`, and waits for its handle. */
async function mount(page: Page, props: Record<string, unknown>): Promise<void>
{
    await open(page, "lit");
    await send(page, surface("s", { id: "root", component: "UptimeBar", ...props }, {}));
    await page.waitForFunction(() =>
        (window as unknown as { handleOf(x: string): unknown }).handleOf("outcrop-uptime-bar") !== undefined);
}

const EV = { eventData: { path: "/ev" } };
const ON_SELECT = { onSelect: { event: { name: "day", context: { p: { path: "/ev/select" } } } } };

test.describe("UptimeBar under @a2ui/lit", () =>
{
    test("UptimeBar: a click on a segment sends onSelect with the segment", async ({ page }) =>
    {
        await mount(page, { ...EV, ...ON_SELECT, label: "API", segments: [
            { start: "2026-03-10T00:00:00.000Z", status: "operational", availability: 100 },
            { start: "2026-03-11T00:00:00.000Z", status: "down", availability: 96.4, incidents: ["Failover"] },
        ] });

        await expect(page.getByRole("group", { name: "API, 98.20% uptime" })).toBeVisible();
        await page.locator(".uptimebar-down").click();

        await expect.poll(() => actions(page)).toEqual([
            expect.objectContaining({ name: "day", context: { p: expect.objectContaining({ status: "down",
                availability: 96.4, incidents: ["Failover"] }) } }),
        ]);
        expect(await errors(page)).toEqual([]);
    });
});
