/*
 * SPDX-FileCopyrightText: 2026 Priya Vijai Kalyan <priyavijai.kalyan2007@proton.me>
 * SPDX-FileCopyrightText: 2026 Outcrop Inc
 * SPDX-License-Identifier: MIT
 *
 * ⚓ COMPONENT: LicenseBanners
 * 📜 PURPOSE: The license banner each served theme file opens with, and the
 *    rule that finds a file without one. Structure check [34] runs the rule
 *    over dist/; the esbuild steps take THEME_BANNER from here.
 * 🔗 RELATES: [[CheckLicenseBanners]], [[AdapterBundle]], [[McpBuild]]
 */

/** The theme's banner. A "/*!" comment survives every minifier the build runs. */
export const THEME_BANNER = "/*! Enterprise Bootstrap Theme | MIT License | (c) 2026 Priya Vijai Kalyan */";

/** The served roots whose CSS and JS are the theme's own or copies it ships. dist/lib keeps its own notices. */
export const BANNER_ROOTS = ["css", "js", "components", "runtime", "a2ui", "mcp", "vendor", "icons"];

/** How far into a file the banner may start, after an optional @charset. */
const BANNER_WINDOW = 400;

/**
 * Whether a served file opens with a license comment: a comment that names a license, in its first characters,
 * after an optional @charset.
 *
 * @param {string} text The file's text.
 * @returns {boolean}
 */
export function hasLicenseBanner(text)
{
    const head = text.replace(/^﻿?(@charset "[^"]*";\s*)?/, "").slice(0, BANNER_WINDOW);
    const comment = /^\s*\/\*[\s\S]*?\*\//.exec(head);

    return comment !== null && /licen[cs]e/i.test(comment[0]);
}

/**
 * The Bootstrap version custom.css's banner names, or null.
 *
 * @param {string} css The text of custom.css.
 * @returns {string | null}
 */
export function bannerBootstrapVersion(css)
{
    return /Includes Bootstrap v(\d+\.\d+\.\d+)/.exec(css.slice(0, BANNER_WINDOW))?.[1] ?? null;
}
