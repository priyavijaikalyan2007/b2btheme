/**
 * SPDX-FileCopyrightText: 2026 Priya Vijai Kalyan <priyavijai.kalyan2007@proton.me>
 * SPDX-FileCopyrightText: 2026 Outcrop Inc
 * SPDX-License-Identifier: MIT
 */
/**
 * ⚓ TESTS: a RibbonBuilder icon stays out of its button's name (#464, following the Ribbon's #450)
 *
 * An icon font draws its glyph as content, and the browser counts it in the name of a button named by its
 * content. jsdom computes no names, so this asks Chromium: a toolbar button is found by its label alone, and the
 * Pick icon button, which has no text, is named by its title.
 */

import { test, expect, type Page } from "@playwright/test";

const PAGE = "/__ribbonbuilder_icon_names.html";

/** Serves a RibbonBuilder with one tab, one group and one button. */
async function serve(page: Page): Promise<void>
{
    const body = `<!DOCTYPE html><html lang="en"><head><meta charset="utf-8">
<link rel="stylesheet" href="/css/custom.css"><link rel="stylesheet" href="/icons/bootstrap-icons.css">
<link rel="stylesheet" href="/components/ribbon/ribbon.css">
<link rel="stylesheet" href="/components/ribbonbuilder/ribbonbuilder.css">
<script src="/components/ribbon/ribbon.js"></script><script src="/components/ribbonbuilder/ribbonbuilder.js"></script>
</head><body><div id="host"></div><script>
createRibbonBuilder({ initialConfig: { tabs: [{ id: "home", label: "Home", groups: [{ id: "clip",
    label: "Clipboard", controls: [{ type: "button", id: "paste", label: "Paste", icon: "bi bi-clipboard" }] }] }] } },
    "host");
</script></body></html>`;
    await page.route(`**${PAGE}`, (r) => r.fulfill({ contentType: "text/html", body }));
}

test.describe("RibbonBuilder icon names", () =>
{
    test.beforeEach(async ({ page }) =>
    {
        await serve(page);
        await page.goto(PAGE);
    });

    test("each toolbar button is named by its label alone", async ({ page }) =>
    {
        const found = await Promise.all(["Add Tab", "Add Group", "Add Control", "Delete", "Move Up", "Move Down"]
            .map((name) => page.getByRole("button", { name, exact: true }).count()));

        expect(found).toEqual([1, 1, 1, 1, 1, 1]);
    });

    test("the Pick icon button is named by its title", async ({ page }) =>
    {
        // Open the tab and the group in the tree, then pick the button, so its properties show.
        await page.locator(".ribbonbuilder-tree-row", { hasText: "Home" }).locator(".bi-chevron-right").click();
        await page.locator(".ribbonbuilder-tree-row", { hasText: "Clipboard" }).locator(".bi-chevron-right").click();
        await page.locator(".ribbonbuilder-tree-row", { hasText: "Paste" }).click();

        await expect(page.getByRole("button", { name: "Pick icon", exact: true })).toHaveCount(1);
    });
});
