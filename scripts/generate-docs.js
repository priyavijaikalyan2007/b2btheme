/**
 * ----------------------------------------------------------------------------
 * ⚓ COMPONENT: DocGenerator
 * 📜 PURPOSE: Auto-generates design token catalogue, component reference, and
 *             agent quick reference from source files. Converts all Markdown
 *             docs to themed HTML using the `marked` library.
 * 🔗 RELATES: [[EnterpriseTheme]], [[CustomComponents]], [[ErrorDialog]]
 * ⚡ FLOW: [_variables.scss + custom.scss + component READMEs] -> [docs/*.md + dist/docs/*.html]
 * ----------------------------------------------------------------------------
 */

// @entrypoint
// Uses `marked` (devDependency) for Markdown-to-HTML conversion.

const fs = require("fs");
const path = require("path");
const { marked, Renderer, Parser } = require("marked");

const ROOT = path.resolve(__dirname, "..");
const DOCS_DIR = path.join(ROOT, "docs");
const DIST_DOCS_DIR = path.join(ROOT, "dist", "docs");
const VARIABLES_FILE = path.join(ROOT, "src", "scss", "_variables.scss");
const CUSTOM_FILE = path.join(ROOT, "src", "scss", "custom.scss");
const COMPONENTS_DIR = path.join(ROOT, "components");

const AUTO_HEADER_MD = "<!-- AGENT: Auto-generated — do not edit. Run `npm run build` to regenerate. -->\n\n";

// ---------------------------------------------------------------------------
// Configure marked with a custom renderer for enterprise-themed HTML
// ---------------------------------------------------------------------------

const renderer = new Renderer();

// Tables: add Bootstrap enterprise table classes, render inline tokens properly
renderer.table = function(tableData)
{
    let headerHtml = "";
    let bodyHtml = "";

    if (tableData.header && tableData.header.length > 0)
    {
        headerHtml = "<thead><tr>";
        for (const cell of tableData.header)
        {
            headerHtml += `<th>${Parser.parseInline(cell.tokens)}</th>`;
        }
        headerHtml += "</tr></thead>";
    }

    if (tableData.rows && tableData.rows.length > 0)
    {
        bodyHtml = "<tbody>";
        for (const row of tableData.rows)
        {
            bodyHtml += "<tr>";
            for (const cell of row)
            {
                bodyHtml += `<td>${Parser.parseInline(cell.tokens)}</td>`;
            }
            bodyHtml += "</tr>";
        }
        bodyHtml += "</tbody>";
    }

    return `<div class="table-responsive"><table class="table table-sm table-enterprise">${headerHtml}${bodyHtml}</table></div>\n`;
};

// Blockquotes: Bootstrap-styled with left border
renderer.blockquote = function(quoteData)
{
    return `<blockquote class="blockquote border-start border-primary border-3 ps-3 my-3">${quoteData.text}</blockquote>\n`;
};

marked.setOptions({
    renderer,
    gfm: true,
    breaks: false,
});

// ---------------------------------------------------------------------------
// Utility helpers
// ---------------------------------------------------------------------------

function ensureDir(dir)
{
    if (!fs.existsSync(dir))
    {
        fs.mkdirSync(dir, { recursive: true });
    }
}

/** Escape HTML special characters for safe rendering. */
function escapeHtml(str)
{
    return str
        .replace(/&/g, "&amp;")
        .replace(/</g, "&lt;")
        .replace(/>/g, "&gt;")
        .replace(/"/g, "&quot;");
}

/**
 * Convert Markdown to HTML using the `marked` library.
 * Strips the <!-- AGENT: ... --> header before conversion so it doesn't
 * render as visible text.
 */
function convertMarkdown(md)
{
    // Strip AGENT header comments — they're for agents, not for rendered HTML
    const cleaned = md.replace(/^<!--\s*AGENT:.*?-->\s*\n*/gm, "");
    let html = marked(cleaned);

    // Rewrite .md links to .html for the rendered HTML output.
    // INDEX.md -> index.html (special case), others -> SAME_NAME.html
    html = html.replace(/href="([^"]*?)\.md"/g, function(match, base)
    {
        // Don't rewrite external URLs or anchors
        if (base.startsWith("http") || base.startsWith("#"))
        {
            return match;
        }
        const htmlName = base === "INDEX" ? "index" : base;
        return `href="${htmlName}.html"`;
    });

    return html;
}

/**
 * Wrap converted HTML body in a full page using the enterprise theme.
 * The page loads the theme CSS, Google Fonts, and Bootstrap Icons.
 */
function wrapHtml(title, bodyHtml)
{
    return `<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>${escapeHtml(title)} — Enterprise Bootstrap Theme</title>

    <!-- Google Fonts: Open Sans + JetBrains Mono -->
    <link rel="preconnect" href="https://fonts.googleapis.com">
    <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
    <link href="https://fonts.googleapis.com/css2?family=Open+Sans:ital,wght@0,300..800;1,300..800&family=JetBrains+Mono:wght@400;700&display=swap" rel="stylesheet">

    <!-- Enterprise Theme CSS -->
    <link rel="stylesheet" href="../css/custom.css">
    <!-- Bootstrap Icons -->
    <link rel="stylesheet" href="../icons/bootstrap-icons.css">

    <style>
        .docs-container { max-width: 960px; margin: 0 auto; padding: 2rem 1.5rem; }
        .docs-container pre { background: #1e293b; color: #e2e8f0; padding: 1rem; overflow-x: auto; }
        .docs-container pre code { color: inherit; background: none; padding: 0; }
        .docs-container code { background: #f1f5f9; padding: 0.125rem 0.375rem; font-size: 0.85em; }
        .docs-nav { background: #0f172a; padding: 0.75rem 1.5rem; }
        .docs-nav a { color: #94a3b8; text-decoration: none; margin-right: 1rem; font-size: 0.875rem; }
        .docs-nav a:hover { color: #fff; }
        .docs-breadcrumb { font-size: 0.8rem; color: #64748b; margin-bottom: 1.5rem; }
        .docs-breadcrumb a { color: #1864ab; }
    </style>
</head>
<body>
    <nav class="docs-nav">
        <a href="index.html"><i class="bi bi-house-door"></i> Docs Home</a>
        <a href="GETTING_STARTED.html">Getting Started</a>
        <a href="DESIGN_TOKENS.html">Design Tokens</a>
        <a href="COMPONENT_REFERENCE.html">Components</a>
        <a href="CUSTOM_CLASSES.html">CSS Classes</a>
        <a href="FONT_GUIDE.html">Fonts</a>
    </nav>
    <div class="docs-container">
        <p class="docs-breadcrumb"><a href="index.html">Docs</a> / ${escapeHtml(title)}</p>
${bodyHtml}
    </div>

    <script src="../js/bootstrap.bundle.min.js"></script>
</body>
</html>`;
}

/**
 * Write a Markdown file to docs/ and its corresponding HTML file to dist/docs/.
 */
function writeMdAndHtml(mdPath, title, mdContent)
{
    // Write Markdown
    fs.writeFileSync(mdPath, mdContent, "utf8");
    console.log(`[DocGenerator] wrote ${path.relative(ROOT, mdPath)}`);

    // Write HTML to dist/docs/
    const baseName = path.basename(mdPath, ".md") + ".html";
    const htmlPath = path.join(DIST_DOCS_DIR, baseName);
    const bodyHtml = convertMarkdown(mdContent);
    fs.writeFileSync(htmlPath, wrapHtml(title, bodyHtml), "utf8");
    console.log(`[DocGenerator] wrote ${path.relative(ROOT, htmlPath)}`);
}

/**
 * Convert a hand-written Markdown file from docs/ to HTML in dist/docs/.
 * Does NOT write a Markdown file (it already exists in docs/).
 */
function convertHandWrittenDoc(mdFileName, title)
{
    const mdPath = path.join(DOCS_DIR, mdFileName);
    if (!fs.existsSync(mdPath))
    {
        console.log(`[DocGenerator] skipped ${mdFileName} (not found)`);
        return;
    }

    const md = fs.readFileSync(mdPath, "utf8");
    const htmlName = mdFileName === "INDEX.md" ? "index.html" : mdFileName.replace(".md", ".html");
    const htmlPath = path.join(DIST_DOCS_DIR, htmlName);
    const bodyHtml = convertMarkdown(md);
    fs.writeFileSync(htmlPath, wrapHtml(title, bodyHtml), "utf8");
    console.log(`[DocGenerator] converted ${mdFileName} -> ${htmlName}`);
}

// ---------------------------------------------------------------------------
// Phase A — Parse _variables.scss → DESIGN_TOKENS.md
// ---------------------------------------------------------------------------

function parseVariables()
{
    const raw = fs.readFileSync(VARIABLES_FILE, "utf8");
    const lines = raw.split("\n");

    const sections = [];
    let currentSection = null;
    // Simple variable map for resolving references like $blue-600 -> #1c7ed6
    const varMap = {};

    for (let i = 0; i < lines.length; i++)
    {
        const line = lines[i];

        // Detect section headers: // =====...===== followed by // TITLE
        if (/^\/\/ =+/.test(line) && i + 1 < lines.length)
        {
            const titleLine = lines[i + 1];
            const titleMatch = titleLine.match(/^\/\/\s+(.+)/);
            if (titleMatch)
            {
                currentSection = { title: titleMatch[1].trim(), vars: [] };
                sections.push(currentSection);
                i++; // skip title line
                // Skip closing === line if present
                if (i + 1 < lines.length && /^\/\/ =+/.test(lines[i + 1]))
                {
                    i++;
                }
                continue;
            }
        }

        // Detect variable: $name: value; or $name: value !default;
        const varMatch = line.match(/^\$([\w-]+):\s*(.+?)\s*(!default\s*)?;/);
        if (varMatch)
        {
            const name = "$" + varMatch[1];
            let value = varMatch[2].replace(/\s*!default\s*$/, "").trim();

            // Extract inline comment as description
            let description = "";
            const commentMatch = line.match(/;\s*\/\/\s*(.+)/);
            if (commentMatch)
            {
                description = commentMatch[1].trim();
            }
            else
            {
                // Check line above for a comment
                if (i > 0)
                {
                    const prevLine = lines[i - 1];
                    const prevComment = prevLine.match(/^\/\/\s+(.+)/);
                    if (prevComment && !/^\/\/ =+/.test(prevLine) && !/^\/\/ @/.test(prevLine))
                    {
                        description = prevComment[1].trim();
                    }
                }
            }

            // Resolve simple variable reference: e.g. $blue-600 -> #1c7ed6
            let resolved = value;
            const refMatch = value.match(/^\$([\w-]+)$/);
            if (refMatch && varMap["$" + refMatch[1]])
            {
                resolved = `${value} (${varMap["$" + refMatch[1]]})`;
            }

            varMap[name] = value;

            if (currentSection)
            {
                currentSection.vars.push({ name, value: resolved, description });
            }
        }
    }

    return sections;
}

function generateDesignTokensMd(sections)
{
    let md = AUTO_HEADER_MD;
    md += "# Design Tokens\n\n";
    md += "All design tokens defined in `src/scss/_variables.scss`, grouped by category.\n";
    md += "These are the SCSS variables that control every aspect of the enterprise theme.\n\n";

    for (const section of sections)
    {
        md += `## ${section.title}\n\n`;
        if (section.vars.length === 0)
        {
            md += "_No variables in this section._\n\n";
            continue;
        }
        md += "| Variable | Value | Description |\n";
        md += "|----------|-------|-------------|\n";
        for (const v of section.vars)
        {
            md += `| \`${v.name}\` | \`${v.value}\` | ${v.description} |\n`;
        }
        md += "\n";
    }

    return md;
}

// ---------------------------------------------------------------------------
// Phase B — Collate component READMEs → COMPONENT_REFERENCE.md
// ---------------------------------------------------------------------------

function gatherComponents()
{
    const components = [];
    if (!fs.existsSync(COMPONENTS_DIR))
    {
        return components;
    }

    const entries = fs.readdirSync(COMPONENTS_DIR, { withFileTypes: true });
    for (const entry of entries)
    {
        if (!entry.isDirectory()) continue;
        const readmePath = path.join(COMPONENTS_DIR, entry.name, "README.md");
        if (fs.existsSync(readmePath))
        {
            let content = fs.readFileSync(readmePath, "utf8");
            // Strip AGENT header line
            content = content.replace(/^<!--\s*AGENT:.*?-->\s*\n*/, "");
            const srcPath = path.join(
                COMPONENTS_DIR, entry.name, `${entry.name}.ts`
            );
            const source = fs.existsSync(srcPath)
                ? fs.readFileSync(srcPath, "utf8")
                : "";
            components.push({
                name: entry.name,
                content,
                source,
                cssPath: `components/${entry.name}/${entry.name}.css`,
                jsPath: `components/${entry.name}/${entry.name}.js`,
            });
        }
    }
    return components;
}

/**
 * 📜 The names a consumer can CALL, read from the component's source.
 *
 * Every component ships as an IIFE bundle, so an `export` keyword is
 * invisible at run time and the callable surface is whatever the file
 * registers on `window`. Five syntaxes are in use and all five count: a cast
 * with dot access, a cast with bracket access, a bare `window.name =`, a bare
 * `window["name"] =`, and a cast held in a local first — `const w = window as
 * …` followed by `w["name"] =`, which is how the eight layout components
 * register and the reason a first pass of this function reported them as
 * having no public surface at all. The negative lookahead on `=` keeps a
 * comparison out, such as the `window.createLogUtility === "function"` in
 * every component's logging preamble (DEBT-DOC-1, ADR-166).
 *
 * The bare bracket form was added for WIN-1 phase B (ADR-173). Removing the
 * cast from `(window as any)["Toolbar"] = Toolbar` leaves a line the cast
 * regex cannot match, because it requires the parentheses, and the bare rule
 * read dot access only. Measured before the conversion ran: the extractor
 * returned `Toolbar` from the cast form and nothing from the cast-free one,
 * so 38 published names across 14 components would have disappeared from the
 * reference in silence. Check `[19]` verifies that every published name
 * EXISTS and cannot see a name that stopped being published, which is the
 * same shape as the classifier LOG-2 blinded.
 */
function extractGlobals(source)
{
    const names = [];
    // A leading double underscore marks an internal slot. SidebarManager and
    // TabbedPanelManager each write their singleton to one for debugging and
    // for tests, and the quick reference advertised `__sidebarManager()` and
    // `__tabbedPanelManager()` as callable public API because an assignment
    // to `window` is all this function used to look at. They are still public
    // at run time and components/globals.d.ts still declares them, which is
    // what honesty about the runtime requires. Publishing them as API is a
    // different claim, and it was the wrong one.
    const add = (n) =>
    {
        if (n && !n.startsWith("__") && !names.includes(n)) { names.push(n); }
    };
    const prop = "(?:\\.([A-Za-z_$][\\w$]*)|\\[\\s*[\"']([^\"']+)[\"']\\s*\\])";
    const cast = new RegExp(
        `\\(\\s*window\\b[^)]*\\)\\s*${prop}\\s*=(?!=)`, "g"
    );
    const bare = new RegExp(`^[ \t]*(?:window|globalThis)${prop}\\s*=(?!=)`, "gm");
    let m;
    while ((m = cast.exec(source)) !== null) { add(m[1] || m[2]); }
    while ((m = bare.exec(source)) !== null) { add(m[1] || m[2]); }

    // A cast kept in a local, then written through: `const w = window as …`.
    //
    // THE NEGATIVE LOOKAHEAD IS WHAT MAKES THIS AN ALIAS AND NOT A READ.
    // `const f = window.__ebt_debug_logging;` reads one property; it does
    // not alias the global object, and a later `f.action = x` writes to an
    // ordinary local. Without the lookahead the LOG-6 gate introduced one
    // such local into 117 components, and this extractor published six of
    // auditlogviewer's internal filter fields as callable CDN API.
    const alias = /\b(?:const|let|var)\s+([A-Za-z_$][\w$]*)\s*=\s*(?:window|globalThis)\b(?!\s*[.[])[^;]*;/g;
    const aliases = [];
    while ((m = alias.exec(source)) !== null) { aliases.push(m[1]); }
    for (const a of aliases)
    {
        const viaAlias = new RegExp(`\\b${a}\\s*${prop}\\s*=(?!=)`, "g");
        while ((m = viaAlias.exec(source)) !== null) { add(m[1] || m[2]); }
    }
    return names.sort();
}

/**
 * 📜 The names a TypeScript consumer can IMPORT from the `.d.ts`, read from
 * the component's source. Anchored to the start of a line, so a word in a
 * comment or a string cannot become a published name. A component with none
 * is reported as `none` rather than omitted, because an empty list is itself
 * worth seeing: it means the file declares no `export` keyword at all
 * (STD-1, STD-2).
 */
function extractExports(source)
{
    const names = [];
    const re =
        new RegExp(
            "^export\\s+(?:(?:declare|abstract|async)\\s+)*"
            + "(class|function|interface|type|const|enum|let|var)"
            + "\\s+([A-Za-z_$][\\w$]*)",
            "gm"
        );
    let m;
    while ((m = re.exec(source)) !== null)
    {
        const entry = `${m[1]} ${m[2]}`;
        if (!names.includes(entry)) { names.push(entry); }
    }
    return names;
}

function generateComponentReferenceMd(components)
{
    let md = AUTO_HEADER_MD;
    md += "# Component Reference\n\n";
    md += "Complete reference for all custom components shipped with the enterprise theme.\n\n";

    if (components.length === 0)
    {
        md += "_No components found._\n";
        return md;
    }

    // Table of contents
    md += "## Components\n\n";
    md += "| Component | CSS | JS |\n";
    md += "|-----------|-----|----|\n";
    for (const c of components)
    {
        md += `| [${c.name}](#${c.name}) | \`${c.cssPath}\` | \`${c.jsPath}\` |\n`;
    }
    md += "\n---\n\n";

    // Full content for each component
    for (const c of components)
    {
        md += `<a id="${c.name}"></a>\n\n`;
        md += c.content;
        md += "\n\n---\n\n";
    }

    return md;
}

// ---------------------------------------------------------------------------
// Phase C — Parse custom.scss → CSS class list + generate AGENT_QUICK_REF.md
// ---------------------------------------------------------------------------

function parseCustomClasses()
{
    const raw = fs.readFileSync(CUSTOM_FILE, "utf8");
    const classes = [];
    // Match class selectors: .class-name (but not nested inside selectors)
    const classRegex = /^\.([a-z][\w-]*)\s*[{,]/gm;
    let match;
    while ((match = classRegex.exec(raw)) !== null)
    {
        if (!classes.includes(match[1]))
        {
            classes.push(match[1]);
        }
    }
    return classes;
}

function generateAgentQuickRefMd(sections, components, customClasses)
{
    let md = AUTO_HEADER_MD;
    md += "# Agent Quick Reference\n\n";
    md += "Machine-parseable reference for coding agents. Combines dist paths, design tokens, CSS classes, and component APIs.\n\n";

    // Section 1: asset paths (relative to CDN root / dist/ folder)
    md += "## Asset Paths\n\n";
    md += "```\n";
    md += "css/custom.css               — Compiled theme CSS\n";
    md += "js/bootstrap.bundle.min.js   — Bootstrap 5 JS bundle\n";
    md += "icons/bootstrap-icons.css    — Bootstrap Icons CSS\n";
    md += "icons/fonts/                 — Bootstrap Icons font files\n";
    for (const c of components)
    {
        md += `components/${c.name}/${c.name}.css — ${c.name} component CSS\n`;
        md += `components/${c.name}/${c.name}.js  — ${c.name} component JS\n`;
    }
    md += "docs/                        — Consumer documentation (HTML)\n";
    md += "```\n\n";

    // Section 2: Design tokens as compact key=value
    md += "## Design Tokens\n\n";
    md += "```\n";
    for (const section of sections)
    {
        md += `# ${section.title}\n`;
        for (const v of section.vars)
        {
            md += `${v.name}=${v.value}\n`;
        }
    }
    md += "```\n\n";

    // Section 3: Custom CSS classes
    md += "## Custom CSS Classes (from custom.scss)\n\n";
    md += "```\n";
    for (const cls of customClasses)
    {
        md += `.${cls}\n`;
    }
    md += "```\n\n";

    // Section 4: Component function signatures
    md += "## Component APIs\n\n";
    for (const c of components)
    {
        md += `### ${c.name}\n\n`;
        md += `- CSS: \`${c.cssPath}\`\n`;
        md += `- JS: \`${c.jsPath}\`\n`;
        // Read the public surface from the SOURCE. Until 11 October 2026 this
        // ran /(?:class|function)\s+\w+/ over the README PROSE, so a sentence
        // containing either word published an API name: 38 of the 54 names it
        // emitted were fiction, including `class on` and `function greet`
        // (DEBT-DOC-1, ADR-166).
        const globals = extractGlobals(c.source);
        const exports = extractExports(c.source);
        md += "- Globals: "
            + (globals.length
                ? globals.map(g => `\`${g}()\``).join(", ")
                : "none")
            + "\n";
        md += "- Exports: "
            + (exports.length
                ? exports.map(e => `\`${e}\``).join(", ")
                : "none")
            + "\n";
        md += "\n";
    }

    return md;
}

// ---------------------------------------------------------------------------
// Phase D — Compact COMPONENT_INDEX.md (agent-friendly quick lookup)
// ---------------------------------------------------------------------------

/**
 * Extract a one-line description from README content.
 * Takes the first non-empty, non-heading, non-code, non-table line.
 */
function extractDescription(content)
{
    const lines = content.split("\n");
    let inComment = false;
    for (const line of lines)
    {
        const trimmed = line.trim();
        if (inComment)
        {
            if (trimmed.includes("-->")) inComment = false;
            continue;
        }
        if (trimmed.startsWith("<!--") && !trimmed.includes("-->"))
        {
            inComment = true;
            continue;
        }
        if (!trimmed) continue;
        if (trimmed.startsWith("#")) continue;
        if (trimmed.startsWith("|")) continue;
        if (trimmed.startsWith("```")) continue;
        if (trimmed.startsWith("<!--")) continue;
        if (trimmed.startsWith("**")) continue;
        if (trimmed.startsWith("<")) continue;
        if (trimmed.startsWith("- ")) continue;
        // Found a prose line — take first sentence
        const sentence = trimmed.split(/\.\s/)[0];
        return sentence.length > 120
            ? sentence.substring(0, 117) + "..."
            : sentence.endsWith(".") ? sentence : sentence + ".";
    }
    return "—";
}

/**
 * 📜 The component's factory and convenience functions, read from the names
 * it registers on `window`.
 *
 * This read the README PROSE for `create*` and `show*` followed by an opening
 * parenthesis until 11 October 2026, and 26 of the 179 names it published
 * across 21 components were not functions. Most were boolean OPTIONS whose
 * name begins with "show" — `showError`, `showColumn`, `showLoading` — and
 * some were another component's factory mentioned in passing, such as
 * `createGraphCanvas` in HoverCard's README. One was the English word
 * "created" in a sentence that happened to be followed by a bracket
 * (DEBT-DOC-1, ADR-166).
 */
function extractFactory(source)
{
    const factories = extractGlobals(source)
        .filter(n => /^(create|show)/.test(n));
    return factories.length > 0
        ? factories.map(f => `\`${f}()\``).join(", ")
        : "—";
}

/** Component categories derived from directory name patterns. */
function categorizeComponent(name)
{
    if (/picker$/.test(name)) return "Date, Time & Pickers";
    if (/layout$/.test(name)) return "Layout Containers";
    if (/grid$/.test(name) && name !== "datagrid") return "Layout Containers";
    if (["datagrid", "treegrid"].includes(name)) return "Data Display";
    if (["treeview", "fileexplorer"].includes(name)) return "Data Display";
    if (["toolbar", "statusbar", "bannerbar", "graphtoolbar"].includes(name)) return "Bars & Toolbars";
    if (["sidebar", "tabbedpanel", "docklayout"].includes(name)) return "Panels & Navigation";
    if (["conversation", "reasoningaccordion", "prompttemplatemanager"].includes(name)) return "AI & ML";
    if (["errordialog", "confirmdialog", "progressmodal"].includes(name)) return "Dialogs & Modals";
    if (["toast", "statusbadge", "skeletonloader", "emptystate"].includes(name)) return "Feedback & Status";
    const inputs = ["editablecombobox", "multiselectcombo", "maskedentry", "numberinput", "searchbox"];
    if (inputs.includes(name)) return "Inputs & Selection";
    if (["tagger", "facetsearch", "commandpalette"].includes(name)) return "Search & Filtering";
    if (["timeline", "activityfeed", "gauge"].includes(name)) return "Data Visualization";
    if (["fileupload", "commentoverlay", "codeeditor", "markdowneditor"].includes(name)) return "Content & Editing";
    if (["usermenu", "tenantswitcher"].includes(name)) return "Identity & Navigation";
    if (["permissionmatrix", "auditlogviewer"].includes(name)) return "Governance & Security";
    if (name === "logconsole") return "Developer Tools";
    return "Other";
}

function generateComponentIndexMd(components)
{
    let md = AUTO_HEADER_MD;
    md += "# Component Index\n\n";
    md += `${components.length} implemented components. `;
    md += "Use this file for quick lookup; see each component's README for full API details.\n\n";
    md += "Full reference (all READMEs in one file): [COMPONENT_REFERENCE.md](COMPONENT_REFERENCE.md)\n\n";

    // Group by category
    const groups = {};
    for (const c of components)
    {
        const cat = categorizeComponent(c.name);
        if (!groups[cat]) groups[cat] = [];
        groups[cat].push(c);
    }

    // Sorted category order
    const catOrder = [
        "Date, Time & Pickers", "Inputs & Selection",
        "Content & Editing", "Data Display",
        "Data Visualization", "Search & Filtering",
        "Dialogs & Modals", "Feedback & Status",
        "Bars & Toolbars", "Panels & Navigation",
        "Identity & Navigation", "AI & ML",
        "Layout Containers", "Governance & Security",
        "Developer Tools", "Other",
    ];
    const sortedCats = catOrder.filter(c => groups[c]);

    for (const cat of sortedCats)
    {
        md += `## ${cat}\n\n`;
        md += "| Component | Description | Factory | Docs |\n";
        md += "|-----------|-------------|---------|------|\n";
        for (const c of groups[cat])
        {
            const desc = extractDescription(c.content);
            const factory = extractFactory(c.source);
            md += `| ${c.name} | ${desc} | ${factory} | [README](components/${c.name}/README.md) |\n`;
        }
        md += "\n";
    }

    // Quick asset-path reference
    md += "## Asset Paths\n\n";
    md += "All components follow the same pattern:\n\n";
    md += "```\n";
    md += "CSS: components/<name>/<name>.css\n";
    md += "JS:  components/<name>/<name>.js\n";
    md += "```\n";

    return md;
}

// ---------------------------------------------------------------------------
// Phase E — Compact MASTER_COMPONENT_INDEX.md (built vs. planned summary)
// ---------------------------------------------------------------------------

function generateMasterComponentIndexMd()
{
    const masterPath = path.join(ROOT, "MASTER_COMPONENT_LIST.md");
    if (!fs.existsSync(masterPath))
    {
        return null;
    }

    const raw = fs.readFileSync(masterPath, "utf8");
    const lines = raw.split("\n");

    let md = AUTO_HEADER_MD;
    md += "# Master Component Index\n\n";
    md += "Compact status summary of the master component list. ";
    md += "For full specs and descriptions, see [MASTER_COMPONENT_LIST.md](MASTER_COMPONENT_LIST.md).\n\n";

    // Parse sections (# headers) and entries (## or ### headers)
    const sections = [];
    let currentSection = null;

    for (const line of lines)
    {
        // Top-level section: # N. Title
        const sectionMatch = line.match(/^# (\d+)\\\.\s*(.+)/);
        if (sectionMatch)
        {
            currentSection = {
                number: sectionMatch[1],
                title: sectionMatch[2].trim(),
                entries: [],
            };
            sections.push(currentSection);
            continue;
        }

        // Component entry: ## N.N or ### N.N.N — with optional checkmark
        // Handles both "## 3.2✅Name" and "## 6.1 ✅ Name" formats
        const entryMatch = line.match(
            /^#{2,3}\s+([\d.]+)\s*(✅)?\s*(.+)/
        );
        if (entryMatch && currentSection)
        {
            // Strip any stray checkmark from the name (e.g. "✅Tree View")
            let name = entryMatch[3].trim();
            const nameHasCheck = name.startsWith("✅");
            if (nameHasCheck)
            {
                name = name.substring(1).trim();
            }
            currentSection.entries.push({
                id: entryMatch[1],
                done: !!entryMatch[2] || nameHasCheck,
                name,
            });
        }
    }

    // Summary counts
    let totalEntries = 0;
    let doneEntries = 0;
    for (const s of sections)
    {
        for (const e of s.entries)
        {
            totalEntries++;
            if (e.done) doneEntries++;
        }
    }

    md += `**${doneEntries} implemented** of ${totalEntries} component entries.\n\n`;

    // Per-section summary table
    md += "## By Section\n\n";
    md += "| # | Section | Done | Total | Components |\n";
    md += "|---|---------|------|-------|------------|\n";

    for (const s of sections)
    {
        if (s.entries.length === 0) continue;
        const done = s.entries.filter(e => e.done).length;
        const names = s.entries.map(
            e => (e.done ? "✅" : "⬜") + e.name
        );
        // Truncate long lists
        const namesStr = names.length > 6
            ? names.slice(0, 5).join(", ") + `, +${names.length - 5} more`
            : names.join(", ");
        md += `| ${s.number} | ${s.title} | ${done} | ${s.entries.length} | ${namesStr} |\n`;
    }

    md += "\n";

    // Implemented components — flat list
    md += "## Implemented Components\n\n";
    for (const s of sections)
    {
        const done = s.entries.filter(e => e.done);
        if (done.length === 0) continue;
        md += `**${s.number}. ${s.title}:** `;
        md += done.map(e => `${e.id} ${e.name}`).join(" | ");
        md += "\n\n";
    }

    // Not yet implemented — compact list
    md += "## Not Yet Implemented\n\n";
    for (const s of sections)
    {
        const todo = s.entries.filter(e => !e.done);
        if (todo.length === 0) continue;
        md += `**${s.number}. ${s.title}:** `;
        md += todo.map(e => `${e.id} ${e.name}`).join(" | ");
        md += "\n\n";
    }

    return md;
}

// ---------------------------------------------------------------------------
// Phase F — Convert hand-written docs to HTML
// ---------------------------------------------------------------------------

/**
 * Hand-written docs to convert (file -> title).
 *
 * (CRITICAL) This list is the ONLY thing that publishes a doc. A file in
 * docs/ that is absent here is never converted, so a link to it from
 * INDEX.md resolves to a 404 on the published site. Seven docs were in that
 * state until 2026-10-04 — including APPS_TEAM_USAGE_GUIDE.md, the one
 * written specifically for consumers. Structure check [11] now fails the
 * build on an unregistered doc, so adding a file here is not optional.
 */
const HAND_WRITTEN_DOCS = {
    "INDEX.md": "Documentation Index",
    "GETTING_STARTED.md": "Getting Started",
    "A2UI_INTEGRATION_GUIDE.md": "A2UI Integration Guide",
    "A2UI_PLAYGROUND.md": "A2UI Playground",
    "MCP_APPS_INTEGRATION_GUIDE.md": "MCP Apps Integration Guide",
    "MCP_APPS_AGENT_GUIDE.md": "MCP Apps Agent Reference",
    "CDN_INTEGRATION_GUIDE.md": "CDN Integration Guide",
    "APPS_TEAM_USAGE_GUIDE.md": "Apps Team Usage Guide",
    "BEGINNERS_GUIDE.md": "Beginners Guide",
    "FONT_GUIDE.md": "Font Guide",
    "ICON_PACKS.md": "Icon Packs",
    "CUSTOM_CLASSES.md": "Custom CSS Classes",
    "CUSTOMIZATION_GUIDE.md": "Customization Guide",
    "CAPABILITY_MANIFEST.md": "Capability Manifest",
    "SURFACE_CONTRACT.md": "Surface Contract",
    "DYNAMIC_UI_GUIDE.md": "Dynamic UI Guide",
    "DYNAMIC_UI_MIGRATION.md": "Dynamic UI Migration",
    "ABOUT_DEPRECATION_WARNINGS.md": "About Deprecation Warnings",
    "TROUBLESHOOTING.md": "Troubleshooting",
    "GLOSSARY_AND_FAQ.md": "Glossary and FAQ",
    "fileexplorer-flat-mode-guide.md": "FileExplorer Flat Mode Guide",
    "MIGRATION_WINDOW_CLASSES.md": "Migration: Classes Off window",
};

/** Hand-written root-level docs to convert (file -> title). */
const ROOT_DOCS = {
    "RIBBON_SETUP_GUIDE.md": "Ribbon Setup Guide",
};

// ---------------------------------------------------------------------------
// Main
// ---------------------------------------------------------------------------

function main()
{
    console.log("[DocGenerator] starting documentation generation...");

    ensureDir(DOCS_DIR);
    ensureDir(DIST_DOCS_DIR);

    // Phase A: Design tokens
    const sections = parseVariables();
    const tokensMd = generateDesignTokensMd(sections);
    writeMdAndHtml(path.join(DOCS_DIR, "DESIGN_TOKENS.md"), "Design Tokens", tokensMd);

    // Phase B: Component reference
    const components = gatherComponents();
    const compRefMd = generateComponentReferenceMd(components);
    writeMdAndHtml(path.join(DOCS_DIR, "COMPONENT_REFERENCE.md"), "Component Reference", compRefMd);

    // Phase C: Agent quick reference
    const customClasses = parseCustomClasses();
    const agentRefMd = generateAgentQuickRefMd(sections, components, customClasses);
    writeMdAndHtml(path.join(DOCS_DIR, "AGENT_QUICK_REF.md"), "Agent Quick Reference", agentRefMd);

    // Phase D: Compact component index (agent-friendly quick lookup)
    const compIndexMd = generateComponentIndexMd(components);
    writeMdAndHtml(path.join(ROOT, "COMPONENT_INDEX.md"), "Component Index", compIndexMd);

    // Phase E: Compact master component index (built vs. planned)
    const masterIndexMd = generateMasterComponentIndexMd();
    if (masterIndexMd)
    {
        writeMdAndHtml(path.join(ROOT, "MASTER_COMPONENT_INDEX.md"), "Master Component Index", masterIndexMd);
    }

    // Phase F: Convert hand-written docs to HTML
    for (const [file, title] of Object.entries(HAND_WRITTEN_DOCS))
    {
        convertHandWrittenDoc(file, title);
    }

    // Phase G: Convert root-level docs to HTML
    for (const [file, title] of Object.entries(ROOT_DOCS))
    {
        const mdPath = path.join(ROOT, file);
        if (!fs.existsSync(mdPath))
        {
            console.log(`[DocGenerator] skipped ${file} (not found)`);
            continue;
        }
        const md = fs.readFileSync(mdPath, "utf8");
        const htmlName = file.replace(".md", ".html");
        const htmlPath = path.join(DIST_DOCS_DIR, htmlName);
        const bodyHtml = convertMarkdown(md);
        fs.writeFileSync(htmlPath, wrapHtml(title, bodyHtml), "utf8");
        console.log(`[DocGenerator] converted ${file} -> ${htmlName}`);
    }

    console.log("[DocGenerator] documentation generation complete.");
}

// Run only when invoked directly, so the extractors above can be unit tested.
// There were no tests for this file when DEBT-DOC-1 was found, and a defect
// that publishes a wrong API name to the CDN is exactly what a test catches.
if (require.main === module)
{
    main();
}

module.exports = { extractGlobals, extractExports, extractFactory, convertMarkdown, wrapHtml };
