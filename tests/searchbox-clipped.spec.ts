/**
 * SPDX-FileCopyrightText: 2026 Priya Vijai Kalyan <priyavijai.kalyan2007@proton.me>
 * SPDX-FileCopyrightText: 2026 Outcrop Inc
 * SPDX-License-Identifier: MIT
 */
/**
 * ⚓ TESTS: SearchBox inside a container that clips (#414)
 *
 * What jsdom cannot see: the open suggestions drawn over a parent that clips
 * them, here the Ribbon's status area, which is 32 px tall with overflow
 * hidden. The list must show below the field, at the field's width, and it
 * must follow the field when the page scrolls. In a canvas that is moved and
 * scaled, as DiagramEngine holds an embed, it must still line up under the
 * field.
 */

import { test, expect, type Page } from "@playwright/test";

const PAGE = "/__searchbox_clipped.html";

/** Serves a page with a Ribbon whose status area holds a SearchBox, above a page tall enough to scroll. */
async function serve(page: Page): Promise<void>
{
    const body = `<!DOCTYPE html><html lang="en"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<link rel="stylesheet" href="/css/custom.css"><link rel="stylesheet" href="/icons/bootstrap-icons.css">
<link rel="stylesheet" href="/components/ribbon/ribbon.css">
<link rel="stylesheet" href="/components/searchbox/searchbox.css">
<script src="/components/ribbon/ribbon.js"></script><script src="/components/searchbox/searchbox.js"></script>
</head><body><div id="host"></div><div style="height: 2000px"></div><script>
var slot = document.createElement("div");
slot.id = "sb";
slot.style.width = "220px";
createRibbon({ tabs: [{ id: "home", label: "Home", groups: [] }], activeTabId: "home",
    statusBar: function() { return slot; } }, "host");
window.search = createSearchBox("sb", { size: "sm", suggestions: ["apple", "apricot", "april plan"],
    minChars: 1, debounceMs: 0 });
</script></body></html>`;
    await page.route(`**${PAGE}`, (r) => r.fulfill({ contentType: "text/html", body }));
}

interface Layout
{
    fieldTop: number;
    fieldBottom: number;
    fieldLeft: number;
    fieldWidth: number;
    listTop: number;
    listLeft: number;
    listWidth: number;
    shownAtCentre: boolean;
}

/** Where the field and the list are, and whether the list is what shows at its own centre. */
function layout(page: Page): Promise<Layout>
{
    return page.evaluate(() =>
    {
        const field = (document.querySelector(".searchbox") as Element).getBoundingClientRect();
        const listEl = document.querySelector(".searchbox-suggestions") as Element;
        const list = listEl.getBoundingClientRect();
        const hit = document.elementFromPoint(list.left + list.width / 2, list.top + list.height / 2);
        return {
            fieldTop: Math.round(field.top),
            fieldBottom: Math.round(field.bottom),
            fieldLeft: Math.round(field.left),
            fieldWidth: Math.round(field.width),
            listTop: Math.round(list.top),
            listLeft: Math.round(list.left),
            listWidth: Math.round(list.width),
            shownAtCentre: hit !== null && listEl.contains(hit),
        };
    });
}

test.describe("SearchBox in the Ribbon status area", () =>
{
    test.beforeEach(async ({ page }) =>
    {
        await page.setViewportSize({ width: 1280, height: 720 });
        await serve(page);
        await page.goto(PAGE);
    });

    test("the suggestions show below the field at its width", async ({ page }) =>
    {
        await page.locator(".searchbox-input").fill("ap");
        await expect(page.locator(".searchbox-suggestion").first()).toBeVisible();

        const after = await layout(page);
        expect(after.shownAtCentre).toBe(true);
        expect(after.listTop).toBeGreaterThanOrEqual(after.fieldBottom);
        expect(after.listLeft).toBe(after.fieldLeft);
        expect(after.listWidth).toBe(after.fieldWidth);
    });

    test("when the page scrolls the open suggestions follow the field", async ({ page }) =>
    {
        await page.locator(".searchbox-input").fill("ap");
        await expect(page.locator(".searchbox-suggestion").first()).toBeVisible();
        const before = await layout(page);
        await page.evaluate(() => window.scrollBy(0, 10));
        await page.waitForFunction(() => window.scrollY === 10);
        await page.evaluate(() => new Promise((done) => requestAnimationFrame(() => done(null))));

        const after = await layout(page);
        expect(after.shownAtCentre).toBe(true);
        expect(after.fieldTop).toBe(before.fieldTop - 10);
        expect(after.listTop - after.fieldBottom).toBe(before.listTop - before.fieldBottom);
    });
});

const CANVAS_PAGE = "/__searchbox_canvas.html";

/** Serves a SearchBox inside an SVG group that is moved and scaled, as a DiagramEngine canvas holds an embed. */
async function serveCanvas(page: Page): Promise<void>
{
    const body = `<!DOCTYPE html><html lang="en"><head><meta charset="utf-8">
<link rel="stylesheet" href="/css/custom.css"><link rel="stylesheet" href="/components/searchbox/searchbox.css">
<script src="/components/searchbox/searchbox.js"></script></head><body style="margin: 0">
<svg width="1200" height="700"><g transform="translate(300, 120) scale(1.5)"><foreignObject width="300" height="300">
<div xmlns="http://www.w3.org/1999/xhtml" style="width: 300px; height: 300px; overflow: hidden">
<div id="sb" style="width: 200px"></div></div></foreignObject></g></svg><script>
window.search = createSearchBox("sb", { size: "sm", suggestions: ["apple", "apricot"], minChars: 1, debounceMs: 0 });
</script></body></html>`;
    await page.route(`**${CANVAS_PAGE}`, (r) => r.fulfill({ contentType: "text/html", body }));
}

test.describe("SearchBox in a moved and scaled canvas", () =>
{
    // This guards what main already did: a fixed list that counted its offsets from the window would sit
    // 300 pixels right of the field here.
    test("the open suggestions line up under the field", async ({ page }) =>
    {
        await page.setViewportSize({ width: 1200, height: 700 });
        await serveCanvas(page);
        await page.goto(CANVAS_PAGE);
        await page.locator(".searchbox-input").fill("ap");
        await expect(page.locator(".searchbox-suggestion").first()).toBeVisible();

        const after = await layout(page);
        expect(Math.abs(after.listLeft - after.fieldLeft)).toBeLessThanOrEqual(1);
        expect(Math.abs(after.listWidth - after.fieldWidth)).toBeLessThanOrEqual(1);
        expect(after.listTop).toBeGreaterThanOrEqual(after.fieldBottom);
        expect(after.listTop - after.fieldBottom).toBeLessThanOrEqual(6);
    });
});
