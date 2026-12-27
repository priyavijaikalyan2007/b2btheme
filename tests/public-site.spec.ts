/**
 * SPDX-FileCopyrightText: 2026 Priya Vijai Kalyan <priyavijai.kalyan2007@proton.me>
 * SPDX-FileCopyrightText: 2026 Outcrop Inc
 * SPDX-License-Identifier: MIT
 */
/**
 * ⚓ TESTS: Public surface foundations (end to end)
 *
 * The sample public page, with no component script. At each width, the
 * content of SiteHeader, MarketingHero, SiteSection and SiteFooter starts on one line: the
 * 19.5 px gutter, or the edge of the 1200 px page width when the window is
 * wider. specs/public-surfaces.prd.md sections 3 and 7, and specs/sitesection.prd.md S2.
 */

import { test, expect, type Page } from "@playwright/test";

const DEMO = "/demo/public-site.html";

/** The left edge of each component's content, and where the rule puts it. */
async function contentEdges(page: Page): Promise<Record<string, number>>
{
    return page.evaluate(() =>
    {
        const edge = (selector: string): number =>
        {
            const el = document.querySelector(selector) as HTMLElement;
            return el.getBoundingClientRect().left + parseFloat(getComputedStyle(el).paddingLeft);
        };
        const width = document.documentElement.clientWidth;
        return {
            expected: Math.max(19.5, (width - 1200) / 2),
            header: edge(".siteheader-bar"),
            hero: edge(".marketinghero"),
            section: edge(".sitesection"),
            band: edge(".sitesection-emphasis"),
            cta: edge(".ctaband"),
            path: edge(".breadcrumb-nav"),
            footer: edge(".sitefooter"),
            overflow: document.documentElement.scrollWidth - width,
        };
    });
}

/** One width: the content edges sit on the rule's line, and nothing scrolls sideways. */
function alignsAt(width: number): void
{
    test.describe("The public page at " + width + " pixels", () =>
    {
        test.use({ viewport: { width, height: 900 } });

        test("the header, hero, sections, band and footer content start on one line, and nothing scrolls sideways",
            async ({ page }) =>
        {
            await page.goto(DEMO);
            const edges = await contentEdges(page);

            expect(edges.header).toBeCloseTo(edges.expected, 1);
            expect(edges.hero).toBeCloseTo(edges.expected, 1);
            expect(edges.section).toBeCloseTo(edges.expected, 1);
            expect(edges.band).toBeCloseTo(edges.expected, 1);
            expect(edges.cta).toBeCloseTo(edges.expected, 1);
            expect(edges.path).toBeCloseTo(edges.expected, 1);
            expect(edges.footer).toBeCloseTo(edges.expected, 1);
            expect(edges.overflow).toBeLessThanOrEqual(0);
        });
    });
}

alignsAt(320);
alignsAt(768);
alignsAt(1440);
alignsAt(1920);

test.describe("The page type scale and the muted band", () =>
{
    test.use({ viewport: { width: 1920, height: 900 } });

    test("at 1920 pixels the display title is 64 pixels, a hero title 56, and the band takes the sunken surface",
        async ({ page }) =>
    {
        await page.goto(DEMO);
        const found = await page.evaluate(() =>
        {
            const style = (selector: string): CSSStyleDeclaration =>
                getComputedStyle(document.querySelector(selector) as HTMLElement);
            const probe = document.createElement("div");
            probe.style.backgroundColor = "var(--theme-surface-sunken-bg)";
            document.body.appendChild(probe);
            const sunken = getComputedStyle(probe).backgroundColor;
            probe.remove();
            return {
                display: style(".marketinghero-display .marketinghero-title").fontSize,
                hero: style(".marketinghero-band .marketinghero-title").fontSize,
                body: style(".marketinghero-band .marketinghero-lede").fontSize,
                band: style(".marketinghero-band").backgroundColor,
                sunken,
            };
        });

        expect(found.display).toBe("64px");
        expect(found.hero).toBe("56px");
        expect(found.body).toBe("20px");
        expect(found.band).toBe(found.sunken);
    });
});
