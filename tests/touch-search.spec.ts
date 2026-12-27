/**
 * SPDX-FileCopyrightText: 2026 Priya Vijai Kalyan <priyavijai.kalyan2007@proton.me>
 * SPDX-License-Identifier: MIT
 */
/**
 * ⚓ TESTS: the search family on a touch screen and with a mouse (#181)
 *
 * jsdom has no layout and no real pointer, so these run in a browser:
 *   - with a touch screen, the fields, suggestions and buttons of SearchBox, FacetSearch and ExpressionBuilder are
 *     44 CSS pixels (TOUCH_EXPERIENCE.md section 7), and a tap chooses a SearchBox suggestion. Each selector must
 *     match a drawn element;
 *   - with a mouse, a press on a SearchBox suggestion, or a FacetSearch dropdown item, that slides off before the
 *     release chooses nothing, and the field keeps focus (section 9, items 1 and 2).
 */

import { expect, test, type Page } from "@playwright/test";

/** The drawn elements under each selector, and those smaller than 44px each way, or high when asked. */
async function measure(page: Page, selectors: string[], tall: boolean)
{
    return page.evaluate(({ sels, onlyHeight }) => sels.map((sel) =>
    {
        const drawn = Array.from(document.querySelectorAll<HTMLElement>(sel))
            .filter((e) => e.getClientRects().length > 0 && getComputedStyle(e).visibility !== "hidden");
        const small = drawn.map((e) => e.getBoundingClientRect())
            .filter((b) => b.height < 43.5 || (!onlyHeight && b.width < 43.5))
            .map((b) => `${Math.round(b.width)}x${Math.round(b.height)}`);
        return { sel, drawn: drawn.length, small };
    }), { sels: selectors, onlyHeight: tall });
}

/** Fails on a selector that matches nothing drawn, or on any element below 44px. */
async function expect44(page: Page, square: string[], tall: string[]): Promise<void>
{
    const found = [...await measure(page, square, false), ...await measure(page, tall, true)];
    expect(found.filter((f) => f.drawn === 0).map((f) => f.sel)).toEqual([]);
    expect(found.filter((f) => f.small.length > 0)).toEqual([]);
}

const CITIES = "#searchbox-demo-suggestions";

test.describe("with a touch screen", () =>
{
    test.use({ hasTouch: true });

    test("searchbox: a tap chooses a suggestion, and the field, clear and suggestions are 44px", async ({ page }) =>
    {
        await page.goto("/demo/components/searchbox.html");
        const input = page.locator(`${CITIES} .searchbox-input`);
        await input.tap();
        await input.fill("San");
        await expect(page.locator(`${CITIES} .searchbox-suggestion`).first()).toBeVisible();

        await expect44(page, [`${CITIES} .searchbox-clear`], [".searchbox-input", `${CITIES} .searchbox-suggestion`]);

        await page.locator(`${CITIES} .searchbox-suggestion`, { hasText: "San Diego" }).tap();
        await expect(input).toHaveValue("San Diego");
    });

    test("facetsearch: the field, chips and clear are 44px", async ({ page }) =>
    {
        await page.goto("/demo/components/facetsearch.html");
        await expect(page.locator("#fs-demo-full .facetsearch-input")).toBeVisible();
        await expect44(page, ["#fs-demo-full .facetsearch-chip-remove", "#fs-demo-full .facetsearch-clear"],
            [".facetsearch-input"]);
    });

    test("expressionbuilder: the value fields, checks and buttons are 44px", async ({ page }) =>
    {
        await page.goto("/demo/components/expressionbuilder.html");
        await expect(page.locator(".expressionbuilder-value").first()).toBeVisible();
        await expect44(page, [".expressionbuilder-check", ".expressionbuilder-button"], [".expressionbuilder-value"]);
    });
});

test.describe("with a mouse", () =>
{
    test.use({ hasTouch: false });

    test("searchbox: a press that slides off a suggestion chooses nothing, and the field keeps focus",
        async ({ page }) =>
        {
            await page.goto("/demo/components/searchbox.html");
            const input = page.locator(`${CITIES} .searchbox-input`);
            await input.click();
            await input.fill("San");
            const item = page.locator(`${CITIES} .searchbox-suggestion`, { hasText: "San Diego" });
            await expect(item).toBeVisible();

            const box = (await item.boundingBox())!;
            await page.mouse.move(box.x + 20, box.y + box.height / 2);
            await page.mouse.down();
            await page.mouse.move(box.x + 20, box.y - 200, { steps: 4 });
            await page.mouse.up();

            await expect(input).toHaveValue("San");
            await expect(input).toBeFocused();
        });

    test("facetsearch: a press that slides off a dropdown item chooses nothing, and the field keeps focus",
        async ({ page }) =>
        {
            await page.goto("/demo/components/facetsearch.html");
            const input = page.locator("#fs-demo-full .facetsearch-input");
            await input.click();
            await input.fill("");
            await input.pressSequentially("sta");
            const item = page.locator("#fs-demo-full .facetsearch-dropdown-item").first();
            await expect(item).toBeVisible();

            const box = (await item.boundingBox())!;
            await page.mouse.move(box.x + 20, box.y + box.height / 2);
            await page.mouse.down();
            await page.mouse.move(box.x + 20, box.y - 200, { steps: 4 });
            await page.mouse.up();

            await expect(input).toHaveValue("sta");
            await expect(input).toBeFocused();
        });
});
