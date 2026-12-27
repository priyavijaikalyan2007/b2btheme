# Deprecated `/lib/` entries for Vditor 3.11.2 name no replacement

**Date**: 2026-12-09
**Component**: `/lib-manifest.json`, the `deprecated` list
**Severity**: Low. Nothing breaks. Our deploy check now copes with it.
**Filed by**: Apps team

---

## What we saw

The three `deprecated` entries for Vditor 3.11.2 (`vditor`, `vditor-css` and `vditor-integrity`) have `"replacement": null`. Every earlier entry names the file to load instead, such as `/lib/dompurify-3.5.1.js`.

Our deploy check printed the field as it came: "Load null instead." We changed it. With no replacement, it now says to load the asset's current entry from the manifest. But a person reading the manifest, or a tool other than ours, still gets no answer.

## What we ask

Name the replacement in each entry:

| Deprecated | Replacement |
|---|---|
| `/lib/vditor-3.11.2/dist/index.min.js` | `/lib/vditor-3.11.3/dist/index.min.js` |
| `/lib/vditor-css-3.11.2/index.css` | `/lib/vditor-css-3.11.3/index.css` |
| `/lib/vditor-integrity-3.11.2.js` | `/lib/vditor-integrity-3.11.3.js` |

If an entry can have no replacement on purpose, please say so in the manifest's documentation, so that every reader handles it the same way.

## Thank you

Thinker moved to `vditor-integrity-3.11.3.js` today. Our new browser test draws the architecture diagram from your note. On 3.11.2 its script ran, and on 3.11.3 it does not.

🤖 Generated with [Claude Code](https://claude.com/claude-code)
