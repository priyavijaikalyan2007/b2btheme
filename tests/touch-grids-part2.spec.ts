/**
 * SPDX-FileCopyrightText: 2026 Priya Vijai Kalyan <priyavijai.kalyan2007@proton.me>
 * SPDX-License-Identifier: MIT
 */
/**
 * ⚓ TESTS: grids, trees and lists on a touch screen, part 2 of 4: drags and moves (#181)
 *
 * jsdom has no layout and sends no events of its own, so these run in a browser:
 *   - with a touch screen, a tap on a row's More button and on Move to opens the list of places it may go, and a
 *     tap on one calls the host's drop callback (TOUCH_EXPERIENCE.md section 6.4 and section 8);
 *   - each drag surface declares the touch-action the section 9 table gives it, and a finger takes the 44 px around
 *     a column edge (section 7);
 *   - with a mouse, FileExplorer's divider lets go on release (#258), and VisualTableEditor's column resize follows
 *     the whole drag (#259). With a touch screen Playwright's mouse arrives as a touch, so these run without one.
 */

import { expect, test } from "@playwright/test";

test.describe("with a touch screen", () =>
{
    test.use({ hasTouch: true });

    const MOVES = [
        { name: "treeview", more: "#demo-tv-dnd .treeview-node-row[data-node-id='task1'] .treeview-node-more",
            item: ".treeview-context-item", option: ".treeview-moveto-option", output: "#demo-tv-dnd-output",
            expectOutput: /Review PR #42 .* \(inside\)/ },
        { name: "treegrid", more: "#treegrid-demo-tasks .treegrid-row-more", item: ".treegrid-context-item",
            option: ".treegrid-moveto-option", output: null, expectOutput: null },
        { name: "fileexplorer", more: "#fe-demo-full .fileexplorer-item-more", item: ".fileexplorer-context-item",
            option: ".fileexplorer-moveto-option", output: "#fe-demo-output", expectOutput: /^Move .* to / },
    ];

    for (const m of MOVES)
    {
        test(`${m.name}: Move to lists the places an item may go, and a tap moves it`, async ({ page }) =>
        {
            const logged: string[] = [];
            page.on("console", (msg) => logged.push(msg.text()));
            await page.goto(`/demo/components/${m.name}.html`);
            const more = page.locator(m.more).first();
            await more.scrollIntoViewIfNeeded();
            await more.tap();
            await page.locator(`${m.item}:visible`, { hasText: "Move to" }).first().tap();

            const option = page.locator(`${m.option}:visible`).first();
            await expect(option).toBeVisible();
            const box = (await option.boundingBox())!;
            expect(box.height).toBeGreaterThanOrEqual(43.5);
            await option.tap();
            await expect(page.locator(`${m.option}:visible`)).toHaveCount(0);
            if (m.output)
            {
                await expect(page.locator(m.output)).toHaveText(m.expectOutput!);
            }
            else
            {
                expect(logged.some((l) => l.includes("[TreeGrid] Dropped:") && l.includes("inside"))).toBe(true);
            }
        });
    }

    test("each drag surface declares its touch-action, and a column edge takes a 44 px finger", async ({ page }) =>
    {
        const touchAction = async (sel: string): Promise<string> =>
            page.locator(sel).first().evaluate((el) => getComputedStyle(el).touchAction);

        await page.goto("/demo/components/datagrid.html");
        expect(await touchAction(".datagrid-resize-handle")).toBe("pan-y");
        const hit = await page.locator(".datagrid-resize-handle").first().evaluate((el) =>
        {
            const r = el.getBoundingClientRect();
            const x = r.left + r.width / 2 + 18;
            return document.elementFromPoint(x, r.top + r.height / 2) === el;
        });
        expect(hit).toBe(true);

        await page.goto("/demo/components/treegrid.html");
        expect(await touchAction(".treegrid-resize-handle")).toBe("pan-y");

        await page.goto("/demo/components/fileexplorer.html");
        expect(await touchAction(".fileexplorer-divider")).toBe("pan-y");

        await page.goto("/demo/components/visualtableeditor.html");
        expect(await touchAction("#vte-basic .vte-resize-handle")).toBe("pan-y");
    });
});

test.describe("with a mouse", () =>
{
    test.use({ hasTouch: false });

    test("FileExplorer's divider lets go on release (#258)", async ({ page }) =>
    {
        const errors: string[] = [];
        page.on("pageerror", (e) => errors.push(e.message));
        await page.goto("/demo/components/fileexplorer.html");
        const divider = page.locator("#fe-demo-full .fileexplorer-divider").first();
        const pane = page.locator("#fe-demo-full .fileexplorer-tree-pane").first();
        const b = (await divider.boundingBox())!;

        await page.mouse.move(b.x + b.width / 2, b.y + 50);
        await page.mouse.down();
        await page.mouse.move(b.x + 60, b.y + 50, { steps: 4 });
        await page.mouse.up();
        const released = (await pane.boundingBox())!.width;
        await page.mouse.move(b.x + 160, b.y + 50, { steps: 4 });

        expect((await pane.boundingBox())!.width).toBe(released);
        expect(errors).toEqual([]);
    });

    test("VisualTableEditor's column resize follows the whole drag, and its handles stay (#259)", async ({ page }) =>
    {
        await page.goto("/demo/components/visualtableeditor.html");
        const root = page.locator("#vte-basic");
        const width = async (): Promise<number> =>
            Math.round((await root.locator(".vte-cell[data-col='0']").first().boundingBox())!.width);
        const b = (await root.locator(".vte-resize-handle[data-col-index='0']").first().boundingBox())!;
        const before = await width();

        await page.mouse.move(b.x + b.width / 2, b.y + 10);
        await page.mouse.down();
        await page.mouse.move(b.x + 20, b.y + 10, { steps: 2 });
        await page.mouse.move(b.x + 90, b.y + 10, { steps: 4 });
        await page.mouse.up();

        expect(await width()).toBeGreaterThan(before + 60);
        expect(await root.locator(".vte-resize-handle:not(.vte-resize-handle--row)").count()).toBeGreaterThan(0);
    });
});
