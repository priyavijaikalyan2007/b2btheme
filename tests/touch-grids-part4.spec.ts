/**
 * SPDX-FileCopyrightText: 2026 Priya Vijai Kalyan <priyavijai.kalyan2007@proton.me>
 * SPDX-License-Identifier: MIT
 */
/**
 * ⚓ TESTS: grids, trees and lists on a touch screen, part 4 of 4: selection and the rest (#181)
 *
 * jsdom has no layout, so these run in a browser:
 *   - with a touch screen, "multi" selection gives DataGrid a checkbox column and TreeGrid a checkbox on each row,
 *     and two taps select two rows (TOUCH_EXPERIENCE.md section 6.4);
 *   - with a touch screen, the targets in DataGrid, TreeGrid, PermissionMatrix, AuditLogViewer, LogConsole and
 *     RelationshipManager are 44 CSS pixels (section 7). Each selector must match a drawn element;
 *   - with a mouse, "multi" shows no checkbox, so a desktop grid keeps its look.
 */

import { expect, test, type Page } from "@playwright/test";

/** The drawn elements under each selector, and those smaller than 44px each way, or high when asked. */
async function measure(page: Page, selectors: string[], tall: boolean)
{
    return page.evaluate(({ sels, onlyHeight }) => sels.map((sel) =>
    {
        const drawn = Array.from(document.querySelectorAll<HTMLElement>(sel))
            .filter((e) => e.getClientRects().length > 0 && getComputedStyle(e).visibility !== "hidden");
        const small = drawn.map((e) => e.getBoundingClientRect())
            .filter((b) => b.height < 43.5 || (!onlyHeight && b.width < 43.5))
            .map((b) => `${Math.round(b.width)}x${Math.round(b.height)}`);
        return { sel, drawn: drawn.length, small };
    }), { sels: selectors, onlyHeight: tall });
}

/** Fails on a selector that matches nothing drawn, or on any element below 44px. */
async function expect44(page: Page, square: string[], tall: string[]): Promise<void>
{
    const found = [...await measure(page, square, false), ...await measure(page, tall, true)];
    expect(found.filter((f) => f.drawn === 0).map((f) => f.sel)).toEqual([]);
    expect(found.filter((f) => f.small.length > 0)).toEqual([]);
}

/** Mounts a DataGrid with "multi" selection at the top of the DataGrid demo page. */
async function mountMultiDataGrid(page: Page): Promise<void>
{
    await page.goto("/demo/components/datagrid.html");
    await page.evaluate(() =>
    {
        const div = document.createElement("div");
        div.id = "dg-multi-under-test";
        document.body.prepend(div);
        const rows = ["Acme", "Beta", "Gamma", "Delta"].map((name, i) => ({ id: `r${i}`, data: { name } }));
        (window as unknown as { createDataGrid: (o: object, id: string) => void }).createDataGrid(
            { columns: [{ id: "name", label: "Company", width: 200 }], rows, selectable: "multi" },
            "dg-multi-under-test");
    });
}

const ROOT = "#dg-multi-under-test";

test.describe("with a touch screen", () =>
{
    test.use({ hasTouch: true });

    test("datagrid: multi shows a checkbox column, two taps select two rows, and the targets are 44px",
        async ({ page }) =>
        {
            await mountMultiDataGrid(page);
            const cells = page.locator(`${ROOT} .datagrid-body .datagrid-checkbox-cell`);
            await expect(cells).toHaveCount(4);

            await cells.nth(0).tap();
            await cells.nth(2).tap();
            await expect(page.locator(`${ROOT} .datagrid-row-selected`)).toHaveCount(2);
            await expect(page.locator(`${ROOT} .datagrid-body .datagrid-checkbox:checked`)).toHaveCount(2);

            await expect44(page, [`${ROOT} .datagrid-checkbox-cell`],
                [`${ROOT} .datagrid-row`, `${ROOT} .datagrid-header-cell`]);
            await expect44(page, ["#dg-demo-full .datagrid-pagination-btn"],
                ["#dg-demo-full .datagrid-filter-input", "#dg-demo-full .datagrid-pagination-size"]);
        });

    test("treegrid: multi puts a checkbox on each row, and two taps select two rows", async ({ page }) =>
    {
        await page.goto("/demo/components/treegrid.html");
        const grid = "#treegrid-demo-tasks";
        const checks = page.locator(`${grid} .treegrid-body .treegrid-row-check`);
        await expect(checks.first()).toBeVisible();

        await checks.nth(0).tap();
        await checks.nth(1).tap();
        await expect(page.locator(`${grid} .treegrid-row-selected`)).toHaveCount(2);
        await expect(page.locator(`${grid} .treegrid-row-check input:checked`)).toHaveCount(2);
        await expect(page.locator(`${grid} .treegrid-header .treegrid-row-check input`))
            .toHaveJSProperty("indeterminate", true);

        await expect44(page, [`${grid} .treegrid-row-check`], [`${grid} .treegrid-header-cell`]);
    });

    test("permissionmatrix: the cells, toggles and toolbar are 44px", async ({ page }) =>
    {
        await page.goto("/demo/components/permissionmatrix.html");
        await expect(page.locator(".permissionmatrix-cell").first()).toBeVisible();
        await expect44(page, [".permissionmatrix-checkbox", ".permissionmatrix-group-toggle"],
            [".permissionmatrix-cell", ".permissionmatrix-filter-input", ".permissionmatrix-export-btn"]);
    });

    test("auditlogviewer: the rows, filters and pagination are 44px", async ({ page }) =>
    {
        await page.goto("/demo/components/auditlogviewer.html");
        await expect(page.locator(".auditlog-row").first()).toBeVisible();
        await expect44(page, [".auditlog-pagination-btn"], [".auditlog-row", ".auditlog-export-btn",
            ".auditlog-filter-date", ".auditlog-filter-input", ".auditlog-filter-select", ".auditlog-filter-checkbox"]);
    });

    test("logconsole: the level chips and actions are 44px", async ({ page }) =>
    {
        await page.goto("/demo/components/logconsole.html");
        await expect(page.locator(".logconsole-chip").first()).toBeVisible();
        await expect44(page, [".logconsole-chip", ".logconsole-action-btn"], []);
    });

    test("relationshipmanager: the add button, group headers and row actions are 44px", async ({ page }) =>
    {
        await page.goto("/demo/components/relationshipmanager.html");
        await expect(page.locator(".rm-action-btn").first()).toBeVisible();
        await expect44(page, [".rm-action-btn"], [".rm-add-btn", ".rm-group-header"]);
    });
});

test.describe("with a mouse", () =>
{
    test.use({ hasTouch: false });

    test("multi shows no checkbox in DataGrid or TreeGrid", async ({ page }) =>
    {
        await mountMultiDataGrid(page);
        await expect(page.locator(`${ROOT} .datagrid-row`).first()).toBeVisible();
        await expect(page.locator(`${ROOT} .datagrid-checkbox-cell`)).toHaveCount(0);

        await page.goto("/demo/components/treegrid.html");
        await expect(page.locator("#treegrid-demo-tasks .treegrid-row").first()).toBeVisible();
        await expect(page.locator("#treegrid-demo-tasks .treegrid-row-check")).toHaveCount(0);
    });
});
