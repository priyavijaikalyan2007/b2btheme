/**
 * SPDX-FileCopyrightText: 2026 Priya Vijai Kalyan <priyavijai.kalyan2007@proton.me>
 * SPDX-FileCopyrightText: 2026 Outcrop Inc
 * SPDX-License-Identifier: MIT
 */
/**
 * ⚓ TESTS: OnCallSchedule and OnCallNow under @a2ui/lit
 *    (specs/oncallschedule.prd.md C14). The dates arrive as date-time
 *    strings, Enter on a bar sends onOpen with its item, Next sends
 *    onRangeChange, and OnCallNow shows who is on call now.
 */

import { expect, test, type Page } from "@playwright/test";

import { actions, errors, open, send, surface, useHarness } from "../a2ui/adapter-page";

useHarness();

const ANA = { id: "u1", name: "Ana Diaz" };
const LAYERS = [{ id: "primary", label: "Primary", shifts: [
    { id: "p1", person: ANA, start: "2026-03-09T00:00:00.000Z", end: "2026-03-12T00:00:00.000Z" },
] }];

/** Mounts OnCallSchedule with `props`, and waits for its handle. */
async function mount(page: Page, props: Record<string, unknown>): Promise<void>
{
    await open(page, "lit");
    await send(page, surface("s", { id: "root", component: "OnCallSchedule", layers: LAYERS, overrides: [],
        date: "2026-03-11T12:00:00.000Z", timezone: "UTC", ...props }, {}));
    await page.waitForFunction(() =>
        (window as unknown as { handleOf(x: string): unknown }).handleOf("outcrop-on-call-schedule") !== undefined);
}

const EV = { eventData: { path: "/ev" } };

test.describe("OnCallSchedule under @a2ui/lit", () =>
{
    test("OnCallSchedule: Enter on a shift sends onOpen with the shift", async ({ page }) =>
    {
        await mount(page, { ...EV, onOpen: { event: { name: "open", context: { c: { path: "/ev/open" } } } } });

        await page.locator("[data-bar=\"layer:p1\"]").press("Enter");

        await expect.poll(() => actions(page)).toEqual([
            expect.objectContaining({ name: "open", context: { c: { kind: "layer", id: "p1", layer: "primary",
                person: ANA, start: "2026-03-09T00:00:00.000Z", end: "2026-03-12T00:00:00.000Z" } } }),
        ]);
        expect(await errors(page)).toEqual([]);
    });

    test("OnCallSchedule: Next sends onRangeChange with the next week", async ({ page }) =>
    {
        await mount(page, { ...EV,
            onRangeChange: { event: { name: "range", context: { c: { path: "/ev/rangeChange" } } } } });

        await page.getByRole("button", { name: "Next" }).click();

        await expect.poll(() => actions(page)).toEqual([
            expect.objectContaining({ name: "range", context: { c: { view: "week",
                start: "2026-03-16T00:00:00.000Z", end: "2026-03-23T00:00:00.000Z" } } }),
        ]);
        expect(await errors(page)).toEqual([]);
    });

    test("OnCallNow: the shifts arrive as date-time strings and show who is on call now", async ({ page }) =>
    {
        const hour = 3_600_000;

        await open(page, "lit");
        await send(page, surface("s", { id: "root", component: "OnCallNow", shifts: [
            { person: ANA, start: new Date(Date.now() - hour).toISOString(),
                end: new Date(Date.now() + hour).toISOString() },
        ] }, {}));

        await expect(page.locator("[data-slot=\"now\"]")).toContainText("Ana Diaz");
        expect(await errors(page)).toEqual([]);
    });
});
