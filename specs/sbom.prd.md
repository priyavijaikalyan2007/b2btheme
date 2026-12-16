<!-- AGENT: Spec for the software bill of materials the build publishes at /sbom.cdx.json (#332). Read before changing scripts/sbom.mjs, or the `bundled` and `contains` lists in scripts/vendor-closure.mjs. -->

# A software bill of materials for what we serve (#332)

**Status:** design, 2026-12-16. The owner asked for the work to go ahead.
**Issue:** #332. **Request:** `specs/bugreports/2026-12-05-sbom-for-static-knobby-io.md`. **Related:** ADR-149 (the dependency closure), `specs/lib-retention.prd.md`.

## 1. Problem

The apps team runs security scanners over the code their pages load. When an advisory names a library, they need to know at once whether a release of ours contains it. Today, `lib-manifest.json` answers that for each `/lib/` asset and the npm packages built into it. It does not answer it for two things:

- **The libraries inside prebuilt files.** Vditor ships 16 files that another project built, such as ECharts and markmap. `bundled` in `scripts/vendor-closure.mjs` names each one and proves its version. It does not name the libraries inside them, such as ZRender inside ECharts, or d3 and js-yaml inside markmap.
- **Our own files.** Nothing lists the files under `/components/` and `/icons/` with their hashes.

Scanners also read a standard format, and `lib-manifest.json` is our own.

## 2. Goals and non-goals

**Goals**
- Every build writes `/sbom.cdx.json`, a CycloneDX 1.6 JSON document of everything the site serves under `/lib/`, `/components/` and `/icons/`.
- Each library inside a served file is a nested component, with its version and license, and with how we know it.
- `lib-manifest.json` carries the SBOM's URL and hash.
- Every nested library has its license text under `/licenses/`.

**Non-goals**
- Vulnerability data (VEX). Scanners match the SBOM against advisories themselves.
- The libraries this repository recommends but does not serve (`third-party-sri.json`). They are not in a release of ours.
- Signing the SBOM. The hash in `lib-manifest.json` ties it to the manifest the apps already trust.

## 3. How a nested library is known

This is the one judgment in the design. A prebuilt file is minified, and many of them keep no banners. So a nested library is listed only when the file proves it, and its version is labeled by its source.

1. **Presence is always proved.** Each entry has a `marker`, a string that its code puts in the file, such as `t.dependencies={zrender:"5.6.0"}` in ECharts. The build fails when a marker is missing, as it does for `bundled` today.
2. **The version is proved, or declared.** When the marker carries the version, the version is proved. When only the parent's `package.json` names it, the entry has `version: null` and `declared`, such as `"^2.0.1"`. The SBOM says which, through CycloneDX's `evidence.identity`.
3. **A declared dependency with no code in the file is not listed.** For example, wavedrom's `package.json` declares json5, logidrom, bit-field and tspan, but no code of theirs is found. The wavedrom entry says so in its note. Listing them would claim code that may not be served.

The libraries built from npm into our own bundles, such as Mermaid inside Vditor's entry, need none of this. The build installed them, so it knows their exact versions. The SBOM nests them through a CycloneDX `dependencies` graph, read from each package's `package.json` in `node_modules`.

## 4. What the build writes

`scripts/sbom.mjs` runs last in `npm run build`, after `build:info`. It reads `dist/lib-manifest.json`, `dist/build.json`, `node_modules`, and the files under `dist/components/` and `dist/icons/`. It writes `dist/sbom.cdx.json`, then adds this field to `dist/lib-manifest.json`:

```json
"sbom": { "url": "/sbom.cdx.json", "format": "CycloneDX 1.6 JSON", "integrity": "sha384-…" }
```

The SBOM does not list `lib-manifest.json` itself, so the hash has no cycle.

| Served thing | SBOM component |
| :---- | :---- |
| A `/lib/` asset | `library`, with its version, SHA-384 hash, URL and licenses |
| A package in the asset's `packages` | nested `library`, with its npm purl, version and license |
| A `bundled` prebuilt file | nested `library`, with its proved version, or a note when it has none |
| A library inside a prebuilt file | nested `library` under that file, with its evidence |
| A file under `/components/` | `file`, with its SHA-384 hash, under our MIT license |
| An icon pack under `/icons/` | `library`, with its source, license and homepage from its `manifest.json` |

- **Licenses:** an SPDX id is `license.id`, and an expression is `expression`. A license that is not SPDX, such as "AWS terms (architecture diagrams only)", is `license.name`. Each served license text is an `externalReferences` entry of type `license`.
- **The release:** `metadata.component` is this library at the build's git commit. `metadata.timestamp` is the build time.
- **The serial number** comes from a hash of the document's content, so the same build gives the same SBOM.

## 5. License texts for nested libraries

`npm run lib:bundled-licenses` already saves each `bundled` library's license text, once, from its npm tarball or its repository. It also covers `contains`. A library that is not on npm, such as Graphviz or Expat inside viz.js, names its `licenseUrl`. For a library with only a declared range, the text comes from the lowest release in the range, and the entry says so. The build fails when a nested library has no saved text, as it does for `bundled`.

## 6. Tests

- Unit tests build an SBOM from a small fixture and validate it against the CycloneDX 1.6 JSON schema. The schema comes from `@cyclonedx/cyclonedx-library`, a pinned dev dependency, so the build reads no network.
- A unit test checks that the hash in the manifest matches the SBOM's bytes.
- `bundledOf` tests cover a missing `contains` marker.
- After a build, `dist/sbom.cdx.json` validates, and the Mermaid component in it has dependencies with versions. This is the apps team's own check.

## 7. Rollout

The SBOM ships with the next deploy. After `build.json` shows it live, a note in the apps repository gives the URL, the manifest field, and the `curl` check from their request.
