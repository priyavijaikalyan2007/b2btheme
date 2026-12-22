/**
 * SPDX-FileCopyrightText: 2026 Priya Vijai Kalyan <priyavijai.kalyan2007@proton.me>
 * SPDX-FileCopyrightText: 2026 Outcrop Inc
 * SPDX-License-Identifier: MIT
 */
/**
 * ⚓ TESTS: MediaFrame (end to end)
 *
 * What jsdom cannot see: which image a real engine shows under each theme,
 * the placeholder's label hiding once a source arrives, the native player,
 * and the layout at 320 pixels.
 */

import { test, expect, type Page } from "@playwright/test";

const DEMO = "/demo/components/mediaframe.html";

/** Sets the theme as ThemeToggle does, on <html>. */
function theme(page: Page, mode: "light" | "dark"): Promise<void>
{
    return page.evaluate((m) => document.documentElement.setAttribute("data-bs-theme", m), mode);
}

test.describe("MediaFrame", () =>
{
    test.beforeEach(async ({ page }) =>
    {
        await page.goto(DEMO);
        await page.waitForFunction(() => typeof (window as any).createMediaFrame === "function");
    });

    test("the screenshot follows the theme, and a switch swaps it at once", async ({ page }) =>
    {
        const light = page.locator("#frame-shot .mediaframe-light");
        const dark = page.locator("#frame-shot .mediaframe-dark");

        await theme(page, "light");
        await expect(light).toBeVisible();
        await expect(dark).toBeHidden();
        await theme(page, "dark");
        await expect(dark).toBeVisible();
        await expect(light).toBeHidden();
        await expect(page.getByRole("img", { name: "The board, with three columns of work" }).first()).toBeVisible();
    });

    test("a placeholder shows its label and no play control, and adding a source hides the label",
        async ({ page }) =>
    {
        await expect(page.locator("#frame-soon .mediaframe-soon")).toHaveText("Video coming soon");
        await expect(page.locator("#frame-soon video")).not.toHaveAttribute("controls", /.*/);

        const label = page.locator("#frame-hand .mediaframe-soon");
        await expect(label).toBeVisible();
        await page.getByRole("button", { name: "Add the video" }).click();
        await expect(label).toBeHidden();
        await expect(page.locator("#frame-hand video")).toHaveAttribute("controls", "");
    });

    test("a video has the browser controls and does not play by itself", async ({ page }) =>
    {
        const video = page.locator("#frame-video video");

        await expect(video).toHaveAttribute("controls", "");
        await expect(video).not.toHaveAttribute("autoplay", /.*/);
        expect(await video.evaluate((v) => (v as HTMLVideoElement).paused)).toBe(true);
    });

    test("each frame keeps its ratio, and nothing scrolls sideways at 320 pixels", async ({ page }) =>
    {
        const ratio = (id: string): Promise<number> => page.locator(`#${id} .mediaframe-media`)
            .evaluate((e) => e.getBoundingClientRect().width / e.getBoundingClientRect().height);

        expect(await ratio("frame-r169")).toBeCloseTo(16 / 9, 1);
        expect(await ratio("frame-r43")).toBeCloseTo(4 / 3, 1);
        expect(await ratio("frame-r11")).toBeCloseTo(1, 1);
        await page.setViewportSize({ width: 320, height: 640 });
        expect(await page.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth))
            .toBe(true);
    });
});
