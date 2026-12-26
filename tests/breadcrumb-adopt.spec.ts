/**
 * SPDX-FileCopyrightText: 2026 Priya Vijai Kalyan <priyavijai.kalyan2007@proton.me>
 * SPDX-FileCopyrightText: 2026 Outcrop Inc
 * SPDX-License-Identifier: MIT
 */
/**
 * ⚓ TESTS: Breadcrumb adopt mode (end to end)
 *
 * A static page's breadcrumb, as a site's build writes it, adopted under a
 * strict Content-Security-Policy: the script adds a click and an actions
 * caret, and replaces no node.
 */

import { test, expect, type Page } from "@playwright/test";

const PAGE = "/__breadcrumb_static.html";
const SCRIPT = "/__breadcrumb_adopt.js";

const NAV = `<nav class="breadcrumb-nav" aria-label="Breadcrumb"><ol class="breadcrumb">
<li class="breadcrumb-item"><a class="breadcrumb-nav-link" href="#home"><span>Home</span></a></li>
<li class="breadcrumb-item"><a class="breadcrumb-nav-link" href="#platform"><span>Platform</span></a></li>
<li class="breadcrumb-item active" aria-current="page"><span class="breadcrumb-nav-terminal"><span>Explorer</span>
</span></li></ol></nav>`;

const ADOPT = `window.heard = [];
var bc = createBreadcrumb({ container: document.getElementById("path"), adopt: true,
    actions: [{ id: "copy", label: "Copy link" }] });
bc.on("itemClick", function(p) { window.heard.push(p.item.label); });`;

/** Serves the static page and the script that adopts its breadcrumb. */
async function serve(page: Page): Promise<void>
{
    const headers = { "Content-Security-Policy": "script-src 'self'" };
    const scripts = `<script src="/components/breadcrumb/breadcrumb.js" defer></script>
<script src="${SCRIPT}" defer></script>`;
    const body = `<!DOCTYPE html><html lang="en"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<link rel="stylesheet" href="/css/custom.css"><link rel="stylesheet" href="/components/breadcrumb/breadcrumb.css">
${scripts}</head><body><main><div id="path">${NAV}</div></main></body></html>`;
    await page.route(`**${PAGE}`, (r) => r.fulfill({ contentType: "text/html", body, headers }));
    await page.route(`**${SCRIPT}`, (r) => r.fulfill({ contentType: "text/javascript", body: ADOPT }));
}

test.describe("Breadcrumb adopt mode", () =>
{
    test("adopting keeps the one nav the page sent, adds the caret, and a click sends itemClick", async ({ page }) =>
    {
        await serve(page);
        await page.goto(PAGE);
        await page.waitForFunction(() => Array.isArray((window as unknown as { heard?: unknown[] }).heard));
        await page.locator("a[href='#platform']").click();

        await expect(page.locator("#path nav")).toHaveCount(1);
        await expect(page.locator("#path li.active .breadcrumb-nav-actions-caret")).toHaveCount(1);
        expect(await page.evaluate(() => (window as unknown as { heard: string[] }).heard)).toEqual(["Platform"]);
    });
});
