#!/usr/bin/env node
/**
 * SPDX-FileCopyrightText: 2026 Priya Vijai Kalyan <priyavijai.kalyan2007@proton.me>
 * SPDX-FileCopyrightText: 2026 Outcrop Inc
 * SPDX-License-Identifier: MIT
 */
/**
 * ⚓ SCRIPT: ThemeFonts
 * 📜 PURPOSE: Writes the one stylesheet for each theme font that /lib/ serves
 *    as the hashed entry of its tree: cdn/fonts/inter.css and
 *    cdn/fonts/jetbrains-mono.css. Each is the package's own @font-face rules,
 *    under the family name the theme's font stack asks for, with the weights
 *    and styles the theme uses joined, and woff2 sources only.
 * 🔗 RELATES: [[VendorClosure]], docs/FONT_GUIDE.md, LIB_MAINTENANCE.md (Operation F)
 * ⚡ FLOW: [node_modules/@fontsource*] -> [themeFonts()] -> [cdn/fonts/*.css] -> [vendor-closure tree]
 *
 * WHY A WRITTEN FILE. Every other /lib/ asset is a package's own bytes. The
 * Fontsource packages split each family across files (Inter's normal and
 * italic, JetBrains Mono's 400 and 700) and name Inter "Inter Variable", while
 * a tree has one hashed entry and the theme asks for "Inter". So the entry is
 * written here, from the package's rules, and a unit test fails when it no
 * longer matches what this script would write, as after a version bump.
 *
 * Run: node scripts/theme-fonts.mjs
 */

import { readFileSync, writeFileSync, mkdirSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");

/** Each served font: its package, the package CSS files to join, the family the theme asks for, and its files. */
export const THEME_FONTS = [
    {
        name: "inter",
        pkg: "@fontsource-variable/inter",
        sources: ["opsz.css", "opsz-italic.css"],
        rename: { from: "Inter Variable", to: "Inter" },
        files: /^inter-.+-opsz-(normal|italic)\.woff2$/,
        note: "Inter, variable from 100 to 900 with the optical size axis, normal and italic",
    },
    {
        name: "jetbrains-mono",
        pkg: "@fontsource/jetbrains-mono",
        sources: ["400.css", "700.css"],
        rename: null,
        files: /^jetbrains-mono-.+-(400|700)-normal\.woff2$/,
        note: "JetBrains Mono, 400 and 700, normal",
    },
];

/** The package's version, from its package.json. */
export function fontVersion(font)
{
    return JSON.parse(readFileSync(join(ROOT, "node_modules", font.pkg, "package.json"), "utf8")).version;
}

/** The stylesheet for one font, as the repository commits it and /lib/ serves it. */
export function fontStylesheet(font)
{
    const rules = font.sources
        .map(file => readFileSync(join(ROOT, "node_modules", font.pkg, file), "utf8"))
        .join("\n")
        // woff2 only: every browser the theme supports reads it, and /lib/ serves no .woff.
        .replace(/,\s*url\(\.\/files\/[^)]+\.woff\) format\('woff'\)/g, "");
    const renamed = font.rename
        ? rules.split(`font-family: '${font.rename.from}';`).join(`font-family: '${font.rename.to}';`)
        : rules;
    return `/*\n * ${font.note}, from ${font.pkg} ${fontVersion(font)}.\n`
        + " * The fonts are under the SIL Open Font License 1.1: see the package's LICENSE, served in /licenses/.\n"
        + " * Written by scripts/theme-fonts.mjs from the package's own rules. Do not edit by hand.\n */\n"
        + renamed.trim() + "\n";
}

/** The path the stylesheet is committed at. */
export function fontStylesheetPath(font)
{
    return join(ROOT, "cdn", "fonts", `${font.name}.css`);
}

if (process.argv[1] === fileURLToPath(import.meta.url))
{
    for (const font of THEME_FONTS)
    {
        const path = fontStylesheetPath(font);
        mkdirSync(dirname(path), { recursive: true });
        writeFileSync(path, fontStylesheet(font));
        console.log(`[theme-fonts] wrote ${path.slice(ROOT.length + 1)}`);
    }
}
