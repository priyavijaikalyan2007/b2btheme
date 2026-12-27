/**
 * SPDX-FileCopyrightText: 2026 Priya Vijai Kalyan <priyavijai.kalyan2007@proton.me>
 * SPDX-License-Identifier: MIT
 */
/**
 * ⚓ TESTS: ExpressionBuilder's person, item and date cells (specs/search-person-item-date.prd.md, Part B2)
 *
 * jsdom has no layout and no real pointer, so these run in a browser, on the demo's People and items section:
 *   - an item's answers are drawn under its input, in view, though the grid scrolls sideways, and a pick puts
 *     the item's name in the input and its id in the tree;
 *   - a person is picked through PeoplePicker in the row, and the tree holds the id;
 *   - a preset picked, or a term typed, fills a date row with its tree, and a day picked in DatePicker's calendar
 *     is the row's date;
 *   - with a touch screen, a tap picks an item, and the answers are 44 CSS pixels high (TOUCH_EXPERIENCE.md 7), as
 *     are a date row's input and term box, and the presets it lists.
 */

import { expect, test, type Page } from "@playwright/test";

const BUILDER = "#eb-demo-people";

// The section is far down the demo page. A window tall enough to show it unscrolled leaves room under each row
// for its list.
test.use({ viewport: { width: 1280, height: 3200 } });
const TREE = "#eb-demo-people-tree";

/** Types into the Within row's search, and waits for its answers. */
async function searchItems(page: Page, text: string): Promise<void>
{
    await page.goto("/demo/components/expressionbuilder.html");
    const input = page.locator(`${BUILDER} [data-item="1"] [data-role="value-0"]`);
    await expect(input).toHaveValue("Docs");
    await input.fill(text);
    await expect(page.locator(`${BUILDER} .expressionbuilder-lookup-option`).first()).toBeVisible();
}

test.describe("with a mouse", () =>
{
    test.use({ hasTouch: false });

    test("an item's answers show under its input, in view, and a pick shows the name and holds the id",
        async ({ page }) =>
        {
            await searchItems(page, "plan");
            const input = page.locator(`${BUILDER} [data-item="1"] [data-role="value-0"]`);
            const list = page.locator(`${BUILDER} [data-item="1"] .expressionbuilder-lookup-list`);
            const ib = (await input.boundingBox())!;
            const lb = (await list.boundingBox())!;
            expect(lb.y).toBeGreaterThanOrEqual(ib.y + ib.height - 1);
            expect(Math.abs(lb.x - ib.x)).toBeLessThan(1);
            const viewport = page.viewportSize()!;
            expect(lb.y + lb.height).toBeLessThanOrEqual(viewport.height);

            await expect(list.locator(".expressionbuilder-lookup-detail"))
                .toHaveText(["/Docs/Plans", "/Docs/Plans/Budget 2027"]);
            await list.locator(".expressionbuilder-lookup-option", { hasText: "/Docs/Plans/Budget" }).click();

            await expect(input).toHaveValue("Budget 2027");
            await expect(page.locator(TREE)).toContainText("f-budget");
        });

    test("a person is picked through PeoplePicker in the row, and the tree holds the id", async ({ page }) =>
    {
        await page.goto("/demo/components/expressionbuilder.html");
        const row = page.locator(`${BUILDER} [data-item="0"]`);
        await expect(row.locator(".peoplepicker")).toContainText("Ben Ito");

        // Two people named Asha Rao, told apart by their emails.
        await row.locator(".peoplepicker-input").fill("asha");
        await expect(page.locator(".peoplepicker-row-email"))
            .toHaveText(["asha@example.com", "asha.rao@contoso.com"]);
        await page.locator(".peoplepicker-row", { hasText: "asha.rao@contoso.com" }).click();

        await expect(page.locator(TREE)).toContainText("u-asha-2");
        await expect(row.locator(".peoplepicker")).toContainText("Asha Rao");
    });

    test("a click on a date row term box lists the presets, and a pick sets the period", async ({ page }) =>
    {
        await page.goto("/demo/components/expressionbuilder.html");
        const row = page.locator(`${BUILDER} [data-item="2"]`);
        await expect(row.locator("[data-role=preset-0]")).toHaveValue("-7d");
        await expect(row.locator("[data-role=value-0]")).toHaveValue("");

        await row.locator("[data-role=preset-0]").click();
        await page.locator(`${BUILDER} .expressionbuilder-lookup-option`, { hasText: "This month" }).click();

        await expect(page.locator(TREE)).toContainText("\"unit\": \"month\"");
        await expect(page.locator(`${BUILDER} [data-item="2"] [data-role="preset-0"]`)).toHaveValue("this-month");
    });

    test("a term typed in a date row, not one of the presets, sets its relative date", async ({ page }) =>
    {
        await page.goto("/demo/components/expressionbuilder.html");
        const box = page.locator(`${BUILDER} [data-item="2"] [data-role="preset-0"]`);

        await box.fill("-30d");
        await box.press("Tab");

        await expect(page.locator(TREE)).toContainText("-P30D");
        await expect(page.locator(`${BUILDER} [data-item="2"] [data-role="preset-0"]`)).toHaveValue("-30d");
    });

    test("a day picked in DatePicker's calendar is the row's date", async ({ page }) =>
    {
        await page.goto("/demo/components/expressionbuilder.html");
        const row = page.locator(`${BUILDER} [data-item="3"]`);
        await expect(row.locator("[data-role=value-0]")).toHaveValue("2026-12-24");

        await row.locator(".datepicker-toggle").click();
        const calendar = page.locator(".datepicker-calendar").filter({ visible: true });
        await calendar.locator(".datepicker-day:not(.datepicker-day-outside)", { hasText: /^10$/ }).click();

        await expect(page.locator(TREE)).toContainText("2026-12-10");
        await expect(page.locator(`${BUILDER} [data-item="3"] [data-role="value-0"]`)).toHaveValue("2026-12-10");
    });
});

test.describe("with a touch screen", () =>
{
    test.use({ hasTouch: true });

    test("a tap picks an item, and its answers are 44px high", async ({ page }) =>
    {
        await searchItems(page, "plan");
        const options = page.locator(`${BUILDER} .expressionbuilder-lookup-option`);
        const heights = await options.evaluateAll((els) => els.map((e) => e.getBoundingClientRect().height));
        expect(heights.filter((h) => h < 43.5)).toEqual([]);

        await options.filter({ hasText: "/Docs/Plans/Budget" }).tap();
        await expect(page.locator(TREE)).toContainText("f-budget");
    });

    test("a date row's input, calendar button and term box are 44px high", async ({ page }) =>
    {
        await page.goto("/demo/components/expressionbuilder.html");
        const row = page.locator(`${BUILDER} [data-item="3"]`);
        await expect(row.locator(".datepicker")).toBeVisible();

        for (const part of ["[data-role=value-0]", ".datepicker-toggle", "[data-role=preset-0]"])
        {
            const box = (await row.locator(part).boundingBox())!;
            expect(box.height, part).toBeGreaterThanOrEqual(43.5);
        }
    });

    test("a tap on a date row term box lists the presets at 44px, and a tap picks one", async ({ page }) =>
    {
        await page.goto("/demo/components/expressionbuilder.html");
        await page.locator(`${BUILDER} [data-item="3"] [data-role="preset-0"]`).tap();
        const options = page.locator(`${BUILDER} .expressionbuilder-lookup-option`);
        await expect(options).toHaveText(["Today", "Last 7 days", "Last week", "This month"]);
        const heights = await options.evaluateAll((els) => els.map((e) => e.getBoundingClientRect().height));
        expect(heights.filter((h) => h < 43.5)).toEqual([]);

        await options.filter({ hasText: "Last week" }).tap();
        await expect(page.locator(TREE)).toContainText("\"unit\": \"week\"");
        await expect(page.locator(`${BUILDER} [data-item="3"] [data-role="value-0"]`)).toHaveValue("");
    });
});

test.describe("in a wide FormDialog, as the apps open it", () =>
{
    test.use({ hasTouch: false, viewport: { width: 1280, height: 720 } });

    /** Opens the builder in a FormDialog of size wide, 960px at this width, with one person row and no value. */
    async function openInDialog(page: Page): Promise<void>
    {
        await page.goto("/demo/components/expressionbuilder.html");
        await page.addStyleTag({ url: "/components/formdialog/formdialog.css" });
        await page.addScriptTag({ url: "/components/formdialog/formdialog.js" });
        await page.evaluate(() =>
        {
            const host = document.createElement("div");
            host.id = "eb-dialog";
            const w = window as unknown as Record<string, (...args: unknown[]) => { show: () => void }>;
            w.createFormDialog({ title: "Edit visually", size: "wide", customContent: host }).show();
            w.createExpressionBuilder("eb-dialog", { tree: {}, facets: [{ key: "created_by", label: "Created by",
                valueType: "person", relationship: true, values: [{ value: "@me", label: "Me" }],
                loadValues: () => Promise.resolve([]) }] });
        });
        await page.locator("#eb-dialog button", { hasText: "Add condition" }).click();
        await page.locator("#eb-dialog [data-role=key]").selectOption({ label: "Created by" });
        await expect(page.locator("#eb-dialog .peoplepicker")).toBeVisible();
    }

    test("a person row with no value, and its note, fit inside the dialog", async ({ page }) =>
    {
        await openInDialog(page);
        const body = (await page.locator(".formdialog-body").boundingBox())!;
        const line = (await page.locator("#eb-dialog .expressionbuilder-line").boundingBox())!;
        const value = (await page.locator("#eb-dialog .expressionbuilder-cell-value").boundingBox())!;
        const note = page.locator("#eb-dialog .expressionbuilder-draft");
        await expect(note).toHaveText("Needs a value");
        const draft = (await note.boundingBox())!;

        expect(body.width).toBeLessThan(961);
        expect(line.x + line.width).toBeLessThanOrEqual(body.x + body.width);
        expect(draft.x + draft.width).toBeLessThanOrEqual(body.x + body.width);
        // The note is under the value, not beside it.
        expect(draft.y).toBeGreaterThanOrEqual(value.y + value.height - 1);
    });

    test("a click in a person cell that has the focus shows Me, and Escape keeps the dialog open", async ({ page }) =>
    {
        await openInDialog(page);
        const input = page.locator("#eb-dialog .peoplepicker-input");
        const picker = page.locator("#eb-dialog .peoplepicker");

        await input.click();
        await expect(picker).toHaveAttribute("aria-expanded", "true");
        await input.press("Escape");
        await expect(picker).toHaveAttribute("aria-expanded", "false");
        await expect(page.locator(".formdialog-body")).toBeVisible();
        await expect(input).toBeFocused();

        await input.click();

        await expect(picker).toHaveAttribute("aria-expanded", "true");
        await expect(page.locator(".peoplepicker-row").filter({ visible: true }).first()).toContainText("Me");
    });
});
