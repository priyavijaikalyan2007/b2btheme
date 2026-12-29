/**
 * SPDX-FileCopyrightText: 2026 Priya Vijai Kalyan <priyavijai.kalyan2007@proton.me>
 * SPDX-FileCopyrightText: 2026 Outcrop Inc
 * SPDX-License-Identifier: MIT
 */
/**
 * ⚓ TESTS: Ribbon icon sizes
 *
 * The icons are drawn for two sizes: 32 px on a large button and 16 px on every
 * other Ribbon control (owner, 28 December 2026). An icon shown at any other
 * size is scaled and blurs. A large button and a large split button must still
 * fit the 96 px panel with their 32 px icons.
 */

import { test, expect, type Page } from "@playwright/test";

const PAGE = "/__ribbon_icons.html";

/** Serves a Ribbon with each kind of control that shows an icon. */
async function serve(page: Page): Promise<void>
{
    const body = `<!DOCTYPE html><html lang="en"><head><meta charset="utf-8">
<link rel="stylesheet" href="/css/custom.css"><link rel="stylesheet" href="/icons/bootstrap-icons.css">
<link rel="stylesheet" href="/components/ribbon/ribbon.css"><script src="/components/ribbon/ribbon.js"></script>
</head><body><div id="host"></div><script>
createRibbon({
    qat: [{ id: "undo", icon: "bi bi-arrow-counterclockwise", tooltip: "Undo" }],
    menuBar: [{ id: "file", label: "File", items: [{ id: "new", label: "New", icon: "bi bi-file-earmark" }] }],
    tabs: [{ id: "home", label: "Home", groups: [
        { id: "big", label: "Large", controls: [
            { type: "button", id: "paste", label: "Paste", icon: "bi bi-clipboard", size: "large" },
            { type: "split-button", id: "shapes", label: "Shapes", icon: "bi bi-square", size: "large",
                menuItems: [{ id: "circle", label: "Circle", icon: "bi bi-circle" }] }] },
        { id: "small", label: "Small", controls: [
            { type: "button", id: "cut", label: "Cut", icon: "bi bi-scissors", size: "small" },
            { type: "button", id: "copy", label: "Copy", icon: "bi bi-files", size: "mini" },
            { type: "label", id: "zoom", text: "Zoom", icon: "bi bi-zoom-in" }] }] }],
    activeTabId: "home" }, "host");
</script></body></html>`;
    await page.route(`**${PAGE}`, (r) => r.fulfill({ contentType: "text/html", body }));
}

/** The computed font size of the icon the selector finds, in pixels. */
function iconSize(page: Page, selector: string): Promise<string>
{
    return page.locator(selector).first().evaluate((el) => getComputedStyle(el).fontSize);
}

test.describe("Ribbon icon sizes", () =>
{
    test.beforeEach(async ({ page }) =>
    {
        await page.setViewportSize({ width: 1280, height: 600 });
        await serve(page);
        await page.goto(PAGE);
    });

    test("a large button and a large split button draw their icons at 32 px", async ({ page }) =>
    {
        expect(await iconSize(page, ".ribbon-btn-large .ribbon-btn-icon")).toBe("32px");
        expect(await iconSize(page, ".ribbon-split-large .ribbon-btn-icon")).toBe("32px");
    });

    test("small and mini buttons, labels and the quick access toolbar draw their icons at 16 px", async ({ page }) =>
    {
        expect(await iconSize(page, ".ribbon-btn-small .ribbon-btn-icon")).toBe("16px");
        expect(await iconSize(page, ".ribbon-btn-mini .ribbon-btn-icon")).toBe("16px");
        expect(await iconSize(page, ".ribbon-label-ctrl i")).toBe("16px");
        expect(await iconSize(page, ".ribbon-qat-btn i")).toBe("16px");
    });

    test("menu items draw their icons at 16 px", async ({ page }) =>
    {
        await page.locator(".ribbon-menu-trigger", { hasText: "File" }).click();
        expect(await iconSize(page, ".ribbon-menu-entry-icon")).toBe("16px");
        await page.keyboard.press("Escape");
        await page.locator(".ribbon-split-large .ribbon-split-arrow").click();
        expect(await iconSize(page, ".ribbon-split-menu-item i:not(.ribbon-split-menu-check)")).toBe("16px");
    });

    test("large buttons with 32 px icons stay inside their group", async ({ page }) =>
    {
        const overflow = await page.evaluate(() =>
        {
            const content = (document.querySelector(".ribbon-group-content") as Element).getBoundingClientRect();
            const large = Array.from(document.querySelectorAll(".ribbon-btn-large, .ribbon-split-large"));
            const lowest = Math.max(...large.flatMap((el) =>
                Array.from(el.querySelectorAll("*")).map((child) => child.getBoundingClientRect().bottom)));
            return Math.round(lowest - content.bottom);
        });
        expect(overflow).toBeLessThanOrEqual(0);
    });
});
