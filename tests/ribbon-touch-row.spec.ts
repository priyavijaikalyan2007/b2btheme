/**
 * SPDX-FileCopyrightText: 2026 Priya Vijai Kalyan <priyavijai.kalyan2007@proton.me>
 * SPDX-FileCopyrightText: 2026 Outcrop Inc
 * SPDX-License-Identifier: MIT
 */
/**
 * ⚓ TESTS: the Ribbon's rows on a touch screen (#429)
 *
 * What jsdom cannot see: under a coarse pointer each part of a row is a 44 px target, and the row must be tall
 * enough to hold them. Before #429 the tab row stayed 32 px and hid what overflowed, so a person could not tap the
 * parts it cut off, and the quick access and menu bar targets spilled onto the next row, which took their taps.
 * The tab row holds a full header and the parts the header spec puts in the status area: ThemeToggle, then
 * UserMenu at size "xs".
 */

import { test, expect, type Page } from "@playwright/test";

const PAGE = "/__ribbon_touch_row.html";

/** Serves a Ribbon with a full header, ThemeToggle and UserMenu in its status area, and a collapse button. */
async function serve(page: Page): Promise<void>
{
    const body = `<!DOCTYPE html><html lang="en"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<link rel="stylesheet" href="/css/custom.css"><link rel="stylesheet" href="/icons/bootstrap-icons.css">
<link rel="stylesheet" href="/components/ribbon/ribbon.css">
<link rel="stylesheet" href="/components/applauncher/applauncher.css">
<link rel="stylesheet" href="/components/themetoggle/themetoggle.css">
<link rel="stylesheet" href="/components/usermenu/usermenu.css">
<script src="/components/ribbon/ribbon.js"></script><script src="/components/applauncher/applauncher.js"></script>
<script src="/components/themetoggle/themetoggle.js"></script><script src="/components/usermenu/usermenu.js"></script>
</head><body><div id="host"></div><script>
var switcher = document.createElement("div");
switcher.id = "switcher";
var statusArea = document.createElement("div");
statusArea.style.display = "flex";
statusArea.style.alignItems = "center";
statusArea.style.gap = "8px";
var themeEl = document.createElement("div");
statusArea.appendChild(themeEl);
var userEl = document.createElement("div");
userEl.id = "user";
statusArea.appendChild(userEl);
createRibbon({
    tabs: [{ id: "home", label: "Home", groups: [] }, { id: "view", label: "View", groups: [] }],
    activeTabId: "home",
    collapsible: true,
    statusBar: statusArea,
    header: {
        appSwitcher: switcher,
        app: { name: "Diagrams", menu: [{ id: "new", label: "New" }] },
        document: { id: "doc-name", name: "Network plan", editable: true },
        search: { id: "search", shortcutLabel: "Ctrl K" } } }, "host");
createAppLauncher({ apps: [{ id: "d", name: "Diagrams", icon: "bi bi-diagram-3" }], activeAppId: "d",
    showTriggerLabel: false, size: "sm", showRecent: false, showFavorites: false }, "switcher");
createThemeToggle({ container: themeEl, defaultTheme: "auto" });
createUserMenu("user", { userName: "Jane Doe", size: "xs", menuItems: [{ id: "profile", label: "Profile" }] });
</script></body></html>`;
    await page.route(`**${PAGE}`, (r) => r.fulfill({ contentType: "text/html", body }));
}

const BARS_PAGE = "/__ribbon_touch_bars.html";

/** Serves a Ribbon with a quick access toolbar and a menu bar above its tab row. */
async function serveBars(page: Page): Promise<void>
{
    const body = `<!DOCTYPE html><html lang="en"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<link rel="stylesheet" href="/css/custom.css"><link rel="stylesheet" href="/icons/bootstrap-icons.css">
<link rel="stylesheet" href="/components/ribbon/ribbon.css"><script src="/components/ribbon/ribbon.js"></script>
</head><body><div id="host"></div><script>
createRibbon({ tabs: [{ id: "home", label: "Home", groups: [] }], activeTabId: "home",
    qat: [{ id: "save", tooltip: "Save", icon: "bi bi-save" }],
    menuBar: [{ id: "file", label: "File", items: [{ id: "new", label: "New" }] }] }, "host");
</script></body></html>`;
    await page.route(`**${BARS_PAGE}`, (r) => r.fulfill({ contentType: "text/html", body }));
}

interface Fit
{
    height: number;
    inside: boolean;
}

/** Each part's height, and whether it lies inside the row that holds it. `parts` maps a part to its row. */
function measure(page: Page, parts: Record<string, string>): Promise<{ coarse: boolean; parts: Record<string, Fit> }>
{
    return page.evaluate((map) =>
    {
        const out: Record<string, { height: number; inside: boolean }> = {};
        for (const [sel, rowSel] of Object.entries(map))
        {
            const row = (document.querySelector(rowSel) as Element).getBoundingClientRect();
            const r = (document.querySelector(sel) as Element).getBoundingClientRect();
            out[sel] = { height: Math.round(r.height), inside: r.top >= row.top && r.bottom <= row.bottom };
        }
        return { coarse: matchMedia("(any-pointer: coarse)").matches, parts: out };
    }, parts);
}

/** The parts a person taps in the tab row. ThemeToggle is measured as a whole, and its buttons on their own. */
const PARTS = [".ribbon-tab", ".applauncher-trigger", ".ribbon-header-app", ".ribbon-header-document-name",
    ".ribbon-header-search", ".themetoggle", ".themetoggle-btn", ".usermenu-trigger", ".ribbon-collapse-btn"];

test.describe("Ribbon rows on a touch screen", () =>
{
    test.use({ hasTouch: true });

    test("every part of the tab row is a 44 px target and the row cuts none of them off", async ({ page }) =>
    {
        await page.setViewportSize({ width: 1280, height: 720 });
        await serve(page);
        await page.goto(PAGE);

        const found = await measure(page, Object.fromEntries(PARTS.map((sel) => [sel, ".ribbon-tabbar"])));

        // The tabs and the collapse button fill the row's 45 px inside its border, and the rest are 44 px.
        const fills = [".ribbon-tab", ".ribbon-collapse-btn"];
        expect(found).toEqual({ coarse: true, parts: Object.fromEntries(PARTS.map((sel) =>
            [sel, { height: fills.includes(sel) ? 45 : 44, inside: true }])) });
    });

    test("the quick access and menu bar targets are 44 px and stay inside their own rows", async ({ page }) =>
    {
        await page.setViewportSize({ width: 1280, height: 720 });
        await serveBars(page);
        await page.goto(BARS_PAGE);

        const found = await measure(page,
            { ".ribbon-qat-btn": ".ribbon-qat", ".ribbon-menu-trigger": ".ribbon-menubar" });
        expect(found).toEqual({ coarse: true, parts: { ".ribbon-qat-btn": { height: 44, inside: true },
            ".ribbon-menu-trigger": { height: 44, inside: true } } });
    });
});
