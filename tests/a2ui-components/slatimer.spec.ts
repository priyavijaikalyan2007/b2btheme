/**
 * SPDX-FileCopyrightText: 2026 Priya Vijai Kalyan <priyavijai.kalyan2007@proton.me>
 * SPDX-FileCopyrightText: 2026 Outcrop Inc
 * SPDX-License-Identifier: MIT
 */
/**
 * ⚓ TESTS: SlaTimer under @a2ui/lit, driven by the clock (specs/slatimer.prd.md S13).
 *    The dates arrive as date-time strings, and a change into warning sends
 *    onStateChange with { id, state, previous } under eventData.
 */

import { expect, test, type Page } from "@playwright/test";

import { actions, errors, open, send, surface, useHarness } from "../a2ui/adapter-page";

useHarness();

const NOW = new Date("2026-03-10T10:00:00Z");

/** Mounts SlaTimer with `props`, and waits for its handle. */
async function mount(page: Page, props: Record<string, unknown>): Promise<void>
{
    await page.clock.install({ time: NOW });
    await open(page, "lit");
    await send(page, surface("s", { id: "root", component: "SlaTimer", ...props }, {}));
    await page.waitForFunction(() =>
        (window as unknown as { handleOf(x: string): unknown }).handleOf("outcrop-sla-timer") !== undefined);
}

const EV = { eventData: { path: "/ev" } };
const ON_CHANGE = { onStateChange: { event: { name: "sla", context: { c: { path: "/ev/stateChange" } } } } };

test.describe("SlaTimer under @a2ui/lit", () =>
{
    test("SlaTimer: a change into warning sends onStateChange", async ({ page }) =>
    {
        await mount(page, { ...EV, ...ON_CHANGE, label: "Targets", timers: [
            { id: "reply", label: "Reply", start: "2026-03-10T09:00:00.000Z", due: "2026-03-10T10:30:00.000Z",
                warnBefore: 29 },
        ] });

        const reply = page.getByRole("timer", { name: "Reply" });
        await expect(reply).toHaveAttribute("data-state", "within");
        await page.clock.runFor(61_000);

        await expect(reply).toHaveAttribute("data-state", "warning");
        await expect.poll(() => actions(page)).toEqual([
            expect.objectContaining({ name: "sla", context: { c: { id: "reply", state: "warning",
                previous: "within" } } }),
        ]);
        expect(await errors(page)).toEqual([]);
    });
});
