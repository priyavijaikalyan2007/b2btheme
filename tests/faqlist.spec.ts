/**
 * SPDX-FileCopyrightText: 2026 Priya Vijai Kalyan <priyavijai.kalyan2007@proton.me>
 * SPDX-FileCopyrightText: 2026 Outcrop Inc
 * SPDX-License-Identifier: MIT
 */
/**
 * ⚓ TESTS: FAQList (end to end)
 *
 * What jsdom cannot see: a row opening from a click and from the keyboard,
 * the chevron turning, the browser's marker hidden, the split layout at each
 * width, and the layout at 320 pixels. specs/faqlist.prd.md Q2, Q3 and Q7.
 */

import { test, expect, type Page } from "@playwright/test";

const DEMO = "/demo/components/faqlist.html";

/** The chevron's transform on the row that holds `question`. */
function chevron(page: Page, question: string): Promise<string>
{
    return page.evaluate((q) =>
    {
        const summary = Array.from(document.querySelectorAll(".faqlist-question"))
            .find(s => s.textContent === q) as HTMLElement;
        return getComputedStyle(summary, "::after").transform;
    }, question);
}

test.describe("FAQList rows", () =>
{
    test("a click on a question opens its answer and turns the chevron", async ({ page }) =>
    {
        await page.goto(DEMO);
        const closed = await chevron(page, "Can I export my data?");
        await page.getByText("Can I export my data?").click();

        await expect(page.getByText("every record and its history")).toBeVisible();
        expect(await chevron(page, "Can I export my data?")).not.toBe(closed);
    });

    test("Enter on a focused question opens its answer", async ({ page }) =>
    {
        await page.goto(DEMO);
        await page.getByText("How do I invite my team?").focus();
        await page.keyboard.press("Enter");

        await expect(page.getByRole("link", { name: "the members page" })).toBeVisible();
    });

    test("the browser marker is hidden, and the question is the row", async ({ page }) =>
    {
        await page.goto(DEMO);
        const found = await page.evaluate(() =>
        {
            const summary = document.querySelector("#faq-data .faqlist-question") as HTMLElement;
            return { list: getComputedStyle(summary).listStyleType, display: getComputedStyle(summary).display };
        });

        expect(found).toEqual({ list: "none", display: "flex" });
    });
});

test.describe("FAQList split at 1440 pixels", () =>
{
    test.use({ viewport: { width: 1440, height: 900 } });

    test("the header sits to the left of the questions", async ({ page }) =>
    {
        await page.goto(DEMO);
        const found = await page.evaluate(() =>
        {
            const root = document.getElementById("faq-split") as HTMLElement;
            const box = (s: string) => (root.querySelector(s) as HTMLElement).getBoundingClientRect();
            return { header: box(".sitesection-header").right, list: box(".faqlist").left };
        });

        expect(found.list).toBeGreaterThan(found.header);
    });
});

test.describe("FAQList split at 600 pixels", () =>
{
    test.use({ viewport: { width: 600, height: 900 } });

    test("the header sits above the questions", async ({ page }) =>
    {
        await page.goto(DEMO);
        const found = await page.evaluate(() =>
        {
            const root = document.getElementById("faq-split") as HTMLElement;
            const box = (s: string) => (root.querySelector(s) as HTMLElement).getBoundingClientRect();
            return { header: box(".sitesection-header").bottom, list: box(".faqlist").top };
        });

        expect(found.list).toBeGreaterThan(found.header - 1);
    });
});

test.describe("FAQList at 320 pixels", () =>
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
