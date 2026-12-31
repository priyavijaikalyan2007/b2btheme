/**
 * SPDX-FileCopyrightText: 2026 Priya Vijai Kalyan <priyavijai.kalyan2007@proton.me>
 * SPDX-FileCopyrightText: 2026 Outcrop Inc
 * SPDX-License-Identifier: MIT
 */
/**
 * ⚓ TESTS: EmptyState animated scenes (end to end)
 *
 * What jsdom cannot see: the CSS animations on each scene, that each plays a
 * set number of times and stops on its drawing, that reduced motion shows
 * only the drawing, and that showing a scene again plays it again.
 * specs/emptystate.prd.md section 4.6.
 */

import { test, expect, type Page } from "@playwright/test";

const DEMO = "/demo/components/emptystate.html";

/** Each moving part of every scene on the page, with what the test reads from it. */
async function readParts(page: Page, read: "animation" | "frame"): Promise<string[]>
{
    return page.locator("#emptystate-animation-section").evaluate((section, what) =>
        [...section.querySelectorAll<SVGElement>(".emptystate-animation [class^=\"emptystate-anim-\"]")].map((el) =>
        {
            const scene = el.closest(".emptystate-animation")?.className.replace(/.*emptystate-animation-/, "");
            const part = el.getAttribute("class")?.replace("emptystate-anim-", "");
            const s = getComputedStyle(el);
            const values = what === "animation"
                ? [s.animationName, s.animationIterationCount, s.animationFillMode]
                // An identity matrix and none draw the same frame. A finished animation may report either.
                : [s.transform === "matrix(1, 0, 0, 1, 0, 0)" ? "none" : s.transform, s.opacity, s.strokeDashoffset];

            return `${scene}/${part} ${values.join(" ")}`;
        }), read);
}

test.describe("EmptyState animated scenes", () =>
{
    test("each scene plays a set number of times and holds its last frame", async ({ page }) =>
    {
        await page.goto(DEMO);

        expect(await readParts(page, "animation")).toEqual([
            "inbox/letter emptystate-inbox-letter 3 both",
            "inbox/tray emptystate-inbox-tray 3 both",
            "search/lens emptystate-search-lens 3 both",
            "search/glint none 1 none",
            "folder/front emptystate-folder-front 3 both",
            "done/ring emptystate-done-ring 1 both",
            "done/check emptystate-done-check 1 both",
            "disconnected/plug emptystate-disconnected-plug 3 both",
            "disconnected/spark emptystate-disconnected-spark 3 both",
            "disconnected/socket emptystate-disconnected-socket 3 both",
            "error/sign emptystate-error-sign 2 both",
        ]);
    });

    test("a scene that has played rests on the same frame reduced motion shows", async ({ page }) =>
    {
        await page.goto(DEMO);
        await page.evaluate(() => document.getAnimations().forEach((a) => a.finish()));
        const played = await readParts(page, "frame");
        await page.emulateMedia({ reducedMotion: "reduce" });
        const still = await readParts(page, "frame");

        expect(played.length).toBe(11);
        expect(played).toEqual(still);
    });

    test("under reduced motion no part of any scene moves", async ({ page }) =>
    {
        await page.emulateMedia({ reducedMotion: "reduce" });
        await page.goto(DEMO);
        const names = (await readParts(page, "animation")).map((line) => line.split(" ")[1]);

        expect([names.length, [...new Set(names)]]).toEqual([11, ["none"]]);
    });

    test("showing the scenes again plays them again", async ({ page }) =>
    {
        await page.goto(DEMO);
        await page.evaluate(() => document.getAnimations().forEach((a) => a.finish()));
        const running = (): Promise<number> => page.evaluate(() => document.getAnimations()
            .filter((a) => a instanceof CSSAnimation && a.animationName.startsWith("emptystate-")
                && a.playState === "running").length);
        const before = await running();
        await page.locator("#emptystate-replay").click();
        const after = await running();

        expect([before, after]).toEqual([0, 10]);
    });
});
