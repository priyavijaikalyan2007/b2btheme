#!/usr/bin/env node
/*
 * SPDX-FileCopyrightText: 2026 Priya Vijai Kalyan <priyavijai.kalyan2007@proton.me>
 * SPDX-FileCopyrightText: 2026 Outcrop Inc
 * SPDX-License-Identifier: MIT
 * File GUID: 8a3e61f0-2c47-4b9d-b5e2-61d7f0c4a8e9
 * Created: 2026-12-16
 *
 * ⚓ COMPONENT: CheckSbom
 * 📜 PURPOSE: Prove the built dist/sbom.cdx.json: it is valid CycloneDX 1.6,
 *    lib-manifest.json's hash matches its bytes, and each npm package built
 *    into an asset lists its dependencies by version, as the apps team checks
 *    with Mermaid (#332, specs/sbom.prd.md section 6). test-local.sh [33].
 * 🔗 RELATES: [[Sbom]], [[VendorClosure]]
 * ⚡ FLOW: [dist/sbom.cdx.json + dist/lib-manifest.json] -> [schema + hash
 *          + graph checks] -> exit
 *
 * The schema comes from @cyclonedx/cyclonedx-library, a pinned dev
 * dependency, so the check reads no network.
 */

import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import { createRequire } from "node:module";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

import Ajv from "ajv";
import addFormats from "ajv-formats";
import addFormats2019 from "ajv-formats-draft2019";

const SCHEMA_BASE = "http://cyclonedx.org/schema/";

/** The CycloneDX 1.6 JSON schema validator, with the two schemas it refers to. */
export function cyclonedxValidator()
{
    const require = createRequire(import.meta.url);
    const dir = join(dirname(require.resolve("@cyclonedx/cyclonedx-library/package.json")), "res/schema");
    const load = (file) => JSON.parse(readFileSync(join(dir, file), "utf8"));
    const ajv = new Ajv({ strict: false, allErrors: true });

    addFormats(ajv);
    addFormats2019(ajv);
    for (const file of ["spdx.SNAPSHOT.schema.json", "jsf-0.82.SNAPSHOT.schema.json"])
    {
        ajv.addSchema(load(file), `${SCHEMA_BASE}${file}`);
    }

    return ajv.compile(load("bom-1.6.SNAPSHOT.schema.json"));
}

/** The problems with one SBOM and the manifest that names it. Empty when both hold. */
export function sbomProblems(text, manifest, validate = cyclonedxValidator())
{
    const problems = [];
    const bom = JSON.parse(text);

    if (!validate(bom))
    {
        problems.push(...validate.errors.slice(0, 10).map((e) => `${e.instancePath || "/"} ${e.message}`));
    }

    const integrity = `sha384-${createHash("sha384").update(text).digest("base64")}`;

    if (manifest.sbom?.integrity !== integrity)
    {
        problems.push(`lib-manifest.json's sbom.integrity is ${manifest.sbom?.integrity}, but the SBOM's is ${integrity}`);
    }

    const vditor = bom.components.find((c) => c.name === "vditor");
    const mermaid = vditor?.components?.find((c) => c.name === "mermaid");
    const edges = bom.dependencies.find((d) => d.ref === mermaid?.["bom-ref"]);

    if (!edges || edges.dependsOn.length === 0 || !edges.dependsOn.every((ref) => /@\d+\.\d+\.\d+/.test(ref)))
    {
        problems.push("vditor's mermaid does not list its dependencies by version");
    }

    return problems;
}

if (process.argv[1] === fileURLToPath(import.meta.url))
{
    const problems = sbomProblems(readFileSync("dist/sbom.cdx.json", "utf8"),
        JSON.parse(readFileSync("dist/lib-manifest.json", "utf8")));

    for (const p of problems) { console.error(`  ${p}`); }
    process.exit(problems.length === 0 ? 0 : 1);
}
