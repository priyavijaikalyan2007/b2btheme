/**
 * SPDX-FileCopyrightText: 2026 Priya Vijai Kalyan <priyavijai.kalyan2007@proton.me>
 * SPDX-FileCopyrightText: 2026 Outcrop Inc
 * SPDX-License-Identifier: MIT
 */
/**
 * ⚓ TESTS: ConsentBanner (end to end)
 *
 * What jsdom cannot see: the two equal buttons as a real engine lays them out,
 * the banner over a page that still scrolls, its height property, the stored
 * answer across a reload, a footer button that reopens it, and a static page
 * under a strict Content-Security-Policy.
 */

import { test, expect, type Page } from "@playwright/test";

const PAGE = "/__consent.html";
const SCRIPT = "/__consent_site.js";

const HTML = `<!DOCTYPE html><html lang="en"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<link rel="stylesheet" href="/css/custom.css"><link rel="stylesheet" href="/components/consentbanner/consentbanner.css">
<script src="/components/consentcore/consentcore.js" defer></script>
<script src="/components/consentbanner/consentbanner.js" defer></script><script src="${SCRIPT}" defer></script>
</head><body><main id="main"><h1>Outcrop</h1><div style="height:2000px"></div>
<button type="button" data-consent-open>Cookie settings</button></main></body></html>`;

async function serve(page: Page): Promise<string[]>
{
    const refused: string[] = [];
    page.on("console", (m) => { if (/Content Security Policy/i.test(m.text())) { refused.push(m.text()); } });
    await page.route(`**${PAGE}`, (r) => r.fulfill({ contentType: "text/html", body: HTML,
        headers: { "Content-Security-Policy": "script-src 'self'; style-src 'self' 'unsafe-inline'" } }));
    await page.route(`**${SCRIPT}`, (r) => r.fulfill({ contentType: "text/javascript", body:
        "createConsentBanner({ categories: [{ id: \"analytics\", label: \"Analytics\" }], policyVersion: \"1\", "
        + "policyHref: \"/privacy/\" });" }));
    return refused;
}

test.describe("ConsentBanner", () =>
{
    test("Accept all and Reject all have one size, and the page under the banner still scrolls", async ({ page }) =>
    {
        const refused = await serve(page);
        await page.goto(PAGE);
        const region = page.getByRole("region", { name: "Cookie consent" });
        const accept = await region.getByRole("button", { name: "Accept all" }).boundingBox();
        const reject = await region.getByRole("button", { name: "Reject all" }).boundingBox();

        await expect(region).toBeVisible();
        expect([Math.round(accept!.width), Math.round(accept!.height)])
            .toEqual([Math.round(reject!.width), Math.round(reject!.height)]);
        await page.mouse.wheel(0, 600);
        await expect.poll(() => page.evaluate(() => window.scrollY)).toBeGreaterThan(0);
        expect(refused).toEqual([]);
    });

    test("the banner sets its height on html, as a page pads its bottom by", async ({ page }) =>
    {
        await serve(page);
        await page.goto(PAGE);
        const region = page.getByRole("region", { name: "Cookie consent" });
        await expect(region).toBeVisible();
        const height = await region.evaluate((e) => (e as HTMLElement).offsetHeight);

        expect(await page.evaluate(() => document.documentElement.style.getPropertyValue("--consentbanner-height")))
            .toBe(`${height}px`);
    });

    test("a choice is stored, so a reload keeps the banner closed", async ({ page }) =>
    {
        await serve(page);
        await page.goto(PAGE);
        await page.getByRole("button", { name: "Reject all" }).click();
        await expect(page.getByRole("region", { name: "Cookie consent" })).toBeHidden();

        await page.reload();
        await page.waitForFunction(() => typeof (window as any).createConsentBanner === "function");
        await expect(page.locator(".consentbanner")).toBeHidden();
    });

    test("a footer button reopens the settings, and the focus returns to it after saving", async ({ page }) =>
    {
        await serve(page);
        await page.goto(PAGE);
        await page.getByRole("button", { name: "Accept all" }).click();
        await expect(page.locator(".consentbanner")).toBeHidden();
        const opener = page.getByRole("button", { name: "Cookie settings" });

        await opener.click();
        const analytics = page.getByRole("switch", { name: "Analytics" });
        await expect(analytics).toBeChecked();
        await analytics.uncheck();
        await page.getByRole("button", { name: "Save choices" }).click();

        await expect(page.locator(".consentbanner")).toBeHidden();
        await expect(opener).toBeFocused();
    });
});
