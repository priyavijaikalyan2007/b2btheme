/**
 * SPDX-FileCopyrightText: 2026 Priya Vijai Kalyan <priyavijai.kalyan2007@proton.me>
 * SPDX-License-Identifier: MIT
 */
/**
 * ⚓ TESTS: a finger on a short inline scroll area scrolls the page (#304)
 *
 * In Chromium, `overscroll-behavior: contain` on a scroll area whose content fits holds a drag, and the page does not
 * scroll. TOUCH_EXPERIENCE.md section 9, item 16 now keeps the rule off inline areas. These send a real swipe through
 * the Chrome DevTools Protocol, so this file runs in Chromium only:
 *   - for each inline area, on its demo page, a swipe on an instance whose content fits scrolls the page;
 *   - SymbolPicker holds the scroll of its popup, and not of an inline picker.
 */

import { expect, test, type Page } from "@playwright/test";

test.use({ hasTouch: true });

/**
 * Each demo and its inline scroll area. These are the areas whose demo shows the page held on main. The fix changes
 * nine more:
 *   - DataGrid, RelationshipManager, ExpressionBuilder and DynamicFormSwitcher. A probe that injected the rule held
 *     the page on DataGrid's and RelationshipManager's demos, but this swipe on their first short area scrolls it on
 *     main too, so a test here would not fail first.
 *   - AuditLogViewer, LogConsole and PermissionMatrix. Their demos have no short area in a page that scrolls.
 *   - ExplorerPicker. A swipe on its quick items does not scroll the page for another reason (#306).
 */
const AREAS: Array<[string, string]> = [
    ["fileexplorer", ".fileexplorer-tree-pane"],
    ["fileexplorer", ".fileexplorer-listing"],
    ["treeview", ".treeview-list-container"],
    ["visualtableeditor", ".vte-table-container"],
];

/** Puts the first drawn instance whose content fits in the middle of the view, and returns its middle. */
async function fittingArea(page: Page, sel: string): Promise<{ x: number; y: number }>
{
    const index = await page.evaluate((s) => Array.from(document.querySelectorAll<HTMLElement>(s)).findIndex((e) =>
        e.getClientRects().length > 0 && e.clientHeight > 40 && e.scrollHeight <= e.clientHeight), sel);
    expect(index, `no instance of ${sel} whose content fits`).toBeGreaterThanOrEqual(0);
    const area = page.locator(sel).nth(index);
    await area.evaluate((e) => e.scrollIntoView({ block: "center" }));
    const box = (await area.boundingBox())!;
    return { x: box.x + Math.min(120, box.width / 2), y: box.y + Math.min(box.height / 2, 60) };
}

for (const [demo, sel] of AREAS)
{
    test(`${demo}: a swipe on a short ${sel} scrolls the page`, async ({ page }) =>
    {
        await page.goto(`/demo/components/${demo}.html`);
        const at = await fittingArea(page, sel);
        const before = await page.evaluate(() => window.scrollY);
        const room = await page.evaluate(() => document.documentElement.scrollHeight - innerHeight - window.scrollY);
        // Swipe toward the side the page has room to move to.
        const step = room > 60 ? -15 : 15;
        const cdp = await page.context().newCDPSession(page);

        await cdp.send("Input.dispatchTouchEvent", { type: "touchStart", touchPoints: [{ ...at, id: 1 }] });
        for (let i = 1; i <= 8; i++)
        {
            await cdp.send("Input.dispatchTouchEvent", { type: "touchMove",
                touchPoints: [{ x: at.x, y: at.y + step * i, id: 1 }] });
        }
        await cdp.send("Input.dispatchTouchEvent", { type: "touchEnd", touchPoints: [] });

        // A fling can carry the page further than the finger moved, so this checks the direction and a distance.
        await expect.poll(async () => Math.sign(step) * (before - await page.evaluate(() => window.scrollY)))
            .toBeGreaterThan(60);
    });
}

test("symbolpicker: a popup holds the scroll of its grid, and an inline picker does not", async ({ page }) =>
{
    await page.goto("/demo/components/symbolpicker.html");

    await expect(page.locator("#symbolpicker-demo-inline .symbolpicker-grid-wrap"))
        .toHaveCSS("overscroll-behavior-y", "auto");
    await expect(page.locator("#symbolpicker-demo-inline .symbolpicker-panel"))
        .toHaveCSS("overscroll-behavior-y", "auto");
    const popupGrid = await page.locator("#symbolpicker-demo-popup .symbolpicker-grid-wrap")
        .evaluate((e) => getComputedStyle(e).overscrollBehaviorY);
    expect(popupGrid).toBe("contain");
});
