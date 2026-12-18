/**
 * SPDX-FileCopyrightText: 2026 Priya Vijai Kalyan <priyavijai.kalyan2007@proton.me>
 * SPDX-FileCopyrightText: 2026 Outcrop Inc
 * SPDX-License-Identifier: MIT
 */
/**
 * ⚓ TESTS: Heatmap under @a2ui/lit (specs/heatmap.prd.md M12). The adapter
 *    loads Chart.js and then the matrix plugin from /lib/, a calendar's dates
 *    arrive as date-time strings, Enter sends onSelect with the cell, and a
 *    band of the legend sends onFilter.
 */

import { expect, test, type Page } from "@playwright/test";

import { actions, errors, open, send, surface, useHarness } from "../a2ui/adapter-page";

useHarness();

/** Mounts Heatmap with `props`, and waits for its handle. */
async function mount(page: Page, props: Record<string, unknown>): Promise<void>
{
    await open(page, "lit");
    await send(page, surface("s", { id: "root", component: "Heatmap", label: "Deploys", ...props }, {}));
    await page.waitForFunction(() =>
        (window as unknown as { handleOf(x: string): unknown }).handleOf("outcrop-heatmap") !== undefined);
}

const EV = { eventData: { path: "/ev" } };

test.describe("Heatmap under @a2ui/lit", () =>
{
    test("Heatmap: Enter on a calendar sends onSelect with the day", async ({ page }) =>
    {
        await mount(page, { ...EV, form: "calendar", timezone: "UTC", start: "2026-03-02T00:00:00.000Z",
            end: "2026-03-08T00:00:00.000Z", cells: [{ date: "2026-03-02T12:00:00.000Z", value: 4 }],
            onSelect: { event: { name: "sel", context: { c: { path: "/ev/select" } } } } });

        await page.locator(".heatmap-area").press("Enter");

        await expect.poll(() => actions(page)).toEqual([
            expect.objectContaining({ name: "sel", context: { c: { date: "2026-03-02T12:00:00.000Z", value: 4 } } }),
        ]);
        expect(await errors(page)).toEqual([]);
    });

    test("Heatmap: a band of the legend sends onFilter with its range", async ({ page }) =>
    {
        await mount(page, { ...EV, form: "matrix", rows: [{ id: "mon", label: "Mon" }],
            columns: [{ id: "h0", label: "00:00" }, { id: "h1", label: "01:00" }],
            cells: [{ row: "mon", column: "h0", value: 1 }, { row: "mon", column: "h1", value: 8 }],
            scale: "stepped", steps: [5],
            onFilter: { event: { name: "fil", context: { c: { path: "/ev/filter" } } } } });

        await page.getByRole("button", { name: "5 and over" }).click();

        await expect.poll(() => actions(page)).toEqual([
            expect.objectContaining({ name: "fil", context: { c: { min: 5 } } }),
        ]);
        expect(await errors(page)).toEqual([]);
    });
});
