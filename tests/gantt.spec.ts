/**
 * SPDX-FileCopyrightText: 2026 Priya Vijai Kalyan <priyavijai.kalyan2007@proton.me>
 * SPDX-FileCopyrightText: 2026 Outcrop Inc
 * SPDX-License-Identifier: MIT
 */
/**
 * ⚓ TESTS: Gantt in a real browser, on its demo page (specs/gantt.prd.md
 *    section 7): a bar moved by the pointer and the host's answer with Undo,
 *    an end changed, a range chosen, a link drawn, and zoom and Today. The
 *    demo's made-up host takes half a second and refuses a weekend.
 */

import { test, expect, type Locator, type Page } from "@playwright/test";

/** The day scale's column, in pixels (COLUMN_PX.day in gantt.ts). */
const DAY_PX = 36;

async function center(target: Locator): Promise<{ x: number; y: number }>
{
    const box = (await target.boundingBox())!;

    return { x: box.x + box.width / 2, y: box.y + box.height / 2 };
}

/** A mouse drag from one point to another, in steps, as a person makes it. */
async function drag(page: Page, from: { x: number; y: number }, to: { x: number; y: number }): Promise<void>
{
    await page.mouse.move(from.x, from.y);
    await page.mouse.down();
    await page.mouse.move(to.x, to.y, { steps: 8 });
    await page.mouse.up();
}

function left(target: Locator): Promise<number>
{
    return target.evaluate((e) => e.getBoundingClientRect().left);
}

test.describe("Gantt", () =>
{
    test.beforeEach(async ({ page }) =>
    {
        await page.goto("/demo/components/gantt.html");
    });

    test("in view mode a drag on a bar moves nothing", async ({ page }) =>
    {
        const flows = page.locator("#gantt-demo-plan [data-bar=\"flows\"]");
        const before = await left(flows);
        const at = await center(flows);

        await drag(page, at, { x: at.x - DAY_PX, y: at.y });

        await expect(page.locator("#gantt-log")).toHaveText("none");
        expect(await left(flows)).toBe(before);
    });

    test("a bar moved by the pointer waits for the host, and Undo asks again", async ({ page }) =>
    {
        await page.getByRole("switch", { name: "Edit mode" }).check();

        const flows = page.locator("#gantt-demo-plan [data-bar=\"flows\"]");
        const before = await left(flows);
        const at = await center(flows);

        await drag(page, at, { x: at.x - DAY_PX, y: at.y });

        await expect(flows).toHaveAttribute("aria-busy", "true");
        await expect(flows).not.toHaveAttribute("aria-busy", "true");
        expect(await left(flows)).toBeCloseTo(before - DAY_PX, 0);
        await expect(page.locator("#gantt-demo-plan [aria-live=\"polite\"]")).toContainText("Flows:");

        await page.getByRole("button", { name: "Undo" }).click();

        await expect.poll(() => left(flows)).toBeCloseTo(before, 0);
    });

    test("a drag on the end of a bar changes only its end", async ({ page }) =>
    {
        await page.getByRole("switch", { name: "Edit mode" }).check();

        const api = page.locator("#gantt-demo-plan [data-bar=\"api\"]");
        await api.locator("[data-edge=\"end\"]").scrollIntoViewIfNeeded();
        const before = (await api.boundingBox())!;
        const edge = await center(api.locator("[data-edge=\"end\"]"));

        await drag(page, edge, { x: edge.x + DAY_PX, y: edge.y });

        await expect.poll(async () => (await api.boundingBox())!.width).toBeCloseTo(before.width + DAY_PX, 0);
        expect((await api.boundingBox())!.x).toBeCloseTo(before.x, 0);
        await expect(page.locator("#gantt-log")).toContainText("change api");
    });

    test("a drag across an empty part of a row gives the host a range", async ({ page }) =>
    {
        await page.getByRole("switch", { name: "Edit mode" }).check();

        const lane = page.locator("#gantt-demo-plan [data-lane=\"launch\"]");
        const flows = await center(page.locator("#gantt-demo-plan [data-bar=\"flows\"]"));
        const y = (await center(lane)).y;

        await drag(page, { x: flows.x, y }, { x: flows.x + 2 * DAY_PX, y });

        await expect(page.locator("#gantt-log")).toContainText("range on launch");
        await expect(page.locator("#gantt-demo-plan .gantt-band")).toHaveCount(0);
    });

    test("a drag from the end handle of a bar to another bar asks for a link, which the host draws", async ({ page }) =>
    {
        await page.getByRole("switch", { name: "Edit mode" }).check();

        const arrows = page.locator("#gantt-demo-plan .gantt-links path[data-link]");
        await expect(arrows).toHaveCount(5);

        const visual = page.locator("#gantt-demo-plan [data-bar=\"visual\"]");
        await visual.hover();
        const handle = await center(visual.locator("[data-link-from=\"end\"]"));

        await drag(page, handle, await center(page.locator("#gantt-demo-plan [data-bar=\"client\"]")));

        await expect(page.locator("#gantt-log")).toHaveText("link visual to client (finishToStart)");
        await expect(arrows).toHaveCount(6);
    });

    test("the zoom buttons and keys change the scale, and Today scrolls to now", async ({ page }) =>
    {
        const plan = page.locator("#gantt-demo-plan .gantt");
        const scroller = page.locator("#gantt-demo-plan .gantt-scroller");

        await page.getByRole("button", { name: "Zoom in" }).click();
        await expect(plan).toHaveAttribute("data-scale", "hour");
        await page.locator("#gantt-demo-plan .gantt-label").first().press("0");
        await expect(plan).toHaveAttribute("data-scale", "day");
        await page.locator("#gantt-demo-plan .gantt-label").first().press("-");
        await expect(plan).toHaveAttribute("data-scale", "week");

        await page.getByRole("button", { name: "Zoom in" }).click();
        await page.getByRole("button", { name: "Zoom in" }).click();
        await scroller.evaluate((e) => { e.scrollLeft = 0; });
        await page.getByRole("button", { name: "Today" }).click();

        const now = page.locator("#gantt-demo-plan .gantt-now");
        await expect.poll(async () =>
        {
            const view = (await scroller.boundingBox())!;
            const line = (await now.boundingBox())!;

            return line.x > view.x + 200 && line.x < view.x + view.width;
        }).toBe(true);
    });

    test("the fitted week fills its panel, and the host moves it", async ({ page }) =>
    {
        const rota = page.locator("#gantt-demo-rota");
        const first = rota.locator(".gantt-tier-lower .gantt-tick").first();
        const before = await first.textContent();

        await expect(rota.locator(".gantt-toolbar")).toHaveCount(0);
        expect(await rota.locator(".gantt-scroller").evaluate((e) => e.scrollWidth <= e.clientWidth)).toBe(true);

        await page.getByRole("button", { name: "Next week" }).click();

        await expect(first).not.toHaveText(before!);
    });
});
