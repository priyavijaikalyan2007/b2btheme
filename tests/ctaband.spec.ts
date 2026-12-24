/**
 * SPDX-FileCopyrightText: 2026 Priya Vijai Kalyan <priyavijai.kalyan2007@proton.me>
 * SPDX-FileCopyrightText: 2026 Outcrop Inc
 * SPDX-License-Identifier: MIT
 */
/**
 * ⚓ TESTS: CTABand (end to end)
 *
 * What jsdom cannot see: the buttons the band restyles for the primary
 * surface in light and dark modes, the muted band keeping the page's own
 * buttons, the split layout at each width, and the layout at 320 pixels.
 * specs/ctaband.prd.md C1 to C3.
 */

import { test, expect, type Page } from "@playwright/test";

const DEMO = "/demo/components/ctaband.html";

/** A token's computed color, read through a probe. */
function token(page: Page, name: string): Promise<string>
{
    return page.evaluate((n) =>
    {
        const probe = document.createElement("div");
        probe.style.color = `var(${n})`;
        document.body.appendChild(probe);
        const value = getComputedStyle(probe).color;
        probe.remove();
        return value;
    }, name);
}

/** The colors of a band's title, lede and buttons. */
function inks(page: Page, band: string): Promise<Record<string, string>>
{
    return page.evaluate((b) =>
    {
        const root = document.getElementById(b) as HTMLElement;
        const style = (s: string) => getComputedStyle(root.querySelector(s) as HTMLElement);
        return {
            band: getComputedStyle(root).backgroundColor,
            title: style(".ctaband-title").color,
            lede: style(".ctaband-lede").color,
            primaryFill: style(".btn-primary").backgroundColor,
            primaryText: style(".btn-primary").color,
            outlineText: style(".btn-outline-secondary").color,
        };
    }, band);
}

test.describe("CTABand surfaces", () =>
{
    test("on the primary band the text and the outline button take the ink, and btn-primary takes it as its fill, "
        + "in light and dark modes", async ({ page }) =>
    {
        // A button fades its colors when the theme changes. Bootstrap drops the fade under reduced motion, so
        // each read sees the settled color.
        await page.emulateMedia({ reducedMotion: "reduce" });
        await page.goto(DEMO);
        const found: boolean[][] = [];
        for (const mode of ["light", "dark"])
        {
            await page.evaluate((m) => document.documentElement.setAttribute("data-bs-theme", m), mode);
            const ink = await token(page, "--theme-text-on-primary");
            const fill = await page.evaluate(() =>
            {
                const probe = document.createElement("div");
                probe.style.backgroundColor = "var(--theme-primary)";
                document.body.appendChild(probe);
                const value = getComputedStyle(probe).backgroundColor;
                probe.remove();
                return value;
            });
            const band = await inks(page, "cta-one-band");
            found.push([band.band === fill, band.title === ink, band.lede === ink, band.primaryFill === ink,
                band.primaryText === fill, band.outlineText === ink]);
        }

        expect(found).toEqual([[true, true, true, true, true, true], [true, true, true, true, true, true]]);
    });

    test("the muted band keeps the page buttons and text", async ({ page }) =>
    {
        await page.goto(DEMO);
        const primary = await token(page, "--theme-text-primary");
        const band = await page.evaluate(() =>
        {
            const root = document.getElementById("cta-three-band") as HTMLElement;
            const probe = document.createElement("a");
            probe.className = "btn btn-primary";
            document.body.appendChild(probe);
            const plain = getComputedStyle(probe).backgroundColor;
            probe.remove();
            return { title: getComputedStyle(root.querySelector(".ctaband-title") as HTMLElement).color,
                fill: getComputedStyle(root.querySelector(".btn-primary") as HTMLElement).backgroundColor, plain };
        });

        expect(band.title).toBe(primary);
        expect(band.fill).toBe(band.plain);
    });
});

test.describe("CTABand split at 1440 pixels", () =>
{
    test.use({ viewport: { width: 1440, height: 900 } });

    test("the actions sit to the right of the text", async ({ page }) =>
    {
        await page.goto(DEMO);
        const boxes = await page.evaluate(() =>
        {
            const root = document.getElementById("cta-two-band") as HTMLElement;
            const box = (s: string) => (root.querySelector(s) as HTMLElement).getBoundingClientRect();
            return { text: box(".ctaband-text").right, actions: box(".ctaband-actions").left };
        });

        expect(boxes.actions).toBeGreaterThan(boxes.text);
    });
});

test.describe("CTABand split at 320 pixels", () =>
{
    test.use({ viewport: { width: 320, height: 800 } });

    test("the actions sit below the text, and nothing scrolls sideways", async ({ page }) =>
    {
        await page.goto(DEMO);
        const found = await page.evaluate(() =>
        {
            const root = document.getElementById("cta-two-band") as HTMLElement;
            const box = (s: string) => (root.querySelector(s) as HTMLElement).getBoundingClientRect();
            return { textBottom: box(".ctaband-text").bottom, actionsTop: box(".ctaband-actions").top,
                overflow: document.documentElement.scrollWidth - document.documentElement.clientWidth };
        });

        expect(found.actionsTop).toBeGreaterThan(found.textBottom - 1);
        expect(found.overflow).toBeLessThanOrEqual(0);
    });
});

test.describe("CTABand from the factory", () =>
{
    test("an action written as an agent writes it sends action", async ({ page }) =>
    {
        await page.goto(DEMO);
        await page.getByRole("button", { name: "Send the action" }).click();

        await expect(page.locator("#cta-factory-heard")).toHaveText("Clicked: Send the action.");
    });
});
