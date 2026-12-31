#!/bin/bash
# ============================================================================
# test-cdn.sh — Verify that dist/ assets are accessible on the CDN
# Usage: ./test-cdn.sh [CDN_BASE_URL]
# Default CDN: https://theme.priyavijai-kalyan2007.workers.dev
# On the CDN, dist/ content is served at the root (no dist/ prefix in URLs).
# ============================================================================

set -e

CDN_BASE="${1:-https://theme.priyavijai-kalyan2007.workers.dev}"
CDN_BASE="${CDN_BASE%/}"  # strip trailing slash

PASS=0
FAIL=0
TIMEOUT=10

pass() { PASS=$((PASS + 1)); echo "  PASS: $1"; }
fail() { FAIL=$((FAIL + 1)); echo "  FAIL: $1"; }

check_url() {
    local url="$1"
    local label="$2"
    local status
    status=$(curl -L -s -o /dev/null -w "%{http_code}" --max-time "$TIMEOUT" "$url" 2>/dev/null)
    if [ "$status" = "200" ]; then
        pass "$label ($url)"
    else
        fail "$label → HTTP $status ($url)"
    fi
}

echo "=== CDN Structure Tests ==="
echo "CDN Base: $CDN_BASE"
echo ""

# ── 1. Core CSS/JS ──
echo "[1] Core assets"
check_url "$CDN_BASE/css/custom.css" "custom.css"
check_url "$CDN_BASE/js/bootstrap.bundle.min.js" "bootstrap.bundle.min.js"
check_url "$CDN_BASE/icons/bootstrap-icons.css" "bootstrap-icons.css"
echo ""

# ── 2. Component assets (sample 10) ──
echo "[2] Component assets (sample)"
for comp in toast datepicker timepicker colorpicker toolbar sidebar treeview slider symbolpicker helpdrawer; do
    check_url "$CDN_BASE/components/$comp/$comp.js" "$comp.js"
    check_url "$CDN_BASE/components/$comp/$comp.css" "$comp.css"
done
echo ""

# ── 3. Demo pages ──
# Demo pages live under dist/demo/, served at /demo/ on the CDN.
echo "[3] Demo pages"
check_url "$CDN_BASE/demo/index.html" "demo index"
for page in toast datepicker timepicker colorpicker toolbar themetoggle; do
    check_url "$CDN_BASE/demo/components/$page.html" "demo: $page"
done
echo ""

# ── 4. Demo shared assets ──
echo "[4] Demo shared assets"
check_url "$CDN_BASE/demo/shared/demo-shell.css" "demo-shell.css"
check_url "$CDN_BASE/demo/shared/demo-shell.js" "demo-shell.js"
echo ""

# ── 5. Documentation ──
echo "[5] Documentation"
check_url "$CDN_BASE/docs/index.html" "docs index"
check_url "$CDN_BASE/docs/COMPONENT_REFERENCE.html" "COMPONENT_REFERENCE.html"
check_url "$CDN_BASE/docs/COMPONENT_INDEX.html" "COMPONENT_INDEX.html"
echo ""

# ── 6. Build info ──
echo "[6] Build info"
check_url "$CDN_BASE/build.json" "build.json"
echo ""

# ── 7. Font CORS ──
# DEBT-PAR-3. `cdn/_headers` sets Access-Control-Allow-Origin: * on
# /icons/fonts/*, because a webfont is subject to CORS where a stylesheet is
# not — a cross-origin @font-face without it fails silently and the page
# falls back to a system font, which looks like a design choice rather than
# an error.
#
# The entry recorded this as "shipped but untested", and the untested half is
# what this closes. Note WHERE it is tested: a _headers file is applied by
# the edge, so nothing in the repository can confirm it — only an actual
# response can, which is why this lives here and not in test-local.sh.
echo "[7] Font CORS header (DEBT-PAR-3)"
FONT_URL="$CDN_BASE/icons/fonts/bootstrap-icons.woff2"
ACAO=$(curl -L -s -o /dev/null -D - --max-time "$TIMEOUT" "$FONT_URL" 2>/dev/null \
       | tr -d '\r' | awk -F': ' 'tolower($1)=="access-control-allow-origin"{print $2}' \
       | tail -1)
if [ "$ACAO" = "*" ]; then
    pass "webfonts send Access-Control-Allow-Origin: * ($FONT_URL)"
elif [ -z "$ACAO" ]; then
    fail "no Access-Control-Allow-Origin on $FONT_URL — a cross-origin @font-face will fail silently and fall back to a system font"
else
    fail "Access-Control-Allow-Origin is '$ACAO', expected '*' ($FONT_URL)"
fi
echo ""

# ── 7b. Icon pack CORS ──
# #444. Each pack's files need Access-Control-Allow-Origin: *. docs/ICON_PACKS.md
# links a pack's stylesheet with crossorigin, so SymbolPicker can read its
# rules, and apps fetch() its manifest. Without the header the browser refuses
# both, and no icon in the pack draws. The outcrop pack shipped without its
# rule. The rule covers /icons/<pack>/*, so one file per pack proves it: the
# manifest, which every pack has. The packs come from the folders of
# icon-packs/, so a new pack is checked too.
echo "[7b] Icon pack CORS header (#444)"
for PACK_DIR in icon-packs/*/; do
    PACK=$(basename "$PACK_DIR")
    PACK_URL="$CDN_BASE/icons/$PACK/manifest.json"
    ACAO=$(curl -L -s -o /dev/null -D - --max-time "$TIMEOUT" -H "Origin: https://example.com" "$PACK_URL" \
           2>/dev/null | tr -d '\r' | awk -F': ' 'tolower($1)=="access-control-allow-origin"{print $2}' | tail -1)
    if [ "$ACAO" = "*" ]; then
        pass "$PACK sends Access-Control-Allow-Origin: * ($PACK_URL)"
    else
        fail "$PACK sends Access-Control-Allow-Origin '${ACAO:-none}', expected '*' ($PACK_URL)"
    fi
done
echo ""

# ── Published type surface ──
#
# STD-1: scripts/bundle-diagramengine.sh used to delete every export
# keyword before tsc wrote the .d.ts, so this file reached the CDN holding
# one usable name out of 138. docs/APPS_TEAM_USAGE_GUIDE.md step 3 tells
# the apps team to type-check against it.
#
# `diagramengineBundleExports` in scripts/audit-counts.mjs guards the
# source. Nothing guarded the artifact, and the artifact is what a
# consumer downloads. A 200 is not enough here, because the broken file
# also returned 200.
DTS_URL="$CDN_BASE/components/diagramengine/diagramengine.d.ts"
DTS_FLOOR=138
DTS_COUNT=$(curl -L -s --max-time "$TIMEOUT" "$DTS_URL" 2>/dev/null | grep -c "^export" || true)
DTS_COUNT=${DTS_COUNT:-0}
if [ "$DTS_COUNT" -ge "$DTS_FLOOR" ]; then
    pass "DiagramEngine publishes $DTS_COUNT type names (floor $DTS_FLOOR)"
else
    fail "DiagramEngine publishes only $DTS_COUNT type names, floor is $DTS_FLOOR — the export strip is back in scripts/bundle-diagramengine.sh ($DTS_URL)"
fi

# The factory's own argument and return type have to be nameable. Those
# two were present in the broken file and unexported, which is the exact
# shape the count alone would not catch if the plumbing exports returned
# without them.
DTS_BODY=$(curl -L -s --max-time "$TIMEOUT" "$DTS_URL" 2>/dev/null)
for TYPE_NAME in DiagramEngineOptions DiagramEngineImpl; do
    if printf '%s' "$DTS_BODY" | grep -qE "^export (declare )?(interface|class) $TYPE_NAME\b"; then
        pass "$TYPE_NAME is exported, so a consumer can name it"
    else
        fail "$TYPE_NAME is not exported — createDiagramEngine's signature refers to it and a consumer cannot name it ($DTS_URL)"
    fi
done
echo ""

# ── Summary ──
echo "==============================="
echo "  PASS: $PASS"
echo "  FAIL: $FAIL"
echo "==============================="

if [ "$FAIL" -gt 0 ]; then
    echo "RESULT: SOME CDN ASSETS MISSING"
    exit 1
else
    echo "RESULT: ALL CDN ASSETS OK"
    exit 0
fi
