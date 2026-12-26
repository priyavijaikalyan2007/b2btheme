/**
 * SPDX-FileCopyrightText: 2026 Priya Vijai Kalyan <priyavijai.kalyan2007@proton.me>
 * SPDX-FileCopyrightText: 2026 Outcrop Inc
 * SPDX-License-Identifier: MIT
 */
/**
 * ⚓ TESTS: StatusBadge adopt mode (end to end)
 *
 * A static page's badges, as a site's build writes them inside its text: one
 * left alone, which never pulses, and one adopted under a strict
 * Content-Security-Policy, which becomes clickable without being replaced.
 */

import { test, expect, type Page } from "@playwright/test";

const PAGE = "/__statusbadge_static.html";
const SCRIPT = "/__statusbadge_adopt.js";

/** A badge as the README writes it, with a label of the page's own. */
const badge = (status: string, label: string): string => `<span class="statusbadge statusbadge-md statusbadge-${status}
statusbadge-indicator" role="status" aria-label="Status: ${label}"><span class="statusbadge-dot"></span><span
class="statusbadge-label">${label}</span></span>`;

const ADOPT = `window.heard = [];
var b = createStatusBadge("mcp", { adopt: true, clickable: true });
b.on("click", function(label) { window.heard.push(label); });`;

/** Serves the static page and the script that adopts its second badge. */
async function serve(page: Page): Promise<void>
{
    const headers = { "Content-Security-Policy": "script-src 'self'" };
    const body = `<!DOCTYPE html><html lang="en"><head><meta charset="utf-8">
<link rel="stylesheet" href="/css/custom.css"><link rel="stylesheet" href="/components/statusbadge/statusbadge.css">
<script src="/components/statusbadge/statusbadge.js" defer></script><script src="${SCRIPT}" defer></script></head>
<body><main><p id="diagrams">Diagrams ${badge("operational", "Shipped")}</p>
<p id="mcp">MCP ${badge("in-progress", "Coming soon")}</p></main></body></html>`;
    await page.route(`**${PAGE}`, (r) => r.fulfill({ contentType: "text/html", body, headers }));
    await page.route(`**${SCRIPT}`, (r) => r.fulfill({ contentType: "text/javascript", body: ADOPT }));
}

test.describe("StatusBadge adopt mode", () =>
{
    test("the adopted badge stays the one the page sent and becomes clickable, and neither pulses", async ({ page }) =>
    {
        await serve(page);
        await page.goto(PAGE);
        await page.waitForFunction(() => Array.isArray((window as unknown as { heard?: unknown[] }).heard));
        await page.getByRole("button", { name: "Status: Coming soon" }).click();
        const animations = await page.evaluate(() => Array.from(document.querySelectorAll(".statusbadge-dot"))
            .map(d => getComputedStyle(d).animationName));

        await expect(page.locator("#mcp .statusbadge")).toHaveCount(1);
        expect(await page.evaluate(() => (window as unknown as { heard: string[] }).heard)).toEqual(["Coming soon"]);
        expect(animations).toEqual(["none", "none"]);
    });
});
