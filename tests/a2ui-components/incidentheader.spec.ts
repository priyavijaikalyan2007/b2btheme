/**
 * SPDX-FileCopyrightText: 2026 Priya Vijai Kalyan <priyavijai.kalyan2007@proton.me>
 * SPDX-FileCopyrightText: 2026 Outcrop Inc
 * SPDX-License-Identifier: MIT
 */
/**
 * ⚓ TESTS: IncidentHeader and ResponderRoster under @a2ui/lit, driven like a
 *    user (specs/incidentheader.prd.md H12). The dates arrive as date-time
 *    strings, and each press sends its event under eventData.
 */

import { expect, test, type Page } from "@playwright/test";

import { actions, errors, open, send, surface, useHarness } from "../a2ui/adapter-page";

useHarness();

/** Mounts `component` with `props`, and waits for its handle. */
async function mount(page: Page, component: string, tag: string, props: Record<string, unknown>): Promise<void>
{
    await open(page, "lit");
    await send(page, surface("s", { id: "root", component, ...props }, {}));
    await page.waitForFunction((t) =>
        (window as unknown as { handleOf(x: string): unknown }).handleOf(t) !== undefined, tag);
}

const EV = { eventData: { path: "/ev" } };

test.describe("IncidentHeader and ResponderRoster under @a2ui/lit", () =>
{
    test("IncidentHeader: a press on Post update sends onAction", async ({ page }) =>
    {
        await mount(page, "IncidentHeader", "outcrop-incident-header", { ...EV,
            onAction: { event: { name: "act", context: { a: { path: "/ev/action" } } } },
            title: "Checkout errors", state: "investigating", startedAt: "2026-03-10T12:00:00.000Z",
            actions: ["postUpdate"] });

        await expect(page.getByRole("button", { name: "State: Investigating" })).toBeVisible();
        await page.getByRole("button", { name: "Post update" }).click();

        await expect.poll(() => actions(page)).toEqual([
            expect.objectContaining({ name: "act", context: { a: { action: "postUpdate" } } }),
        ]);
        expect(await errors(page)).toEqual([]);
    });

    test("ResponderRoster: Request again sends onRequestAgain with the id", async ({ page }) =>
    {
        await mount(page, "ResponderRoster", "outcrop-responder-roster", { ...EV,
            onRequestAgain: { event: { name: "again", context: { r: { path: "/ev/requestAgain" } } } },
            me: { id: "u1", name: "Ana Diaz" },
            responders: [{ id: "r1", person: { id: "u2", name: "Lee Wong" }, status: "noAnswer",
                requestedAt: "2026-03-10T12:00:00.000Z" }] });

        await page.getByRole("button", { name: "Request again: Lee Wong" }).click();

        await expect.poll(() => actions(page)).toEqual([
            expect.objectContaining({ name: "again", context: { r: { id: "r1" } } }),
        ]);
        expect(await errors(page)).toEqual([]);
    });
});
