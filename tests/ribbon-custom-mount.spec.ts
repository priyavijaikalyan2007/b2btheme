/**
 * SPDX-FileCopyrightText: 2026 Priya Vijai Kalyan <priyavijai.kalyan2007@proton.me>
 * SPDX-FileCopyrightText: 2026 Outcrop Inc
 * SPDX-License-Identifier: MIT
 */
/**
 * ⚓ TESTS: the Ribbon custom control mount(container) (end to end)
 *
 * A component created by element id is hosted through mount, which runs
 * once its container is in the page.
 */

import { test, expect, type Page } from "@playwright/test";

const PAGE = "/__ribbon_mount.html";
const SCRIPT = "/__ribbon_mount.js";

const RIBBON = `createRibbon({
    tabs: [{ id: "view", label: "View", groups: [{ id: "g", label: "Page", controls: [
        { type: "custom", id: "margin", label: "Margin", mount: function(container) {
            var field = createNumberInput(container.id, { value: 12, unit: "mm", ariaLabel: "Margin" });
            return function() { field.destroy(); };
        } }
    ] }] }]
}, "ribbon");`;

/** Serves a page with a ribbon that hosts a NumberInput through mount. */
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

test.describe("Ribbon custom control", () =>
{
    test("mount hosts a component created by element id", async ({ page }) =>
    {
        await serve(page);
        await page.goto(PAGE);

        await expect(page.locator("#ribbon .ribbon-custom-mount").getByRole("spinbutton", { name: "Margin" }))
            .toHaveCount(1);
    });
});
