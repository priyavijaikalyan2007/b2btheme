/**
 * SPDX-FileCopyrightText: 2026 Priya Vijai Kalyan <priyavijai.kalyan2007@proton.me>
 * SPDX-FileCopyrightText: 2026 Outcrop Inc
 * SPDX-License-Identifier: MIT
 */
/**
 * ⚓ TESTS: UserMenu inside a container that clips (#412)
 *
 * What jsdom cannot see: the open dropdown drawn over a parent that clips it,
 * here the Ribbon's status area, which is 32 px tall with overflow hidden. The
 * dropdown must show below the avatar, the avatar must stay in its row, the
 * dropdown must stay on screen at the right edge, and it must follow the avatar
 * when the page scrolls. In a canvas that is moved and scaled, as DiagramEngine
 * holds an embed, it must still line up under the avatar.
 */

import { test, expect, type Page } from "@playwright/test";

const PAGE = "/__usermenu_clipped.html";

/** Serves a page with a Ribbon whose status area holds a UserMenu, above a page tall enough to scroll. */
async function serve(page: Page, size = "sm"): Promise<void>
{
    const body = `<!DOCTYPE html><html lang="en"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<link rel="stylesheet" href="/css/custom.css"><link rel="stylesheet" href="/icons/bootstrap-icons.css">
<link rel="stylesheet" href="/components/ribbon/ribbon.css">
<link rel="stylesheet" href="/components/usermenu/usermenu.css">
<script src="/components/ribbon/ribbon.js"></script><script src="/components/usermenu/usermenu.js"></script>
</head><body><div id="host"></div><div style="height: 2000px"></div><script>
var slot = document.createElement("div");
slot.id = "um";
createRibbon({ tabs: [{ id: "home", label: "Home", groups: [] }], activeTabId: "home",
    statusBar: function() { return slot; } }, "host");
window.menu = createUserMenu("um", { userName: "Jane Doe", userRole: "Acme Corp", size: "${size}",
    menuItems: [{ id: "profile", label: "Profile" }, { id: "settings", label: "Settings" },
        { id: "sign-out", label: "Sign out" }] });
</script></body></html>`;
    await page.route(`**${PAGE}`, (r) => r.fulfill({ contentType: "text/html", body }));
}

interface Layout
{
    triggerTop: number;
    triggerBottom: number;
    triggerRight: number;
    dropTop: number;
    dropLeft: number;
    dropRight: number;
    viewWidth: number;
    shownAtCentre: boolean;
    statusScroll: number;
}

/** Where the avatar and the dropdown are, and whether the dropdown is what shows at its own centre. */
function layout(page: Page): Promise<Layout>
{
    return page.evaluate(() =>
    {
        const trigger = (document.querySelector(".usermenu-trigger") as Element).getBoundingClientRect();
        const dropEl = document.querySelector(".usermenu-dropdown") as Element;
        const drop = dropEl.getBoundingClientRect();
        const hit = document.elementFromPoint(drop.left + drop.width / 2, drop.top + drop.height / 2);
        return {
            triggerTop: Math.round(trigger.top),
            triggerBottom: Math.round(trigger.bottom),
            triggerRight: Math.round(trigger.right),
            dropTop: Math.round(drop.top),
            dropLeft: Math.round(drop.left),
            dropRight: Math.round(drop.right),
            viewWidth: window.innerWidth,
            shownAtCentre: hit !== null && dropEl.contains(hit),
            statusScroll: document.querySelector(".ribbon-tabbar-status")?.scrollTop ?? 0,
        };
    });
}

test.describe("UserMenu in the Ribbon status area", () =>
{
    test.beforeEach(async ({ page }) =>
    {
        await page.setViewportSize({ width: 1280, height: 720 });
        await serve(page);
        await page.goto(PAGE);
    });

    test("the open dropdown shows below the avatar, and the avatar stays in its row", async ({ page }) =>
    {
        const before = await layout(page);
        await page.locator(".usermenu-trigger").click();
        await expect(page.getByRole("menuitem", { name: "Profile" })).toBeFocused();

        const after = await layout(page);
        expect(after.triggerTop).toBe(before.triggerTop);
        expect(after.statusScroll).toBe(0);
        expect(after.shownAtCentre).toBe(true);
        expect(after.dropTop).toBeGreaterThanOrEqual(after.triggerBottom);
    });

    test("at the right edge the dropdown stays on screen", async ({ page }) =>
    {
        await page.locator(".usermenu-trigger").click();

        const after = await layout(page);
        expect(after.shownAtCentre).toBe(true);
        expect(after.dropLeft).toBeGreaterThanOrEqual(0);
        expect(after.dropRight).toBeLessThanOrEqual(after.viewWidth);
    });

    test("when the page scrolls the open dropdown follows the avatar", async ({ page }) =>
    {
        await page.locator(".usermenu-trigger").click();
        const before = await layout(page);
        await page.evaluate(() => window.scrollBy(0, 10));
        await page.waitForFunction(() => window.scrollY === 10);
        await page.evaluate(() => new Promise((done) => requestAnimationFrame(() => done(null))));

        const after = await layout(page);
        expect(after.shownAtCentre).toBe(true);
        expect(after.triggerTop).toBe(before.triggerTop - 10);
        expect(after.dropTop - after.triggerBottom).toBe(before.dropTop - before.triggerBottom);
    });
});

test.describe("UserMenu at size xs in the Ribbon row", () =>
{
    test("the trigger is 30 px tall and sits inside the 32 px row", async ({ page }) =>
    {
        await page.setViewportSize({ width: 1280, height: 720 });
        await serve(page, "xs");
        await page.goto(PAGE);

        const box = await page.evaluate(() =>
        {
            const trigger = (document.querySelector(".usermenu-trigger") as Element).getBoundingClientRect();
            const row = (document.querySelector(".ribbon-tabbar-status") as Element).getBoundingClientRect();
            const avatar = (document.querySelector(".usermenu-avatar") as Element).getBoundingClientRect();
            return { height: Math.round(trigger.height), avatar: Math.round(avatar.width),
                inside: trigger.top >= row.top && trigger.bottom <= row.bottom };
        });
        expect(box).toEqual({ height: 30, avatar: 24, inside: true });
    });
});

const CANVAS_PAGE = "/__usermenu_canvas.html";

/** Serves a UserMenu inside an SVG group that is moved and scaled, as a DiagramEngine canvas holds an embed. */
async function serveCanvas(page: Page): Promise<void>
{
    const body = `<!DOCTYPE html><html lang="en"><head><meta charset="utf-8">
<link rel="stylesheet" href="/css/custom.css"><link rel="stylesheet" href="/components/usermenu/usermenu.css">
<script src="/components/usermenu/usermenu.js"></script></head><body style="margin: 0">
<svg width="1200" height="700"><g transform="translate(300, 120) scale(1.5)"><foreignObject width="300" height="300">
<div xmlns="http://www.w3.org/1999/xhtml" id="um" style="width: 300px; height: 300px; overflow: hidden;
display: flex; justify-content: flex-end; align-items: flex-start"></div></foreignObject></g></svg><script>
window.menu = createUserMenu("um", { userName: "Jane Doe", menuItems: [{ id: "profile", label: "Profile" },
    { id: "sign-out", label: "Sign out" }] });
</script></body></html>`;
    await page.route(`**${CANVAS_PAGE}`, (r) => r.fulfill({ contentType: "text/html", body }));
}

test.describe("UserMenu in a moved and scaled canvas", () =>
{
    // This guards what main already did: the first version of the #412 fix put the dropdown 300 pixels right of
    // the avatar here.
    test("the open dropdown lines up under the avatar", async ({ page }) =>
    {
        await page.setViewportSize({ width: 1200, height: 700 });
        await serveCanvas(page);
        await page.goto(CANVAS_PAGE);
        await page.locator(".usermenu-trigger").click();

        const after = await layout(page);
        expect(Math.abs(after.dropRight - after.triggerRight)).toBeLessThanOrEqual(1);
        expect(after.dropTop).toBeGreaterThanOrEqual(after.triggerBottom);
        expect(after.dropTop - after.triggerBottom).toBeLessThanOrEqual(8);
    });
});
