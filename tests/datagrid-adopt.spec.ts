/**
 * SPDX-FileCopyrightText: 2026 Priya Vijai Kalyan <priyavijai.kalyan2007@proton.me>
 * SPDX-FileCopyrightText: 2026 Outcrop Inc
 * SPDX-License-Identifier: MIT
 */
/**
 * ⚓ TESTS: DataGrid adopt mode (end to end)
 *
 * A static page's read-only table, as a site's build writes it, adopted under
 * a strict Content-Security-Policy: it becomes a grid with DataGrid's keys,
 * sorts by moving its rows, and the page never scrolls sideways.
 */

import { test, expect, type Page } from "@playwright/test";

const PAGE = "/__datagrid_static.html";
const SCRIPT = "/__datagrid_adopt.js";

const TABLE = `<div class="datagrid datagrid-striped"><div class="datagrid-scroll-container" role="region"
aria-labelledby="cap" tabindex="0" data-dui-region="datagrid:scroll-container"><table class="datagrid-table">
<caption id="cap">Subprocessors</caption><thead><tr><th scope="col">Name</th><th scope="col">Location</th></tr></thead>
<tbody><tr><td>Example Hosting</td><td>United States</td></tr><tr><td>Sample Mail</td><td>Ireland</td></tr>
<tr><td>Demo Analytics</td><td>Germany</td></tr></tbody></table></div></div>`;

/** Serves the static page and the script that adopts its table. */
async function serve(page: Page): Promise<void>
{
    const headers = { "Content-Security-Policy": "script-src 'self'" };
    const body = `<!DOCTYPE html><html lang="en"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<link rel="stylesheet" href="/css/custom.css"><link rel="stylesheet" href="/components/datagrid/datagrid.css">
<script src="/components/datagrid/datagrid.js" defer></script><script src="${SCRIPT}" defer></script></head>
<body><main id="tables">${TABLE}</main></body></html>`;
    await page.route(`**${PAGE}`, (r) => r.fulfill({ contentType: "text/html", body, headers }));
    await page.route(`**${SCRIPT}`, (r) => r.fulfill({ contentType: "text/javascript",
        body: "createDataGrid({ adopt: true }, \"tables\");" }));
}

/** The first column's text, top to bottom. */
function names(page: Page): Promise<string[]>
{
    return page.locator("tbody tr td:first-child").allInnerTexts();
}

test.describe("DataGrid adopt mode", () =>
{
    test("the static table becomes a grid, a header sorts it by moving its rows, and the keys move the focus",
        async ({ page }) =>
    {
        await serve(page);
        await page.goto(PAGE);
        const grid = page.getByRole("grid", { name: "Subprocessors" });
        await expect(grid).toHaveCount(1);
        await page.getByRole("columnheader", { name: "Location" }).click();
        const sorted = await names(page);
        await page.getByRole("columnheader", { name: "Name" }).focus();
        await page.keyboard.press("ArrowDown");

        // Germany, Ireland, United States.
        expect(sorted).toEqual(["Demo Analytics", "Sample Mail", "Example Hosting"]);
        await expect(page.getByRole("columnheader", { name: "Location" })).toHaveAttribute("aria-sort", "ascending");
        await expect(page.locator("td:focus")).toHaveText("Demo Analytics");
    });

    test.describe("at 320 pixels", () =>
    {
        test.use({ viewport: { width: 320, height: 800 } });

        test("the adopted grid keeps the page from scrolling sideways", async ({ page }) =>
        {
            await serve(page);
            await page.goto(PAGE);
            await expect(page.getByRole("grid")).toHaveCount(1);
            const overflow = await page.evaluate(() =>
                document.documentElement.scrollWidth - document.documentElement.clientWidth);

            expect(overflow).toBeLessThanOrEqual(0);
        });
    });
});
