/**
 * SPDX-FileCopyrightText: 2026 Priya Vijai Kalyan <priyavijai.kalyan2007@proton.me>
 * SPDX-FileCopyrightText: 2026 Outcrop Inc
 * SPDX-License-Identifier: MIT
 */
/**
 * ⚓ TESTS: Ribbon tabs that do not fit fold into More (specs/ribbon-header.prd.md, section 5)
 *
 * What jsdom cannot see: real widths. As the row narrows, the last tabs fold
 * into More until the rest fit, so the tabs no longer scroll out of sight.
 * They come back as it widens, and a tab picked from More comes back into
 * the row.
 */

import { test, expect, type Page } from "@playwright/test";

const PAGE = "/__ribbon_more.html";

/** Serves a Ribbon with eight tabs and a status area. */
async function serve(page: Page): Promise<void>
{
    const body = `<!DOCTYPE html><html lang="en"><head><meta charset="utf-8">
<link rel="stylesheet" href="/css/custom.css"><link rel="stylesheet" href="/icons/bootstrap-icons.css">
<link rel="stylesheet" href="/components/ribbon/ribbon.css"><script src="/components/ribbon/ribbon.js"></script>
</head><body><div id="host"></div><script>
var statusEl = document.createElement("span");
statusEl.textContent = "Network plan";
var labels = ["Home", "Insert", "Draw", "Design", "Layout", "Review", "View", "Share"];
window.ribbon = createRibbon({
    tabs: labels.map(function(l) { return { id: l.toLowerCase(), label: l, groups: [] }; }),
    activeTabId: "home",
    statusBar: statusEl }, "host");
</script></body></html>`;
    await page.route(`**${PAGE}`, (r) => r.fulfill({ contentType: "text/html", body }));
}

interface Row { shown: string[]; more: boolean; scrolls: boolean }

/** The tabs in the row, whether More shows, and whether the tablist still has to scroll. */
function row(page: Page): Promise<Row>
{
    return page.evaluate(() =>
    {
        const list = document.querySelector("[role=tablist]") as HTMLElement;
        const shown = Array.from(list.querySelectorAll<HTMLElement>("[role=tab]"))
            .filter((t) => t.offsetWidth > 0).map((t) => t.textContent as string);
        const more = (document.querySelector(".ribbon-tab-more") as HTMLElement).offsetWidth > 0;
        return { shown, more, scrolls: list.scrollWidth - list.clientWidth > 1 };
    });
}

async function resize(page: Page, width: number): Promise<void>
{
    await page.setViewportSize({ width, height: 400 });
    await page.waitForTimeout(400);
}

test.describe("Ribbon tabs folding into More", () =>
{
    test.beforeEach(async ({ page }) =>
    {
        await page.setViewportSize({ width: 1280, height: 400 });
        await serve(page);
        await page.goto(PAGE);
    });

    test("tabs that do not fit fold into More, and come back as the row widens", async ({ page }) =>
    {
        const wide = await row(page);
        await resize(page, 480);
        const narrow = await row(page);
        await resize(page, 1280);
        const again = await row(page);

        expect({ wide: wide.more, again: again.more, count: again.shown.length }).toEqual(
            { wide: false, again: false, count: 8 });
        expect({ more: narrow.more, scrolls: narrow.scrolls, first: narrow.shown[0], fewer: narrow.shown.length < 8 })
            .toEqual({ more: true, scrolls: false, first: "Home", fewer: true });
    });

    test("a tab picked from More comes back into the row and shows", async ({ page }) =>
    {
        await resize(page, 480);
        await page.locator(".ribbon-tab-more").click();
        await page.getByRole("menuitem", { name: "Share" }).click();

        await expect(page.getByRole("tab", { name: "Share" })).toBeFocused();
        await expect(page.getByRole("tab", { name: "Share" })).toHaveAttribute("aria-selected", "true");
        const after = await row(page);
        expect({ share: after.shown.includes("Share"), scrolls: after.scrolls })
            .toEqual({ share: true, scrolls: false });
    });

    test("tabs fold when the status area grows after the first fit, and come back as it shrinks", async ({ page }) =>
    {
        // #455. The host adds to the status area after the first fit, and the row keeps its width.
        await page.waitForTimeout(400);
        const before = await row(page);
        await page.evaluate(() =>
        {
            const wide = document.createElement("span");
            wide.id = "wide";
            wide.style.cssText = "display: inline-block; width: 900px";
            (document.querySelector(".ribbon-tabbar-status") as Element).appendChild(wide);
        });
        await page.waitForTimeout(400);
        const grown = await row(page);
        await page.evaluate(() => (document.getElementById("wide") as Element).remove());
        await page.waitForTimeout(400);
        const shrunk = await row(page);

        expect({ before: before.more, grown: [grown.more, grown.scrolls], shrunk: [shrunk.more, shrunk.shown.length] })
            .toEqual({ before: false, grown: [true, false], shrunk: [false, 8] });
    });

    test("a Ribbon with no header keeps its 32 px row with 4 px at each end", async ({ page }) =>
    {
        const row = await page.evaluate(() =>
        {
            const bar = document.querySelector(".ribbon-tabbar") as Element;
            const style = getComputedStyle(bar);
            const height = Math.round(bar.getBoundingClientRect().height);
            return { height, ends: [style.paddingLeft, style.paddingRight] };
        });

        expect(row).toEqual({ height: 32, ends: ["4px", "4px"] });
    });

    test("tabs fold when setStatusBar puts in wider content", async ({ page }) =>
    {
        await page.waitForTimeout(400);
        await page.evaluate(() =>
        {
            const wide = document.createElement("span");
            wide.style.cssText = "display: inline-block; width: 900px";
            (window as unknown as { ribbon: { setStatusBar(el: HTMLElement): void } }).ribbon.setStatusBar(wide);
        });
        await page.waitForTimeout(400);
        const after = await row(page);

        expect({ more: after.more, scrolls: after.scrolls }).toEqual({ more: true, scrolls: false });
    });
});
