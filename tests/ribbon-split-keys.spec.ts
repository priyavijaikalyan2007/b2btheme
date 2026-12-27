/**
 * SPDX-FileCopyrightText: 2026 Priya Vijai Kalyan <priyavijai.kalyan2007@proton.me>
 * SPDX-FileCopyrightText: 2026 Outcrop Inc
 * SPDX-License-Identifier: MIT
 */
/**
 * ⚓ TESTS: the Ribbon split menu keys (#401, end to end)
 *
 * The menu takes the focus when it opens, the arrows move through it, and a
 * pick returns the focus to the arrow part.
 */

import { test, expect, type Page } from "@playwright/test";

const PAGE = "/__ribbon_split_keys.html";
const SCRIPT = "/__ribbon_split_keys.js";

const RIBBON = `window.heard = [];
var ribbon = createRibbon({
    tabs: [{ id: "home", label: "Home", groups: [{ id: "g", label: "Clipboard", controls: [
        { type: "split-button", id: "paste", label: "Paste",
          menuItems: [{ id: "plain", label: "Paste as text" }, { id: "special", label: "Paste special" }] }
    ] }] }]
}, "ribbon");
ribbon.on("controlClick", function(p) { window.heard.push(p.value); });`;

/** Serves a page with a ribbon that holds one split button. */
async function serve(page: Page): Promise<void>
{
    const headers = { "Content-Security-Policy": "script-src 'self'" };
    const body = `<!DOCTYPE html><html lang="en"><head><meta charset="utf-8">
<link rel="stylesheet" href="/css/custom.css"><link rel="stylesheet" href="/icons/bootstrap-icons.css">
<link rel="stylesheet" href="/components/ribbon/ribbon.css">
<script src="/components/ribbon/ribbon.js" defer></script><script src="${SCRIPT}" defer></script></head>
<body><div id="ribbon"></div></body></html>`;
    await page.route(`**${PAGE}`, (r) => r.fulfill({ contentType: "text/html", body, headers }));
    await page.route(`**${SCRIPT}`, (r) => r.fulfill({ contentType: "text/javascript", body: RIBBON }));
}

test.describe("Ribbon split menu keys", () =>
{
    test("ArrowDown opens the menu into its first item, the arrows move, and Enter picks and returns focus",
        async ({ page }) =>
    {
        await serve(page);
        await page.goto(PAGE);
        const arrow = page.locator(".ribbon-split-arrow");
        await arrow.focus();
        await page.keyboard.press("ArrowDown");
        await expect(page.getByRole("menuitem", { name: "Paste as text" })).toBeFocused();
        await page.keyboard.press("ArrowDown");
        await page.keyboard.press("Enter");

        await expect(arrow).toBeFocused();
        expect(await page.evaluate(() => (window as unknown as { heard: string[] }).heard)).toEqual(["special"]);
    });
});
