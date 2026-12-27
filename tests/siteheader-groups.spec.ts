/**
 * SPDX-FileCopyrightText: 2026 Priya Vijai Kalyan <priyavijai.kalyan2007@proton.me>
 * SPDX-FileCopyrightText: 2026 Outcrop Inc
 * SPDX-License-Identifier: MIT
 */
/**
 * ⚓ TESTS: SiteHeader link groups (end to end, H17)
 *
 * What jsdom cannot see: a group opening as a panel below its summary at a
 * wide width and in place at a narrow one, with no script, a click outside
 * it and Escape with the script, and its summary's touch target.
 */

import { test, expect, type Page } from "@playwright/test";

const PAGE = "/__siteheader_groups.html";

const HEADER = `<header class="siteheader"><a class="skip-link" href="#main">Skip to content</a>
<div class="siteheader-bar"><a class="siteheader-brand" href="/"><span class="siteheader-name">knobby.io</span></a>
<button class="siteheader-menubutton" type="button" aria-expanded="false" aria-controls="m" hidden>
<span class="siteheader-menuicon" aria-hidden="true"></span>Menu</button>
<div class="siteheader-menu" id="m"><nav class="siteheader-nav" aria-label="Main"><ul class="siteheader-links">
<li><details class="siteheader-group"><summary>Platform</summary><ul class="siteheader-grouplinks">
<li><a href="/platform/">Overview</a></li><li><a href="/platform/explorer/" aria-current="page">Explorer</a></li>
</ul></details></li><li><a href="/docs/">Docs</a></li></ul></nav></div></div></header>
<main id="main"><p>Page content.</p></main>`;

/** Serves a static page with a header whose first main link opens a group. */
async function serve(page: Page): Promise<void>
{
    const body = `<!DOCTYPE html><html lang="en"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<link rel="stylesheet" href="/css/custom.css"><link rel="stylesheet" href="/components/siteheader/siteheader.css">
<script src="/components/siteheader/siteheader.js" defer></script></head><body>${HEADER}</body></html>`;
    await page.route(`**${PAGE}`, (r) => r.fulfill({ contentType: "text/html", body }));
}

interface Placement
{
    position: string;
    below: boolean;
    bullets: string;
    summary: string;
    sideways: boolean;
}

/**
 * Where the open group's links sit against its summary, their bullets, how the summary is drawn (the theme's, not
 * the browser's list-item marker), and whether the page scrolls sideways.
 */
function placement(page: Page): Promise<Placement>
{
    return page.evaluate(() =>
    {
        const summary = document.querySelector(".siteheader-group > summary") as Element;
        const list = document.querySelector(".siteheader-grouplinks") as Element;
        return {
            position: getComputedStyle(list).position,
            below: list.getBoundingClientRect().top >= summary.getBoundingClientRect().bottom,
            bullets: getComputedStyle(list).listStyleType,
            summary: getComputedStyle(summary).display,
            sideways: document.documentElement.scrollWidth > document.documentElement.clientWidth,
        };
    });
}

test.describe("SiteHeader groups with JavaScript off", () =>
{
    test.use({ javaScriptEnabled: false });

    test("at 1280 pixels a group opens as a panel below its summary", async ({ page }) =>
    {
        await page.setViewportSize({ width: 1280, height: 720 });
        await serve(page);
        await page.goto(PAGE);
        await page.getByText("Platform", { exact: true }).click();

        await expect(page.getByRole("link", { name: "Explorer" })).toBeVisible();
        expect(await placement(page)).toEqual({ position: "absolute", below: true, bullets: "none",
            summary: "inline-flex", sideways: false });
    });

    test("at 320 pixels a group opens in place, as a nested list", async ({ page }) =>
    {
        await page.setViewportSize({ width: 320, height: 640 });
        await serve(page);
        await page.goto(PAGE);
        await page.getByText("Platform", { exact: true }).click();

        await expect(page.getByRole("link", { name: "Explorer" })).toBeVisible();
        expect(await placement(page)).toEqual({ position: "static", below: true, bullets: "none",
            summary: "inline-flex", sideways: false });
    });
});

test.describe("SiteHeader groups with the script", () =>
{
    test.use({ viewport: { width: 1280, height: 720 } });

    test("a click outside an open group closes it, and Escape returns the focus to its summary", async ({ page }) =>
    {
        await serve(page);
        await page.goto(PAGE);
        await page.waitForFunction(() => typeof (window as any).createSiteHeader === "function");
        await page.evaluate(() => { (window as any).createSiteHeader(document.body, { adopt: true }); });
        const group = page.locator("details.siteheader-group");
        const summary = group.locator("summary");

        await summary.click();
        await expect(group).toHaveAttribute("open", "");
        await page.getByText("Page content.").click();
        await expect(group).not.toHaveAttribute("open", "");

        await summary.focus();
        await page.keyboard.press("Enter");
        await page.keyboard.press("Tab");
        await expect(page.getByRole("link", { name: "Overview" })).toBeFocused();
        await page.keyboard.press("Escape");
        await expect(group).not.toHaveAttribute("open", "");
        await expect(summary).toBeFocused();
    });
});

test.describe("SiteHeader groups under a coarse pointer", () =>
{
    test.use({ hasTouch: true, viewport: { width: 1280, height: 720 } });

    test("a group summary is at least 44 pixels tall", async ({ page }) =>
    {
        await serve(page);
        await page.goto(PAGE);
        const box = await page.locator(".siteheader-group > summary").boundingBox();

        expect(box?.height ?? 0).toBeGreaterThanOrEqual(44);
    });
});
