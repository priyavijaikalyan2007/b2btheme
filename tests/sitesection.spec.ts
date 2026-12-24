/**
 * SPDX-FileCopyrightText: 2026 Priya Vijai Kalyan <priyavijai.kalyan2007@proton.me>
 * SPDX-FileCopyrightText: 2026 Outcrop Inc
 * SPDX-License-Identifier: MIT
 */
/**
 * ⚓ TESTS: SiteSection (end to end)
 *
 * What jsdom cannot see: the measure on text and not on a table, the rhythm
 * between plain sections and bands, the eyebrow lifted above the title, the
 * inverse ink on the emphasis band, and the layout at 320 pixels.
 * specs/sitesection.prd.md S3 to S7.
 */

import { test, expect, type Page } from "@playwright/test";

const DEMO = "/demo/components/sitesection.html";
const PUBLIC = "/demo/public-site.html";

/** The computed top padding of an element, in pixels. */
function paddingTop(page: Page, selector: string): Promise<number>
{
    return page.evaluate((s) => parseFloat(getComputedStyle(document.querySelector(s) as HTMLElement).paddingTop),
        selector);
}

/** The rendered width of an element, in pixels. */
function width(page: Page, selector: string): Promise<number>
{
    return page.evaluate((s) => (document.querySelector(s) as HTMLElement).getBoundingClientRect().width, selector);
}

test.describe("SiteSection", () =>
{
    test.use({ viewport: { width: 1440, height: 900 } });

    test("running text keeps to the measure while a table takes the full width", async ({ page }) =>
    {
        await page.goto(DEMO);
        const section = '[aria-labelledby="md-title"]';
        const content = await page.evaluate((s) =>
        {
            const el = document.querySelector(s) as HTMLElement;
            const style = getComputedStyle(el);
            return el.clientWidth - parseFloat(style.paddingLeft) - parseFloat(style.paddingRight);
        }, section);
        const text = await width(page, `${section} > p`);
        const table = await width(page, `${section} > table`);

        expect(table).toBeCloseTo(content, 0);
        expect(text).toBeLessThan(table);
        expect(text).toBeLessThan(15 * 75);
    });

    test("a prose section keeps every part to the measure", async ({ page }) =>
    {
        await page.goto(DEMO);
        const widths = await page.evaluate(() =>
            Array.from(document.querySelectorAll('[aria-labelledby="vision-title"] > *'))
                .map(el => getComputedStyle(el).maxWidth));

        expect(widths.length).toBe(4);
        expect(widths.filter(w => w === "none")).toEqual([]);
    });

    test("a plain section after a plain section drops its top padding, and a band keeps it", async ({ page }) =>
    {
        await page.goto(DEMO);

        expect(await paddingTop(page, '[aria-labelledby="run-one"]')).toBeGreaterThan(0);
        expect(await paddingTop(page, '[aria-labelledby="run-two"]')).toBe(0);
        expect(await paddingTop(page, '[aria-labelledby="run-three"]')).toBeGreaterThan(0);
        expect(await paddingTop(page, '[aria-labelledby="run-four"]')).toBeGreaterThan(0);
    });

    test("a plain section after a plain hero drops its top padding", async ({ page }) =>
    {
        await page.goto(PUBLIC);

        expect(await paddingTop(page, '[aria-labelledby="public-section-title"]')).toBe(0);
        expect(await paddingTop(page, '[aria-labelledby="public-emphasis-title"]')).toBeGreaterThan(0);
    });

    test("the eyebrow shows above the title, and the title names the section", async ({ page }) =>
    {
        await page.goto(DEMO);
        const box = (s: string) => page.locator(s).boundingBox();
        const eyebrow = await box('[aria-labelledby="run-one"] .sitesection-eyebrow');
        const title = await box("#run-one");

        expect(eyebrow?.y ?? 0).toBeLessThan(title?.y ?? 0);
        await expect(page.getByRole("region", { name: "What it does today" })).toBeVisible();
    });

    test("the emphasis band sets its title, text and links in the inverse ink, in light and dark modes",
        async ({ page }) =>
    {
        await page.goto(DEMO);
        const modes: Array<{ band: string; surface: string; inks: boolean[] }> = [];
        for (const mode of ["light", "dark"])
        {
            await page.evaluate((m) => document.documentElement.setAttribute("data-bs-theme", m), mode);
            modes.push(await page.evaluate(() =>
            {
                const band = document.querySelector('[aria-labelledby="run-four"]') as HTMLElement;
                const probe = document.createElement("div");
                probe.style.color = "var(--theme-text-on-inverse)";
                probe.style.backgroundColor = "var(--theme-surface-inverse-bg)";
                document.body.appendChild(probe);
                const ink = getComputedStyle(probe).color;
                const surface = getComputedStyle(probe).backgroundColor;
                probe.remove();
                const color = (s: string) => getComputedStyle(band.querySelector(s) as HTMLElement).color;
                return {
                    surface, band: getComputedStyle(band).backgroundColor,
                    inks: [color(".sitesection-title"), color(".sitesection-eyebrow"), color(".sitesection-lede"),
                        color("a:not(.btn)")].map(c => c === ink),
                };
            }));
        }

        expect(modes.map(m => m.band === m.surface)).toEqual([true, true]);
        expect(modes.map(m => m.inks)).toEqual([[true, true, true, true], [true, true, true, true]]);
    });

    test("a sample title on the demo page takes no rule from the demo shell", async ({ page }) =>
    {
        await page.goto(DEMO);
        const borders = await page.evaluate(() =>
            Array.from(document.querySelectorAll(".sitesection-title"))
                .map(el => getComputedStyle(el).borderBottomStyle));

        expect(borders.length).toBeGreaterThan(0);
        expect(borders.filter(b => b !== "none")).toEqual([]);
    });

    test.describe("at 320 pixels", () =>
    {
        test.use({ viewport: { width: 320, height: 800 } });

        test("nothing scrolls sideways", async ({ page }) =>
        {
            await page.goto(DEMO);
            const overflow = await page.evaluate(() =>
                document.documentElement.scrollWidth - document.documentElement.clientWidth);

            expect(overflow).toBeLessThanOrEqual(0);
        });
    });
});
