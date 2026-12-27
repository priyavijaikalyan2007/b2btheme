/**
 * SPDX-FileCopyrightText: 2026 Priya Vijai Kalyan <priyavijai.kalyan2007@proton.me>
 * SPDX-FileCopyrightText: 2026 Outcrop Inc
 * SPDX-License-Identifier: MIT
 */
/**
 * ⚓ TESTS: Gantt under @a2ui/lit (specs/gantt.prd.md G23). The dates arrive
 *    as date-time strings, a click on a bar sends onSelect, and in edit mode
 *    Alt + Right asks for a move with onChange, which leaves the bar until
 *    the agent rewrites the bars.
 */

import { expect, test, type Page } from "@playwright/test";

import { actions, errors, open, send, surface, useHarness } from "../a2ui/adapter-page";

useHarness();

const ROWS = [{ id: "work", label: "Work" }, { id: "design", label: "Design", parentId: "work" }];
const BARS = [{ id: "d1", row: "design", start: "2026-03-02T00:00:00.000Z", end: "2026-03-04T00:00:00.000Z" }];

/** Mounts Gantt with `props`, and waits for its handle. */
async function mount(page: Page, props: Record<string, unknown>): Promise<void>
{
    await open(page, "lit");
    await send(page, surface("s", { id: "root", component: "Gantt", rows: ROWS, bars: BARS, timezone: "UTC",
        start: "2026-03-01T00:00:00.000Z", end: "2026-03-08T00:00:00.000Z", ...props }, {}));
    await page.waitForFunction(() =>
        (window as unknown as { handleOf(x: string): unknown }).handleOf("outcrop-gantt") !== undefined);
}

const EV = { eventData: { path: "/ev" } };

test.describe("Gantt under @a2ui/lit", () =>
{
    test("Gantt: a click on a bar sends onSelect with the bar", async ({ page }) =>
    {
        await mount(page, { ...EV, onSelect: { event: { name: "sel", context: { c: { path: "/ev/select" } } } } });

        await page.getByRole("button", { name: /^Design, / }).click();

        await expect.poll(() => actions(page)).toEqual([
            expect.objectContaining({ name: "sel",
                context: { c: expect.objectContaining({ id: "d1", row: "design" }) } }),
        ]);
        expect(await errors(page)).toEqual([]);
    });

    test("Gantt: in edit mode Alt and Right ask for a move a day later", async ({ page }) =>
    {
        await mount(page, { ...EV, interactionMode: "edit",
            onChange: { event: { name: "move", context: { c: { path: "/ev/change" } } } } });

        await page.getByRole("button", { name: /^Design, / }).press("Alt+ArrowRight");

        await expect.poll(() => actions(page)).toEqual([
            expect.objectContaining({ name: "move", context: { c: { bar: "d1", start: "2026-03-03T00:00:00.000Z",
                end: "2026-03-05T00:00:00.000Z" } } }),
        ]);
        expect(await errors(page)).toEqual([]);
    });
});
