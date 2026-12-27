/**
 * SPDX-FileCopyrightText: 2026 Priya Vijai Kalyan <priyavijai.kalyan2007@proton.me>
 * SPDX-FileCopyrightText: 2026 Outcrop Inc
 * SPDX-License-Identifier: MIT
 */
/**
 * ⚓ TESTS: DataGrid sorting from the keyboard (#396, end to end)
 *
 * A rendered grid's header row is part of the grid: Tab reaches the grid,
 * ArrowUp the headers, and Enter sorts, as a click does (WCAG 2.1.1).
 */

import { test, expect, type Page } from "@playwright/test";

const PAGE = "/__datagrid_keyboard.html";
const SCRIPT = "/__datagrid_keyboard.js";

const GRID = `createDataGrid({
    columns: [{ id: "name", label: "Name" }, { id: "city", label: "City" }],
    rows: [
        { id: "1", data: { name: "Example Hosting", city: "Paris" } },
        { id: "2", data: { name: "Sample Mail", city: "Austin" } },
        { id: "3", data: { name: "Demo Analytics", city: "Berlin" } }
    ],
    pageSize: 0
}, "grid");`;

/** Serves a page that renders a grid. */
async function serve(page: Page): Promise<void>
{
    const headers = { "Content-Security-Policy": "script-src 'self'" };
    const body = `<!DOCTYPE html><html lang="en"><head><meta charset="utf-8">
<link rel="stylesheet" href="/css/custom.css"><link rel="stylesheet" href="/components/datagrid/datagrid.css">
<script src="/components/datagrid/datagrid.js" defer></script><script src="${SCRIPT}" defer></script></head>
<body><main><button id="before">Before</button><div id="grid"></div></main></body></html>`;
    await page.route(`**${PAGE}`, (r) => r.fulfill({ contentType: "text/html", body, headers }));
    await page.route(`**${SCRIPT}`, (r) => r.fulfill({ contentType: "text/javascript", body: GRID }));
}

test.describe("DataGrid sorting from the keyboard", () =>
{
    test("ArrowUp reaches a header and Enter sorts by it, with focus kept on the header", async ({ page }) =>
    {
        await serve(page);
        await page.goto(PAGE);
        await expect(page.getByRole("gridcell", { name: "Example Hosting" })).toHaveCount(1);
        await page.locator("#before").focus();
        await page.keyboard.press("Tab");
        await page.keyboard.press("ArrowRight");
        await page.keyboard.press("ArrowUp");
        await page.keyboard.press("Enter");
        const cities = await page.locator(".datagrid-body .datagrid-cell[data-col-id=\"city\"]").allInnerTexts();

        expect(cities).toEqual(["Austin", "Berlin", "Paris"]);
        await expect(page.getByRole("columnheader", { name: "City" })).toHaveAttribute("aria-sort", "ascending");
        await expect(page.getByRole("columnheader", { name: "City" })).toBeFocused();
    });
});
