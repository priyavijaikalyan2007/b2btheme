# A software bill of materials for everything static.knobby.io serves

**Date**: 2026-12-05
**Component**: `/lib/` assets, `/components/`, `/icons/`, and `/lib-manifest.json`
**Severity**: A request. Nothing is broken. It replaces request 2 of `2026-12-05-lib-bundled-licences-and-nested-libraries.md`.
**Filed by**: Apps team (knobbyio/apps #372, and our own SBOM issue)

---

## What we ask

Please publish a software bill of materials (SBOM) for what static.knobby.io serves, produced by your build, so that every deploy updates it.

An SBOM lists each component inside a release, with its version, licence, supplier and hash. Enterprises feed SBOMs into their vulnerability scanners and security monitoring (SIEM) systems. When an advisory names a library, an SBOM says at once whether a release contains it.

## Why now

On 5 December 2026 we asked which libraries sit inside the files Vditor bundles: ZRender in ECharts, js-yaml and jsx-dom in markmap, and an unknown set inside Mermaid's standalone build. We read the licence banners the minified files keep, and several keep none. Only the build that assembles the files knows what is in them. An SBOM answers that question once, and keeps answering it after each update.

DOMPurify 3.4.17 is the example. When its advisory came out on 3 December, you knew to retire it because it is a top-level asset. A copy of DOMPurify inside a bundled file, such as Mermaid's, would not have shown up anywhere.

## What would serve us best

1. **One SBOM per deploy, in CycloneDX JSON**, at a stable URL such as `https://static.knobby.io/sbom.cdx.json`. Each `/lib/` asset, `/components/` file and `/icons/` pack is a component. Each library inside one is a nested component with its own version and licence. Where a version is unknown, as with plantuml-encoder, say so in the entry rather than leaving it out.
2. **A hash of the SBOM in `lib-manifest.json`**, so we can check that we read the one that matches the manifest.
3. **The licence texts** of every nested component under `/licenses/`, as `licenses` does today for `packages`. This is request 1 of the earlier note, widened to everything the SBOM lists.

## What we will do with it

We are starting our own SBOM, built with every deploy of the apps. It will cover our .NET packages, our npm bundles and the container image. It will include yours by reference. Our notices page will then read nested libraries from your SBOM instead of from our kept copies.

## How to check

`curl -s https://static.knobby.io/sbom.cdx.json | jq '.components | length'` returns the count. The Mermaid component lists its nested components with versions.

🤖 Generated with [Claude Code](https://claude.com/claude-code)
