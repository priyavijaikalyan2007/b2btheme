/**
 * SPDX-FileCopyrightText: 2026 Priya Vijai Kalyan <priyavijai.kalyan2007@proton.me>
 * SPDX-FileCopyrightText: 2026 Outcrop Inc
 * SPDX-License-Identifier: MIT
 */
/**
 * ⚓ TESTS: LicenseBanners. The rule structure check [34] applies to every
 *    served file: a license comment first, after an optional @charset.
 */

import { describe, expect, test } from "vitest";

import { THEME_BANNER, bannerBootstrapVersion, hasLicenseBanner } from "./license-banners.mjs";

describe("hasLicenseBanner", () =>
{
    test("accepts the theme banner, Bootstrap Icons' banner, and a banner after @charset", () =>
    {
        expect(hasLicenseBanner(`${THEME_BANNER}\n"use strict";`)).toBe(true);
        expect(hasLicenseBanner("/*!\n * Bootstrap Icons v1.13.1\n * Licensed under MIT\n */\n@font-face{}")).toBe(true);
        expect(hasLicenseBanner(`@charset "UTF-8";${THEME_BANNER}:root{}`)).toBe(true);
    });

    test("refuses a file with no comment, or a first comment that names no license", () =>
    {
        expect(hasLicenseBanner("@charset \"UTF-8\";:root,[data-bs-theme=light]{--bs-blue:#0d6efd}")).toBe(false);
        expect(hasLicenseBanner("var CI=n=>{throw TypeError(n)};")).toBe(false);
        expect(hasLicenseBanner("/* Generated file */\nvar a=1;")).toBe(false);
    });
});

describe("bannerBootstrapVersion", () =>
{
    test("reads the Bootstrap version custom.css's banner names", () =>
    {
        const css = "@charset \"UTF-8\";/*! Enterprise Bootstrap Theme | MIT License\n *  Includes Bootstrap v5.3.8 "
            + "(https://getbootstrap.com/) */:root{}";

        expect(bannerBootstrapVersion(css)).toBe("5.3.8");
        expect(bannerBootstrapVersion(":root{}")).toBeNull();
    });
});
