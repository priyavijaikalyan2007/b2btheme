#!/usr/bin/env node
/*
 * SPDX-FileCopyrightText: 2026 Priya Vijai Kalyan <priyavijai.kalyan2007@proton.me>
 * SPDX-FileCopyrightText: 2026 Outcrop Inc
 * SPDX-License-Identifier: MIT
 * File GUID: 5d0b7c51-3f8e-4c2a-9a61-0f4e2b7d9c13
 * Created: 2026-12-16
 *
 * ⚓ COMPONENT: Sbom
 * 📜 PURPOSE: Write /sbom.cdx.json, a CycloneDX 1.6 bill of materials of
 *    everything the site serves under /lib/, /components/ and /icons/, and
 *    put its URL and hash in lib-manifest.json (#332, specs/sbom.prd.md).
 * 🔗 RELATES: [[VendorClosure]], [[LibLicenses]], [[CdnContract]]
 * ⚡ FLOW: [dist/lib-manifest.json + dist/build.json + node_modules
 *          + dist/components/ + dist/icons/] -> [dist/sbom.cdx.json]
 *          -> [lib-manifest.json `sbom`]
 *
 * Runs last in `npm run build`, after build:info writes the commit. It reads
 * no network.
 *
 * HOW A LIBRARY IS KNOWN
 * ----------------------
 * The npm packages built into an asset are exact: the build installed them.
 * Their `dependencies` graph comes from each package's package.json. A
 * prebuilt file's libraries come from `bundled` and `contains` in
 * vendor-closure.mjs, each proved present by a marker in the file. A version
 * there is proved by the file, or only declared by the parent's package.json,
 * and `evidence.identity` says which (specs/sbom.prd.md section 3).
 *
 * WHY THE MANIFEST IS NOT IN THE SBOM
 * -----------------------------------
 * lib-manifest.json carries the SBOM's hash, so the SBOM cannot carry the
 * manifest's. Everything the manifest describes is in the SBOM already.
 */

import { createHash } from "node:crypto";
import { existsSync, readdirSync, readFileSync, statSync, writeFileSync } from "node:fs";
import { dirname, join, relative, resolve, sep } from "node:path";
import { fileURLToPath } from "node:url";

export const SBOM_PATH = "/sbom.cdx.json";
export const SBOM_FORMAT = "CycloneDX 1.6 JSON";

/** Our own license, for the files under /components/. */
const OWN_LICENSE = "MIT";

/** The hex SHA-384 of an SRI `sha384-<base64>` value. */
export function sriToHex(integrity)
{
    const m = /^sha384-([A-Za-z0-9+/=]+)$/.exec(integrity ?? "");

    if (!m) { throw new Error(`[sbom] ${integrity} is not a sha384 integrity value.`); }

    return Buffer.from(m[1], "base64").toString("hex");
}

/** A package URL for an npm release. A scope's `@` is encoded, as the purl spec asks. */
export function npmPurl(name, version)
{
    return `pkg:npm/${name.startsWith("@") ? `%40${name.slice(1)}` : name}@${version}`;
}

/** An SPDX id, an SPDX expression, or a license that SPDX does not name, in CycloneDX's form. */
export function licenseChoice(license, url)
{
    const id = /^[A-Za-z0-9.+-]+$/;
    const terms = license.replace(/[()]/g, " ").trim().split(/\s+(?:AND|OR|WITH)\s+/);

    if (terms.length > 1 && terms.every((t) => id.test(t))) { return [{ expression: license }]; }
    if (id.test(license)) { return [{ license: { id: license } }]; }

    return [{ license: { name: license, ...(url ? { url } : {}) } }];
}

/** One `license` reference for each served license text. */
function licenseRefs(licenses)
{
    return Object.values(licenses ?? {}).flatMap((l) => l.files.map((url) => ({ type: "license", url })));
}

/** The license choice of one entry in a manifest `licenses` field. */
function licensesOf(licenses, name)
{
    const entry = licenses?.[name];

    if (!entry) { throw new Error(`[sbom] ${name} has no license in lib-manifest.json.`); }

    return licenseChoice(entry.license);
}

/** Identity evidence: how a name and a version are known, from a marker, a hash or a package.json. */
function identity(proof, version)
{
    const nameMethod = proof.sha256
        ? { technique: "hash-comparison", confidence: 1, value: `sha256:${proof.sha256}` }
        : { technique: "source-code-analysis", confidence: 1, value: proof.marker };
    const evidence = [{ field: "name", confidence: 1, methods: [nameMethod] }];

    if (version.proved) { evidence.push({ field: "version", confidence: 1, methods: [nameMethod] }); }
    if (version.declared)
    {
        evidence.push({ field: "version", confidence: 0.5, methods: [{ technique: "manifest-analysis",
            confidence: 0.5, value: `${version.parent}'s package.json declares ${version.declared}` }] });
    }

    return { identity: evidence };
}

/**
 * The libraries a prebuilt file holds (`contains`), as nested components under it.
 *
 * @param {string} parentRef - The prebuilt file's bom-ref.
 * @param {string} parent - The prebuilt library's name.
 * @param {object} contains - Its `contains` in the manifest.
 * @param {object[]} proofs - Its `contains` in vendor-closure.mjs, with each marker.
 */
function containedComponents(parentRef, parent, contains, proofs)
{
    return Object.entries(contains ?? {}).map(([name, c]) =>
    {
        const proof = proofs.find((p) => p.name === name);

        if (!proof) { throw new Error(`[sbom] ${parent} holds ${name}, but vendor-closure.mjs gives no marker.`); }

        return {
            type: "library",
            "bom-ref": `${parentRef}/${name}@${c.version ?? "unknown"}`,
            name,
            ...(c.version ? { version: c.version, purl: c.source ? undefined : npmPurl(name, c.version) } : {}),
            ...(c.version ? {} : { description: `Version unknown. ${parent}'s package.json declares ${c.declared}. `
                + `The license text is that of ${c.licenseVersion}.` }),
            licenses: licensesOf(c.licenses, name),
            externalReferences: licenseRefs(c.licenses),
            evidence: identity(proof, { proved: Boolean(c.version), declared: c.declared, parent }),
        };
    }).map((c) => JSON.parse(JSON.stringify(c)));
}

/** A prebuilt library (`bundled`), with the libraries it holds. */
function bundledComponent(assetRef, name, b, proof)
{
    const ref = `${assetRef}/bundled/${name}@${b.version ?? "unknown"}`;
    const unknown = b.version === null;
    const description = [
        unknown ? `Version unknown: ${b.note}. The license text is that of ${b.licenseVersion}.` : b.note,
    ].filter(Boolean).join(" ");

    return JSON.parse(JSON.stringify({
        type: "library",
        "bom-ref": ref,
        name,
        ...(unknown ? {} : { version: b.version, purl: proof.source ? undefined : npmPurl(name, b.version) }),
        ...(description ? { description } : {}),
        licenses: licensesOf(b.licenses, name),
        externalReferences: [{ type: "distribution", url: b.url }, ...licenseRefs(b.licenses),
            ...(proof.source ? [{ type: "vcs", url: proof.source }] : [])],
        evidence: identity(proof, { proved: !unknown }),
        ...(b.contains ? { components: containedComponents(ref, name, b.contains, proof.contains ?? []) } : {}),
    }));
}

/**
 * One /lib/ asset, with the npm packages built into it and the prebuilt libraries it serves.
 *
 * @param {string} key - The asset's name in lib-manifest.json.
 * @param {object} asset - Its manifest entry.
 * @param {object[]} proofs - Its `bundled` in vendor-closure.mjs, or [].
 * @returns {{component: object, packageRefs: Map<string, string>}} The component, and each name@version's bom-ref.
 */
export function assetComponent(key, asset, proofs)
{
    const ref = `lib/${key}@${asset.version}`;
    const packageRefs = new Map();
    const packages = [
        ...Object.entries(asset.packages ?? {}).map(([name, version]) => [name, version, asset.licenses]),
        ...Object.entries(asset.otherVersions ?? {}).flatMap(([name, versions]) =>
            versions.map((version) => [name, version, { [name]: asset.otherLicenses[name][version] }])),
    ].map(([name, version, licenses]) =>
    {
        const pref = `${ref}/npm/${name}@${version}`;

        packageRefs.set(`${name}@${version}`, pref);

        return { type: "library", "bom-ref": pref, name, version, purl: npmPurl(name, version),
            licenses: licensesOf(licenses, name), externalReferences: licenseRefs({ [name]: licenses[name] }) };
    });
    const bundled = Object.entries(asset.bundled ?? {}).map(([name, b]) =>
    {
        const proof = proofs.find((p) => p.name === name);

        if (!proof) { throw new Error(`[sbom] ${key} bundles ${name}, but vendor-closure.mjs does not list it.`); }

        return bundledComponent(ref, name, b, proof);
    });
    const component = {
        type: "library",
        "bom-ref": ref,
        name: key,
        version: asset.version,
        ...(asset.note ? { description: asset.note } : {}),
        hashes: [{ alg: "SHA-384", content: sriToHex(asset.integrity) }],
        externalReferences: [{ type: "distribution", url: asset.url }],
        components: [...packages, ...bundled],
    };

    return { component, packageRefs };
}

/**
 * The dependency edges between the packages of one asset: each package to those of its package.json
 * `dependencies` that the asset also holds, at the version Node resolves from its directory.
 *
 * @param {Map<string, string>} packageRefs - name@version to bom-ref, from assetComponent.
 * @param {(name: string, version: string) => {dependencies: Object<string, string>, resolve: (dep: string) =>
 *     string|null}|null} lookup - A package's dependencies, and the version each resolves to, or null when absent.
 */
export function packageDependencies(packageRefs, lookup)
{
    return [...packageRefs].map(([id, ref]) =>
    {
        const at = id.lastIndexOf("@");
        const pkg = lookup(id.slice(0, at), id.slice(at + 1));

        if (!pkg) { throw new Error(`[sbom] ${id} is in lib-manifest.json but not in node_modules.`); }

        const dependsOn = Object.keys(pkg.dependencies)
            .map((dep) => packageRefs.get(`${dep}@${pkg.resolve(dep)}`))
            .filter(Boolean);

        return { ref, dependsOn: [...new Set(dependsOn)].sort() };
    });
}

/** An icon pack under /icons/, from its manifest.json. */
export function iconPackComponent(pack, files)
{
    const version = /@([0-9a-f]{40}|\d+\.\d+\.\d+)\b/.exec(pack.source)?.[1]
        ?? / at ([0-9a-f]{7,40})\b/.exec(pack.source)?.[1];
    const text = files.includes("LICENSE") ? "LICENSE" : files.includes("TERMS.md") ? "TERMS.md" : null;
    const url = text ? `/icons/${pack.pack}/${text}` : undefined;

    if (!version) { throw new Error(`[sbom] icon pack ${pack.pack}'s source names no version: ${pack.source}`); }

    return JSON.parse(JSON.stringify({
        type: "data",
        "bom-ref": `icons/${pack.pack}@${version}`,
        name: pack.pack,
        version,
        description: `${pack.title}. ${pack.subset}. Source: ${pack.source}.`,
        copyright: pack.copyright,
        licenses: licenseChoice(pack.license, url),
        externalReferences: [{ type: "distribution", url: `/icons/${pack.pack}/` },
            { type: "website", url: pack.homepage }, ...(url ? [{ type: "license", url }] : [])],
    }));
}

/** A file we wrote, under /components/. */
export function fileComponent(path, bytes, commit)
{
    return {
        type: "file",
        "bom-ref": `file:${path}`,
        name: path,
        version: commit,
        hashes: [{ alg: "SHA-384", content: createHash("sha384").update(bytes).digest("hex") }],
        licenses: licenseChoice(OWN_LICENSE),
    };
}

/** A UUID from the document's own hash, so the same build writes the same serial number. */
export function serialOf(bom)
{
    const hex = createHash("sha256").update(JSON.stringify(bom)).digest("hex");
    const variant = ((parseInt(hex[16], 16) & 0x3) | 0x8).toString(16);

    return `urn:uuid:${hex.slice(0, 8)}-${hex.slice(8, 12)}-8${hex.slice(13, 16)}-${variant}${hex.slice(17, 20)}-`
        + hex.slice(20, 32);
}

/**
 * The whole SBOM.
 *
 * @param {object} input
 * @param {object} input.manifest - dist/lib-manifest.json.
 * @param {object} input.build - dist/build.json.
 * @param {object[]} input.proofs - Each asset's `bundled` in vendor-closure.mjs, keyed by asset name.
 * @param {Function} input.lookup - See packageDependencies.
 * @param {{path: string, bytes: Buffer}[]} input.files - The files under /components/.
 * @param {{pack: object, files: string[]}[]} input.iconPacks - The packs under /icons/.
 * @param {{version: string, url: string}} input.bootstrapIcons - The bootstrap-icons font under /icons/.
 */
export function buildSbom({ manifest, build, proofs, lookup, files, iconPacks, bootstrapIcons })
{
    const commit = build.git.commit;
    const assets = Object.entries(manifest.assets).map(([key, asset]) => assetComponent(key, asset, proofs[key] ?? []));
    const icons = [
        {
            type: "library",
            "bom-ref": `icons/bootstrap-icons@${bootstrapIcons.version}`,
            name: "bootstrap-icons",
            version: bootstrapIcons.version,
            purl: npmPurl("bootstrap-icons", bootstrapIcons.version),
            description: "The font, served at /icons/. Its stylesheet sets font-display: swap in place of block.",
            licenses: licenseChoice("MIT"),
            externalReferences: [{ type: "distribution", url: bootstrapIcons.url }],
        },
        ...iconPacks.map(({ pack, files: names }) => iconPackComponent(pack, names)),
    ];
    const own = files.map(({ path, bytes }) => fileComponent(path, bytes, commit));
    const top = [...assets.map((a) => a.component), ...icons, ...own];
    const root = "enterprise-bootstrap-theme";
    const bom = {
        bomFormat: "CycloneDX",
        specVersion: "1.6",
        version: 1,
        metadata: {
            timestamp: build.build.timestamp,
            tools: { components: [{ type: "application", name: "scripts/sbom.mjs", version: commit }] },
            component: { type: "library", "bom-ref": root, name: root, version: commit,
                description: "The files this library serves under /lib/, /components/ and /icons/.",
                licenses: licenseChoice(OWN_LICENSE) },
        },
        components: top,
        dependencies: [
            { ref: root, dependsOn: top.map((c) => c["bom-ref"]) },
            ...assets.flatMap((a) => packageDependencies(a.packageRefs, lookup)),
        ],
    };

    return { serialNumber: serialOf(bom), ...bom };
}

/** Reads files. Every installed package's package.json, by name@version, with Node's resolution from its folder. */
function installedPackages(root)
{
    const byId = new Map();
    const walk = (dir) =>
    {
        for (const entry of readdirSync(dir, { withFileTypes: true }))
        {
            if (!entry.isDirectory() || entry.name.startsWith(".")) { continue; }

            const path = join(dir, entry.name);

            if (entry.name.startsWith("@")) { walk(path); continue; }

            const file = join(path, "package.json");

            if (existsSync(file))
            {
                const pkg = JSON.parse(readFileSync(file, "utf8"));

                if (pkg.name && pkg.version && !byId.has(`${pkg.name}@${pkg.version}`))
                {
                    byId.set(`${pkg.name}@${pkg.version}`, { dir: path, dependencies: pkg.dependencies ?? {} });
                }
            }

            if (existsSync(join(path, "node_modules"))) { walk(join(path, "node_modules")); }
        }
    };

    walk(join(resolve(root), "node_modules"));

    return (name, version) =>
    {
        const pkg = byId.get(`${name}@${version}`);

        if (!pkg) { return null; }

        return {
            dependencies: pkg.dependencies,
            resolve(dep)
            {
                // Node's lookup: each folder's node_modules, from the package's own up to the file system's root.
                for (let dir = pkg.dir; ; dir = dirname(dir))
                {
                    const file = join(dir, "node_modules", dep, "package.json");

                    if (existsSync(file)) { return JSON.parse(readFileSync(file, "utf8")).version; }
                    if (dir === dirname(dir)) { return null; }
                }
            },
        };
    };
}

/** Reads files. Every file under a folder, as a root-relative URL path and its bytes. */
function servedFiles(dist, folder)
{
    const out = [];
    const walk = (dir) =>
    {
        for (const name of readdirSync(dir).sort())
        {
            const path = join(dir, name);

            if (statSync(path).isDirectory()) { walk(path); }
            else { out.push({ path: `/${relative(dist, path).split(sep).join("/")}`, bytes: readFileSync(path) }); }
        }
    };

    walk(join(dist, folder));

    return out;
}

async function main()
{
    const root = ".";
    const dist = join(root, "dist");
    const manifestPath = join(dist, "lib-manifest.json");
    const manifest = JSON.parse(readFileSync(manifestPath, "utf8"));
    const { ASSETS } = await import("./vendor-closure.mjs");
    const proofs = Object.fromEntries(ASSETS.map((a) => [a.name, a.bundled ?? []]));
    // vditor-integrity serves the tree that vditor's entry lists, so it has the same prebuilt files.
    proofs["vditor-integrity"] = proofs.vditor;
    const iconPacks = readdirSync(join(dist, "icons")).sort()
        .filter((d) => existsSync(join(dist, "icons", d, "manifest.json")))
        .map((d) => ({ pack: JSON.parse(readFileSync(join(dist, "icons", d, "manifest.json"), "utf8")),
            files: readdirSync(join(dist, "icons", d)) }));
    const bootstrapIcons = { url: "/icons/bootstrap-icons.css",
        version: JSON.parse(readFileSync(join(root, "node_modules/bootstrap-icons/package.json"), "utf8")).version };
    const bom = buildSbom({
        manifest,
        build: JSON.parse(readFileSync(join(dist, "build.json"), "utf8")),
        proofs,
        lookup: installedPackages(root),
        files: servedFiles(dist, "components"),
        iconPacks,
        bootstrapIcons,
    });
    const text = JSON.stringify(bom, null, 2) + "\n";

    writeFileSync(join(dist, SBOM_PATH), text);
    manifest.sbom = { url: SBOM_PATH, format: SBOM_FORMAT,
        integrity: `sha384-${createHash("sha384").update(text).digest("base64")}` };
    writeFileSync(manifestPath, JSON.stringify(manifest, null, 2) + "\n");

    console.log(`[sbom] ${bom.components.length} components -> dist${SBOM_PATH}`);
}

if (process.argv[1] === fileURLToPath(import.meta.url))
{
    main().catch((err) => { console.error(String(err.message ?? err)); process.exit(1); });
}
