/**
 * SPDX-FileCopyrightText: 2026 Priya Vijai Kalyan <priyavijai.kalyan2007@proton.me>
 * SPDX-FileCopyrightText: 2026 Outcrop Inc
 * SPDX-License-Identifier: MIT
 */
/**
 * ⚓ TESTS: Ribbon tab row and menu bar roles (#415, #419)
 *
 * The tab row's tablist holds only the tabs, and it scrolls on its own, so
 * the status area and the collapse button stay in view in a narrow window.
 * The menu bar owns menuitems and takes the WAI-ARIA menubar keys.
 */

import { test, expect, type Page } from "@playwright/test";

const PAGE = "/__ribbon_roles.html";

/** Serves a Ribbon with a menu bar, eight tabs and a status area. */
async function serve(page: Page): Promise<void>
{
    const body = `<!DOCTYPE html><html lang="en"><head><meta charset="utf-8">
<link rel="stylesheet" href="/css/custom.css"><link rel="stylesheet" href="/icons/bootstrap-icons.css">
<link rel="stylesheet" href="/components/ribbon/ribbon.css"><script src="/components/ribbon/ribbon.js"></script>
</head><body><div id="host"></div><script>
var statusEl = document.createElement("span");
statusEl.id = "status";
statusEl.textContent = "Network plan";
var labels = ["Home", "Insert", "Draw", "Design", "Layout", "Review", "View", "Share"];
createRibbon({
    menuBar: [
        { id: "file", label: "File", items: [{ id: "new", label: "New" }, { id: "open", label: "Open" }] },
        { id: "edit", label: "Edit", items: [{ id: "copy", label: "Copy" }, { id: "paste", label: "Paste" }] }],
    tabs: labels.map(function(l) { return { id: l.toLowerCase(), label: l, groups: [] }; }),
    activeTabId: "home",
    statusBar: statusEl }, "host");
</script></body></html>`;
    await page.route(`**${PAGE}`, (r) => r.fulfill({ contentType: "text/html", body }));
}

test.describe("Ribbon tab row and menu bar roles", () =>
{
    test.beforeEach(async ({ page }) =>
    {
        await serve(page);
    });

    test("the tablist holds only the tabs", async ({ page }) =>
    {
        await page.setViewportSize({ width: 1280, height: 400 });
        await page.goto(PAGE);

        const roles = await page.getByRole("tablist").evaluate((el) =>
            Array.from(el.children).map((child) => child.getAttribute("role")));
        expect(roles).toEqual(Array(8).fill("tab"));
    });

    test("in a narrow window the tabs scroll and the status area and collapse button stay", async ({ page }) =>
    {
        await page.setViewportSize({ width: 480, height: 400 });
        await page.goto(PAGE);

        const layout = await page.evaluate(() =>
        {
            const row = (document.querySelector(".ribbon-tabbar") as Element).getBoundingClientRect();
            const inView = (sel: string): boolean =>
            {
                const r = (document.querySelector(sel) as Element).getBoundingClientRect();
                return r.left >= row.left && r.right <= row.right + 0.5;
            };
            const list = document.querySelector("[role=tablist]") as HTMLElement;
            return { status: inView("#status"), collapse: inView(".ribbon-collapse-btn"),
                tabsScroll: list.scrollWidth > list.clientWidth };
        });
        expect(layout).toEqual({ status: true, collapse: true, tabsScroll: true });
    });

    test("the menu bar takes the menubar keys", async ({ page }) =>
    {
        await page.setViewportSize({ width: 1280, height: 400 });
        await page.goto(PAGE);

        await page.getByRole("menuitem", { name: "File" }).focus();
        await page.keyboard.press("ArrowDown");
        await expect(page.getByRole("menuitem", { name: "New" })).toBeFocused();
        await page.keyboard.press("ArrowRight");
        await expect(page.getByRole("menuitem", { name: "Copy" })).toBeFocused();
        await page.keyboard.press("Escape");
        await expect(page.getByRole("menuitem", { name: "Edit" })).toBeFocused();
        await expect(page.getByRole("menuitem", { name: "Edit" })).toHaveAttribute("aria-expanded", "false");
    });
});
