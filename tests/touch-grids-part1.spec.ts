/**
 * SPDX-FileCopyrightText: 2026 Priya Vijai Kalyan <priyavijai.kalyan2007@proton.me>
 * SPDX-License-Identifier: MIT
 */
/**
 * ⚓ TESTS: grids, trees and lists on a touch screen, part 1 of 3: context menus (#181)
 *
 * jsdom has no layout, so these run in a browser:
 *   - with a touch screen, a tap on each component's More button opens its context menu
 *     (TOUCH_EXPERIENCE.md rule 3 and section 8), and its rows, the More buttons and the menu items are 44 CSS
 *     pixels (section 7). Each selector must match a drawn element;
 *   - with a mouse, a row's More button is hidden until the row is hovered, so a desktop grid keeps its look.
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

const PAGES = [
    { name: "treegrid", more: "#treegrid-demo-tasks .treegrid-row-more", menu: ".treegrid-context-menu",
        rows: ["#treegrid-demo-tasks .treegrid-row"], items: ".treegrid-context-item" },
    { name: "treeview", more: "#demo-tv-context .treeview-node-more", menu: ".treeview-context-menu",
        rows: ["#demo-tv-context .treeview-node-row"], items: ".treeview-context-item" },
    { name: "fileexplorer", more: "#fe-demo-full .fileexplorer-item-more", menu: ".fileexplorer-context-menu",
        rows: ["#fe-demo-full .fileexplorer-detail-row"], items: ".fileexplorer-context-item" },
    { name: "visualtableeditor", more: "#vte-basic [data-item-id='more']", menu: ".contextmenu",
        rows: ["#vte-basic .vte-cell"], items: ".contextmenu-item" },
];

test.describe("with a touch screen", () =>
{
    test.use({ hasTouch: true });

    for (const p of PAGES)
    {
        test(`${p.name}: a tap on More opens the menu, and the targets are 44px`, async ({ page }) =>
        {
            await page.goto(`/demo/components/${p.name}.html`);
            const more = page.locator(p.more).first();
            await more.scrollIntoViewIfNeeded();
            await expect(more).toBeVisible();
            await more.tap();
            await expect(page.locator(`${p.menu}:visible`).first()).toBeVisible();
            await page.waitForFunction(() => document.getAnimations().every((a) =>
                a.playState !== "running" || Number(a.effect?.getComputedTiming().endTime) > 1000));

            const both = p.name === "visualtableeditor" ? [] : [p.more];
            const found = [...await measure(page, both, false), ...await measure(page, [...p.rows, p.items], true)];
            expect(found.filter((f) => f.drawn === 0).map((f) => f.sel)).toEqual([]);
            expect(found.filter((f) => f.small.length > 0)).toEqual([]);
        });
    }
});

test.describe("with a mouse", () =>
{
    test.use({ hasTouch: false });

    test("a TreeGrid row's More button shows on the row's hover", async ({ page }) =>
    {
        await page.goto("/demo/components/treegrid.html");
        const row = page.locator("#treegrid-demo-tasks .treegrid-row").nth(1);
        const more = row.locator(".treegrid-row-more");
        await expect(more).toBeHidden();
        await row.hover();
        await expect(more).toBeVisible();
    });
});
