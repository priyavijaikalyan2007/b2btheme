/**
 * SPDX-FileCopyrightText: 2026 Priya Vijai Kalyan <priyavijai.kalyan2007@proton.me>
 * SPDX-FileCopyrightText: 2026 Outcrop Inc
 * SPDX-License-Identifier: MIT
 */
/**
 * ⚓ TESTS: the Ribbon split button remembers the last choice (end to end)
 *
 * A pick from the menu becomes the main part, and a click on the main part
 * then runs it, with the checked options.
 */

import { test, expect, type Page } from "@playwright/test";

const PAGE = "/__ribbon_split.html";
const SCRIPT = "/__ribbon_split.js";

const RIBBON = `window.heard = [];
var ribbon = createRibbon({
    tabs: [{ id: "file", label: "File", groups: [{ id: "out", label: "Output", controls: [
        { type: "split-button", id: "export", label: "Export", rememberLast: true,
          menuItems: [{ id: "pdf", label: "PDF", icon: "bi bi-filetype-pdf" },
              { id: "docx", label: "Word", icon: "bi bi-filetype-docx" }],
          options: [{ id: "comments", label: "With comments" }] }
    ] }] }]
}, "ribbon");
ribbon.on("controlClick", function(p) { window.heard.push(p); });`;

/** Serves a page with a ribbon that holds one remembering split button. */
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

test.describe("Ribbon split button", () =>
{
    test("a pick becomes the main part, which then runs it with the checked options", async ({ page }) =>
    {
        await serve(page);
        await page.goto(PAGE);
        const arrow = page.locator(".ribbon-split-arrow");
        await arrow.click();
        await page.getByRole("menuitemcheckbox", { name: "With comments" }).click();
        await arrow.click();
        await page.getByRole("menuitemradio", { name: "Word" }).click();
        await page.locator(".ribbon-split-primary").click();

        await expect(page.locator(".ribbon-split-primary")).toHaveAccessibleName("Word");
        expect(await page.evaluate(() => (window as unknown as { heard: unknown[] }).heard)).toEqual([
            { controlId: "export", value: "comments", options: ["comments"] },
            { controlId: "export", value: "docx", options: ["comments"] },
            { controlId: "export", value: "docx", options: ["comments"] }]);
    });
});
