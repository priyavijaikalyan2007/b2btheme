/**
 * SPDX-FileCopyrightText: 2026 Priya Vijai Kalyan <priyavijai.kalyan2007@proton.me>
 * SPDX-FileCopyrightText: 2026 Outcrop Inc
 * SPDX-License-Identifier: MIT
 */
/**
 * ⚓ TESTS: FeatureRow's lede and h2 title, and a plain MediaFrame (end to end)
 *
 * A row on its own reads as a section: its h2 title and its lede take the
 * sizes of a section's title and lede. A plain MediaFrame has no frame.
 */

import { test, expect, type Page } from "@playwright/test";

const PAGE = "/__featurerow_lede.html";

const BODY = `<section class="sitesection" aria-labelledby="s"><header class="sitesection-header">
<h2 class="sitesection-title" id="s">A section</h2><p class="sitesection-lede">The section lede.</p></header></section>
<section class="sitesection"><section class="featurerow" aria-labelledby="r"><div class="featurerow-text">
<h2 class="featurerow-title" id="r">A row on its own</h2><p class="featurerow-lede">The row lede.</p>
<p>Body text.</p></div><div class="featurerow-media"><figure class="mediaframe mediaframe-ratio-4x3 mediaframe-plain">
<div class="mediaframe-media"><img src="data:image/gif;base64,R0lGODlhAQABAAAAACw=" alt="An illustration"
width="1200" height="900"></div></figure></div></section></section>`;

/** Serves a static page with a section, and a row on its own beside a plain MediaFrame. */
async function serve(page: Page): Promise<void>
{
    const body = `<!DOCTYPE html><html lang="en"><head><meta charset="utf-8">
<link rel="stylesheet" href="/css/custom.css"><link rel="stylesheet" href="/components/sitesection/sitesection.css">
<link rel="stylesheet" href="/components/featurerow/featurerow.css">
<link rel="stylesheet" href="/components/mediaframe/mediaframe.css"></head><body><main>${BODY}</main></body></html>`;
    await page.route(`**${PAGE}`, (r) => r.fulfill({ contentType: "text/html", body }));
}

/** A computed style of the first element the selector matches. */
function style(page: Page, selector: string, prop: string): Promise<string>
{
    return page.evaluate(([s, p]) => getComputedStyle(document.querySelector(s) as Element)
        .getPropertyValue(p), [selector, prop]);
}

test.describe("FeatureRow lede and plain MediaFrame", () =>
{
    test("a row on its own has a section-sized title and lede, beside a frame with no edge", async ({ page }) =>
    {
        await page.setViewportSize({ width: 1440, height: 900 });
        await serve(page);
        await page.goto(PAGE);
        const sizes = {
            title: await style(page, ".featurerow-title", "font-size"),
            lede: await style(page, ".featurerow-lede", "font-size"),
            ledeColor: await style(page, ".featurerow-lede", "color"),
        };
        const frame = {
            border: await style(page, ".mediaframe-media", "border-top-width"),
            shadow: await style(page, ".mediaframe-media", "box-shadow"),
        };

        expect(sizes).toEqual({
            title: await style(page, ".sitesection-title", "font-size"),
            lede: await style(page, ".sitesection-lede", "font-size"),
            ledeColor: await style(page, ".sitesection-lede", "color"),
        });
        expect(frame).toEqual({ border: "0px", shadow: "none" });
    });
});
