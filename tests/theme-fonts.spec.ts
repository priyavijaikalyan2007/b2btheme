/**
 * SPDX-FileCopyrightText: 2026 Priya Vijai Kalyan <priyavijai.kalyan2007@proton.me>
 * SPDX-FileCopyrightText: 2026 Outcrop Inc
 * SPDX-License-Identifier: MIT
 */
/**
 * ⚓ TESTS: the theme fonts from /lib/ (end to end)
 *
 * Outcrop's check from specs/bugreports/2026-12-21-outcrop-static-website-theme-support.md: with the two font
 * stylesheets from this origin, text sets in Inter and code in JetBrains Mono, from files this origin serves, with
 * no request to another provider. Each served @font-face has url() sources only, with no local(), so a face whose
 * status is "loaded" came from the served files, whatever fonts the machine has.
 */

import { test, expect } from "@playwright/test";

const PAGE = "/__theme_fonts.html";

const HTML = `<!DOCTYPE html><html lang="en"><head><meta charset="utf-8">
<link rel="stylesheet" href="/css/custom.css">
<link rel="stylesheet" href="/lib/inter-5.3.2/inter.css">
<link rel="stylesheet" href="/lib/jetbrains-mono-5.3.1/jetbrains-mono.css">
</head><body><p id="text">Text in the theme, <em>with an italic</em>.</p><pre><code id="code">npm install</code></pre>
</body></html>`;

test("text and code take the theme fonts from this origin, with no other provider", async ({ page }) =>
{
    const elsewhere: string[] = [];
    page.on("request", (r) => { if (!r.url().startsWith("http://localhost")) { elsewhere.push(r.url()); } });
    await page.route(`**${PAGE}`, (r) => r.fulfill({ contentType: "text/html", body: HTML }));
    await page.goto(PAGE);
    await page.evaluate(() => document.fonts.ready);

    const loaded = await page.evaluate(() => [...document.fonts].filter((f) => f.status === "loaded")
        .map((f) => `${f.family.replace(/["']/g, "")} ${f.style} ${f.weight}`));

    expect(loaded).toEqual(expect.arrayContaining(["Inter normal 100 900", "Inter italic 100 900",
        "JetBrains Mono normal 400"]));
    expect(await page.evaluate(() => document.fonts.check("16px Inter")
        && document.fonts.check("16px \"JetBrains Mono\""))).toBe(true);
    expect(elsewhere).toEqual([]);
});
