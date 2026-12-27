/**
 * SPDX-FileCopyrightText: 2026 Priya Vijai Kalyan <priyavijai.kalyan2007@proton.me>
 * SPDX-FileCopyrightText: 2026 Outcrop Inc
 * SPDX-License-Identifier: MIT
 */
/**
 * ⚓ TESTS: SiteBackdrop (end to end)
 *
 * What jsdom cannot see: the backdrop fixed under the page and never a click
 * target, the copy that matches the theme, plain sections that let it show
 * while bands keep their backgrounds, a page without one unchanged, no
 * sideways scroll, and forced colors and print hiding it.
 */

import { test, expect, type Page } from "@playwright/test";

const PAGE = "/__sitebackdrop.html";
const TINY = "data:image/gif;base64,R0lGODlhAQABAAAAACw=";

const BACKDROP = `<div class="sitebackdrop" aria-hidden="true">
<img class="sitebackdrop-light" src="${TINY}" alt="" width="2048" height="2048" decoding="async">
<img class="sitebackdrop-dark" src="${TINY}" alt="" width="2048" height="2048" decoding="async"></div>`;

const SECTIONS = `<section class="sitesection" id="plain" aria-labelledby="p"><h2 id="p">Plain</h2>
<button type="button" id="action">An action</button></section>
<section class="sitesection sitesection-muted" id="muted" aria-labelledby="m"><h2 id="m">Muted</h2></section>`;

/** Serves a static page, with or without a backdrop, under a strict Content-Security-Policy. */
async function serve(page: Page, withBackdrop: boolean): Promise<void>
{
    const body = `<!DOCTYPE html><html lang="en"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<link rel="stylesheet" href="/css/custom.css"><link rel="stylesheet" href="/components/sitesection/sitesection.css">
<link rel="stylesheet" href="/components/sitebackdrop/sitebackdrop.css"></head>
<body>${withBackdrop ? BACKDROP : ""}<main>${SECTIONS}</main></body></html>`;
    await page.route(`**${PAGE}`, (r) => r.fulfill({ contentType: "text/html", body,
        headers: { "Content-Security-Policy": "script-src 'self'; style-src 'self'; img-src 'self' data:" } }));
}

/** A computed style of the first element the selector matches. */
function style(page: Page, selector: string, prop: string): Promise<string>
{
    return page.evaluate(([s, p]) => getComputedStyle(document.querySelector(s) as Element).getPropertyValue(p),
        [selector, prop]);
}

test.describe("SiteBackdrop", () =>
{
    test("it sits fixed under the page, is never a click target, and shows the copy for the theme", async ({ page }) =>
    {
        await serve(page, true);
        await page.goto(PAGE);
        const box = (await page.locator("#action").boundingBox())!;
        const hit = await page.evaluate(([x, y]) => document.elementFromPoint(x, y)?.id, [box.x + 4, box.y + 4]);
        const light = { light: await style(page, ".sitebackdrop-light", "display"),
            dark: await style(page, ".sitebackdrop-dark", "display") };
        await page.evaluate(() => document.documentElement.setAttribute("data-bs-theme", "dark"));

        expect(await style(page, ".sitebackdrop", "position")).toBe("fixed");
        expect(hit).toBe("action");
        expect(light).toEqual({ light: "block", dark: "none" });
        expect(await style(page, ".sitebackdrop-light", "display")).toBe("none");
        expect(await style(page, ".sitebackdrop-dark", "display")).toBe("block");
    });

    test("a plain section lets it show, a band keeps its background, and a page without one is unchanged",
        async ({ page }) =>
    {
        await serve(page, true);
        await page.goto(PAGE);
        const withIt = { plain: await style(page, "#plain", "background-color"),
            muted: await style(page, "#muted", "background-color") };
        await page.unrouteAll();
        await serve(page, false);
        await page.goto(PAGE);
        const without = { plain: await style(page, "#plain", "background-color"),
            muted: await style(page, "#muted", "background-color") };

        expect(withIt.plain).toBe("rgba(0, 0, 0, 0)");
        expect(withIt.muted).toBe(without.muted);
        expect(without.plain).not.toBe("rgba(0, 0, 0, 0)");
    });

    test("forced colors and print hide it", async ({ page }) =>
    {
        await serve(page, true);
        await page.emulateMedia({ forcedColors: "active" });
        await page.goto(PAGE);
        const forced = await style(page, ".sitebackdrop", "display");
        await page.emulateMedia({ forcedColors: "none", media: "print" });

        expect(forced).toBe("none");
        expect(await style(page, ".sitebackdrop", "display")).toBe("none");
    });

    test.describe("at 320 pixels", () =>
    {
        test.use({ viewport: { width: 320, height: 640 } });

        test("the backdrop fills the window with no sideways scroll", async ({ page }) =>
        {
            await serve(page, true);
            await page.goto(PAGE);
            const size = await page.locator(".sitebackdrop").boundingBox();
            const overflow = await page.evaluate(() =>
                document.documentElement.scrollWidth - document.documentElement.clientWidth);

            expect([Math.round(size!.width), Math.round(size!.height)]).toEqual([320, 640]);
            expect(overflow).toBeLessThanOrEqual(0);
        });
    });
});
