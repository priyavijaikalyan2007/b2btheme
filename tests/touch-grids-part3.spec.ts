/**
 * SPDX-FileCopyrightText: 2026 Priya Vijai Kalyan <priyavijai.kalyan2007@proton.me>
 * SPDX-License-Identifier: MIT
 */
/**
 * ⚓ TESTS: grids, trees and lists on a touch screen, part 3 of 4: the long-press drag, `touchDrag` (#181)
 *
 * jsdom has no layout and no touch input, so these send real touch events through the Chrome DevTools Protocol
 * (TOUCH_EXPERIENCE.md section 6.4):
 *   - a long press lifts the item, a finger that moves drags it, and the lift drops it through the host's callback,
 *     with the page held still;
 *   - with longPressMenu on too, a lift that lets go without moving opens the menu and drops nothing;
 *   - a quick swipe is still a scroll, not a drag.
 */

import { expect, test, type CDPSession, type Locator, type Page } from "@playwright/test";

test.use({ hasTouch: true });

/** One finger, through CDP. Playwright's touchscreen can only tap. */
class Finger
{
    private constructor(private readonly cdp: CDPSession) {}

    static async on(page: Page): Promise<Finger>
    {
        return new Finger(await page.context().newCDPSession(page));
    }

    async down(x: number, y: number): Promise<void>
    {
        await this.cdp.send("Input.dispatchTouchEvent", { type: "touchStart", touchPoints: [{ x, y, id: 1 }] });
    }

    async moveTo(fromX: number, fromY: number, x: number, y: number, steps = 8): Promise<void>
    {
        for (let i = 1; i <= steps; i++)
        {
            await this.cdp.send("Input.dispatchTouchEvent", { type: "touchMove",
                touchPoints: [{ x: fromX + (x - fromX) * i / steps, y: fromY + (y - fromY) * i / steps, id: 1 }] });
        }
    }

    async up(): Promise<void>
    {
        await this.cdp.send("Input.dispatchTouchEvent", { type: "touchEnd", touchPoints: [] });
    }
}

/** The middle of a row, 100 pixels in, clear of the screen-edge zone where no touch gesture starts. */
async function centre(row: Locator): Promise<{ x: number; y: number }>
{
    await row.scrollIntoViewIfNeeded();
    const box = (await row.boundingBox())!;
    return { x: box.x + 100, y: box.y + box.height / 2 };
}

test.describe("TreeView", () =>
{
    const row = (page: Page, id: string): Locator => page.locator(`#demo-tv-dnd .treeview-node-row[data-node-id='${id}']`);

    test("a long press lifts a task, and a finger that moves drops it on a folder", async ({ page }) =>
    {
        await page.goto("/demo/components/treeview.html");
        const finger = await Finger.on(page);
        const from = await centre(row(page, "task1"));
        const to = await centre(row(page, "done"));
        const scrolled = await page.evaluate(() => window.scrollY);

        await finger.down(from.x, from.y);
        await page.waitForTimeout(700);
        await expect(row(page, "task1")).toHaveClass(/treeview-node-lifted/);
        await finger.moveTo(from.x, from.y, to.x, to.y);
        await expect(row(page, "done")).toHaveClass(/treeview-drop-inside/);
        await expect(page.locator(".gesture-lift-ghost")).toHaveText("Review PR #42");
        await finger.up();

        await expect(page.locator("#demo-tv-dnd-output")).toHaveText("Review PR #42 → Done (inside)");
        await expect(page.locator(".gesture-lift-ghost")).toHaveCount(0);
        expect(await page.evaluate(() => window.scrollY)).toBe(scrolled);
    });

    test("a lift that lets go without moving opens the menu, and drops nothing", async ({ page }) =>
    {
        await page.goto("/demo/components/treeview.html");
        const finger = await Finger.on(page);
        const at = await centre(row(page, "task1"));
        const before = await page.locator("#demo-tv-dnd-output").textContent();

        await finger.down(at.x, at.y);
        await page.waitForTimeout(700);
        await finger.up();

        await expect(page.locator(".treeview-context-menu:visible")).toHaveCount(1);
        await expect(page.locator("#demo-tv-dnd-output")).toHaveText(before ?? "");
    });

    test("a quick swipe lifts nothing and drags nothing", async ({ page }) =>
    {
        // A finger that moves before the long-press time is a scroll. The list here has nothing to scroll and keeps
        // its overscroll, so this checks only that no lift and no drop happen.
        await page.goto("/demo/components/treeview.html");
        const finger = await Finger.on(page);
        const at = await centre(row(page, "task1"));
        const before = await page.locator("#demo-tv-dnd-output").textContent();

        await finger.down(at.x, at.y);
        await finger.moveTo(at.x, at.y, at.x, at.y + 120);
        await page.waitForTimeout(700);
        await expect(page.locator(".treeview-node-lifted")).toHaveCount(0);
        await finger.up();

        await expect(page.locator("#demo-tv-dnd-output")).toHaveText(before ?? "");
        await expect(page.locator(".gesture-lift-ghost")).toHaveCount(0);
    });
});

test.describe("TreeGrid", () =>
{
    const row = (page: Page, id: string): Locator =>
        page.locator(`#treegrid-demo-tasks .treegrid-row[data-node-id='${id}']`);

    test("a long press lifts a task, and a finger that moves drops it inside another", async ({ page }) =>
    {
        const logged: string[] = [];
        page.on("console", (m) => logged.push(m.text()));
        await page.goto("/demo/components/treegrid.html");
        // Keep both rows out of the 48 px zones where the drag scrolls the body under a resting finger: the point
        // halfway between them goes to the middle of the body. The 44 px header of a touch screen (part 4) had put the
        // target 26 px from the bottom edge.
        await page.evaluate(() =>
        {
            const body = document.querySelector<HTMLElement>("#treegrid-demo-tasks .treegrid-body")!;
            const mid = (id: string): number =>
            {
                const el = body.querySelector<HTMLElement>(`.treegrid-row[data-node-id='${id}']`)!;
                const r = el.getBoundingClientRect();
                return r.top + r.height / 2;
            };
            const b = body.getBoundingClientRect();
            body.scrollTop += (mid("t1a") + mid("t2")) / 2 - (b.top + b.height / 2);
        });
        const finger = await Finger.on(page);
        const from = await centre(row(page, "t1a"));
        const to = await centre(row(page, "t2"));

        await finger.down(from.x, from.y);
        await page.waitForTimeout(700);
        await expect(row(page, "t1a")).toHaveClass(/treegrid-row-lifted/);
        await finger.moveTo(from.x, from.y, to.x, to.y);
        await expect(row(page, "t2")).toHaveClass(/treegrid-drop-inside/);
        await expect(page.locator(".gesture-lift-ghost")).toHaveText("Auth endpoints");
        await finger.up();

        // The target sits near the bottom of the grid's body, so the drag scrolls it while the finger rests there,
        // and the row under the finger may show its lower quarter by the lift. Any position on it is the drop.
        await expect.poll(() => logged.some((l) => /\[TreeGrid\] Dropped: Auth endpoints -> \w+ Frontend UI/.test(l)))
            .toBe(true);
        await expect(page.locator(".gesture-lift-ghost")).toHaveCount(0);
    });

    test("a lift that lets go without moving opens the menu", async ({ page }) =>
    {
        await page.goto("/demo/components/treegrid.html");
        const finger = await Finger.on(page);
        const at = await centre(row(page, "t1a"));

        await finger.down(at.x, at.y);
        await page.waitForTimeout(700);
        await finger.up();

        await expect(page.locator(".treegrid-context-menu:visible")).toHaveCount(1);
    });
});

test.describe("FileExplorer", () =>
{
    const item = (page: Page, id: string): Locator =>
        page.locator(`#fe-demo-full .fileexplorer-listing [data-id='${id}']`);

    test("a long press lifts a folder, and a finger that moves drops it into another", async ({ page }) =>
    {
        await page.goto("/demo/components/fileexplorer.html");
        const finger = await Finger.on(page);
        const from = await centre(item(page, "images"));
        const to = await centre(item(page, "docs"));

        await finger.down(from.x, from.y);
        await page.waitForTimeout(700);
        await expect(item(page, "images")).toHaveClass(/fileexplorer-lifted/);
        await finger.moveTo(from.x, from.y, to.x, to.y);
        await expect(item(page, "docs")).toHaveClass(/fileexplorer-drop-target/);
        await finger.up();

        await expect(page.locator("#fe-demo-output")).toHaveText("Move images to Documents");
        await expect(page.locator(".gesture-lift-ghost")).toHaveCount(0);
    });

    test("a lift that lets go without moving opens the menu", async ({ page }) =>
    {
        await page.goto("/demo/components/fileexplorer.html");
        const finger = await Finger.on(page);
        const at = await centre(item(page, "images"));

        await finger.down(at.x, at.y);
        await page.waitForTimeout(700);
        await finger.up();

        await expect(page.locator(".fileexplorer-context-menu:visible")).toHaveCount(1);
    });
});

test.describe("DataGrid", () =>
{
    const header = (page: Page, id: string): Locator =>
        page.locator(`#dg-demo-full .datagrid-header-cell[data-col-id='${id}']`);

    test("a long press lifts a column, and a finger that moves drops it on another header", async ({ page }) =>
    {
        await page.goto("/demo/components/datagrid.html");
        const finger = await Finger.on(page);
        await header(page, "name").scrollIntoViewIfNeeded();
        const a = (await header(page, "name").boundingBox())!;
        const b = (await header(page, "status").boundingBox())!;
        const from = { x: a.x + a.width / 2, y: a.y + a.height / 2 };
        const to = { x: b.x + b.width / 2, y: b.y + b.height / 2 };

        await finger.down(from.x, from.y);
        await page.waitForTimeout(700);
        await expect(header(page, "name")).toHaveClass(/datagrid-column-lifted/);
        await finger.moveTo(from.x, from.y, to.x, to.y);
        await expect(header(page, "status")).toHaveClass(/datagrid-drop-indicator/);
        await finger.up();

        await expect(page.locator("#dg-demo-output")).toHaveText(/^Moved column name to \d+$/);
        const order = await page.locator("#dg-demo-full .datagrid-header-cell[data-col-id]")
            .evaluateAll((els) => els.map((e) => e.getAttribute("data-col-id")));
        expect(order.indexOf("name")).toBeGreaterThan(order.indexOf("email"));
    });
});
