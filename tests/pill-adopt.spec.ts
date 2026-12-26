/**
 * SPDX-FileCopyrightText: 2026 Priya Vijai Kalyan <priyavijai.kalyan2007@proton.me>
 * SPDX-FileCopyrightText: 2026 Outcrop Inc
 * SPDX-License-Identifier: MIT
 */
/**
 * ⚓ TESTS: Pill adopt mode (end to end)
 *
 * A static page's pill, as a site's build writes it inside its text, adopted
 * under a strict Content-Security-Policy: it becomes clickable without being
 * replaced.
 */

import { test, expect, type Page } from "@playwright/test";

const PAGE = "/__pill_static.html";
const SCRIPT = "/__pill_adopt.js";

const PILL = `<span class="pill pill-blue pill-md" role="status" aria-label="Coming soon"><span class="pill-label">
Coming soon</span></span>`;

const ADOPT = `window.heard = [];
var p = createPill({ adopt: true, container: document.getElementById("mcp"), clickable: true });
p.on("click", function(label) { window.heard.push(label); });`;

/** Serves the static page and the script that adopts its pill. */
async function serve(page: Page): Promise<void>
{
    const headers = { "Content-Security-Policy": "script-src 'self'" };
    const body = `<!DOCTYPE html><html lang="en"><head><meta charset="utf-8">
<link rel="stylesheet" href="/css/custom.css"><link rel="stylesheet" href="/components/pill/pill.css">
<script src="/components/pill/pill.js" defer></script><script src="${SCRIPT}" defer></script></head>
<body><main><p id="mcp">MCP ${PILL}</p></main></body></html>`;
    await page.route(`**${PAGE}`, (r) => r.fulfill({ contentType: "text/html", body, headers }));
    await page.route(`**${SCRIPT}`, (r) => r.fulfill({ contentType: "text/javascript", body: ADOPT }));
}

test.describe("Pill adopt mode", () =>
{
    test("the adopted pill stays the one the page sent, and a click and Enter send its label", async ({ page }) =>
    {
        await serve(page);
        await page.goto(PAGE);
        await page.waitForFunction(() => Array.isArray((window as unknown as { heard?: unknown[] }).heard));
        const pill = page.locator("#mcp .pill");
        await pill.click();
        await pill.focus();
        await page.keyboard.press("Enter");

        await expect(page.locator("#mcp .pill")).toHaveCount(1);
        expect(await page.evaluate(() => (window as unknown as { heard: string[] }).heard))
            .toEqual(["Coming soon", "Coming soon"]);
    });

    test("a pill appears at once, with no entrance animation", async ({ page }) =>
    {
        await serve(page);
        await page.goto(PAGE);
        const animation = await page.locator("#mcp .pill").evaluate((el) => getComputedStyle(el).animationName);

        expect(animation).toBe("none");
    });
});
