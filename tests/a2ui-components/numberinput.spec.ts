/**
 * SPDX-FileCopyrightText: 2026 Priya Vijai Kalyan <priyavijai.kalyan2007@proton.me>
 * SPDX-FileCopyrightText: 2026 Outcrop Inc
 * SPDX-License-Identifier: MIT
 */
/**
 * ⚓ TESTS: NumberInput under @a2ui/lit, driven like a user (specs/numberinput.prd.md N18).
 *    The value is two-way: a typed number and a step write the number, emptying
 *    the field deletes the bound path, and the agent writing a number shows it.
 */

import { expect, test, type Page } from "@playwright/test";

import { dm, errors, open, send, surface, useHarness, V } from "../a2ui/adapter-page";
import { expectCatalogValid } from "../a2ui/catalog-valid";

useHarness();

const TAG = "outcrop-number-input";

/** The component's own getValue(). */
function shown(page: Page): Promise<unknown>
{
    return page.evaluate((t) =>
        (window as unknown as { handleOf(x: string): { getValue(): unknown } }).handleOf(t).getValue(), TAG);
}

/** Mounts NumberInput with value bound to /v, and waits for its handle. */
async function mount(page: Page, data: Record<string, unknown>): Promise<void>
{
    await open(page, "lit");
    await send(page, surface("s", { id: "root", component: "NumberInput", value: { path: "/v" },
        min: 0, max: 100, unit: "ms", ariaLabel: "Timeout" }, data));
    await page.waitForFunction((t) => (window as unknown as { handleOf(x: string): unknown }).handleOf(t) !== undefined,
        TAG);
}

test.describe("NumberInput under @a2ui/lit", () =>
{
    test("NumberInput: a typed number and a step write the number", async ({ page }) =>
    {
        await mount(page, { v: 30 });
        const field = page.locator(`${TAG} input[role=spinbutton]`);

        await field.fill("42");
        await field.press("Enter");
        await expect.poll(() => dm(page, "s", "/v")).toBe(42);

        await field.press("ArrowUp");
        await expect.poll(() => dm(page, "s", "/v")).toBe(43);
        expect(await shown(page)).toBe(43);
        await expectCatalogValid("NumberInput", "value", await dm(page, "s", "/v"));
        expect(await errors(page)).toEqual([]);
    });

    test("NumberInput: emptying the field deletes the path; the agent writing a number shows it", async ({ page }) =>
    {
        await mount(page, { v: 30 });
        const field = page.locator(`${TAG} input[role=spinbutton]`);

        await field.fill("");
        await field.blur();
        await expect.poll(() => dm(page, "s", "/v")).toBeUndefined();

        await send(page, [{ version: V, updateDataModel: { surfaceId: "s", path: "/v", value: 75 } }]);
        await expect.poll(() => shown(page)).toBe(75);
        await expect(field).toHaveValue("75");
        expect(await errors(page)).toEqual([]);
    });
});
