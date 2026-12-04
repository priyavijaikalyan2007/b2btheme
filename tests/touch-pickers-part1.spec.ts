/**
 * SPDX-FileCopyrightText: 2026 Priya Vijai Kalyan <priyavijai.kalyan2007@proton.me>
 * SPDX-License-Identifier: MIT
 */
/**
 * ⚓ TESTS: pickers on a touch screen, part 1 of 3: drags and choosing (#181)
 *
 * jsdom has no layout and sends no events of its own, so these run in a browser, with a touch screen:
 *   - on each demo page, every target a finger meets is 44 CSS pixels: each way, or high, or wide, as the
 *     component's shape allows (TOUCH_EXPERIENCE.md section 7). Each selector must match a drawn element, so a
 *     renamed class fails instead of passing with nothing measured;
 *   - each drag surface declares the touch-action the section 9 table gives it;
 *   - GradientPicker removes a stop with its Remove button, and a secondary click on a stop leaves it;
 *   - a tap on an EditableComboBox option chooses it, and a mouse press that slides off one chooses nothing
 *     (section 9, item 2). With a touch screen Playwright's mouse arrives as a touch, so the mouse checks run in
 *     a context without one;
 *   - a click on MultiselectCombo's chevron opens its list (#250).
 */

import { expect, test, type Page } from "@playwright/test";

test.use({ hasTouch: true });

type Axis = "both" | "height" | "width";

/** The drawn elements under each selector, and those smaller than 44px on the axis asked. */
async function measure(page: Page, selectors: string[], axis: Axis)
{
    return page.evaluate(({ sels, ax }) => sels.map((sel) =>
    {
        const drawn = Array.from(document.querySelectorAll<HTMLElement>(sel))
            .filter((e) => e.getClientRects().length > 0);
        const small = drawn.map((e) => e.getBoundingClientRect())
            .filter((b) => (ax !== "width" && b.height < 44) || (ax !== "height" && b.width < 44))
            .map((b) => `${Math.round(b.width)}x${Math.round(b.height)}`);
        return { sel, drawn: drawn.length, small };
    }), { sels: selectors, ax: axis });
}

const PAGES: Array<{ name: string; open?: string; both?: string[]; tall?: string[]; wide?: string[] }> = [
    { name: "slider", both: [".slider-thumb"], tall: [".slider-track-wrap:not(.slider-vertical *)"],
        wide: [".slider-vertical .slider-track-wrap"] },
    { name: "anglepicker", both: [".anglepicker-trigger"], tall: [".anglepicker-input"] },
    { name: "colorpicker", both: [".colorpicker-trigger", "#colorpicker-demo-inline .colorpicker-copy-btn"],
        tall: ["#colorpicker-demo-inline .colorpicker-tab", "#colorpicker-demo-inline .colorpicker-input"],
        wide: ["#colorpicker-demo-inline .colorpicker-hue-wrap"] },
    { name: "gradientpicker", both: [".gradientpicker-trigger", "#gp-demo-inline .gradientpicker-stop-remove",
        "#gp-demo-inline .gradientpicker-stop-swatch", ".gradientpicker-preset"],
        tall: ["#gp-demo-inline .gradientpicker-track", "#gp-demo-inline .gradientpicker-stop-position"] },
    { name: "editablecombobox", open: "#demo-combo-basic .combobox-toggle", both: [".combobox-toggle"],
        tall: [".combobox-input", ".combobox-item"] },
    { name: "timezonepicker", open: "#demo-tz-default .timezonepicker-toggle",
        both: [".timezonepicker-toggle", ".timezonepicker-help-icon"],
        tall: [".timezonepicker-input", ".timezonepicker-compact-button", ".timezonepicker-option"] },
    { name: "durationpicker", open: "#demo-duration-hm .durationpicker-toggle",
        both: [".durationpicker-toggle", ".durationpicker-help-icon", ".durationpicker-spinner-up",
            ".durationpicker-spinner-down"], tall: [".durationpicker-input"] },
    { name: "multiselectcombo", open: "#msc-demo-chips .multiselectcombo-toggle",
        both: [".multiselectcombo-toggle"], tall: [".multiselectcombo-input-area", ".multiselectcombo-item"] },
];

for (const p of PAGES)
{
    test(`${p.name}: each target is 44px under a coarse pointer`, async ({ page }) =>
    {
        await page.goto(`/demo/components/${p.name}.html`);
        expect(await page.evaluate(() => matchMedia("(any-pointer: coarse)").matches)).toBe(true);
        if (p.open) { await page.locator(p.open).first().click(); }
        const first = [...(p.both ?? []), ...(p.tall ?? []), ...(p.wide ?? [])][0];
        await page.locator(`${first}:visible`).first().waitFor();
        // A popup slides or fades in as it opens, so it is measured once those animations end.
        await page.waitForFunction(() => document.getAnimations().every((a) =>
            a.playState !== "running" || Number(a.effect?.getComputedTiming().endTime) > 1000));

        const found = [...await measure(page, p.both ?? [], "both"), ...await measure(page, p.tall ?? [], "height"),
            ...await measure(page, p.wide ?? [], "width")];
        expect(found.filter((f) => f.drawn === 0).map((f) => f.sel)).toEqual([]);
        expect(found.filter((f) => f.small.length > 0)).toEqual([]);
    });
}

test("each drag surface declares its touch-action", async ({ page }) =>
{
    const touchAction = (sel: string): Promise<string> =>
        page.locator(sel).first().evaluate((el) => getComputedStyle(el).touchAction);

    await page.goto("/demo/components/slider.html");
    expect(await touchAction("#slider-demo-single .slider-track-wrap")).toBe("pan-y");
    expect(await touchAction(".slider-vertical .slider-track-wrap")).toBe("pan-x");

    await page.goto("/demo/components/colorpicker.html");
    expect(await touchAction("#colorpicker-demo-inline .colorpicker-palette")).toBe("none");
    expect(await touchAction("#colorpicker-demo-inline .colorpicker-hue-strip")).toBe("pan-x");
    expect(await touchAction("#colorpicker-demo-inline .colorpicker-opacity-bar")).toBe("pan-y");

    await page.goto("/demo/components/gradientpicker.html");
    expect(await touchAction("#gp-demo-inline .gradientpicker-track")).toBe("pan-y");
    expect(await touchAction("#gp-demo-inline .gradientpicker-handle")).toBe("none");
});

test("GradientPicker: Remove takes the selected stop", async ({ page }) =>
{
    await page.goto("/demo/components/gradientpicker.html");
    const handles = page.locator("#gp-demo-inline .gradientpicker-handle");
    const before = await handles.count();

    await page.locator("#gp-demo-inline .gradientpicker-add").first().tap();
    await expect(handles).toHaveCount(before + 1);
    await page.locator("#gp-demo-inline .gradientpicker-stop-remove").tap();
    await expect(handles).toHaveCount(before);
});

test("EditableComboBox: a tap on an option chooses it", async ({ page }) =>
{
    await page.goto("/demo/components/editablecombobox.html");
    const input = page.locator("#demo-combo-basic .combobox-input");
    await page.locator("#demo-combo-basic .combobox-toggle").tap();
    const option = page.locator(".combobox-listbox:visible .combobox-item").nth(1);
    const label = (await option.textContent())!.trim();
    await option.tap();
    await expect(input).toHaveValue(label);
});

// With a touch screen, Playwright's mouse arrives as a touch, which sends no mousedown. These two need a mouse.
test.describe("with a mouse", () =>
{
    test.use({ hasTouch: false });

    test("GradientPicker: a secondary click on a stop leaves it", async ({ page }) =>
    {
        await page.goto("/demo/components/gradientpicker.html");
        const handles = page.locator("#gp-demo-inline .gradientpicker-handle");
        const before = await handles.count();
        await page.locator("#gp-demo-inline .gradientpicker-add").first().click();
        await expect(handles).toHaveCount(before + 1);

        await handles.nth(1).click({ button: "right" });
        await expect(handles).toHaveCount(before + 1);
    });

    test("EditableComboBox: a press that slides off an option chooses nothing", async ({ page }) =>
    {
        await page.goto("/demo/components/editablecombobox.html");
        const input = page.locator("#demo-combo-basic .combobox-input");
        await page.locator("#demo-combo-basic .combobox-toggle").click();
        const option = page.locator(".combobox-listbox:visible .combobox-item").nth(1);
        const label = (await option.textContent())!.trim();
        const box = (await option.boundingBox())!;

        await page.mouse.move(box.x + 10, box.y + box.height / 2);
        await page.mouse.down();
        await page.mouse.move(box.x + 10, box.y - 200);
        await page.mouse.up();
        await expect(input).not.toHaveValue(label);
        await expect(input).toHaveValue("");
    });
});

test("MultiselectCombo: a click on the chevron opens the list (#250)", async ({ page }) =>
{
    await page.goto("/demo/components/multiselectcombo.html");
    const root = page.locator("#msc-demo-chips .multiselectcombo");
    await page.locator("#msc-demo-chips .multiselectcombo-toggle").click();
    await expect(root).toHaveAttribute("aria-expanded", "true");
    await page.locator("#msc-demo-chips .multiselectcombo-toggle").click();
    await expect(root).toHaveAttribute("aria-expanded", "false");
});
