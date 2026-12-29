/**
 * SPDX-FileCopyrightText: 2026 Priya Vijai Kalyan <priyavijai.kalyan2007@proton.me>
 * SPDX-FileCopyrightText: 2026 Outcrop Inc
 * SPDX-License-Identifier: MIT
 */
/**
 * ⚓ TESTS: the outcrop icon pack in a real browser (docs/ICON_PACKS.md). The
 *    Ribbon draws a monochrome outcrop icon as a mask over the text colour and
 *    a colour one as an image, and the gap the mask in each SVG cuts around
 *    the badge is empty where the Fluent UI base alone draws.
 */

import { test, expect, type Page } from "@playwright/test";

const PAGE = "/__outcrop_icons.html";

/** Serves a Ribbon with one monochrome and one colour outcrop icon. */
async function serve(page: Page): Promise<void>
{
    const body = `<!DOCTYPE html><html lang="en"><head><meta charset="utf-8">
<link rel="stylesheet" href="/css/custom.css"><link rel="stylesheet" href="/icons/bootstrap-icons.css">
<link rel="stylesheet" href="/components/ribbon/ribbon.css">
<link rel="stylesheet" href="/icons/outcrop/outcrop-mono.css">
<link rel="stylesheet" href="/icons/outcrop/outcrop-color.css">
<script src="/components/ribbon/ribbon.js"></script>
</head><body><div id="host"></div><script>
createRibbon({ tabs: [{ id: "home", label: "Home", groups: [{ id: "g", label: "Picture", controls: [
    { type: "button", id: "recolour", label: "Recolour", icon: "outcrop-image-recolour-16-regular", size: "small" },
    { type: "button", id: "add", label: "Add image", icon: "outcrop-image-add-32-color", size: "large" }] }] }],
    activeTabId: "home" }, "host");
</script></body></html>`;
    await page.route(`**${PAGE}`, (r) => r.fulfill({ contentType: "text/html", body }));
}

test.describe("outcrop icon pack", () =>
{
    test("the Ribbon draws a monochrome outcrop icon as a mask and a colour one as an image", async ({ page }) =>
    {
        await serve(page);
        await page.goto(PAGE);

        const found = await page.evaluate(() =>
        {
            const mono = getComputedStyle(document.querySelector("i.outcrop-image-recolour-16-regular")!);
            const colour = getComputedStyle(document.querySelector("i.outcrop-image-add-32-color")!);
            return { mask: mono.maskImage.includes("outcrop/media/image-recolour-16-regular.svg"),
                tinted: mono.backgroundColor === mono.color,
                image: colour.backgroundImage.includes("outcrop/media/image-add-32-color.svg"),
                width: colour.width };
        });

        expect(found).toEqual({ mask: true, tinted: true, image: true, width: "32px" });
    });

    test("the gap around the badge is empty where the Fluent UI base draws", async ({ page }) =>
    {
        await page.goto("/css/custom.css");

        // The 24 px badge is a circle of radius 5.5 at (17.5, 17.5), and the gap runs to 6.5.
        const ring = await page.evaluate(async () =>
        {
            const scale = 10;
            async function alphaInRing(src: string): Promise<number>
            {
                const img = new Image();
                img.src = src;
                await img.decode();
                const canvas = document.createElement("canvas");
                canvas.width = canvas.height = 24 * scale;
                const ctx = canvas.getContext("2d")!;
                ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
                const data = ctx.getImageData(0, 0, canvas.width, canvas.height).data;
                let most = 0;
                for (let y = 0; y < canvas.height; y++)
                {
                    for (let x = 0; x < canvas.width; x++)
                    {
                        const d = Math.hypot(x + 0.5 - 17.5 * scale, y + 0.5 - 17.5 * scale) / scale;
                        if (d > 5.7 && d < 6.3)
                        {
                            most = Math.max(most, data[(y * canvas.width + x) * 4 + 3]);
                        }
                    }
                }
                return most;
            }
            return { base: await alphaInRing("/icons/fluent-ui/text-editing/diagram-24-regular.svg"),
                composed: await alphaInRing("/icons/outcrop/text-editing/diagram-check-24-regular.svg") };
        });

        expect({ baseDrawsThere: ring.base > 128, gapIsEmpty: ring.composed < 16 })
            .toEqual({ baseDrawsThere: true, gapIsEmpty: true });
    });
});
