#!/usr/bin/env node
/*
 * SPDX-FileCopyrightText: 2026 Priya Vijai Kalyan <priyavijai.kalyan2007@proton.me>
 * SPDX-FileCopyrightText: 2026 Outcrop Inc
 * SPDX-License-Identifier: MIT
 *
 * ⚓ COMPONENT: AgentUiBaselineAnchor
 * 📜 PURPOSE: Anchors the published catalog baselines to the base branch (#28).
 *    The generator and check [29] compare the build with whatever baseline is
 *    committed, so deleting a baseline and writing it again re-opened its
 *    major to any change. A local check cannot anchor against itself; this one
 *    compares each baseline the base branch has with the working tree's, and
 *    fails on a deletion or a breaking edit. CI runs it on every pull request
 *    and push.
 * 🔗 RELATES: [[AgentUiCatalogDiff]], [[AgentUiDistCheck]]
 * ⚡ FLOW: [git show <base>:specs/agentui/published/*] + [working tree]
 *          -> [diffCatalogs] -> [problems] -> [exit code]
 */

import { execFileSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { isDeepStrictEqual } from "node:util";

import { diffCatalogs } from "./catalog-diff.mjs";

const PUBLISHED = "specs/agentui/published";
const BASELINE = /^catalog-v\d+\.json$/;

/**
 * Narrowings of a published major accepted on purpose, each a security fix
 * recorded in the specs/agentui-schema.prd.md decision log. A pattern entry
 * passes one breaking line only when the property's sole difference from the
 * base branch is `from` becoming `to`. A removal entry passes one breaking
 * line only when the `$defs` type's sole difference is that it lost the named
 * property. Any other change still fails. Once the base branch has the
 * narrowing, the entry matches nothing and stays as the record.
 */
export const ACCEPTED_NARROWINGS = [
    {
        file: "catalog-v1.json",
        component: "TypeBadge",
        prop: "icon",
        from: "^[A-Za-z0-9 _-]+$",
        to: "^(?:[A-Za-z0-9_-]+|fa-(?:solid|regular|brands) fa-[a-z0-9-]+)$",
        reason: "Any spaces let an agent add arbitrary classes to the host page (2026-11-07).",
    },
    {
        file: "catalog-v1.json",
        def: "StackDiagram__StackDiagramItem",
        removes: "href",
        reason: "An agent could set a link address on an item, against the link rule (#390, 2026-12-26).",
    },
    {
        file: "catalog-v1.json",
        def: "LogoCloud__LogoCloudLogo",
        removes: "href",
        reason: "An agent could set a link address on a logo, against the link rule (#390, 2026-12-26).",
    },
];

/**
 * Problems with the working tree's baselines against the base branch's.
 *
 * @param base    - Baseline file name to its parsed content on the base branch.
 * @param current - Baseline file name to its parsed content in the working tree (absent when deleted).
 * @param narrowings - Narrowings accepted on purpose; see ACCEPTED_NARROWINGS.
 * @returns Problems; empty means pass.
 */
export function anchorProblems(base, current, narrowings = ACCEPTED_NARROWINGS)
{
    return [...base].flatMap(([file, previous]) =>
    {
        const next = current.get(file);

        if (next === undefined)
        {
            return [`${PUBLISHED}/${file} was deleted. A published major stays served and frozen (CDN_CONTRACT §2c); `
                + "restore it from git."];
        }

        const breaking = diffCatalogs(previous, next).breaking
            .filter((line) => !narrowings.some((n) => acceptsNarrowing(n, file, line, previous, next)));

        return breaking.length === 0 ? [] : [`${PUBLISHED}/${file} changed in ways that break hosts that `
            + `hard-coded it:\n  ${breaking.join("\n  ")}\nA breaking change needs a new major (CATALOG_MAJOR in `
            + "scripts/agentui/catalog.mjs); the published one stays as it was."];
    });
}

/** Whether a recorded narrowing covers one breaking line, exactly. */
function acceptsNarrowing(narrowing, file, line, previous, next)
{
    if (narrowing.def !== undefined)
    {
        return narrowing.file === file && acceptsRemoval(narrowing, line, previous, next);
    }

    const { component, prop, from, to } = narrowing;
    const propOf = (catalog) => catalog.components?.[component]?.allOf?.[2]?.properties?.[prop];

    return narrowing.file === file && line === `${component}.${prop} changed` && propOf(previous) !== undefined
        && isDeepStrictEqual(withPattern(propOf(previous), from, to), propOf(next));
}

/** Whether one breaking line is a `$defs` type losing exactly the recorded property, and nothing else. */
function acceptsRemoval({ def, removes }, line, previous, next)
{
    const before = previous.$defs?.[def];
    if (line !== `$defs.${def} changed` || before?.properties?.[removes] === undefined) { return false; }

    const { [removes]: _removed, ...properties } = before.properties;
    const required = before.required?.filter((r) => r !== removes);
    const expected = { ...before, properties, ...(required === undefined ? {} : { required }) };

    return isDeepStrictEqual(expected, next.$defs?.[def]);
}

/** A copy of a schema with every `pattern` equal to `from` set to `to`. */
function withPattern(node, from, to)
{
    if (Array.isArray(node)) { return node.map((n) => withPattern(n, from, to)); }
    if (node === null || typeof node !== "object") { return node; }

    return Object.fromEntries(Object.entries(node).map(([k, v]) =>
        [k, k === "pattern" && v === from ? to : withPattern(v, from, to)]));
}

/** The base branch's baselines, read through git. */
function baseBaselines(repo, ref)
{
    const names = execFileSync("git", ["ls-tree", "--name-only", `${ref}:${PUBLISHED}`],
        { cwd: repo, encoding: "utf8" }).split("\n").filter((n) => BASELINE.test(n));

    return new Map(names.map((n) => [n, JSON.parse(execFileSync("git", ["show", `${ref}:${PUBLISHED}/${n}`],
        { cwd: repo, encoding: "utf8", maxBuffer: 64 * 1024 * 1024 }))]));
}

/** The working tree's baselines. */
function currentBaselines(repo)
{
    const dir = path.join(repo, PUBLISHED);

    return new Map(fs.readdirSync(dir).filter((n) => BASELINE.test(n))
        .map((n) => [n, JSON.parse(fs.readFileSync(path.join(dir, n), "utf8"))]));
}

/** CLI: check-baseline-anchor.mjs <base ref>. */
function main(argv)
{
    const ref = argv[0];

    if (!ref)
    {
        console.error("[baseline-anchor] Give the base ref to compare with, such as origin/main.");
        return 2;
    }

    const repo = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..", "..");
    const problems = anchorProblems(baseBaselines(repo, ref), currentBaselines(repo));

    for (const p of problems) { console.error(`[baseline-anchor] ${p}`); }
    console.log(`[baseline-anchor] ${problems.length === 0 ? "PASS" : "FAIL"}: baselines compared with ${ref}.`);

    return problems.length === 0 ? 0 : 1;
}

if (process.argv[1] === fileURLToPath(import.meta.url)) { process.exitCode = main(process.argv.slice(2)); }
