/**
 * SPDX-FileCopyrightText: 2026 Priya Vijai Kalyan <priyavijai.kalyan2007@proton.me>
 * SPDX-FileCopyrightText: 2026 Outcrop Inc
 * SPDX-License-Identifier: MIT
 */
/**
 * ⚓ TESTS: Vditor.preview() runs in English (#329).
 * preview() defaults to zh_CN. Without `lang`, each preview fetches that language pack and sets the page's
 * Vditor strings to Chinese, so a code block's copy button is labeled "复制".
 */

import { test, expect } from "@playwright/test";

test("MarkdownEditor previews fetch no Chinese language pack, and the copy button says Copy", async ({ page }) =>
{
    const packs: string[] = [];
    page.on("request", (r) =>
    {
        if (r.url().includes("/dist/js/i18n/")) { packs.push(r.url()); }
    });

    await page.goto("/demo/components/markdowneditor.html");
    const copy = page.locator(".vditor-copy span[aria-label]").first();

    await expect(copy).toHaveAttribute("aria-label", "Copy");
    await page.waitForLoadState("networkidle");
    expect(packs.filter((u) => u.endsWith("/zh_CN.js"))).toEqual([]);
});
