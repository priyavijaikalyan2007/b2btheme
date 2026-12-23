/**
 * SPDX-FileCopyrightText: 2026 Priya Vijai Kalyan <priyavijai.kalyan2007@proton.me>
 * SPDX-FileCopyrightText: 2026 Outcrop Inc
 * SPDX-License-Identifier: MIT
 */
/**
 * ⚓ TESTS: SiteHeader (end to end)
 *
 * What jsdom cannot see: the menu collapsing at a real width, the page with
 * JavaScript off, the sticky header's height and where a linked heading
 * stops, the touch targets, and a static page under a strict
 * Content-Security-Policy.
 */

import { test, expect, type Page } from "@playwright/test";

const DEMO = "/demo/components/siteheader.html";

/** The links of the hand-written header in the demo: Outcrop's five main and three utility links. */
const ADOPTED = "#header-adopted";

/** True when nothing on the page scrolls sideways. */
function noSidewaysScroll(page: Page): Promise<boolean>
{
    return page.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth);
}

test.describe("SiteHeader with JavaScript off", () =>
{
    test.use({ javaScriptEnabled: false, viewport: { width: 320, height: 640 } });

    test("every link of a hand-written header shows at 320 pixels, and no menu button does", async ({ page }) =>
    {
        await page.goto(DEMO);
        const header = page.locator(`${ADOPTED} .siteheader`);

        await expect(header.locator(".siteheader-links a, .siteheader-utilitylinks a")).toHaveCount(8);
        for (const link of await header.locator(".siteheader-links a, .siteheader-utilitylinks a").all())
        {
            await expect(link).toBeVisible();
        }
        await expect(header.locator(".siteheader-menubutton")).toBeHidden();
        expect(await noSidewaysScroll(page)).toBe(true);
    });
});

test.describe("SiteHeader menu", () =>
{
    test.use({ viewport: { width: 320, height: 640 } });

    test("at 320 pixels the menu opens and closes, Escape returns the focus, and widening closes it",
        async ({ page }) =>
    {
        await page.goto(DEMO);
        await page.waitForFunction(() => typeof (window as any).createSiteHeader === "function");
        const header = page.locator(`${ADOPTED} .siteheader`);
        const button = header.getByRole("button", { name: "Menu" });
        const blog = header.getByRole("link", { name: "Blog" });

        await expect(button).toHaveAttribute("aria-expanded", "false");
        await expect(blog).toBeHidden();
        await button.click();
        await expect(button).toHaveAttribute("aria-expanded", "true");
        await expect(blog).toBeVisible();
        await blog.focus();
        await page.keyboard.press("Escape");
        await expect(button).toHaveAttribute("aria-expanded", "false");
        await expect(button).toBeFocused();

        await button.click();
        // A hidden button has no role, so from here the button is found by its class.
        const menuButton = header.locator(".siteheader-menubutton");
        await page.setViewportSize({ width: 1200, height: 640 });
        await expect(menuButton).toHaveAttribute("aria-expanded", "false");
        await expect(menuButton).toBeHidden();
        await expect(blog).toBeVisible();
    });

    test("nothing scrolls sideways at 320 pixels, with long labels", async ({ page }) =>
    {
        await page.goto(DEMO);
        await page.waitForFunction(() => typeof (window as any).createSiteHeader === "function");
        await page.locator("#header-long").getByRole("button", { name: "Menu" }).click();

        expect(await noSidewaysScroll(page)).toBe(true);
    });
});

test.describe("SiteHeader under a coarse pointer", () =>
{
    test.use({ hasTouch: true, viewport: { width: 1200, height: 640 } });

    test("every link, action and the brand are at least 44 pixels tall", async ({ page }) =>
    {
        await page.goto(DEMO);
        await page.waitForFunction(() => typeof (window as any).createSiteHeader === "function");
        const heights = await page.locator("#header-actions .siteheader")
            .locator(".siteheader-brand, .siteheader-links a, .siteheader-action")
            .evaluateAll(els => els.map(e => e.getBoundingClientRect().height));

        expect(heights.length).toBe(8);
        expect(Math.min(...heights)).toBeGreaterThanOrEqual(44);
    });
});

test.describe("SiteHeader on a static page", () =>
{
    const PAGE = "/__siteheader_static.html";
    const SCRIPT = "/__siteheader_site.js";

    /** A static page: a sticky hand-written header, a long main, and a heading far down to link to. */
    const HTML = `<!DOCTYPE html><html lang="en"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<link rel="stylesheet" href="/css/custom.css">
<link rel="stylesheet" href="/components/siteheader/siteheader.css">
<script src="/components/siteheader/siteheader.js" defer></script>
<script src="${SCRIPT}" defer></script></head><body>
<header class="siteheader siteheader-sticky"><a class="skip-link" href="#main">Skip to content</a>
<div class="siteheader-bar"><a class="siteheader-brand" href="/"><span class="siteheader-name">Outcrop</span></a>
<button class="siteheader-menubutton" type="button" aria-expanded="false" aria-controls="m" hidden>
<span class="siteheader-menuicon" aria-hidden="true"></span>Menu</button>
<div class="siteheader-menu" id="m"><nav class="siteheader-nav" aria-label="Main"><ul class="siteheader-links">
<li><a href="/platform/" aria-current="location">Platform</a></li>
<li><a href="#later">Later</a></li></ul></nav></div></div></header>
<main id="main"><div style="height:2000px"></div><h2 id="later">Later</h2><div style="height:2000px"></div></main>
</body></html>`;

    test.beforeEach(async ({ page }) =>
    {
        // script-src 'self' with no 'unsafe-inline', as the website teams serve. style-src allows the test's spacers.
        await page.route(`**${PAGE}`, (route) => route.fulfill({ contentType: "text/html", body: HTML,
            headers: { "Content-Security-Policy": "script-src 'self'; style-src 'self' 'unsafe-inline'" } }));
        await page.route(`**${SCRIPT}`, (route) => route.fulfill({ contentType: "text/javascript",
            body: "createSiteHeader(document.body, { adopt: true });" }));
    });

    test("an external script adopts the header under a strict Content-Security-Policy", async ({ page }) =>
    {
        const refused: string[] = [];
        page.on("console", (m) => { if (/Content Security Policy/i.test(m.text())) { refused.push(m.text()); } });
        await page.setViewportSize({ width: 320, height: 640 });
        await page.goto(PAGE);

        await expect(page.getByRole("button", { name: "Menu" })).toBeVisible();
        expect(refused).toEqual([]);
    });

    test("the section of a deeper page shows a bar under its link, lighter than the current page", async ({ page }) =>
    {
        await page.setViewportSize({ width: 1200, height: 640 });
        await page.goto(PAGE);
        const style = await page.getByRole("link", { name: "Platform" }).evaluate((e) =>
        {
            const s = getComputedStyle(e);
            return { line: s.textDecorationLine, thickness: s.textDecorationThickness, weight: s.fontWeight };
        });

        expect(style).toEqual({ line: "underline", thickness: "2px", weight: "400" });
    });

    test("a sticky header sets its height, and a heading reached by a link stops below it", async ({ page }) =>
    {
        await page.setViewportSize({ width: 1200, height: 640 });
        await page.goto(PAGE);
        await expect(page.locator(".siteheader")).toHaveClass(/siteheader-enhanced/);
        const height = await page.locator(".siteheader").evaluate(e => (e as HTMLElement).offsetHeight);

        expect(await page.evaluate(() => document.documentElement.style.getPropertyValue("--siteheader-height")))
            .toBe(`${height}px`);
        await page.getByRole("link", { name: "Later" }).click();
        await expect.poll(() => page.evaluate(() => window.scrollY)).toBeGreaterThan(1000);
        const heading = await page.locator("#later").evaluate(e => e.getBoundingClientRect().top);
        const bottom = await page.locator(".siteheader").evaluate(e => e.getBoundingClientRect().bottom);

        expect(heading).toBeGreaterThanOrEqual(bottom - 1);
    });
});
