/**
 * SPDX-FileCopyrightText: 2026 Priya Vijai Kalyan <priyavijai.kalyan2007@proton.me>
 * SPDX-License-Identifier: MIT
 */
/**
 * ⚓ TESTS: status, help and feedback on a touch screen (#181)
 *
 * jsdom has no layout and sends no events of its own, so these run in a browser, with a touch screen:
 *   - on each demo page, every target a finger meets is 44 CSS pixels each way, or 44 high where the
 *     component is a line of text (TOUCH_EXPERIENCE.md section 7). Each selector must match a drawn element,
 *     so a renamed class fails instead of passing with nothing measured;
 *   - HoverCard: a tap does not open an attached card, even one whose anchor takes focus, and openOnTap pins
 *     it until a tap outside. A mouse still opens it, on the same touch screen (section 9, item 6);
 *   - HelpTooltip: a finger takes the 44 px around the small icon, the first tap shows the text, and the
 *     second opens the drawer (#245);
 *   - HelpDrawer's edge leaves a vertical swipe to the page (the section 9 touch-action table).
 */

import { expect, test, type Page } from "@playwright/test";

test.use({ hasTouch: true });

/** The drawn elements under each selector, and those smaller than 44px either way, or high when asked. */
async function measure(page: Page, selectors: string[], heightOnly: boolean)
{
    return page.evaluate(({ sels, tall }) => sels.map((sel) =>
    {
        const drawn = Array.from(document.querySelectorAll<HTMLElement>(sel))
            .filter((e) => e.getClientRects().length > 0);
        const small = drawn.map((e) => e.getBoundingClientRect())
            .filter((b) => b.height < 44 || (!tall && b.width < 44))
            .map((b) => `${Math.round(b.width)}x${Math.round(b.height)}`);
        return { sel, drawn: drawn.length, small };
    }), { sels: selectors, tall: heightOnly });
}

const PAGES: Array<{ name: string; open?: string; targets: string[]; tall?: string[] }> = [
    { name: "toast", open: "#toast-demo-action", targets: [".pvk-toast-close", ".pvk-toast-action"] },
    { name: "emptystate", targets: [".emptystate-action", ".emptystate-secondary"] },
    { name: "statusbadge", targets: [".statusbadge-clickable"] },
    { name: "pill", targets: [".pill-clickable", ".pill-dismiss"] },
    { name: "personchip", targets: [".personchip-clickable"] },
    { name: "presenceindicator", targets: [".presence-indicator-stack"] },
    { name: "typebadge", targets: [], tall: [".typebadge-sm"] },
    { name: "helpdrawer", open: "#demo-helpdrawer-open", targets: [".helpdrawer-close-btn"] },
    { name: "guidedtour", open: "#demo-guidedtour-start", targets: [".guidedtour-btn"] },
    { name: "feedback", targets: [".feedback-btn"] },
    { name: "reasoningaccordion", targets: [".reasoning-btn"], tall: [".reasoning-step-header"] },
    { name: "marketinghero", targets: [".marketinghero-actions .btn"] },
    { name: "sitefooter", targets: [], tall: [".sitefooter-links a", ".sitefooter-legallinks a"] },
];

for (const p of PAGES)
{
    test(`${p.name}: each target is 44px under a coarse pointer`, async ({ page }) =>
    {
        await page.goto(`/demo/components/${p.name}.html`);
        expect(await page.evaluate(() => matchMedia("(any-pointer: coarse)").matches)).toBe(true);
        if (p.open) { await page.locator(p.open).first().click(); }
        await page.locator(`${[...p.targets, ...(p.tall ?? [])][0]}:visible`).first().waitFor();
        // A popup slides or fades in as it opens, so it is measured once those animations end. A toast's
        // countdown, a pulse and a spinner run longer or forever, so the wait leaves them out.
        await page.waitForFunction(() => document.getAnimations().every((a) =>
            a.playState !== "running" || Number(a.effect?.getComputedTiming().endTime) > 1000));

        const found = [...await measure(page, p.targets, false), ...await measure(page, p.tall ?? [], true)];
        expect(found.filter((f) => f.drawn === 0).map((f) => f.sel)).toEqual([]);
        expect(found.filter((f) => f.small.length > 0)).toEqual([]);
    });
}

/** The middle of an element, in page pixels. */
async function middle(page: Page, selector: string): Promise<{ x: number; y: number }>
{
    const box = await page.locator(selector).first().boundingBox();
    if (!box) { throw new Error(`${selector} is not drawn`); }
    return { x: box.x + box.width / 2, y: box.y + box.height / 2 };
}

test("HoverCard: a tap does not open an attached card, and a mouse on the same screen does", async ({ page }) =>
{
    await page.goto("/demo/components/hovercard.html");
    const card = page.locator(".hovercard.hovercard-open");

    // The tile takes focus on the tap, and focus from a tap is not keyboard focus.
    const tile = await middle(page, "#demo-tile-title");
    await page.touchscreen.tap(tile.x, tile.y);
    await page.waitForTimeout(600);
    await expect(card).toHaveCount(0);

    await page.mouse.move(tile.x, tile.y);
    await expect(card).toHaveCount(1);
});

test("HoverCard: openOnTap pins the card at once, and a tap outside closes it", async ({ page }) =>
{
    await page.goto("/demo/components/hovercard.html");
    const card = page.locator(".hovercard.hovercard-open");
    const info = await middle(page, "#demo-tap-info");

    await page.touchscreen.tap(info.x, info.y);
    await expect(card).toHaveCount(1);
    await expect(card).toContainText("Retention");

    await page.touchscreen.tap(5, 5);
    await expect(card).toHaveCount(0);

    await page.touchscreen.tap(info.x, info.y);
    await expect(card).toHaveCount(1);
    await page.touchscreen.tap(info.x, info.y);
    await expect(card).toHaveCount(0);
});

test("HelpTooltip: a finger takes 44px around the icon, the first tap shows the text, the second opens the drawer",
    async ({ page }) =>
    {
        await page.goto("/demo/components/helpdrawer.html");
        expect(await page.evaluate(() => matchMedia("(hover: none)").matches)).toBe(true);
        const icon = page.locator("#demo-helptooltip-target .helptooltip-icon");
        const box = await icon.boundingBox();
        if (!box) { throw new Error("the help icon is not drawn"); }
        expect(box.width).toBeLessThan(44);

        // A tap beside the icon, 20 px from its middle, still reaches it.
        const at = { x: box.x + box.width / 2 + 20, y: box.y + box.height / 2 };
        await page.touchscreen.tap(at.x, at.y);
        await expect(page.locator(".helptooltip-popup")).toHaveCount(1);

        await page.touchscreen.tap(at.x, at.y);
        await expect(page.locator(".helpdrawer.helpdrawer-open")).toHaveCount(1);
    });

test("HelpDrawer's edge leaves a vertical swipe to the page", async ({ page }) =>
{
    await page.goto("/demo/components/helpdrawer.html");
    await page.locator("#demo-helpdrawer-open").click();
    const edge = page.locator(".helpdrawer-resize-handle");
    await edge.waitFor();
    expect(await edge.evaluate((el) => getComputedStyle(el).touchAction)).toBe("pan-y");
});
