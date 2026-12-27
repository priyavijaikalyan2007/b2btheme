/**
 * SPDX-FileCopyrightText: 2026 Priya Vijai Kalyan <priyavijai.kalyan2007@proton.me>
 * SPDX-FileCopyrightText: 2026 Outcrop Inc
 * SPDX-License-Identifier: MIT
 */
/**
 * ⚓ TESTS: the Ribbon number control (#338, end to end)
 *
 * An emptied number field reports nothing, never 0, and a typed number
 * reports that number. The control is built on NumberInput.
 */

import { test, expect, type Page } from "@playwright/test";

const PAGE = "/__ribbon_number.html";
const SCRIPT = "/__ribbon_number.js";

const RIBBON = `window.heard = [];
createRibbon({
    tabs: [{ id: "view", label: "View", groups: [{ id: "zoom", label: "Zoom", controls: [
        { type: "number", id: "zoom", label: "Zoom", value: 100, min: 25, max: 400, step: 25, suffix: "%",
          onChange: function(v) { window.heard.push(v); } }
    ] }] }]
}, "ribbon");`;

/** Serves a page with a ribbon that holds one number control. */
async function serve(page: Page): Promise<void>
{
    const headers = { "Content-Security-Policy": "script-src 'self'" };
    const body = `<!DOCTYPE html><html lang="en"><head><meta charset="utf-8">
<link rel="stylesheet" href="/css/custom.css"><link rel="stylesheet" href="/icons/bootstrap-icons.css">
<link rel="stylesheet" href="/components/numberinput/numberinput.css">
<link rel="stylesheet" href="/components/ribbon/ribbon.css">
<script src="/components/numberinput/numberinput.js" defer></script>
<script src="/components/ribbon/ribbon.js" defer></script><script src="${SCRIPT}" defer></script></head>
<body><div id="ribbon"></div></body></html>`;
    await page.route(`**${PAGE}`, (r) => r.fulfill({ contentType: "text/html", body, headers }));
    await page.route(`**${SCRIPT}`, (r) => r.fulfill({ contentType: "text/javascript", body: RIBBON }));
}

test.describe("Ribbon number control", () =>
{
    test("an emptied field reports nothing, and a typed number reports that number", async ({ page }) =>
    {
        await serve(page);
        await page.goto(PAGE);
        const field = page.locator("[data-control-id=\"zoom\"] input").first();
        await field.fill("");
        await field.press("Enter");
        const afterEmpty = await page.evaluate(() => (window as unknown as { heard: number[] }).heard.slice());
        await field.fill("150");
        await field.press("Enter");

        expect(afterEmpty).toEqual([]);
        await expect(field).toHaveAccessibleName("Zoom");
        expect(await page.evaluate(() => (window as unknown as { heard: number[] }).heard)).toEqual([150]);
    });
});
