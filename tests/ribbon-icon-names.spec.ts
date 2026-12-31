/**
 * SPDX-FileCopyrightText: 2026 Priya Vijai Kalyan <priyavijai.kalyan2007@proton.me>
 * SPDX-FileCopyrightText: 2026 Outcrop Inc
 * SPDX-License-Identifier: MIT
 */
/**
 * ⚓ TESTS: a Ribbon icon stays out of its control's name (#450, apps report of 31 December 2026)
 *
 * An icon font draws its glyph as content, and the browser counts it in the name of a control named by its
 * content. jsdom computes no names, so this asks Chromium: a control with an icon is found by its label alone.
 */

import { test, expect, type Page } from "@playwright/test";

const PAGE = "/__ribbon_icon_names.html";

/** Serves a Ribbon with icons in a menu, in a split button's menu and on a button with no tooltip. */
async function serve(page: Page): Promise<void>
{
    const body = `<!DOCTYPE html><html lang="en"><head><meta charset="utf-8">
<link rel="stylesheet" href="/css/custom.css"><link rel="stylesheet" href="/icons/bootstrap-icons.css">
<link rel="stylesheet" href="/components/ribbon/ribbon.css"><script src="/components/ribbon/ribbon.js"></script>
</head><body><div id="host"></div><script>
createRibbon({
    menuBar: [{ id: "edit", label: "Edit", items: [{ id: "copy", label: "Copy", icon: "bi bi-copy" }] }],
    tabs: [{ id: "home", label: "Home", groups: [{ id: "clip", label: "Clipboard", controls: [
        { type: "button", id: "paste", label: "Paste", icon: "bi bi-clipboard" },
        { type: "split-button", id: "save", label: "Save", icon: "bi bi-save", tooltip: "Save",
          menuItems: [{ id: "save-as", label: "Save as", icon: "bi bi-files" }] }] }] }],
    activeTabId: "home" }, "host");
</script></body></html>`;
    await page.route(`**${PAGE}`, (r) => r.fulfill({ contentType: "text/html", body }));
}

test.describe("Ribbon icon names", () =>
{
    test.beforeEach(async ({ page }) =>
    {
        await serve(page);
        await page.goto(PAGE);
    });

    test("a menu entry with an icon is named by its label alone", async ({ page }) =>
    {
        await page.getByRole("menuitem", { name: "Edit", exact: true }).click();

        await expect(page.getByRole("menuitem", { name: "Copy", exact: true })).toBeVisible();
    });

    test("a split button menu item with an icon is named by its label alone", async ({ page }) =>
    {
        await page.getByRole("button", { name: "Save options", exact: true }).click();

        await expect(page.getByRole("menuitem", { name: "Save as", exact: true })).toBeVisible();
    });

    test("a button with an icon and no tooltip is named by its label alone", async ({ page }) =>
    {
        await expect(page.getByRole("button", { name: "Paste", exact: true })).toBeVisible();
    });
});
