#!/usr/bin/env node
/*
 * SPDX-FileCopyrightText: 2026 Priya Vijai Kalyan <priyavijai.kalyan2007@proton.me>
 * SPDX-FileCopyrightText: 2026 Outcrop Inc
 * SPDX-License-Identifier: MIT
 *
 * ⚓ COMPONENT: CheckBrowserFloor
 * 📜 PURPOSE: Structure check [35]. The theme and component styles and scripts
 *    use only features within the browser floor, Baseline Widely available
 *    (#347). Stylelint checks the styles and ESLint checks the scripts, with the
 *    rules in stylelint.config.mjs and eslint.config.mjs. Two fixtures above the
 *    floor must fail, so the check cannot pass by checking nothing. The build's
 *    browser targets in package.json name the same floor, so autoprefixer and
 *    cssnano write CSS for it (#411).
 * 🔗 RELATES: [[BrowserFloor]]
 * ⚡ FLOW: [styles, scripts, fixtures] -> [Stylelint, ESLint] -> [exit code]
 *
 * Usage: node scripts/check-browser-floor.mjs
 */

import { readFileSync } from "node:fs";
import { ESLint } from "eslint";
import stylelint from "stylelint";

const STYLES = ["components/**/*.scss", "src/scss/**/*.scss"];
const SCRIPTS = ["components", "runtime/src"];

/** The browserslist query in package.json, which autoprefixer and cssnano read. */
const TARGETS = ["baseline widely available"];

/** Each fixture, and the feature above the floor that it uses. */
const FIXTURES = [
    { file: "tests/fixtures/baseline/too-new.scss", feature: "anchor-name" },
    { file: "tests/fixtures/baseline/too-new.ts", feature: "promise-try" }
];

/** Every Baseline finding Stylelint makes in these files, as "file:line: text". */
async function styleFindings(files)
{
    const { results } = await stylelint.lint({ files });
    return results.flatMap((r) => r.warnings.map((w) => `${r.source}:${w.line}: ${w.text}`));
}

/** Every finding ESLint makes in these files, as "file:line: text". */
async function scriptFindings(eslint, files)
{
    const results = await eslint.lintFiles(files);
    return results.flatMap((r) => r.messages.map((m) => `${r.filePath}:${m.line}: ${m.message}`));
}

const eslint = new ESLint();
const problems = [];

const found = [...await styleFindings(STYLES), ...await scriptFindings(eslint, SCRIPTS)];
for (const finding of found) { problems.push(`Above the browser floor: ${finding}`); }

for (const { file, feature } of FIXTURES)
{
    const findings = file.endsWith(".scss") ? await styleFindings([file]) : await scriptFindings(eslint, [file]);
    if (!findings.some((f) => f.includes(feature)))
    {
        problems.push(`${file} uses ${feature}, above the floor, and the check did not report it. `
            + `It reported: ${findings.join(" | ") || "nothing"}.`);
    }
}

const targets = JSON.parse(readFileSync("package.json", "utf8")).browserslist;
if (JSON.stringify(targets) !== JSON.stringify(TARGETS))
{
    problems.push(`package.json browserslist is ${JSON.stringify(targets)}, not ${JSON.stringify(TARGETS)}, `
        + "so the build writes CSS for other browsers than the floor.");
}

for (const problem of problems) { console.error(`[browser-floor] ${problem}`); }
console.log(`[browser-floor] ${STYLES.join(", ")} and ${SCRIPTS.join(", ")} checked against Baseline Widely available, `
    + `${problems.length} problem(s).`);
process.exit(problems.length > 0 ? 1 : 0);
