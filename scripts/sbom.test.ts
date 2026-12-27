/**
 * SPDX-FileCopyrightText: 2026 Priya Vijai Kalyan <priyavijai.kalyan2007@proton.me>
 * SPDX-FileCopyrightText: 2026 Outcrop Inc
 * SPDX-License-Identifier: MIT
 */
/**
 * ⚓ TESTS: the SBOM the build writes at /sbom.cdx.json (#332, specs/sbom.prd.md).
 * Each SBOM is checked against the CycloneDX 1.6 JSON schema, from a pinned dev dependency.
 */

import { createHash } from "node:crypto";
import { describe, expect, test } from "vitest";

import { cyclonedxValidator, sbomProblems } from "./check-sbom.mjs";
import { buildSbom, iconPackComponent, licenseChoice, npmPurl, packageDependencies, sriToHex } from "./sbom.mjs";

const validate = cyclonedxValidator();
const sri = (text: string) => `sha384-${createHash("sha384").update(text).digest("base64")}`;
const mit = (key: string) => ({ license: "MIT", files: [`/licenses/${key}/LICENSE`] });

/** An asset with two npm packages, one prebuilt file that holds two libraries, and one with no version. */
const MANIFEST = {
    assets: {
        vditor: {
            version: "3.11.3", url: "/lib/vditor-3.11.3/dist/index.min.js", integrity: sri("entry"),
            packages: { mermaid: "11.17.2", cytoscape: "3.35.0" },
            licenses: { mermaid: mit("mermaid%4011.17.2"), cytoscape: mit("cytoscape%403.35.0") },
            bundled: {
                markmap: { version: "0.14.3", url: "/lib/vditor-3.11.3/dist/js/markmap/markmap.min.js",
                    licenses: { markmap: mit("markmap%400.14.3") },
                    contains: {
                        "js-yaml": { version: "4.1.0", licenses: { "js-yaml": mit("js-yaml%404.1.0") } },
                        remarkable: { version: null, declared: "^2.0.1", licenseVersion: "2.0.1",
                            licenses: { remarkable: mit("remarkable%402.0.1") } },
                    } },
                "plantuml-encoder": { version: null, url: "/lib/vditor-3.11.3/dist/js/plantuml/plantuml-encoder.min.js",
                    licenseVersion: "1.2.6", note: "its bytes match no release",
                    licenses: { "plantuml-encoder": mit("plantuml-encoder%401.2.6") } },
            },
        },
        dompurify: {
            version: "3.5.1", url: "/lib/dompurify-3.5.1.js", integrity: sri("dompurify"),
            packages: { dompurify: "3.5.1" },
            licenses: { dompurify: { license: "(MPL-2.0 OR Apache-2.0)", files: ["/licenses/dompurify%403.5.1/LICENSE"] } },
        },
    },
};

const PROOFS = {
    vditor: [
        { name: "markmap", marker: "markmap v0.14.3", contains: [
            { name: "js-yaml", marker: "js-yaml 4.1.0" },
            { name: "remarkable", marker: "Wrong `remarkable` preset" },
        ] },
        { name: "plantuml-encoder", sha256: "42c9" },
    ],
};

const NODE_MODULES: Record<string, { dependencies: Record<string, string>; resolved: Record<string, string> }> = {
    "mermaid@11.17.2": { dependencies: { cytoscape: "^3.29.3", "@types/d3": "^7.4.3" },
        resolved: { cytoscape: "3.35.0", "@types/d3": "7.4.3" } },
    "cytoscape@3.35.0": { dependencies: {}, resolved: {} },
    "dompurify@3.5.1": { dependencies: {}, resolved: {} },
};

function lookup(name: string, version: string)
{
    const pkg = NODE_MODULES[`${name}@${version}`];

    return pkg ? { dependencies: pkg.dependencies, resolve: (dep: string) => pkg.resolved[dep] ?? null } : null;
}

const ICON_PACK = { pack: "aws", title: "AWS Architecture Icons", license: "AWS terms (architecture diagrams only)",
    copyright: "Amazon Web Services.", homepage: "https://aws.amazon.com/architecture/icons/",
    source: "cloud-icons/AWS/ at 29cae6a1 (this repository)", subset: "the curated set" };

function sbom()
{
    return buildSbom({
        manifest: MANIFEST,
        build: { git: { commit: "8164d1e37c1790c7ff06dd514444657b2d946fd6" },
            build: { timestamp: "2026-12-16T04:01:51.886Z" } },
        proofs: PROOFS,
        lookup,
        files: [{ path: "/components/toast/toast.js", bytes: Buffer.from("toast") }],
        iconPacks: [{ pack: ICON_PACK, files: ["ATTRIBUTION.md", "TERMS.md", "manifest.json"] }],
        bootstrapIcons: { version: "1.13.1", url: "/icons/bootstrap-icons.css" },
    });
}

describe("sbom", () =>
{
    test("is valid CycloneDX 1.6", () =>
    {
        const valid = validate(sbom());

        expect(validate.errors ?? []).toEqual([]);
        expect(valid).toBe(true);
    });

    test("the same build writes the same serial number", () =>
    {
        expect(sbom().serialNumber).toBe(sbom().serialNumber);
        expect(sbom().serialNumber).toMatch(/^urn:uuid:[0-9a-f]{8}-[0-9a-f]{4}-8[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/);
    });

    test("an asset carries its hash, its packages and its prebuilt files", () =>
    {
        const vditor = sbom().components.find((c: { name: string }) => c.name === "vditor");

        expect(vditor.hashes).toEqual([{ alg: "SHA-384", content: createHash("sha384").update("entry").digest("hex") }]);
        expect(vditor.components.map((c: { "bom-ref": string }) => c["bom-ref"])).toEqual([
            "lib/vditor@3.11.3/npm/mermaid@11.17.2",
            "lib/vditor@3.11.3/npm/cytoscape@3.35.0",
            "lib/vditor@3.11.3/bundled/markmap@0.14.3",
            "lib/vditor@3.11.3/bundled/plantuml-encoder@unknown",
        ]);
    });

    test("a package lists the packages it depends on that the asset holds, by version", () =>
    {
        const edges = sbom().dependencies.find((d: { ref: string }) => d.ref === "lib/vditor@3.11.3/npm/mermaid@11.17.2");

        expect(edges.dependsOn).toEqual(["lib/vditor@3.11.3/npm/cytoscape@3.35.0"]);
    });

    test("a library in a prebuilt file says how its version is known", () =>
    {
        const markmap = sbom().components.find((c: { name: string }) => c.name === "vditor").components
            .find((c: { name: string }) => c.name === "markmap");
        const [yaml, remarkable] = markmap.components;

        expect(yaml.version).toBe("4.1.0");
        expect(yaml.evidence.identity.map((i: { field: string }) => i.field)).toEqual(["name", "version"]);
        expect(remarkable.version).toBeUndefined();
        expect(remarkable.description).toBe(
            "Version unknown. markmap's package.json declares ^2.0.1. The license text is that of 2.0.1.");
        expect(remarkable.evidence.identity[1].methods[0].technique).toBe("manifest-analysis");
    });

    test("a prebuilt file with no identified release says so", () =>
    {
        const encoder = sbom().components.find((c: { name: string }) => c.name === "vditor").components
            .find((c: { name: string }) => c.name === "plantuml-encoder");

        expect(encoder.version).toBeUndefined();
        expect(encoder.description).toBe(
            "Version unknown: its bytes match no release. The license text is that of 1.2.6.");
        expect(encoder.evidence.identity[0].methods[0].technique).toBe("hash-comparison");
    });

    test("an expression, an SPDX id and a license SPDX does not name each take their own form", () =>
    {
        expect(licenseChoice("(MPL-2.0 OR Apache-2.0)")).toEqual([{ expression: "(MPL-2.0 OR Apache-2.0)" }]);
        expect(licenseChoice("MIT")).toEqual([{ license: { id: "MIT" } }]);
        expect(licenseChoice("AWS terms (architecture diagrams only)", "/icons/aws/TERMS.md"))
            .toEqual([{ license: { name: "AWS terms (architecture diagrams only)", url: "/icons/aws/TERMS.md" } }]);
    });

    test("a package missing from node_modules stops the build", () =>
    {
        expect(() => packageDependencies(new Map([["absent@1.0.0", "lib/x@1/npm/absent@1.0.0"]]), lookup))
            .toThrow("absent@1.0.0 is in lib-manifest.json but not in node_modules");
    });

    test("an icon pack takes its version from its source, and needs one", () =>
    {
        expect(iconPackComponent(ICON_PACK, ["TERMS.md"]).version).toBe("29cae6a1");
        expect(() => iconPackComponent({ ...ICON_PACK, source: "somewhere" }, []))
            .toThrow("icon pack aws's source names no version");
    });

    test("purls encode a scope, and SRI values become hex", () =>
    {
        expect(npmPurl("@gera2ld/jsx-dom", "2.1.1")).toBe("pkg:npm/%40gera2ld/jsx-dom@2.1.1");
        expect(sriToHex(sri("x"))).toBe(createHash("sha384").update("x").digest("hex"));
        expect(() => sriToHex("sha256-abc")).toThrow("is not a sha384 integrity value");
    });
});

describe("check-sbom", () =>
{
    const text = JSON.stringify(sbom(), null, 2) + "\n";

    test("passes when the manifest's hash matches and mermaid lists its dependencies", () =>
    {
        expect(sbomProblems(text, { sbom: { integrity: sri(text) } }, validate)).toEqual([]);
    });

    test("finds a manifest hash that does not match the SBOM", () =>
    {
        expect(sbomProblems(text, { sbom: { integrity: sri("other") } }, validate))
            .toEqual([expect.stringContaining("lib-manifest.json's sbom.integrity is")]);
    });

    test("finds a mermaid with no dependencies", () =>
    {
        const bom = JSON.parse(text);
        bom.dependencies = bom.dependencies.filter((d: { ref: string }) => !d.ref.endsWith("mermaid@11.17.2"));
        const changed = JSON.stringify(bom);

        expect(sbomProblems(changed, { sbom: { integrity: sri(changed) } }, validate))
            .toEqual(["vditor's mermaid does not list its dependencies by version"]);
    });
});
