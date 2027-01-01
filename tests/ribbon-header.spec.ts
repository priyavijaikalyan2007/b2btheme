/**
 * SPDX-FileCopyrightText: 2026 Priya Vijai Kalyan <priyavijai.kalyan2007@proton.me>
 * SPDX-FileCopyrightText: 2026 Outcrop Inc
 * SPDX-License-Identifier: MIT
 */
/**
 * ⚓ TESTS: the Ribbon's tab row as the page header (specs/ribbon-header.prd.md)
 *
 * What jsdom cannot see: the header's parts in one 32 px row, the app menu
 * and the app switcher opening over the panel from it, the folds taken in
 * order as the row narrows and given back as it widens, and the Tab order.
 */

import { test, expect, type Page } from "@playwright/test";

const PAGE = "/__ribbon_header.html";

/** Serves a Ribbon whose header has an AppLauncher, an app menu, a document, a customer and search. */
async function serve(page: Page): Promise<void>
{
    const body = `<!DOCTYPE html><html lang="en"><head><meta charset="utf-8">
<link rel="stylesheet" href="/css/custom.css"><link rel="stylesheet" href="/icons/bootstrap-icons.css">
<link rel="stylesheet" href="/components/ribbon/ribbon.css">
<link rel="stylesheet" href="/components/applauncher/applauncher.css">
<script src="/components/ribbon/ribbon.js"></script><script src="/components/applauncher/applauncher.js"></script>
</head><body><div id="host"></div><script>
var switcher = document.createElement("div");
switcher.id = "switcher";
var statusEl = document.createElement("span");
statusEl.textContent = "JD";
window.heard = [];
var labels = ["Home", "Insert", "Draw", "Design", "View", "Share"];
window.ribbon = createRibbon({
    tabs: labels.map(function(l) { return { id: l.toLowerCase(), label: l, groups: [] }; }),
    activeTabId: "home",
    statusBar: statusEl,
    header: {
        appSwitcher: switcher,
        app: { name: "Diagrams", menu: [
            { id: "file", label: "File", children: [{ id: "new", label: "New" }, { id: "open", label: "Open" }] },
            { id: "save", label: "Save" },
            { id: "docs", label: "Documentation", href: "/docs/" }] },
        document: { id: "doc-name", name: "Network plan", editable: true },
        tenantName: "Acme Corp",
        search: { id: "search", shortcutLabel: "Ctrl K" } } }, "host");
window.ribbon.on("controlClick", function(click) { window.heard.push(click); });
createAppLauncher({ apps: [{ id: "d", name: "Diagrams", icon: "bi bi-diagram-3" },
    { id: "c", name: "Checklists", icon: "bi bi-check2-square" }], activeAppId: "d", showTriggerLabel: false,
    size: "sm", showRecent: false, showFavorites: false }, "switcher");
</script></body></html>`;
    await page.route(`**${PAGE}`, (r) => r.fulfill({ contentType: "text/html", body }));
}

/** Whether the element the selector finds is what shows at its own centre, so nothing clips or covers it. */
function shown(page: Page, selector: string): Promise<boolean>
{
    return page.evaluate((sel) =>
    {
        const el = document.querySelector(sel) as Element;
        const r = el.getBoundingClientRect();
        const hit = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2);
        return hit !== null && el.contains(hit);
    }, selector);
}

/** The folds the row has taken, by name, and "more" when tabs have folded into More. */
function folds(page: Page): Promise<string[]>
{
    return page.evaluate(() =>
    {
        const taken = Array.from((document.querySelector(".ribbon-tabbar") as Element).classList)
            .filter((c) => c.startsWith("ribbon-fold-")).map((c) => c.replace("ribbon-fold-", ""));
        const more = (document.querySelector(".ribbon-tab-more") as HTMLElement).offsetWidth > 0;
        return more ? [...taken, "more"] : taken;
    });
}

test.describe("Ribbon header", () =>
{
    test.beforeEach(async ({ page }) =>
    {
        await page.setViewportSize({ width: 1440, height: 500 });
        await serve(page);
        await page.goto(PAGE);
    });

    test("the header parts sit in one 36 px row with 8 px at each end, each 30 px tall or less", async ({ page }) =>
    {
        const sizes = await page.evaluate(() =>
        {
            const bar = document.querySelector(".ribbon-tabbar") as Element;
            const row = bar.getBoundingClientRect();
            const style = getComputedStyle(bar);
            const parts = [".applauncher-trigger", ".ribbon-header-app .ribbon-menu-trigger",
                ".ribbon-header-document-name", ".ribbon-header-tenant", ".ribbon-header-search"];
            const fits = parts.filter((sel) =>
            {
                const r = (document.querySelector(sel) as Element).getBoundingClientRect();
                return r.height <= 30 && r.top >= row.top && r.bottom <= row.bottom;
            });
            return { row: Math.round(row.height), ends: [style.paddingLeft, style.paddingRight], fits: fits.length };
        });
        expect(sizes).toEqual({ row: 36, ends: ["8px", "8px"], fits: 5 });
    });

    test("the app menu, the document name and the search button sit at the middle of the row", async ({ page }) =>
    {
        // A logo makes the trigger sit on a line of text taller than itself, as in the apps (#460).
        await page.evaluate(() => (window as unknown as { ribbon: { setHeader(c: object): void } }).ribbon.setHeader(
            { app: { name: "Diagrams", logo: "data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg'/%3E",
                menu: [{ id: "save", label: "Save" }] } }));
        const off = await page.evaluate(() =>
        {
            // The middle of the row's content box, above its 1 px bottom border.
            const bar = document.querySelector(".ribbon-tabbar") as Element;
            const row = bar.getBoundingClientRect();
            const middle = row.top + (row.height - 1) / 2;
            const parts = [".ribbon-header-app .ribbon-menu-trigger", ".ribbon-header-document-name",
                ".ribbon-header-search"];
            const trigger = document.querySelector(parts[0]) as Element;
            return {
                off: parts.filter((sel) =>
                {
                    const r = (document.querySelector(sel) as Element).getBoundingClientRect();
                    return Math.abs(r.top + r.height / 2 - middle) > 0.5;
                }),
                // As tall as the search button, so their hover backgrounds match.
                trigger: Math.round(trigger.getBoundingClientRect().height),
            };
        });
        expect(off).toEqual({ off: [], trigger: 28 });
    });

    test("the app icon is 20 px square at the middle of the trigger and stays out of its name", async ({ page }) =>
    {
        await page.evaluate(() => (window as unknown as { ribbon: { setHeader(c: object): void } }).ribbon.setHeader(
            { app: { name: "Diagrams", icon: "bi bi-diagram-3", menu: [{ id: "save", label: "Save" }] } }));
        const box = await page.evaluate(() =>
        {
            const trigger = (document.querySelector(".ribbon-header-app .ribbon-menu-trigger") as Element)
                .getBoundingClientRect();
            const icon = (document.querySelector(".ribbon-header-app-icon") as Element).getBoundingClientRect();
            return { width: icon.width, height: icon.height,
                centred: Math.abs(icon.top + icon.height / 2 - (trigger.top + trigger.height / 2)) <= 0.5 };
        });
        expect(box).toEqual({ width: 20, height: 20, centred: true });
        await expect(page.getByRole("menuitem", { name: "Diagrams", exact: true })).toBeVisible();
    });

    test("the app menu opens over the panel and its submenu opens beside it", async ({ page }) =>
    {
        await page.getByRole("menuitem", { name: "Diagrams" }).click();
        await expect(page.getByRole("menuitem", { name: "Save" })).toBeVisible();
        expect(await shown(page, ".ribbon-header-app .ribbon-menu-dropdown")).toBe(true);

        await page.keyboard.press("ArrowDown");
        await page.keyboard.press("ArrowRight");
        await expect(page.getByRole("menuitem", { name: "New" })).toBeFocused();
        expect(await shown(page, ".ribbon-header-app .ribbon-menu-submenu")).toBe(true);
    });

    test("the app switcher opens over the panel from the row", async ({ page }) =>
    {
        await page.locator(".applauncher-trigger").click();
        await expect(page.getByText("Checklists")).toBeVisible();
        expect(await shown(page, ".applauncher-dropdown")).toBe(true);
    });

    test("as the row narrows the header folds in order, and unfolds as it widens", async ({ page }) =>
    {
        const seen: string[][] = [];
        for (const width of [1440, 820, 600, 420, 1440])
        {
            await page.setViewportSize({ width, height: 500 });
            await page.waitForTimeout(400);
            seen.push(await folds(page));
        }
        expect(seen).toEqual([[], ["tenant", "search"], ["tenant", "search", "more"],
            ["tenant", "search", "document", "app-name", "more"], []]);
    });

    test("the header folds when its start grows after the first fit", async ({ page }) =>
    {
        // #455. A host part in the header's start, here the app switcher, can change width after the first fit.
        await page.waitForTimeout(400);
        const before = await folds(page);
        await page.evaluate(() =>
        {
            const wide = document.createElement("span");
            wide.style.cssText = "display: inline-block; width: 700px";
            (document.getElementById("switcher") as Element).appendChild(wide);
        });
        await page.waitForTimeout(400);
        const after = await folds(page);
        const scrolls = await page.evaluate(() =>
        {
            const list = document.querySelector("[role=tablist]") as HTMLElement;
            return list.scrollWidth - list.clientWidth > 1;
        });

        expect({ before, tenant: after.includes("tenant"), scrolls })
            .toEqual({ before: [], tenant: true, scrolls: false });
    });

    test("Tab moves through the row in order", async ({ page }) =>
    {
        const order: string[] = [];
        for (let i = 0; i < 10; i++)
        {
            await page.keyboard.press("Tab");
            order.push(await page.evaluate(() =>
            {
                const el = document.activeElement as HTMLElement;
                return el.getAttribute("aria-label") ?? el.textContent?.trim() ?? "";
            }));
        }
        expect(order.slice(1)).toEqual(["Diagrams", "Rename Network plan", "Home", "Insert", "Draw", "Design",
            "View", "Share", "Search"]);
    });

    test("renaming the document reports the new name", async ({ page }) =>
    {
        await page.getByRole("button", { name: "Rename Network plan" }).click();
        await page.getByRole("textbox", { name: "Document name" }).fill("Network plan 2");
        await page.keyboard.press("Enter");

        await expect(page.getByRole("button", { name: "Rename Network plan 2" })).toBeFocused();
        expect(await page.evaluate(() => (window as unknown as { heard: unknown[] }).heard))
            .toEqual([{ controlId: "doc-name", value: "Network plan 2" }]);
    });
});
