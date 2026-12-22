/**
 * SPDX-FileCopyrightText: 2026 Priya Vijai Kalyan <priyavijai.kalyan2007@proton.me>
 * SPDX-FileCopyrightText: 2026 Outcrop Inc
 * SPDX-License-Identifier: MIT
 */
/**
 * ⚓ TESTS: ThemeFonts
 * The committed font stylesheets match what scripts/theme-fonts.mjs writes from the installed packages, so a
 * version bump that does not run the script fails here, and every file a stylesheet names is one /lib/ serves.
 */

import { describe, test, expect } from "vitest";
import { readFileSync, readdirSync } from "node:fs";
import { join } from "node:path";
import { THEME_FONTS, fontStylesheet, fontStylesheetPath } from "./theme-fonts.mjs";

/** The font with this name. */
function font(name: string): (typeof THEME_FONTS)[number]
{
    return THEME_FONTS.find(f => f.name === name) as (typeof THEME_FONTS)[number];
}

/** The files a stylesheet names, and the files /lib/ serves beside it. */
function namedAndServed(name: string): [string[], string[]]
{
    const f = font(name);
    const named = [...readFileSync(fontStylesheetPath(f), "utf8").matchAll(/url\(\.\/files\/([^)]+)\)/g)]
        .map(m => m[1]).sort();
    const served = readdirSync(join("node_modules", f.pkg, "files")).filter(file => f.files.test(file)).sort();
    return [named, served];
}

describe("theme fonts", () =>
{
    test("the committed inter stylesheet is what the script writes", () =>
    {
        expect(readFileSync(fontStylesheetPath(font("inter")), "utf8")).toBe(fontStylesheet(font("inter")));
    });

    test("the committed jetbrains-mono stylesheet is what the script writes", () =>
    {
        expect(readFileSync(fontStylesheetPath(font("jetbrains-mono")), "utf8"))
            .toBe(fontStylesheet(font("jetbrains-mono")));
    });

    test("every file the inter stylesheet names is served beside it", () =>
    {
        const [named, served] = namedAndServed("inter");

        expect([named.length, named]).toEqual([14, served]);
    });

    test("every file the jetbrains-mono stylesheet names is served beside it", () =>
    {
        const [named, served] = namedAndServed("jetbrains-mono");

        expect([named.length, named]).toEqual([12, served]);
    });

    test("the families are the ones the font stack of the theme asks for", () =>
    {
        const families = THEME_FONTS.map(f => [...new Set([...readFileSync(fontStylesheetPath(f), "utf8")
            .matchAll(/font-family: \x27([^\x27]+)\x27/g)].map(m => m[1]))]);

        expect(families).toEqual([["Inter"], ["JetBrains Mono"]]);
    });
});
