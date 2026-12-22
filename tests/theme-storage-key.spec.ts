/**
 * SPDX-FileCopyrightText: 2026 Priya Vijai Kalyan <priyavijai.kalyan2007@proton.me>
 * SPDX-FileCopyrightText: 2026 Outcrop Inc
 * SPDX-License-Identifier: MIT
 */
/**
 * ⚓ TESTS: a site's own theme key, shared by ThemeInit and ThemeToggle (end to end)
 *
 * Three of the four cases of specs/bugreports/2026-12-21-outcrop-static-website-theme-support.md, on a static
 * page under a strict Content-Security-Policy: ThemeInit names the key with data-storage-key on its script tag,
 * and the page's own external script makes a ThemeToggle with the same storageKey. The fourth, blocked storage,
 * is a unit test of ThemeToggle: with no key in use, as on main, nothing touches storage, so no browser test of
 * it could fail there.
 */

import { test, expect, type Page } from "@playwright/test";

const PAGE = "/__theme_key.html";
const SCRIPT = "/__theme_key_site.js";

const HTML = `<!DOCTYPE html><html lang="en"><head><meta charset="utf-8">
<link rel="stylesheet" href="/css/custom.css"><link rel="stylesheet" href="/components/themetoggle/themetoggle.css">
<script src="/js/theme-init.js" data-storage-key="outcrop-theme"></script>
<script src="/components/themetoggle/themetoggle.js" defer></script><script src="${SCRIPT}" defer></script>
</head><body><div id="toggle"></div></body></html>`;

async function serve(page: Page): Promise<string[]>
{
    const refused: string[] = [];
    page.on("console", (m) => { if (/Content Security Policy/i.test(m.text())) { refused.push(m.text()); } });
    await page.route(`**${PAGE}`, (r) => r.fulfill({ contentType: "text/html", body: HTML,
        headers: { "Content-Security-Policy": "script-src 'self'" } }));
    await page.route(`**${SCRIPT}`, (r) => r.fulfill({ contentType: "text/javascript",
        body: "createThemeToggle({ container: document.getElementById(\"toggle\"), "
            + "storageKey: \"outcrop-theme\" });" }));
    return refused;
}

/** The theme on <html>, as ThemeInit set it before the toggle loaded, and as the toggle keeps it. */
function theme(page: Page): Promise<string | null>
{
    return page.evaluate(() => document.documentElement.getAttribute("data-bs-theme"));
}

test.describe("a site theme key shared by ThemeInit and ThemeToggle", () =>
{
    test("a saved light mode wins over a dark system, on first paint and in the toggle", async ({ page }) =>
    {
        const refused = await serve(page);
        await page.emulateMedia({ colorScheme: "dark" });
        await page.addInitScript(() => { localStorage.setItem("outcrop-theme", "light"); });
        await page.goto(PAGE);

        await expect(page.getByRole("button", { name: "Light theme" })).toHaveAttribute("aria-pressed", "true");
        expect(await theme(page)).toBe("light");
        expect(refused).toEqual([]);
    });

    test("an explicit dark mode survives a system change and a reload", async ({ page }) =>
    {
        await serve(page);
        await page.emulateMedia({ colorScheme: "light" });
        await page.goto(PAGE);
        await page.getByRole("button", { name: "Dark theme" }).click();

        await page.emulateMedia({ colorScheme: "light" });
        await page.reload();
        await expect(page.getByRole("button", { name: "Dark theme" })).toHaveAttribute("aria-pressed", "true");
        expect(await theme(page)).toBe("dark");
    });

    test("automatic mode is saved under the site key, and follows the system without a reload", async ({ page }) =>
    {
        await serve(page);
        await page.emulateMedia({ colorScheme: "light" });
        await page.goto(PAGE);
        await page.getByRole("button", { name: "Dark theme" }).click();
        await page.getByRole("button", { name: "Auto (system)" }).click();

        expect(await page.evaluate(() => localStorage.getItem("outcrop-theme"))).toBe("auto");

        await page.emulateMedia({ colorScheme: "dark" });
        await expect.poll(() => theme(page)).toBe("dark");
        await page.emulateMedia({ colorScheme: "light" });
        await expect.poll(() => theme(page)).toBe("light");
    });
});
