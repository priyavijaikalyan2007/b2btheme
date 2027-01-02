/**
 * SPDX-FileCopyrightText: 2026 Priya Vijai Kalyan <priyavijai.kalyan2007@proton.me>
 * SPDX-FileCopyrightText: 2026 Outcrop Inc
 * SPDX-License-Identifier: MIT
 */
/**
 * ⚓ TESTS: VerticalTimeline (end to end)
 *
 * What jsdom cannot see: the line filling as the page scrolls, the entry
 * the reader has reached, entries fading in, reduced motion, the fold of a
 * narrow timeline, and the keyboard and buttons on a real page.
 * specs/verticaltimeline.prd.md sections 4, 6 and 8.
 */

import { test, expect, type Page } from "@playwright/test";

const DEMO = "/demo/components/verticaltimeline.html";

/** The fill of the story's first segment, from 0 to 1. */
function firstFill(page: Page): Promise<number>
{
    return page.locator("#vt-story .vtl-segment").first()
        .evaluate((el) => Number((el as HTMLElement).style.getPropertyValue("--vtl-seg") || "0"));
}

test.describe("VerticalTimeline scroll mode", () =>
{
    test("the line fills and an entry becomes active as the page scrolls", async ({ page }) =>
    {
        await page.goto(DEMO);
        const story = page.locator("#vt-story");
        // The story's top at the bottom of the window, below the reading line, so its first segment is empty.
        // Reading the fill before the component has measured would pass only while the read is stale (#476).
        await story.evaluate((el) => window.scrollTo(0, el.getBoundingClientRect().top + window.scrollY
            - window.innerHeight));
        await expect.poll(() => firstFill(page)).toBe(0);
        await page.mouse.wheel(0, 900);

        await expect.poll(() => firstFill(page)).toBeGreaterThan(0);
        await expect(story.locator(".vtl-entry-active")).toHaveCount(1);
        await expect(page.locator("#vt-story-out")).not.toHaveText("Active: none yet.");
    });

    test("entries that reach the window are revealed", async ({ page }) =>
    {
        await page.goto(DEMO);
        const first = page.locator("#vt-story .vtl-entry").first();
        await first.scrollIntoViewIfNeeded();

        await expect(first).not.toHaveClass(/vtl-pending/);
    });

    test("with reduced motion no entry waits to be revealed", async ({ page }) =>
    {
        await page.emulateMedia({ reducedMotion: "reduce" });
        await page.goto(DEMO);

        await expect(page.locator("#vt-story .vtl-pending")).toHaveCount(0);
        await expect(page.locator("#vt-story .vtl-entry")).toHaveCount(8);
    });
});

test.describe("VerticalTimeline layout", () =>
{
    test("a narrow center timeline folds so every entry sits right of the line", async ({ page }) =>
    {
        await page.setViewportSize({ width: 400, height: 800 });
        await page.goto(DEMO);
        const second = page.locator("#vt-process .vtl-entry").nth(1);
        const marker = await second.locator(".vtl-marker").boundingBox();
        const content = await second.locator(".vtl-content").boundingBox();

        expect(content?.x ?? 0).toBeGreaterThan((marker?.x ?? 0) + (marker?.width ?? 0));
    });

    test("a wide center timeline puts the second entry left of the line", async ({ page }) =>
    {
        await page.setViewportSize({ width: 1280, height: 800 });
        await page.goto(DEMO);
        const second = page.locator("#vt-process .vtl-entry").nth(1);
        const marker = await second.locator(".vtl-marker").boundingBox();
        const content = await second.locator(".vtl-content").boundingBox();

        expect((content?.x ?? 0) + (content?.width ?? 0)).toBeLessThan(marker?.x ?? 0);
    });
});

test.describe("VerticalTimeline interaction", () =>
{
    test("ArrowDown then Enter clicks the second roadmap entry", async ({ page }) =>
    {
        await page.goto(DEMO);
        await page.locator("#vt-roadmap .vtl-hit").first().focus();
        await page.keyboard.press("ArrowDown");
        await page.keyboard.press("Enter");

        await expect(page.locator("#vt-roadmap-out")).toHaveText("Clicked: Shared templates");
    });

    test("Space clicks the focused roadmap entry once", async ({ page }) =>
    {
        await page.goto(DEMO);
        const clicks: string[] = [];
        await page.exposeFunction("recordClick", (t: string) => { clicks.push(t); });
        await page.evaluate(() =>
        {
            const out = document.getElementById("vt-roadmap-out") as HTMLElement;
            new MutationObserver(() => { (window as unknown as { recordClick(t: string): void })
                .recordClick(out.textContent ?? ""); }).observe(out, { childList: true });
        });
        await page.locator("#vt-roadmap .vtl-hit").first().focus();
        await page.keyboard.press("Space");

        await expect.poll(() => clicks).toEqual(["Clicked: Offline drafts"]);
    });

    test("a click anywhere on an entry clicks it", async ({ page }) =>
    {
        await page.goto(DEMO);
        // The title's button covers the entry, so the click lands on it, not on the body text below it.
        const text = page.locator("#vt-roadmap .vtl-entry").nth(2).locator(".vtl-body");
        await text.scrollIntoViewIfNeeded();
        const body = await text.boundingBox();
        await page.mouse.click((body?.x ?? 0) + 10, (body?.y ?? 0) + 5);

        await expect(page.locator("#vt-roadmap-out")).toHaveText("Clicked: Audit holds");
    });

    test("Next moves the current step in the process", async ({ page }) =>
    {
        await page.goto(DEMO);
        await page.locator("#vt-process-next").click();
        await page.locator("#vt-process-next").click();

        await expect(page.locator("#vt-process [aria-current=step]")).toHaveAttribute("data-id", "define");
        await expect(page.locator("#vt-process .vtl-reached")).toHaveCount(1);
    });
});
