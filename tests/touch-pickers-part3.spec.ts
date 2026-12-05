/**
 * SPDX-FileCopyrightText: 2026 Priya Vijai Kalyan <priyavijai.kalyan2007@proton.me>
 * SPDX-License-Identifier: MIT
 */
/**
 * ⚓ TESTS: pickers on a touch screen, part 3 of 3 (#181)
 *
 * jsdom has no layout and sends no events of its own, so these run in a browser, with a touch screen:
 *   - on each demo page, every target a finger meets is 44 CSS pixels: each way, or high where the target is a
 *     row of a list (TOUCH_EXPERIENCE.md section 7). Each selector must match a drawn element, so a renamed class
 *     fails instead of passing with nothing measured;
 *   - a second tap on DatePicker's help button hides the help (#253).
 */

import { expect, test, type Page } from "@playwright/test";

test.use({ hasTouch: true });

/** The drawn elements under each selector, and those smaller than 44px each way, or high when asked. */
async function measure(page: Page, selectors: string[], tall: boolean)
{
    return page.evaluate(({ sels, onlyHeight }) => sels.map((sel) =>
    {
        const drawn = Array.from(document.querySelectorAll<HTMLElement>(sel))
            .filter((e) => e.getClientRects().length > 0);
        const small = drawn.map((e) => e.getBoundingClientRect())
            .filter((b) => b.height < 44 || (!onlyHeight && b.width < 44))
            .map((b) => `${Math.round(b.width)}x${Math.round(b.height)}`);
        return { sel, drawn: drawn.length, small };
    }), { sels: selectors, onlyHeight: tall });
}

const PAGES: Array<{ name: string; open?: string; both: string[]; tall: string[] }> = [
    { name: "datepicker", open: "#demo-datepicker-default .datepicker-toggle",
        both: [".datepicker-toggle", ".datepicker-nav-btn", ".datepicker-day", ".datepicker-today-btn"],
        tall: [".datepicker-input"] },
    { name: "timepicker", open: "#demo-timepicker-24h .timepicker-toggle",
        both: [".timepicker-toggle", ".timepicker-spinner-up", ".timepicker-spinner-down", ".timepicker-now-btn"],
        tall: [".timepicker-input"] },
    { name: "toolcolorpicker", both: [".toolcolorpicker-swatch"], tall: [] },
    { name: "peoplepicker", open: "#demo-pp-multi .peoplepicker-input",
        both: [], tall: [".peoplepicker-input-area", ".peoplepicker-row"] },
    { name: "explorerpicker", both: ["#demo-ep-browse .explorerpicker-toggle"],
        tall: ["#demo-ep-browse .explorerpicker-search-input", "#demo-ep-browse .explorerpicker-node-row"] },
    { name: "tagger", open: "#tagger-demo-full .tagger-input", both: [],
        tall: ["#tagger-demo-full .tagger-wrap", ".tagger-dropdown-item"] },
];

for (const p of PAGES)
{
    test(`${p.name}: each target is 44px under a coarse pointer`, async ({ page }) =>
    {
        await page.goto(`/demo/components/${p.name}.html`);
        expect(await page.evaluate(() => matchMedia("(any-pointer: coarse)").matches)).toBe(true);
        if (p.open) { await page.locator(p.open).first().click(); }
        await page.locator(`${[...p.both, ...p.tall][0]}:visible`).first().waitFor();
        // A popup slides or fades in as it opens, so it is measured once those animations end.
        await page.waitForFunction(() => document.getAnimations().every((a) =>
            a.playState !== "running" || Number(a.effect?.getComputedTiming().endTime) > 1000));

        const found = [...await measure(page, p.both, false), ...await measure(page, p.tall, true)];
        expect(found.filter((f) => f.drawn === 0).map((f) => f.sel)).toEqual([]);
        expect(found.filter((f) => f.small.length > 0)).toEqual([]);
    });
}

test("DatePicker: a second tap on the help button hides the help (#253)", async ({ page }) =>
{
    await page.goto("/demo/components/datepicker.html");
    const icon = page.locator(".datepicker-help-icon").first();
    const tip = page.locator(".datepicker-help-tooltip").first();

    await icon.tap();
    await expect(tip).toHaveClass(/datepicker-help-tooltip-visible/);
    await icon.tap();
    await expect(tip).not.toHaveClass(/datepicker-help-tooltip-visible/);
});
