/**
 * SPDX-FileCopyrightText: 2026 Priya Vijai Kalyan <priyavijai.kalyan2007@proton.me>
 * SPDX-License-Identifier: MIT
 */
/**
 * ⚓ TESTS: the apps' search page row and its "Edit visually" dialog (apps requests of 9 December 2026)
 *
 * jsdom has no layout, so these run in a browser:
 *   - a compact TimezonePicker beside a FacetSearch of the same size is as tall as the bar, at every size;
 *   - FormDialog's "wide" size is 70% of the viewport and never under 960 px, 60% of it high, and the full width of a
 *     narrow screen.
 */

import { expect, test, type Page } from "@playwright/test";

/** Mounts a FacetSearch and a compact TimezonePicker of one size in a row, and returns their heights. */
async function rowHeights(page: Page, size: string): Promise<{ bar: number; zone: number }>
{
    return page.evaluate((sz) =>
    {
        const row = document.createElement("div");
        row.style.display = "flex";
        row.style.alignItems = "flex-start";
        const bar = document.createElement("div");
        bar.id = `bar-${sz}`;
        bar.style.flex = "1";
        const zone = document.createElement("div");
        zone.id = `zone-${sz}`;
        row.append(bar, zone);
        document.body.prepend(row);
        const w = window as unknown as Record<string, (id: string, o: object) => unknown>;
        const sized = sz === "default" ? {} : { size: sz };
        w.createFacetSearch(`bar-${sz}`, { facets: [{ key: "type", label: "Type", valueType: "text" }], ...sized });
        w.createTimezonePicker(`zone-${sz}`, { compact: true, timezone: "UTC", ...sized });
        const height = (sel: string) => document.querySelector<HTMLElement>(sel)!.getBoundingClientRect().height;
        return { bar: height(`#bar-${sz} .facetsearch-bar`),
            zone: height(`#zone-${sz} .timezonepicker-compact-button`) };
    }, size);
}

for (const size of ["default", "sm", "lg"])
{
    test(`a compact TimezonePicker is as tall as a FacetSearch bar, size ${size}`, async ({ page }) =>
    {
        await page.goto("/demo/components/facetsearch.html");
        const { bar, zone } = await rowHeights(page, size);

        expect(Math.abs(zone - bar)).toBeLessThan(0.5);
    });
}

/** Opens a "wide" FormDialog in a window of the given size, and returns the dialog's box. */
async function wideDialog(page: Page, width: number, height: number)
{
    await page.setViewportSize({ width, height });
    await page.goto("/demo/components/formdialog.html");
    await page.evaluate(() =>
    {
        const w = window as unknown as { createFormDialog: (o: object) => { show: () => void } };
        w.createFormDialog({ title: "Edit visually", size: "wide",
            fields: [{ name: "q", label: "Query", type: "text" }] }).show();
    });
    // The dialog enters at 96% scale, so it is measured once its transition has ended.
    const dialog = page.locator(".formdialog-dialog-wide.formdialog-entered");
    await expect(dialog).toBeVisible();
    await page.waitForFunction(() => document.getAnimations().every((a) => a.playState !== "running"));
    return (await dialog.boundingBox())!;
}

test("a wide FormDialog is 70% of a 1,440 px window, and 60% of its height", async ({ page }) =>
{
    const box = await wideDialog(page, 1440, 900);

    expect(box.width).toBeCloseTo(1008, 0);
    expect(box.height).toBeCloseTo(540, 0);
});

test("a wide FormDialog is never under 960 px wide while the window has room", async ({ page }) =>
{
    const box = await wideDialog(page, 1200, 800);

    expect(box.width).toBeCloseTo(960, 0);
});

test("a wide FormDialog takes the full width of a narrow window", async ({ page }) =>
{
    const box = await wideDialog(page, 700, 800);

    expect(box.width).toBeCloseTo(700, 0);
});
