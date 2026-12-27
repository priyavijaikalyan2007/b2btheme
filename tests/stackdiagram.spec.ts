/**
 * SPDX-FileCopyrightText: 2026 Priya Vijai Kalyan <priyavijai.kalyan2007@proton.me>
 * SPDX-FileCopyrightText: 2026 Outcrop Inc
 * SPDX-License-Identifier: MIT
 */
/**
 * ⚓ TESTS: StackDiagram (end to end)
 *
 * What jsdom cannot see: the rail beside the layers on a wide window and
 * under them on a narrow one, the emphasized layer's border, the lists a
 * screen reader announces, and the layout at 320 pixels.
 * specs/stackdiagram.prd.md D2 to D8.
 */

import { test, expect, type Page } from "@playwright/test";

const DEMO = "/demo/components/stackdiagram.html";

/** The boxes of the first diagram's layers list and rail. */
function boxes(page: Page): Promise<{ layers: DOMRect; rail: DOMRect }>
{
    return page.evaluate(() =>
    {
        const root = document.getElementById("stack-one") as HTMLElement;
        const box = (s: string) => (root.querySelector(s) as HTMLElement).getBoundingClientRect().toJSON() as DOMRect;
        return { layers: box(".stackdiagram-layers"), rail: box(".stackdiagram-rail") };
    });
}

test.describe("StackDiagram at 1440 pixels", () =>
{
    test.use({ viewport: { width: 1440, height: 900 } });

    test("the rail is to the right of the layers and as tall as them", async ({ page }) =>
    {
        await page.goto(DEMO);
        const found = await boxes(page);

        expect(found.rail.left).toBeGreaterThan(found.layers.right);
        expect(found.rail.height).toBeCloseTo(found.layers.height, 0);
    });

    test("the emphasized layer has a heavier border", async ({ page }) =>
    {
        await page.goto(DEMO);
        const widths = await page.evaluate(() =>
            Array.from(document.querySelectorAll("#stack-one .stackdiagram-layer"))
                .map(el => getComputedStyle(el).borderTopWidth));

        expect(widths).toEqual(["1px", "2px", "1px"]);
    });

    test("a screen reader hears a figure holding a list of layers, each a list of items", async ({ page }) =>
    {
        await page.goto(DEMO);
        const figure = page.getByRole("figure",
            { name: "Apps run on one enterprise platform, built on the ontology." });

        await expect(figure.getByRole("list").first().locator(":scope > li")).toHaveCount(3);
        await expect(figure.getByRole("link", { name: "Thinker" })).toBeVisible();
    });
});

test.describe("StackDiagram at 600 pixels", () =>
{
    test.use({ viewport: { width: 600, height: 900 } });

    test("the rail sits under the layers", async ({ page }) =>
    {
        await page.goto(DEMO);
        const found = await boxes(page);

        expect(found.rail.top).toBeGreaterThan(found.layers.bottom - 1);
    });
});

test.describe("StackDiagram at 320 pixels", () =>
{
    test.use({ viewport: { width: 320, height: 800 } });

    test("nothing scrolls sideways", async ({ page }) =>
    {
        await page.goto(DEMO);
        const overflow = await page.evaluate(() =>
            document.documentElement.scrollWidth - document.documentElement.clientWidth);

        expect(overflow).toBeLessThanOrEqual(0);
    });
});
