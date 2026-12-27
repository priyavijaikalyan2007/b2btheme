/**
 * SPDX-FileCopyrightText: 2026 Priya Vijai Kalyan <priyavijai.kalyan2007@proton.me>
 * SPDX-License-Identifier: MIT
 */
/**
 * ⚓ TESTS: pickers on a touch screen, part 2 of 3: popups (#181)
 *
 * jsdom has no layout, so these measure in a browser, with a touch screen. On each demo page, with its popup
 * open, every target a finger meets is 44 CSS pixels: each way, or high where the target is a row of a list
 * (TOUCH_EXPERIENCE.md section 7). Each selector must match a drawn element, so a renamed class fails instead of
 * passing with nothing measured. SymbolPicker's grid draws 44 px columns.
 *
 * The press outside that closes each popup is not here. Chromium sends a mousedown after a tap, so a tap
 * outside closed the popups before the change too, and only the unit tests can tell a pointerdown listener from
 * a mousedown one.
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

const LINE = ["lineendingpicker", "lineshapepicker", "linetypepicker", "linewidthpicker"].map((name) =>
    ({ name, open: `.${name}-trigger`, both: [] as string[], tall: [`.${name}-trigger`, `.${name}-item`] }));
const OFFICE = ["orientationpicker", "sizespicker", "marginspicker", "columnspicker", "spacingpicker"].map((name) =>
    ({ name, open: `.${name}-trigger`, both: [`.${name}-trigger`], tall: [`.${name}-item`] }));

const PAGES: Array<{ name: string; open?: string; both: string[]; tall: string[] }> = [
    { name: "cronpicker", both: [".cronpicker-mode-btn", ".cronpicker-value-chip"],
        tall: ["#demo-cron-full .form-select", "#demo-cron-full .cronpicker-raw-input"] },
    { name: "periodpicker", open: "#demo-periodpicker-start .periodpicker-toggle",
        both: [".periodpicker-toggle", ".periodpicker-nav-btn"], tall: [".periodpicker-input", ".periodpicker-cell"] },
    { name: "sprintpicker", open: "#demo-sprintpicker-list .sprintpicker-toggle",
        both: [".sprintpicker-toggle"], tall: [".sprintpicker-input", ".sprintpicker-list-item"] },
    { name: "sprintpicker", open: "#demo-sprintpicker-calendar .sprintpicker-toggle",
        both: [".sprintpicker-calendar-nav"], tall: [".sprintpicker-calendar-day"] },
    { name: "layoutpicker", open: "#demo-default .layoutpicker-trigger", both: [".layoutpicker-trigger"],
        tall: [".layoutpicker-item"] },
    { name: "symbolpicker", open: "#symbolpicker-demo-popup .symbolpicker-trigger",
        both: ["#symbolpicker-demo-inline .symbolpicker-cell", "#symbolpicker-demo-inline .symbolpicker-insert-btn",
            ".symbolpicker-trigger"],
        tall: [".symbolpicker-mode-tab", "#symbolpicker-demo-inline .symbolpicker-search"] },
    { name: "fontdropdown", open: "#fontdropdown-demo-default .fontdropdown-trigger", both: [],
        tall: [".fontdropdown-trigger", ".fontdropdown-item"] },
    ...OFFICE,
    ...LINE,
];

for (const p of PAGES)
{
    test(`${p.name} (${p.open ?? "as drawn"}): each target is 44px under a coarse pointer`, async ({ page }) =>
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

test("SymbolPicker draws 44 px columns that fit its panel", async ({ page }) =>
{
    await page.goto("/demo/components/symbolpicker.html");
    const grid = page.locator("#symbolpicker-demo-inline .symbolpicker-grid").first();
    await grid.waitFor();
    const fit = await grid.evaluate((el) =>
    {
        const panel = el.closest(".symbolpicker-panel")!.getBoundingClientRect();
        return { columns: getComputedStyle(el).gridTemplateColumns, gridRight: el.getBoundingClientRect().right,
            panelRight: panel.right };
    });
    expect(fit.columns.split(" ").every((c) => c === "44px")).toBe(true);
    expect(fit.gridRight).toBeLessThanOrEqual(fit.panelRight);
});
