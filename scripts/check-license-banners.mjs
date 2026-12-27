#!/usr/bin/env node
/*
 * SPDX-FileCopyrightText: 2026 Priya Vijai Kalyan <priyavijai.kalyan2007@proton.me>
 * SPDX-FileCopyrightText: 2026 Outcrop Inc
 * SPDX-License-Identifier: MIT
 *
 * ⚓ COMPONENT: CheckLicenseBanners
 * 📜 PURPOSE: Structure check [34]. Every served CSS and JS file under the
 *    theme's roots in dist/ opens with a license comment, so a build step
 *    cannot drop one unseen, and custom.css names the Bootstrap it includes
 *    at the version installed. Requested by www.knobby.io on 2026-12-26.
 * 🔗 RELATES: [[LicenseBanners]]
 * ⚡ FLOW: [dist/<roots>/**.css|js] -> [hasLicenseBanner] -> [exit code]
 *
 * Usage: node scripts/check-license-banners.mjs
 */

import { existsSync, readdirSync, readFileSync, statSync } from "node:fs";
import { join } from "node:path";

import { BANNER_ROOTS, bannerBootstrapVersion, hasLicenseBanner } from "./license-banners.mjs";

/** Every .css and .js file under a directory. */
function servedFiles(dir)
{
    return readdirSync(dir).flatMap((name) =>
    {
        const path = join(dir, name);
        if (statSync(path).isDirectory()) { return servedFiles(path); }
        return /\.(css|js)$/.test(name) ? [path] : [];
    });
}

const problems = [];
let count = 0;

for (const root of BANNER_ROOTS.map((r) => join("dist", r)).filter((r) => existsSync(r)))
{
    for (const file of servedFiles(root))
    {
        count += 1;
        if (!hasLicenseBanner(readFileSync(file, "utf8"))) { problems.push(`${file} opens with no license comment.`); }
    }
}

const installed = JSON.parse(readFileSync("node_modules/bootstrap/package.json", "utf8")).version;
const named = existsSync("dist/css/custom.css") ? bannerBootstrapVersion(readFileSync("dist/css/custom.css", "utf8"))
    : null;
if (named !== installed)
{
    problems.push(`dist/css/custom.css names Bootstrap ${named ?? "nowhere"} in its banner, and ${installed} is `
        + "installed. Update the banner in src/scss/custom.scss.");
}

for (const problem of problems) { console.error(`[license-banners] ${problem}`); }
console.log(`[license-banners] ${count} files checked, ${problems.length} problem(s).`);
process.exit(problems.length > 0 ? 1 : 0);
