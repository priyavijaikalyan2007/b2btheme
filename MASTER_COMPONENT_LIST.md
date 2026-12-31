# UI Component Library

# Overview

This document defines the complete set of reusable UI components for a Bootstrap 5+ enterprise theme targeting B2B SaaS and B2C applications. Components are organized by functional category. Each entry includes a brief description, real-world SaaS references, and primary use cases. Components already implemented are marked ✅.

# 1\. Pickers

## 1.1✅Date Picker

**Description:** Calendar-based date selection supporting single date, date range, and preset ranges (Last 7 days, This Quarter, etc.). 

**References:** Flatpickr, MUI Date Picker, Shopify Polaris Date Picker. 

**Use Cases:** Report date ranges, subscription start/end dates, scheduling deadlines.

## 1.2✅Time Picker

**Description:** Clock-based or dropdown time selection with 12/24hr format support and minute/second granularity. 

**References:** MUI Time Picker, Ant Design TimePicker. 

**Use Cases:** Meeting scheduling, SLA configuration, shift management.

## 1.3✅Duration Picker

**Description:** Input for specifying time durations (days, hours, minutes, seconds) with human-readable display. 

**References:** Jira time tracking, Toggl. 

**Use Cases:** SLA thresholds, task estimation, timeout configuration, trial period setup.

## 1.4✅CRON Picker

**Description**: Visual builder for CRON expressions with a human-readable preview of the schedule. 

**References**: Cronhub, AWS EventBridge schedule builder. 

**Use** **Cases**: Scheduled report generation, automated backups, recurring job configuration.

## 1.5✅Timezone Picker

**Description**: Searchable dropdown for IANA timezone selection with UTC offset display and optional map visualization. 

**References**: Google Calendar timezone selector, Calendly. 

**Use Cases**: User profile setup, meeting scheduling across regions, deployment window planning.

## 1.6✅Period Picker

**Description**: Coarse time-period selector for project planning. Users select months, quarters, halves, or years with automatic date resolution based on start/end mode. Supports keyboard navigation and configurable year ranges.

**References**: Jira roadmap date range, Monday.com timeline columns, Azure DevOps iteration picker.

**Use Cases**: Budget period selection, roadmap milestone targeting, fiscal quarter assignment, report date range filtering.

## 1.7✅Sprint Picker

**Description**: Agile sprint selector with dual list and calendar views. Computes sprints dynamically from an anchor date and sprint length with customizable naming modes ("sprint", "short", "monthly", or callback) and colored sprint band overlays in calendar view.

**References**: Jira sprint selector, Azure DevOps iteration picker, Linear cycle selector.

**Use Cases**: Sprint assignment in backlog grooming, iteration planning, velocity reporting period selection, release scoping.

## 1.8✅Layout Picker

**Description**: Visually rich dropdown picker for selecting graph layout algorithms with inline SVG thumbnails showing schematic node-edge diagrams. Defines a canonical registry of 25 layout algorithm IDs across 9 categories (Smart, Hierarchical, Tree, Force, Radial, Circular, Linear, Grid, Custom). Consuming apps select a subset.

**References**: Microsoft Visio Layout Gallery, yEd Layout Options, Diagrams.net auto-layout selector.

**Use Cases**: Layout algorithm selection in Diagrams, Thinker, and Ontology Visualizer apps; ribbon toolbar integration; custom algorithm registration.

# 2\. Progress

## 2.1✅Infinite Progress Modal

**Description**: Modal overlay with indeterminate progress indicator (spinner or bar), status text, and optional cancel action for long-running operations. 

**References**: Salesforce processing modal, GitHub Actions running state. 

**Use Cases**: Bulk imports, AI model training, data migration, report generation.

## 2.2✅Steppable Progress Modal

**Description**: Modal showing discrete, named steps with completion states (pending, active, done, error), elapsed time, and retry capability.

**References**: Stripe Connect onboarding, AWS CloudFormation stack events.

**Use Cases**: Multi-phase deployment, onboarding wizards, payment processing pipelines.

## 2.3✅Confirm Dialog

**Description**: General-purpose confirmation modal with customizable title, message, icon, variant (default/danger/warning/info), and promise-based API. Traps focus, supports Escape/Enter, and provides `showConfirmDialog()` → `Promise<boolean>` and `showDangerConfirmDialog()` shortcuts. Distinct from ErrorDialog (which is error-specific with technical details/stack traces).

**References**: SweetAlert2, macOS confirmation sheets, VS Code confirmation dialogs.

**Use Cases**: Destructive action confirmation (delete, discard), unsaved changes warning, update prompts, general-purpose user confirmation flows.

## 2.4✅Error Dialog

**Description**: Error-specific modal for displaying application errors, exceptions, and system failures with structured technical details. Shows error title, user-friendly message, expandable stack trace / technical details section, severity icon, and retry/dismiss actions. Designed for surfacing caught exceptions with contextual debugging information.

**References**: Windows error dialogs, VS Code error notifications, browser DevTools unhandled exception modals.

**Use Cases**: API failure display, unhandled exception reporting, validation error summary, connection failure alerts, background task error details.

## 2.5✅Form Dialog

**Description**: Modal dialog optimized for form-based workflows (create, edit, invite, assign). Supports two mutually exclusive modes: single-page (scrollable form with collapsible sections, multi-column layout, 12 field types) and wizard (multi-step with numbered step indicator, back/next navigation, per-step validation, configurable transitions). Optionally includes a resizable sidebar panel for help text, previews, or contextual information. Built-in required/email/custom validation, focus trapping, loading state with spinner, dirty-change warnings via ConfirmDialog, and keyboard shortcuts.

**References**: Salesforce Lightning Modal, Stripe Dashboard Modals, Shopify Polaris Wizard, Azure Portal Create Resource, apps team `.settings-modal`.

**Use Cases**: Create/edit modals, user invitation forms, role/permission assignment, multi-step onboarding wizards, workspace creation flows, admin CRUD forms.

## 2.6✅Ribbon

**Description**: Microsoft Office-style tabbed toolbar with adaptive group scaling, Quick Access Toolbar (QAT), integrated menu bar, backstage full-screen overlay, keyboard-driven KeyTips, and 13 built-in control types (button, toggle, split, dropdown, gallery, checkbox, spinner, combobox, color-picker, group, separator, label, custom). Groups shrink through up to four size tiers (large, medium, small, collapsed) as the window narrows. Supports configurable accent colours, contextual tabs, layout persistence, and full WAI-ARIA toolbar pattern.

**References**: Microsoft Office Ribbon (Word, Excel, PowerPoint), Windows 11 File Explorer Ribbon, Telerik/Kendo UI Ribbon, DevExpress Ribbon, Syncfusion Ribbon.

**Use Cases**: Document editors, spreadsheet applications, diagramming tools, admin consoles with many grouped actions, creative tools with format/insert/review workflows.

## 2.7✅Ribbon Builder

**Description**: Visual WYSIWYG editor for composing Ribbon toolbar layouts via drag-and-drop. Three-panel layout with toolbar (add tab/group/control, delete, export), live Ribbon preview with debounced rebuild, and bottom split with structure tree and property inspector with icon picker. Supports drag-and-drop reordering of tabs, groups, and controls. Exports structured Markdown specs for coding agents and JSON configs for direct `createRibbon()` consumption. Import JSON to load existing layouts. Keyboard shortcuts for node management and tree navigation.

**References**: Microsoft Office Ribbon Customizer (File > Options > Customize Ribbon), Telerik/Kendo UI Toolbar Builder, Visual Studio toolbar/menu editor, Figma component property panels.

**Use Cases**: Design-time Ribbon layout authoring, admin-configurable toolbar customization, agent-assisted UI generation from exported Markdown specs, rapid prototyping of Office-style command surfaces.

## 2.8✅Busy Spinner

**Description**: A spinner that asks people to wait a moment, in three modes: inline in the flow with a label; an overlay on one region, whose content it makes inert and marks aria-busy; and a modal over the page on the native dialog, with an optional Cancel that sends cancel. A delay keeps short waits from showing anything, and a minimum duration keeps a shown spinner readable. track(promise) shows it until the promise settles. Under reduced motion the ring pulses in place of spinning. Specified in specs/busyspinner.prd.md.

**References**: Bootstrap spinners, Fluent UI Spinner, Carbon Loading and InlineLoading.

**Use Cases:** Saving a form, reloading a grid, importing a file while the page waits.

# 3\. Data Entry & Display

## 3.1✅Editable Combo Box

**Description**: Searchable dropdown allowing both selection from a list and freeform text entry, with optional validation. 

**References**: MUI Autocomplete (freeSolo), Select2. 

**Use Cases**: Tag entry, custom category creation, assignee selection with ad-hoc entries.

## 3.2✅Multiselect Combo Box

**Description**: Combo box supporting multiple simultaneous selections displayed as removable chips/tags, with search, select-all, and group selection. 

**References**: React Select (isMulti), Ant Design Select (mode="multiple"), Slack channel picker. 

**Use Cases:** Permission assignment, multi-label classification, recipient selection, feature flag targeting.

## 3.3✅Non-Password Masked Entry & View

**Description**: Input and display component that masks sensitive non-password data (SSNs, API keys, account numbers) with a toggle to reveal, copy-to-clipboard, and configurable masking patterns. 

**References**: Stripe dashboard (API key display), GitHub (token display), 1Password. 

**Use Cases:** API key management, PII display in admin panels, secret configuration values.

## 3.4 Query Builder (Structured)

**Description**: Visual interface for constructing complex logical queries without code. Supports recursive AND/OR groups, field type-aware operators, and validation. 

**References**: Segment (Audiences builder), Intercom (Filters), Microsoft Fluent UI Filter. 

**Use Cases**: Audience segmentation, custom report filters, alert rule definition, dynamic user targeting.

**Workflow use (§30)**: the builder mode of 30.2.1 CEL Editor. It stays a separate component that edits a JSON condition tree with no CEL in it, so other products can use it without CEL. 22.4.3 and 22.4.5 reuse it too.

## 3.5✅Color Picker

**Description**: Color selection input supporting hex, RGB, HSL, and named colors with a visual palette, eyedropper, opacity slider, and preset swatches.

**References**: Figma color picker, Canva, Shopify theme editor.

**Use Cases:** Theme/branding customization, chart color assignment, status color configuration, white-label setup.

## 3.6✅Slider

**Description**: Range input component with single-value and dual-thumb range modes, tick marks, value labels, keyboard navigation, and size variants. Supports horizontal and vertical orientations.

**References**: MUI Slider, Ant Design Slider, Figma opacity/zoom controls.

**Use Cases:** Zoom controls, volume/opacity adjustment, price range filters, numeric parameter tuning, Ribbon toolbar value controls.

## 3.7✅Font Dropdown

**Description**: Font family picker where each font name renders in its own typeface. Ships with 17 web-safe fonts by default, supports custom font lists, search filtering, recently-used tracking via localStorage, and live preview text. Full keyboard navigation. Integrates into Ribbon toolbar controls.

**References**: Google Docs font selector, Microsoft Word font dropdown, Canva font picker.

**Use Cases**: Document formatting toolbars, rich text editor font selection, theme customization, email template design.

## 3.8✅Symbol Picker

**Description**: Grid-based symbol and icon picker for inserting Unicode characters and Bootstrap/Font Awesome icons. Features categorized tabs, search filtering, recently-used tracking, keyboard navigation, and inline or popup display modes. Auto-discovers icons from loaded stylesheets at runtime (~500 Unicode symbols, ~200 Bootstrap Icons).

**References**: Microsoft Word symbol insert, Google Docs special characters, Notion emoji picker.

**Use Cases**: Document formatting (insert special characters), icon selection for UI builders, emoji/symbol insertion in rich text, Ribbon toolbar icon assignment.

## 3.9✅Angle Picker

**Description**: Circular dial input for selecting angles (0-360°). SVG-based dial with draggable knob, tick marks at 15° intervals, center numeric input, and optional live shadow preview. Supports inline (always visible) and dropdown (compact trigger) display modes.

**References**: Figma shadow angle control, Photoshop angle picker, CSS gradient direction controls.

**Use Cases**: Drop shadow angle, gradient direction, rotation controls, lighting angle, any angular value input.

## 3.10✅Gradient Picker

**Description**: Gradient colour picker supporting linear and radial gradients with draggable stop handles, per-stop alpha via composed ColorPicker, angle control via composed AnglePicker, radial centre/radius controls, preset gradient swatches, reverse/clear actions, inline and popup display modes, and four size variants (mini/sm/default/lg). Converts to/from DiagramEngine GradientDefinition.

**References**: Figma gradient editor, CSS gradient generators, Photoshop gradient tool, Canva gradient fills.

**Use Cases**: Diagram fill/stroke gradients, shape border gradients, background gradients, chart colour ramps, theme gradient configuration, poster design.

## 3.11✅Orientation Picker

**Description**: Dropdown picker for selecting page orientation (portrait/landscape) with SVG page icon previews. Compact 22px trigger for ribbon integration.

**References**: Microsoft Word Layout tab, Google Docs Page Setup.

**Use Cases**: Document orientation selection, page frame configuration, print layout settings.

## 3.12✅Sizes Picker

**Description**: Dropdown picker for selecting page/paper sizes with proportional SVG thumbnails and dimensions. Built-in presets for Letter, Legal, A4, A5, B5, Executive, and screen/mobile sizes.

**References**: Microsoft Word Size dropdown, Google Docs Page Setup.

**Use Cases**: Page frame size selection, document template configuration, print layout settings.

## 3.13✅Margins Picker

**Description**: Dropdown picker for selecting page margin presets with SVG page thumbnails showing margin boundaries. Supports normal, narrow, moderate, wide, mirrored, and custom margins.

**References**: Microsoft Word Margins dropdown, Google Docs Page Setup.

**Use Cases**: Document margin configuration, page frame margin presets, print layout settings.

## 3.14✅Tool Color Picker

**Description**: Visual colour picker that displays colours as tool-shaped SVG icons (pen, marker, pencil, highlighter, brush). Each tool type has a built-in colour pack with appropriate alpha values. Row and grid layout modes.

**References**: Microsoft OneNote pen colours, Apple Notes marker selection.

**Use Cases**: Drawing tool colour selection, pen/marker/highlighter configuration, DiagramEngine tool settings.

## 3.15✅Columns Picker

**Description**: Dropdown picker for selecting column layout presets (1/2/3/left/right) with SVG page thumbnails showing column dividers and placeholder content lines.

**References**: Microsoft Word Columns dropdown, Google Docs column selection.

**Use Cases**: Document column layout, page template configuration, content flow settings.

## 3.16✅Spacing Picker

**Description**: Dropdown picker for selecting line/paragraph spacing presets with SVG thumbnails showing proportional line spacing. Built-in presets for single, 1.15, 1.5, double, compact, and relaxed.

**References**: Microsoft Word Line Spacing dropdown, Google Docs line spacing.

**Use Cases**: Document line spacing, paragraph spacing configuration, text formatting.

# 4\. Rich Content Editing

## 4.1✅Markdown Editor \+ Viewer with Tab & Side-by-Side Views

**Description**: Split-pane or tabbed markdown authoring with live preview, toolbar shortcuts, and syntax highlighting. 

**References**: GitHub (issue/PR editor), Notion, Stack Overflow editor. 

**Use Cases:** Documentation authoring, knowledge base articles, release notes, internal wikis.

## 4.2✅Code Editor (JSON/YAML/General Purpose)

**Description**: Embeddable code editor with syntax highlighting, linting, auto-complete, line numbers, minimap, and diff mode. 

**References**: Monaco Editor (VS Code), CodeMirror, Vercel dashboard config editor. 

**Use Cases**: CI/CD pipeline config, webhook payload templates, custom script authoring, JSON schema editing.

## 4.3 Data Diff Viewer

**Description**: Side-by-side or unified view comparing two versions of structured or unstructured data with inline red/green change highlighting, line-level annotations, and navigation between changes.

**References**: GitHub (file diff), Terraform plan output, AWS Config change history.

**Use Cases:** Configuration version comparison, contract draft vs. published diff, audit trail change inspection, migration preview.

**Workflow use (§30)**: compares versions in 30.2.1 CEL Editor, 30.2.4 Point-in-Time Control and 30.2.8 Proposal Review. The vendored CodeMirror has no merge or diff package, so building this needs a diff engine: a new served dependency, or one written here.

## 4.4✅LaTeX Editor

**Description**: Dual-mode equation editor with WYSIWYG visual editing (MathLive) and source LaTeX mode. Live KaTeX preview, 12-category symbol palette with chemistry (mhchem), and styling toolbar for colour, bold, size, highlighting. DiagramEngine-embeddable.

**References**: Desmos scientific calculator, Overleaf LaTeX editor, WolframAlpha equation input, MathType.

**Use Cases**: Scientific document editing, formula insertion in whiteboards, equation notation in technical diagrams, chemistry formula entry, mathematical expression templates.

# 5\. Data Grids & Tables

## 5.1✅Data Grid

**Description**: High-performance, sortable, filterable tabular data component with fixed headers, column resizing, row selection, and pagination or infinite scroll. 

**References**: AG Grid, MUI X Data Grid, Airtable. 

**Use Cases:** CRM contact lists, order management, log viewers, inventory tracking.

## 5.2 Composite Data Grid

**Description**: Advanced data grid with column pinning, multi-column sorting, row grouping/aggregation, virtualized rendering (100k+ rows), inline cell editing, and master-detail expansion. 

**References:** AG Grid Enterprise, Kendo UI Grid, Salesforce report tables. 

**Use Cases:** Financial transaction logs, ERP data views, analytics dashboards, bulk record editing.

## 5.3 Pivot Table Builder

**Description**: Drag-and-drop interface for multi-dimensional data aggregation, allowing users to define rows, columns, values (sum/avg/count), and filters interactively. 

**References**: Microsoft Excel PivotTables, Google Sheets Pivot, Looker. 

**Use Cases**: Ad-hoc sales reporting, budget analysis by department and quarter, customer cohort analysis.

## 5.4✅Visual Table Editor

**Description**: A compact, embeddable editor for styled tables, visual first. DataGrid manages data with sorting, filtering and paging. This component presents and edits a table as content. It has per-cell formatting, inline rich content, merged cells, presets, live aggregate summaries, undo and redo, and the clipboard. See `components/visualtableeditor/`.

**References**: Tables in PowerPoint, Figma, draw.io and Notion.

**Use Cases:** Tables inside documents and slides, styled comparison tables, small editable summaries in a dashboard.

# 6\. Tree Structures

## 6.1 ✅Tree View 

**Description**: Hierarchical collapsible tree for navigating nested data with expand/collapse, drag-and-drop reordering, checkboxes, and lazy loading. 

**References**: VS Code file explorer, Windows Explorer, Notion page tree. 

**Use Cases**: File/folder navigation, org chart browsing, category taxonomy management, permission hierarchy display.

## 6.2 ✅ Tree Grid

**Description**: Hybrid tree \+ grid combining hierarchical row nesting with tabular columns, supporting inline editing, sorting within levels, and aggregation rollups. 

**References**: AG Grid Tree Data, Jira (epic \> story \> subtask), Oracle JET TreeGrid. 

**Use Cases**: Bill of materials, project work breakdown, budget line items, nested task management.

# 7\. Toolbars & Status

## 7.1 ✅Tool / Action Bar

**Description**: Horizontal bar with context-sensitive action buttons, overflow menu, and optional segmented button groups. Adapts to selection state of associated data view. 

**References**: Google Docs toolbar, Figma toolbar, Jira bulk actions bar. 

**Use Cases**: Document formatting, bulk record actions, media editing controls.

## 7.2 ✅Status Bar

**Description**: Persistent footer bar displaying system state: connection status, sync state, active user count, environment indicator, and quick stats. 

**References**: VS Code status bar, Figma bottom bar, Slack connection indicator. 

**Use Cases:** Real-time sync indicator, environment badge (prod/staging), word count, cursor position, API health.

## 7.3 ✅ Banner Bar

**Description**: Full-width dismissible banner for system-level announcements, warnings, or promotional messages with action buttons and severity levels.

## 7.4✅Graph Toolbar

**Description**: Factory function that creates a preconfigured Toolbar for graph/diagram visualization applications. Provides editing controls (undo/redo/delete), layout selector, zoom controls (in/out/fit), grid snap toggle, minimap toggle, export dropdown, and search input. Built on top of the Toolbar component with graph-specific item configuration. Supports keyboard shortcuts for zoom and actions.

**References**: GitHub (repo archive notice), Stripe (test mode banner), AWS console alerts.

**Use Cases:** Maintenance windows, trial expiration, feature announcements, environment warnings.

## 7.5✅LineWidthPicker

**Description**: Dropdown picker displaying visual CSS border previews for 13 default stroke widths (0.5–12px). Body-portaled at z-index 2050, keyboard navigation, size variants (mini/sm/default/lg). Factory createLineWidthPicker().

**Use Cases:** Graph/diagram stroke width selection, drawing tool line thickness, Ribbon toolbar integration.

## 7.6✅LineTypePicker

**Description**: Dropdown picker displaying inline SVG dash-pattern previews for 12 default line types. Body-portaled at z-index 2050, keyboard navigation, size variants (mini/sm/default/lg). Factory createLineTypePicker().

**Use Cases:** Graph/diagram line style selection, drawing tool dash patterns, Ribbon toolbar integration.

## 7.7✅LineShapePicker

**Description**: Dropdown picker displaying SVG previews for line shape/routing patterns (straight, curved, orthogonal, step, arc). Body-portaled, keyboard navigation, size variants (mini/sm/default/lg). Factory createLineShapePicker().

**Use Cases:** Graph/diagram edge routing selection, connector shape configuration, Ribbon toolbar integration.

## 7.8✅LineEndingPicker

**Description**: Dropdown picker displaying SVG arrowhead/marker previews for line endings. Supports start and end mode. Body-portaled, keyboard navigation, size variants (mini/sm/default/lg). Factory createLineEndingPicker().

**Use Cases:** Graph/diagram arrowhead selection, connector endpoint markers, Ribbon toolbar integration.

## 7.9✅Magnifier

**Description**: Cursor-following magnifying glass overlay that clones and scales target element content within a circular lens. Configurable zoom level, lens diameter, and offset. Factory createMagnifier().

**Use Cases:** Image inspection, map detail viewing, accessibility zoom, document close-up.

## 7.10✅Ruler

**Description**: Canvas-based calibrated ruler with cursor tracking, multiple unit systems (px, mm, cm, in, pt), DPI-aware rendering. Horizontal and vertical orientations with configurable tick marks and numbered labels. Factory createRuler().

**Use Cases:** Design tool measurement, document layout guides, image editor coordinates, CAD-style rulers.

## 7.11✅Inline Toolbar

**Description**: A compact toolbar that renders inside its container as a flex row. It suits sidebars, panel headers and other places where a docked toolbar does not fit. It takes icon-pack classes like the other toolbars. See `components/inlinetoolbar/`.

**References**: Panel header actions in VS Code, Figma and JetBrains IDEs.

**Use Cases:** Sidebar headers, panel actions, card and section action rows.

# 8\. Containers

## 8.1 ✅Tabbed Panel (Top or Bottom Dock) 

**Description**: Tab container dockable to top or bottom of a parent area, supporting dynamic tab creation, close buttons, drag reorder, and lazy content loading. 

**References**: VS Code (bottom panel), Chrome DevTools, Salesforce Console tabs. 

**Use Cases**: Multi-view dashboards, settings panels, debug/log consoles, document workspaces.

## 8.2 ✅Sidebar (Left or Right Dock) 

**Description**: Collapsible side panel dockable to left or right with resizable width, icon-only rail mode, and programmatic open/close. 

**References**: Notion sidebar, Slack sidebar, VS Code Activity Bar \+ Side Bar. 

**Use Cases**: Navigation menus, property inspectors, chat panels, filter panels, help drawers.

## 8.3 ✅NavRail (App-level Primary Navigation)

**Description**: App-level primary navigation component. Pins to the left or right edge with two states: collapsed icon-only rail (default 48px) and expanded categorized drawer (default 240px). Supports brand/tenant header, search row (delegates to CommandPalette), category groups, items with icons/labels/tooltips/badges/sub-pages (indented when expanded, flyout when collapsed), footer, active-page highlight (left stripe + tinted row), chevron toggle button, localStorage collapsed-state persistence, keyboard navigation (arrows, Home/End, Enter, Esc), and `--navrail-left-width` / `--navrail-right-width` CSS custom properties for layout offset. Navigation-only — emits `onNavigate`, host app owns routing. Dark-mode compatible via `--theme-navrail-*` tokens. Touch-friendly (≥40px targets, ≥44px on coarse pointer).

**References**: Material Navigation Rail, Azure Portal left nav, Linear sidebar, Slack workspace sidebar, VS Code Activity Bar.

**Use Cases**: Tenant admin consoles, billing/settings hubs, platform consoles (Cloudflare / Supabase / Vercel style), developer tools, internal apps with many sub-pages grouped by concern.

# 9\. AI/ML Components

## 9.1✅ Conversation Container with MCP UI 

**Description**: Chat interface supporting multi-turn AI conversations with tool-use visualization (MCP protocol), streaming responses, code blocks, file attachments, and feedback buttons. 

**References**: ChatGPT, Claude.ai, Intercom Fin. 

**Use Cases**: AI assistants, customer support bots, copilot interfaces, interactive data querying.

## 9.2 Inference Trace Panel

**Description**: Tree-view visualization of an AI model's execution path: data sources consulted, prompts issued, tool calls made, token usage, and latency per step. 

**References**: LangSmith (Tracing), Weights & Biases, Helicone. 

**Use Cases:** AI debugging, prompt engineering, cost attribution, compliance auditing of AI decisions.

## 9.3✅Reasoning Accordion (Chain of Thought)

**Description**: Collapsible panel showing an LLM's step-by-step reasoning process, with a pulsing "thinking" state, markdown-rendered logic, and confidence indicators. 

**References**: OpenAI o1/o3 reasoning display, Claude thinking blocks, Google Gemini. 

**Use Cases**: Explainable AI interfaces, math/logic tutoring, audit-grade AI transparency, decision support systems.

## 9.4 Human-in-the-Loop (HITL) Queue

**Description**: Triage interface for reviewing, approving, rejecting, or editing low-confidence AI outputs. Sortable by confidence score with batch actions. 

**References**: Labelbox, Amazon SageMaker Ground Truth, Scale AI. 

**Use Cases**: AI-generated content moderation, translation review, document classification QA, automated invoice approval.

## 9.5 Model Performance Monitor

**Description**: Dashboard for tracking model health metrics (accuracy, drift, latency, throughput) over time with anomaly detection overlays and baseline comparison. 

**References**: Datadog ML Monitoring, Arize AI, WhyLabs. 

**Use Cases**: Production ML observability, A/B test model comparison, SLA compliance tracking, retraining trigger alerts.

## 9.6✅Prompt Template Manager

**Description**: CRUD interface for governing, versioning, and testing prompt templates. Supports variable injection (`{{placeholders}}`), diff between versions, and a "Try in Playground" action. 

**References**: PromptLayer, Humanloop, Vercel AI SDK prompt management. 

**Use Cases**: Enterprise prompt governance, A/B prompt testing, shared prompt libraries, compliance-approved template catalogs.

## 9.7 Reasoning Explorer (Composite Component)

**Description:** A dual-view composite component for inspecting branching LLM reasoning. Combines an interactive node-edge tree graph (primary view) with a synchronized linear trace (secondary view) of the selected/winning reasoning path. Designed to answer two complementary questions: "What did the model consider?" (tree) and "What did the model conclude?" (linear trace).

**Primary View — Interactive Reasoning Tree:**

* Zoomable, pannable node-edge graph rendered left-to-right or top-to-bottom.  
* Each node represents a single reasoning step ("thought") at a given depth. Nodes display a truncated thought label, evaluation score badge, and token cost indicator. Clicking a node expands an inline detail panel with the full thought text, raw score, evaluator rationale, and metadata (model, temperature, timestamp).  
* Edges represent branching. The golden path (the winning chain from root to final answer) is rendered with bold, saturated edges and prominent nodes. Pruned branches use dashed or semi-transparent edges with a pruning indicator icon (✕ or scissors) and a tooltip showing the evaluation that terminated that branch (e.g., "Score: 0.23 — below threshold 0.5").  
* Supports collapse/expand at any branching point to manage visual complexity. Collapsed subtrees show a summary badge: "3 branches explored, best score: 0.87."  
* Minimap in corner for orientation in large trees.

**Secondary View — Linear Trace (Golden Path):**

* Extracts the winning reasoning chain and displays it as a sequential accordion (identical in structure to the existing Reasoning Accordion / Chain-of-Thought component from §9.3).  
* Each step shows its depth index, thought content, score, and a "View in Tree" link that highlights and navigates to the corresponding node in the tree graph.  
* This view is the default for users who want to read the final reasoning without exploring alternatives.

**View Synchronization:**

* Selecting a node in the tree highlights the corresponding step in the linear trace (if it's on the golden path) or opens a temporary detail panel (if it's on a pruned branch).  
* Selecting a step in the linear trace navigates the tree to center on and highlight that node.  
* A toggle switches between Tree View, Linear View, and Split View (side-by-side).

**Toolbar:**

* View toggle: Tree | Linear | Split  
* Expand/Collapse All  
* Show/Hide Pruned Branches (toggle)  
* Depth filter slider (show only steps up to depth N)  
* Score threshold filter (fade branches below score X)  
* Export tree as JSON / PNG / SVG  
* Fullscreen toggle

**Data Model (simplified):**

| ReasoningTree {  root: ThoughtNode  metadata: {    model: string    strategy: "tree-of-thought" | "beam-search" | "mcts" | "best-of-n"    total\_tokens: number    total\_branches\_explored: number    max\_depth: number    timestamp: ISO-8601  }}ThoughtNode {  id: string  depth: number  thought: string              // The reasoning text  score: number | null         // Evaluator score (0-1), null if not yet evaluated  status: "selected" | "pruned" | "exploring" | "pending"  pruning\_reason: string | null  token\_cost: number  evaluator: string | null     // Which evaluator scored this node  children: ThoughtNode\[\]  metadata: Record\<string, any\>} |
| :---- |

**State Rendering:**

| Node Status | Visual Treatment |
| :---- | :---- |
| selected (golden path) | Solid fill, bold border, saturated color (e.g., blue-600), bold connecting edges |
| pruned | Grey fill, dashed border, semi-transparent, ✕ icon, dashed connecting edges |
| exploring | Pulsing border animation, amber/yellow accent (live inference in progress) |
| pending | Dotted border, empty/skeleton interior (queued but not yet evaluated) |

**References:** D3.js collapsible tree, TensorBoard graph viewer, Lichess analysis tree (chess engine), MCTS visualizers (DeepMind AlphaGo papers), Weights & Biases lineage graphs.

**Use Cases:**

* Debugging and understanding ToT-based AI agents.  
* Prompt engineering — seeing which prompts produce deeper or more diverse exploration.  
* Cost attribution — identifying which branches consumed the most tokens.  
* Compliance/audit — demonstrating that an AI explored alternatives before reaching a conclusion.  
* Education — teaching LLM reasoning strategies visually.

## 9.8 Beam / Lane View

**Description:** A horizontal swim-lane visualization optimized for beam search and breadth-first Tree-of-Thought strategies where a fixed number of candidate paths (beams) are evaluated at each depth level. Presents reasoning as a matrix of depth (columns) × candidates (rows), making it easy to compare competing hypotheses at each step.

**Layout:**

* Columns represent depth levels (Step 0, Step 1, Step 2, ..., Final Answer). Column headers show the depth index and aggregate stats (total tokens at this depth, number of active beams).  
* Rows / Lanes represent candidate beams. Each lane is a horizontal track. The number of visible lanes equals the beam width (e.g., K=3 means 3 lanes).  
* Cards at each cell (lane × depth) display the thought text (truncated, expandable), score badge, and token cost.  
* Lane lifecycle: Active lanes have a solid track line. When a beam is pruned at depth D, its lane terminates with a "pruned" pill showing the score and reason. The lane fades or greys out from that point forward.  
* Surviving beam: The final selected beam is highlighted with a bold lane track and an accent color along its full length.  
* Convergence indicator: If multiple beams converge to the same conclusion, a merge point is shown where lanes join.

**Interactions:**

* Hover on any card to see full thought text and evaluation details.  
* Click a card to open a detail drawer with the complete thought, evaluator rationale, and a "Compare with siblings" action that highlights all cards at the same depth.  
* "Replay" mode: Animate the beam search step by step, showing beams appearing, being scored, and being pruned in sequence.  
* Column-level comparison: Click a column header to see all candidates at that depth in a side-by-side comparison overlay.

**Toolbar:**

* Beam width indicator (e.g., "K \= 5")  
* Show/Hide Pruned Beams toggle  
* Replay / Step-Through controls (play, pause, step forward, step back)  
* Sort lanes by: Final Score | Creation Order | Token Cost  
* Export as JSON / PNG

**Data Model:**

| BeamSearch {  beam\_width: number  depths: BeamDepth\[\]  selected\_beam\_id: string  metadata: {    model: string    total\_tokens: number    timestamp: ISO-8601  }}BeamDepth {  depth: number  candidates: BeamCandidate\[\]}BeamCandidate {  id: string  beam\_id: string             // Which beam/lane this belongs to  depth: number  thought: string  score: number | null  status: "active" | "pruned" | "selected"  pruning\_reason: string | null  token\_cost: number  parent\_id: string | null    // Links to candidate at depth \- 1} |
| :---- |

**Visual Reference:**

        Step 0         Step 1         Step 2         Final  
      ┌───────────┐  ┌───────────┐  ┌───────────-┐  ┌──────────┐  
Beam1 │ Thought A │-\>│ Thought D │─\>│ Thought G  │-\>│ Answer\*  │\<-selected  
      │ score: 0.8│  │ score: 0.9│  │ score: 0.95│  │          │  
      └───────────┘  └───────────┘  └──────────-─┘  └──────────┘  
      ┌───────────┐  ┌───────────┐  ┌─ ─ ─ ─ ─ ─┐  
Beam2 │ Thought B │-\>│ Thought E │-\>│ pruned X  │  
      │ score: 0.7│  │ score: 0.6│  │ score: 0.3│  
      └───────────┘  └───────────┘  └─ ─ ─ ─ ─ ─┘  
      ┌───────────┐  ┌─ ─ ─ ─ ─ ─┐  
Beam3 │ Thought C │-\>│  pruned X │  
      │ score: 0.4│  │ score: 0.2│  
      └───────────┘  └─ ─ ─ ─ ─ ─┘

**References:** GitHub Actions / GitLab CI pipeline views, Weights & Biases sweep parallel coordinates, AWS Step Functions parallel state visualization, neural beam search visualizations from NLP research.

**Use Cases:**

* Visualizing LLM beam search decoding strategies.  
* Comparing translation candidates in MT systems.  
* Debugging why a model discarded a promising-looking hypothesis.  
* Monitoring live inference where beams are being explored in real-time.  
* Explaining AI decisions to non-technical stakeholders (the matrix layout is more intuitive than a tree for many users).

## 9.9 Reasoning Sankey Diagram

**Description:** A Sankey (flow/alluvial) diagram showing the distribution of reasoning effort across branches, where flow width is proportional to cumulative token investment or aggregate evaluation score. Designed for high-level "where did the model spend its compute?" analysis rather than step-by-step thought inspection.

**Layout:**

* Vertical bands (columns) represent reasoning depth levels.  
* Flows between bands represent reasoning paths. Flow width encodes the token cost or aggregate score invested in that path.  
* At each depth, flows can split (branching) or merge (if branches converge to the same conclusion).  
* The final column shows the answer node(s) with flow width indicating how much total reasoning effort supported each candidate answer.  
* The dominant reasoning path is visually obvious as the widest flow.

**Color Encoding:**

| Encoding Mode | Meaning |
| :---- | :---- |
| Score-based | Gradient from red (low score) through yellow to green (high score) |
| Status-based | Blue for selected path, grey for pruned, amber for still-exploring |
| Cost-based | Gradient from light (cheap) to dark (expensive) based on token cost |
| Custom | User-selectable metric for color mapping |

**Interactions:**

* Hover on any flow segment to see: branch thought summary, token cost, score, and percentage of total reasoning effort.  
* Click a flow to filter the view to only that branch and its descendants.  
* Click a depth band to see a breakdown of all branches at that level.  
* Toggle between flow-width encoding: Token Cost | Evaluation Score | Branch Count.  
* Zoom into a specific depth range.

**Toolbar:**

* Flow width metric selector: Token Cost | Evaluation Score | Branch Count  
* Color encoding selector: Score | Status | Cost  
* Depth range slider  
* Show/Hide pruned branches  
* Show percentage labels on flows (toggle)  
* Export as PNG / SVG / JSON

**Data Model:**  
Reuses the same ReasoningTree / ThoughtNode structure from Addendum A. The Sankey rendering is a derived visualization that aggregates token\_cost and score values from the tree.

| SankeyConfig {  width\_metric: "token\_cost" | "score" | "branch\_count"  color\_metric: "score" | "status" | "cost" | "custom"  show\_pruned: boolean  depth\_range: \[number, number\] | null  min\_flow\_width: number        // Minimum pixel width to keep thin flows visible} |
| :---- |

**Visual Reference:**

Depth 0          Depth 1          Depth 2          Answer  
┌──────┐     ┌──────────┐     ┌──────────┐     ┌──────────┐  
│      │----\>│ Branch A │----\>│ Refine A │----\>│ Answer 1 │  
│      │     │ (450 tok)│     │ (300 tok)│     │ (85% of  │  
│ Root │     └──────────┘     └──────────┘     │  effort) │  
│      │     ┌──────────┐     ┌─ ─ ─ ─ ─ ┐     └──────────┘  
│      │----\>│Branch B  │----\>│pruned    │  
│      │     │ (200 tok)│     │ (50 tok) │  
│      │     └──────────┘     └─ ─ ─ ─ ─ ┘  
│      │     ┌──────────┐  
│      │----\>│ Branch C │ X pruned (30 tok)  
│      │     └──────────┘  
└──────┘  
  (thin flows \= less effort, thick flows \= more effort)

**References:** D3-sankey, Plotly Sankey, Google Analytics user flow, network bandwidth flow diagrams, energy flow (Sankey) diagrams.

**Use Cases:**

* Executive/PM-level view: "How much compute did the AI spend exploring alternatives?"  
* Cost optimization: Identifying reasoning strategies that waste tokens on low-value branches.  
* Model comparison: Comparing two models' reasoning effort distribution on the same problem.  
* Monitoring: Real-time flow visualization during long-running ToT inference.  
* Presentation: A visually compelling summary for non-technical stakeholders who don't need step-level detail.

## 9.10 Relationship Between Components

┌──────────────────────────────────────────────────────---───┐  
│                   Reasoning Explorer                       │  
│                    (Addendum A)                            │  
│  ┌─────────────────────┐   ┌──────────────────────────--┐  │  
│  │  Interactive Tree       │   │  Linear Trace          │  │  
│  │  (node-edge graph)      │\<\> │  (accordion / CoT view)│  │  
│  │  — Full structure       │   │  — Golden path only    │  │  
│  │  — Branch inspect       │   │  — Sequential reading  │  │  
│  └─────────────────────┘   └─────────────────────────--─┘  │  
└────────────────────────────────────────────────────────---─┘  
         ▲                                 ▲  
         │    Same data, different view    │  
         ▼                                 ▼  
┌─────────────────────┐       ┌──────────────────────────────┐  
│   Beam / Lane View  │       │   Reasoning Sankey Diagram   │  
│   (Addendum B)      │       │   (Addendum C)               │  
│                     │       │                              │  
│  Best for:          │       │  Best for:                   │  
│  — Beam search      │       │  — Cost/effort analysis      │  
│  — Fixed-width K    │       │  — Executive summaries       │  
│  — Step comparison  │       │  — Model comparison          │  
│  — Non-tech users   │       │  — Monitoring dashboards     │  
└─────────────────────┘       └──────────────────────────────┘  
**Shared data source:** ReasoningTree / ThoughtNode model

Each view is a rendering strategy over the same underlying tree.

**Integration Note:** All three addendum components consume the same ReasoningTree data model defined in prior sections. A host application could offer a view-switcher toolbar (Tree | Lanes | Sankey | Linear) that lets users choose the visualization that suits their role and task. The existing §9.3 Reasoning Accordion (Chain-of-Thought) becomes a special case — it is equivalent to the Linear Trace secondary view within the Reasoning Explorer, rendering only the golden path.

# 10\. Metrics & Visualization

## 10.1✅Gauge (Time / Value) 

**Description**: Radial or linear gauge displaying a single metric against defined thresholds (min, target, max) with color zones (red/yellow/green). 

**References**: Grafana gauge panel, Datadog widgets, Tableau. 

**Use Cases:** SLA adherence, CPU/memory usage, quota utilization, KPI dashboards.

## 10.2✅KPI / Metric Card

**Description**: Compact card showing a single key metric with value, trend indicator (up/down arrow + delta text), optional inline 24px sparkline, optional secondary stat, and four lifecycle states (`ready` / `loading` / `error` / `empty`). Designed for dashboard "KPI strips" (4–6 cards per row) and async data sources that resolve after first paint. Trend supports an `intent` override so semantics decouple from arrow direction (e.g. "errors increased" can be `direction: "up", intent: "negative"`). Click semantics are native: `href` → `<a>`, `onClick`-only → `<button>`. See `components/metriccard/` and ADR-129.

**References**: Stripe Dashboard summary cards, HubSpot reporting, Shopify Analytics.

**Use Cases**: Revenue dashboards, conversion rate tracking, active user counts, error rate monitoring.

## 10.2.1✅Chart Panel (Chart.js wrapper)

**Description**: Theme-aware Chart.js wrapper supporting `bar`, `line`, `area`, and `sparkline` kinds. Reads `window.Chart` (Chart.js >= 4.4, < 5) — the consuming app loads Chart.js via its own `<script>` tag, mirroring the established CodeMirror / marked / KaTeX external-globals pattern (ADR-028). Re-themes automatically on `data-bs-theme` toggle via `MutationObserver`. `setData` with the same series IDs updates in place without animation (no jank on poll-driven dashboards). `ariaLabel` is TS-required; a visually-hidden `<table>` fallback renders the same data for screen readers. See `components/chartpanel/` and ADR-130.

**References**: Grafana panel charts, Datadog summary tiles, Stripe Dashboard mini-charts.

**Use Cases**: Tenant Admin analytics pages, app usage trends, error-rate over time, metric overlays in Strukture and Diagrams.

## 10.3 Dashboard Grid

**Description**: Draggable, resizable grid layout for arranging dashboard widgets (charts, KPIs, tables). Supports saving layouts per user, responsive breakpoints, and add/remove widgets. 

**References**: Grafana, Datadog dashboards, Looker, Geckoboard. 

**Use Cases:** Executive dashboards, NOC/SOC monitoring walls, personalized analytics views, team status boards.

## 10.4✅SpineMap (Capability Map)

**Description**: Interactive SVG capability/feature map with a central spine, branching sub-nodes, four layout algorithms (vertical, horizontal, radial, winding), zoom/pan, status color coding, cross-branch connections, and integrated editing via sidebar TreeGrid, popover, and visual drag.

**References**: Workflow orchestration product feature maps, fishbone diagrams, capability trees, serpentine road diagrams.

**Use Cases:** SaaS feature roadmaps, product capability maps, service catalogs, technology architecture visualizations, platform feature inventories.

## 10.5✅GraphCanvas (SVG Graph Visualization)

**Description**: Interactive SVG graph visualization with multiple layout algorithms (force, hierarchical, radial, dagre, group-by-namespace), zoom/pan, rubber-band selection, edge creation, keyboard shortcuts (±/0 zoom, arrow navigation, Ctrl+A select-all), right-click context menu, and SVG/PNG/JSON export. Supports "schema" and "instance" display modes with filtering, highlighting, and layout control.

**References**: D3 force layout, Cytoscape.js, yFiles, Gephi.

**Use Cases**: Dependency topology maps, entity relationship diagrams, service mesh visualization, knowledge graph exploration, network infrastructure views.

## 10.6✅GraphCanvasMx (maxGraph Graph Visualization)

**Description**: Interactive graph visualization powered by maxGraph — a drop-in replacement for GraphCanvas (same public API) with superior layout quality, orthogonal edge routing, and better performance on large graphs. Supports force, hierarchical, radial, dagre, and group-by-namespace layouts with native zoom/pan, rubber-band selection, and customizable tooltips. Requires `window.maxgraph` (@maxgraph/core).

**References**: maxGraph (formerly mxGraph/JGraph), draw.io, yEd.

**Use Cases**: Large-scale dependency graphs, enterprise architecture diagrams, workflow visualization, infrastructure topology maps requiring high-fidelity edge routing.

## 10.7✅Graph Legend

**Description**: Collapsible legend panel showing colour/icon/shape key for all visible node types and edge types in a graph canvas. Uses TypeBadge for node entries, inline SVG line samples for edge types. Supports counts, click-to-filter, hover-to-highlight, and status indicators (planned/deprecated/external).

**References**: Neo4j Browser side panel, Datadog Service Map legend, Google Maps legend.

**Use Cases**: Ontology visualizer type key, network topology legend, dependency graph node/edge type reference.

## 10.8✅Graph Minimap

**Description**: Small SVG-based overview widget showing a miniaturized view of the entire graph canvas with a viewport rectangle indicating the currently visible region. Click to pan, drag viewport to pan in real-time. Auto-refreshes on layout changes. Performance mode skips edges for >500 nodes.

**References**: Neo4j Browser minimap, draw.io minimap, Figma minimap.

**Use Cases**: Large graph navigation, ontology visualizer overview, dependency graph orientation.

# 11\. Events & Activity

## 11.1 ✅ Event Timeline

**Description**: Vertical or horizontal timeline displaying chronological events with icons, timestamps, descriptions, and expandable detail. Supports filtering and infinite scroll. 

**References**: GitHub (commit history), Jira activity stream, Stripe event log. 

**Use Cases:** Audit trails, deployment history, customer journey tracking, incident timelines.

## 11.2✅Activity Feed

**Description**: Social-style feed of user and system actions with actor avatars, action descriptions, object links, and relative timestamps. Supports real-time updates and load-more pagination. 

**References**: GitHub (news feed), Asana activity feed, Salesforce Chatter. 

**Use Cases:** Team activity streams, project updates, notification feed detail view, social collaboration.

## 11.3 Changelog / Release Notes Display

**Description**: Structured display for version-based change communication with version badges, date stamps, categorized entries (Added, Changed, Fixed, Removed), and optional expand/collapse per version. 

**References**: Linear (changelog), Notion (changelog page), LaunchDarkly. 

**Use Cases:** Product release notes, API changelog, feature announcements, internal deployment logs.

## 11.4✅Vertical Timeline

**Description**: An ordered list of entries along a vertical line, for processes, dated histories, roadmaps and page stories. Three layouts (labels in a gutter, a single column, or alternating sides of a centered line), dot, number or icon markers, done, current and upcoming states, and a line that fills by state or as the reader scrolls, with entries fading in. Narrow timelines fold to one column. Specified in specs/verticaltimeline.prd.md.

**References**: Cruip vertical timelines, the Webflow process timeline scrolling animation.

**Use Cases:** A design or onboarding process, a company history, a product roadmap, a long page that tells a story step by step.

# 12\. User Experience & Onboarding

## 12.1✅Walkthrough (Guided Tour)

**Description**: Step-by-step overlay tour highlighting UI elements with tooltips, spotlights, and progress indicators. Supports branching paths and skip/dismiss. 

**References**: Pendo, Appcues, Intercom Product Tours. 

**Use Cases**: New user onboarding, feature adoption, complex workflow guidance, contextual help.

## 12.2✅Command Palette (AI-Enhanced)

**Description**: Keyboard-first omnibar (Cmd+K) with fuzzy search across actions, navigation, entities, and recent items. Supports natural language intent parsing and deep-link execution. 

**References**: Linear (Cmd+K), Raycast, VS Code (Command Palette), Vercel. 

**Use Cases**: Power-user navigation, cross-module search, quick action execution, accessibility.

## 12.3 Contextual Onboarding Hotspots

**Description**: Pulsing dot indicators on new or underused features that reveal a tooltip on hover/click, with dismiss and don't-show-again options. 

**References**: Pendo, Appcues, Intercom. 

**Use Cases:** Feature discovery for new releases, progressive disclosure, adoption nudges for underused capabilities.

## 12.4✅Empty State

**Description**: Placeholder content shown when a view has no data, with illustration/icon, explanatory text, and a primary call-to-action to create or import the first item. 

**References**: Stripe (empty dashboards), Linear, Notion blank page. 

**Use Cases:** First-run experience, empty search results, zero-data dashboards, invitation to action.

**Animated:** the `animation` option shows one of six small animated scenes in place of the icon (`inbox`, `search`, `folder`, `done`, `disconnected`, `error`). Each plays a set number of times and rests on its drawing, and shows only the drawing under reduced motion. Added 31 December 2026 (`specs/emptystate.prd.md` section 4.6).

## 12.5✅Skeleton Loader

**Description**: Animated placeholder mimicking the layout of content being loaded, using grey shapes with a shimmer pulse animation. Matches the exact structure of the target UI. 

**References**: Facebook, LinkedIn, IBM Carbon Skeleton. 

**Use Cases:** Dashboard loading, list/grid loading, card loading, perceived performance improvement.

## 12.6✅DocViewer (Documentation Layout)

**Description**: Full-page three-column documentation layout with hierarchical TOC tree on the left, Vditor-rendered markdown content in the center, and an "On This Page" outline on the right with IntersectionObserver-based scroll tracking. Responsive: hides outline below 1200px, collapses TOC to hamburger below 768px. Supports code copy-to-clipboard buttons. Requires Vditor ≥3.11.2.

**References**: Stripe API docs, Tailwind CSS docs, MDN Web Docs, ReadTheDocs.

**Use Cases**: Product documentation portals, API reference sites, internal knowledge bases, developer guides.

## 12.7✅HelpDrawer (Contextual Help Panel)

**Description**: Singleton right-side sliding panel for in-context documentation. Renders markdown via Vditor with support for topic history and back navigation. Supports inline markdown or URL-based markdown loading. Resizable with min/max width constraints. One instance per page, lazily loaded on first open.

**References**: Salesforce Help & Training panel, Azure Portal help blade, AWS documentation sidebar.

**Use Cases**: In-context field-level documentation, feature help overlays, admin console guidance, contextual troubleshooting.

## 12.8✅HelpTooltip (Contextual Help Icon)

**Description**: Small 14px blue `?` icon that attaches to any element for in-context help. Shows a hover tooltip on mouseover and opens the HelpDrawer documentation panel on click. Multiple instances supported, 5 positioning options (top-right, top-left, bottom-right, bottom-left, inline-end). Keyboard accessible via Enter/Space.

**References**: Stripe form field help icons, AWS console info tooltips, Salesforce field-level help.

**Use Cases**: Form field documentation, settings explanation, complex feature guidance, onboarding hints.

## 12.9✅HoverCard (Informational Hover Preview)

**Description**: Reusable informational floating card that surfaces dense detail on pointer hover or keyboard focus — a Bootstrap-styled card (title, icon, badge, key/value properties, multi-line description, footer) that replaces ad-hoc per-component tooltips. `createHoverCard` returns a handle with `show`/`hide`/`update`/`reposition`/`isOpen`/`destroy`; `attachHoverCard` wires mouseenter/mouseleave/focusin/focusout with a `{ shared }` option so many anchors share one DOM node (critical for large graphs). Declarative `HoverCardContent` plus `HTMLElement`/`string` escape hatches. `textContent`-only for caller-supplied strings. Informational: `role="tooltip"`, `pointer-events: none`, not in tab order, no scrollbar; hard `maxHeight` (320px default) with CSS `::after` fade mask. Dismisses on ESC, scroll ancestor, resize, native `contextmenu` event (yields to ContextMenu — native or ours), `hovercard:yield` CustomEvent, and anchor detachment. Delays 250ms open / 100ms close. Z-index 1005. Touch-primary devices no-op. Adopted by GraphCanvas (ADR-125) via `tooltipMode` / `renderNodeTooltip` / `renderEdgeTooltip`.

**References**: draw.io node hover cards, Mermaid Live Editor tooltips, Linear issue hover previews, PropertyInspector card styling.

**Use Cases**: Graph node/edge detail previews, timeline event previews, tree view row metadata, data grid cell detail, any "preview without committing to click" affordance.

## 12.10✅Context Menu

**Description**: An accessible context menu with icons, keyboard shortcuts, separators, sub-menus, checked and radio items, and viewport edge detection. It opens on right-click or from code. It takes icon-pack classes. See `components/contextmenu/`.

**References**: Desktop context menus in macOS and Windows, VS Code, Figma.

**Use Cases:** Right-click actions on rows, nodes and files, overflow menus, canvas actions.

## 12.11✅Gesture Recognizer (Touch, Mouse and Pen)

**Description**: The shared gesture recognizer of `TOUCH_EXPERIENCE.md`. It reads the pointer events of one element and reports a tap, a double tap, a long press, a drag, a long press then a drag, and a two-finger gesture that pans and zooms together. It owns the thresholds of section 7 and the only long-press timer, so no component defines its own. A second finger during a drag cancels the drag. A touch while a pen is down is ignored. A `pointercancel` cancels the gesture. It renders nothing. See `components/gesturerecognizer/` (#182).

**References**: iPadOS and macOS trackpad gestures, Visio and Figma canvas input, Hammer.js.

**Use Cases:** Canvas input in DiagramEngine, GraphCanvas, SpineMap and Timeline, and long press for context menus in any component.

# 13\. Filtering, Search & Tagging

## 13.1 Facet Filter Sidebar

**Description**: Collapsible sidebar with grouped filter controls (checkboxes, ranges, toggles) showing real-time result counts per option, "Clear All" reset, and filter persistence. 

**References**: Algolia (InstantSearch), Amazon.com facets, Elasticsearch faceted search. 

**Use Cases:** Product catalogs, log exploration, candidate search, asset library filtering.

## 13.2✅Facet-Aware Search Bar

**Description**: Search input that recognizes structured facets (e.g., status:open assignee:@me priority:high) with autocomplete for both facet keys and values, alongside free-text search. 

**References:** GitHub issue search, Jira JQL bar, Datadog log search, Linear filter bar. 

**Use Cases:** Issue trackers, log analysis, CRM search, advanced entity search.

## 13.3✅Freeform & Taxonomy Tagger

**Description**: Component for applying both controlled-vocabulary tags (from a taxonomy) and freeform tags to entities, with autocomplete, create-on-the-fly, color coding, and tag management. 

**References**: Notion (tags property), Jira labels, WordPress tags/categories, Stack Overflow. 

**Use Cases**: Content categorization, ticket labeling, asset tagging, knowledge base organization.

## 13.4 Saved Views / Saved Filters

**Description**: Ability to save, name, and recall filter/sort/column configurations as named views. Supports personal and shared (team) views with pin and default options.

**References**: Airtable (views), Linear (custom views), Notion (database views), HubSpot saved filters.

**Use Cases**: Team-specific dashboard configurations, frequently used report filters, personalized workspaces.

## 13.5✅Search Box

**Description**: Debounced search input with icon, clear button, loading spinner, and optional suggestions dropdown (static or async). Supports keyboard navigation (ArrowUp/Down, Enter, Escape), ARIA combobox pattern, and size variants. Suitable for embedding in toolbars, sidebars, and standalone search contexts.

**References**: GitHub code search, VS Code search box, Slack search, Spotlight search.

**Use Cases**: Global search, inline list filtering, command input, toolbar search, content discovery.

## 13.7✅Query Expression Builder

**Description**: A visual editor for a query in the apps' query language, beside the search bar. It edits the tree the API's Parse call returns: groups joined by all or any, not, conditions on a key with an operator that fits its type, and words. A row a person has not finished is a draft, left out of the tree, so the tree always prints. What it cannot edit yet, such as a nested search, it keeps exactly. Every move is a button and a shortcut, and a drag is an accelerator. See `components/expressionbuilder/` (#207).

**References**: Jira's basic and JQL search, react-querybuilder, Azure DevOps query editor, Notion filters.

**Use Cases**: Search for people who would rather not type a query, saved searches, legal hold scopes.

## 13.6✅Query Language Syntax Colors

**Description**: The syntax colors of the apps' query language. A lexer and parser generated with ANTLR 4.13.1 from the apps' own grammar read the text, so a word is colored as the API reads it: `in` after a key is an operator, and the `in` of `meeting in march` is plain text. It never reports an error. It renders nothing, and FacetSearch colors its `syntax: "query"` text with it. See `components/querylanguage/` (#205).

**References**: VS Code TextMate and semantic highlighting, GitHub and Jira query bars, Kusto and Datadog query editors.

**Use Cases**: The search bar's query text, and any later editor of the same language.

# 14\. File & Content Management

## 14.1✅File Upload / Download Manager

**Description**: Drag-and-drop upload zone with progress bars, file type validation, size limits, batch upload, download queue, and format conversion options. 

**References**: Dropbox, Google Drive upload, AWS S3 Console. 

**Use Cases:** Document ingestion, bulk data import, media asset upload, report export/download.

## 14.2 Screenshot & Video Capture

**Description**: In-browser screen capture (via Screen Capture API) and optional video recording with annotation tools (arrows, highlights, text), crop, and direct attachment to records. 

**References**: Loom, CloudApp, Jira screenshot attachment, BugHerd. 

**Use Cases:** Bug reporting, visual feedback, documentation creation, customer support evidence.

## 14.3✅File Explorer / Asset Browser

**Description**: Two-pane (tree \+ grid/list) file navigation component with breadcrumbs, thumbnail previews, sort/filter, drag-and-drop organization, and context menus. 

**References**: Google Drive, Dropbox, SharePoint, VS Code Explorer. 

**Use Cases:** Document management, media asset libraries, template repositories, shared team resources.

## 14.4✅ExplorerPicker (Resource Selection)

**Description**: A resource picker that renders an explorer tree in picker mode. The user browses the hierarchy or searches by name, selects one or more resources, and confirms. It ships as one CSS and JS pair with no runtime dependency on other components, and takes icon-pack classes. See `components/explorerpicker/`.

**References**: Google Drive "Move to" picker, SharePoint location picker, Azure resource pickers.

**Use Cases:** Choosing a destination folder, linking a record to a resource, scoping a search or a permission to part of a hierarchy.

# 15\. Workspace & Navigation

## 15.1✅Multi-Tenant Switcher

**Description**: Dropdown or modal for switching between organizational workspaces/tenants. Displays org branding, search, and "Add Workspace" action. 

**References:** Slack (workspace switcher), Vercel (team switcher), Notion. 

**Use Cases:** MSP multi-client management, environment switching (prod/staging/dev), franchise management.

## 15.2 Draggable Workspace Tabs

**Description**: In-app tab bar for managing multiple open views without browser tabs. Supports drag reorder, close/close-others, pin, and state persistence across sessions. 

**References**: Salesforce Console tabs, VS Code editor tabs, Chrome browser tabs. 

**Use Cases:** Multi-record editing, parallel investigation workflows, analyst workbenches.

## 15.3✅Breadcrumb Navigation (Contextual)

**Description**: Hierarchical path display with clickable segments and an optional quick-action dropdown on the terminal segment. Supports overflow truncation for deep hierarchies. 

**References**: Atlassian (breadcrumbs), AWS Console, Shopify admin. 

**Use Cases:** Nested settings navigation, folder path display, entity hierarchy traversal.

## 15.4 Multi-Level Collapsible Sidebar

**Description**: Navigation sidebar supporting 3+ levels of hierarchy with expand/collapse, icon-only rail mode, favorites/pinning, and active-state persistence.

**References**: IBM Carbon Side Nav, Notion, Azure Portal.

**Use Cases:** Enterprise apps with deep information architectures, admin consoles, documentation portals.

## 15.5✅User Menu

**Description**: Avatar-triggered dropdown menu for user account actions. Displays user avatar (image or initials fallback), name, role, and online status indicator (online/offline/busy/away). Dropdown includes menu items with icons, dividers, group headers, danger items, and keyboard navigation (ArrowUp/Down, Enter, Escape, Home/End). ARIA menu pattern.

**References**: GitHub user menu, GitLab user dropdown, Slack workspace menu, VS Code account menu.

**Use Cases**: User profile access, account settings, sign out, role switching, status setting, help access.

## 15.6✅App Launcher

**Description**: Grid-based application launcher for enterprise SaaS platforms with three view modes: dropdown (waffle icon trigger), modal (centered overlay), and fullpage (dedicated browsing view with sidebar). Supports search with 150ms debounce and optional async server-side fallback, user-pinned favourites persisted in localStorage, recent apps tracking (MRU, max 6), category grouping via tabs (modal) or sidebar (fullpage), "NEW"/"BETA" badges with colour variants, current app indicator, and responsive grid layout (3–6 columns). Full keyboard navigation with 2D arrow keys across grid tiles, roving tabindex, Home/End, Shift+F favourite toggle, and / to focus search.

**References**: Google App Launcher (9-dot waffle), Microsoft 365 App Launcher, Salesforce App Launcher, ServiceNow Application Navigator, Atlassian App Switcher.

**Use Cases**: App switching in multi-app enterprise platforms, admin console navigation, product suite browsing, quick app access with favourites and recent history.

# 16\. Governance & Security

## 16.1✅RBAC Permission Matrix

**Description**: High-density checkbox grid mapping roles to permissions, with support for inherited states, bulk toggle, and visual grouping by module/feature. 

**References**: Auth0 RBAC, AWS IAM policy editor, Azure AD roles. 

**Use Cases:** Role management, permission auditing, onboarding new roles, compliance review.

## 16.2✅Immutable Audit Log Viewer

**Description**: Read-only, filterable log of all system actions with actor, action, target, timestamp, and before/after change data. Exportable to CSV/JSON. 

**References**: Stripe (audit logs), Datadog (audit trail), Okta system log. 

**Use Cases:** Compliance auditing (SOC2, HIPAA, GDPR), security investigation, configuration change tracking.

## 16.3 Secret / API Key Manager

**Description**: Secure interface for generating, viewing (masked by default with one-time reveal), rotating, and revoking API keys and secrets. Includes expiration dates, usage stats, and scoping. 

**References**: GitHub (Personal Access Tokens), Stripe (API keys), AWS IAM access keys. 

**Use Cases:** Third-party integration setup, developer onboarding, key rotation workflows, production credential management.

# 17\. Communication & Collaboration

## 17.1✅Notification Center (In-App Bell)

**Description**: Aggregated notification panel with categories (mentions, system alerts, task assignments), read/unread state, filtering, and deep-link to the source record. 

**References**: Facebook/LinkedIn notification bell, Slack, Jira. 

**Use Cases:** @mention alerts, report-ready notifications, approval requests, system health warnings.

## 17.2✅Commenting & Annotation Overlay

**Description**: Contextual commenting system anchored to specific UI elements, data cells, or document regions. Supports @mentions, threaded replies, resolve/reopen, and timestamps. 

**References**: Figma (comments), Google Docs, Notion. 

**Use Cases:** Design review, data annotation, document collaboration, cell-level discussion in spreadsheets.

**Planned change**: the overlay's thread popover renders through 17.3 Comment Thread. The overlay shares its threads with 17.4 Comment Panel, so a pin and its row in the panel select together.

## 17.3 Comment Thread

**Description**: One discussion thread that can be placed anywhere. It can sit in the 17.2 overlay's popover, in 17.4 Comment Panel, or on a page such as 30.2.8 Proposal Review. A thread has a root comment and replies, and can name what it is about, such as a field, a change or a graph node. The host stores comments and decides who may edit, delete or resolve them.

**Key Capabilities:**

* Root comment and replies, with author, time and an edited marker.
* @mentions through 22.6.1 Mention / Autocomplete Popover, built on 25 Smart Text Input Engine.
* Resolve and reopen, edit and delete, each shown only when the host allows it.
* An anchor label, such as "Field: Amount" or "Node: Approve", that reports `onOpenAnchor` when selected.
* Authorship on each comment, by the shared contract in 30.1, so a comment written by the platform or an agent shows as such.
* Protected spans through 30.2.2 Protected Value.
* A required-comment mode, for decisions that need a reason, such as declining a proposal.

**Contract:**

* Options: `thread` (root, replies, resolved, anchor), `currentUser`, `mentionUsers`, `permissions`, `readOnly`.
* Events: `onReply({ text, mentions })`, `onEdit({ commentId, text })`, `onDelete({ commentId })`, `onResolve({ resolved })`, `onOpenAnchor({ anchor })`.
* States: `"loading"`, `"ready"`, `"empty"`, `"read-only"`.

**References**: GitHub pull request review threads, Google Docs comment threads, Figma comments, Linear issue comments.

**Use Cases:** Proposal discussion, review comments on a diff, record-level discussion, the thread inside a comment pin.

## 17.4 Comment Panel

**Description**: A panel that lists every thread on a page or record, beside the content. The user filters, sorts and groups threads, and selecting one shows it through 17.3 Comment Thread and brings its anchor into view. It stays in step with 17.2 Commenting & Annotation Overlay, so selecting a pin selects its row, and the reverse.

**Key Capabilities:**

* Filters: open, resolved, mine, mentioning me. Counts for each.
* Sort by newest, oldest or position. Group by anchor, such as by field or by node.
* Selecting a thread reports `onOpenAnchor`, so the host can scroll to the field or focus the node.
* A "New comment" action for a thread that is not pinned to anything.
* Docks in 8.2 Sidebar or 19.4 Property Inspector.

**Contract:**

* Options: `threads`, `filter`, `sort`, `groupBy`, `selectedThreadId`, plus the 17.3 options.
* Events: `onSelectThread({ threadId })`, `onFilterChange({ filter })`, `onNewThread({ text, anchor? })`, `onOpenAnchor({ anchor })`, plus the 17.3 events.
* States: `"loading"`, `"ready"`, `"empty"`.

**References**: Google Docs comment sidebar, Figma comments panel, Notion comments panel, GitHub "Files changed" conversation list.

**Use Cases:** Proposal review, document and design review, record discussion, reviewing every open comment before a release.

# 18\. Workflows & Automation

## 18.1 Visual Workflow Builder (Node Canvas)

**Description**: Drag-and-drop node/edge canvas for creating automated logic flows. Features snap-to-grid, zoom/pan, conditional branching, parallel paths, and test/dry-run execution. 

**References**: Zapier, n8n, React Flow, AWS Step Functions visual editor. 

**Use Cases:** Business process automation, CI/CD pipeline design, approval chains, ETL pipeline configuration.

## 18.2✅Multi-Stage Stepper (Wizard)

**Description**: Linear or non-linear step progression UI for complex multi-step processes with validation gates, save-as-draft, step summary, and completion percentage. 

**References**: Material UI Stepper, Stripe Connect onboarding, AWS service creation wizards. 

**Use Cases:** Account onboarding, campaign setup, integration configuration, compliance questionnaires.

## 18.3 Approval Flow Indicator

**Description**: Visual representation of an approval chain showing sequential or parallel approver nodes with status (pending, approved, rejected, skipped), timestamps, and delegation. 

**References**: ServiceNow, DocuSign, Workday approvals. 

**Use Cases:** Purchase order approval, content publishing workflow, access request chains, contract execution.

# 19\. Layout & Presentation

## 19.1 Kanban Board

**Description**: Column-based drag-and-drop board for visualizing items across stages/statuses. Supports WIP limits, swimlanes, card customization, and column collapse. 

**References**: Jira (board view), Trello, Monday.com, Linear. 

**Use Cases:** Sprint planning, deal pipeline management, support ticket triage, content publishing workflow.

## 19.2 Calendar / Scheduler View

**Description**: Day/week/month/agenda calendar for displaying and managing time-based events. Supports drag-to-create, drag-to-resize, recurring events, and resource/room scheduling. 

**References**: Google Calendar, Calendly, FullCalendar, Cal.com. 

**Use Cases:** Appointment scheduling, resource booking, content calendar, shift planning, deployment windows.

## 19.3 Comparison Table

**Description**: Side-by-side feature/attribute comparison layout with sticky headers, highlight-differences mode, and add/remove columns. Optimized for plan/pricing and product comparisons. 

**References**: AWS pricing comparison, G2 (product compare), PCMag. 

**Use Cases:** Pricing tier display, vendor evaluation, configuration comparison, plan upgrade nudges.

**Status:** Open for the interactive table: added and removed columns and a highlight-differences mode. The static table, with sticky headers, a highlighted column, marks and footnotes, shipped as 28.15 ComparisonTable on 2026-12-24.

## 19.4✅Property Inspector (Slide-out Drawer)

**Description**: Non-modal right-side panel (30-40% width) for viewing and editing entity details without navigating away from the parent list. Supports tabbed sections within the drawer. 

**References**: Asana (task detail), Shopify Polaris Drawer, Linear issue detail. 

**Use Cases:** Record detail preview, quick-edit workflows, support ticket inspection, metadata editing.

## 19.5✅Split / Resizable Panes

**Description**: Two or more resizable content areas separated by a draggable divider, supporting horizontal and vertical orientations with min/max constraints and collapse-to-edge. 

**References**: VS Code (split editors), CodeSandbox, Figma (panel resizing). 

**Use Cases:** Code \+ preview, master \+ detail, editor \+ console, side-by-side comparison.

# 20\. System Feedback & Indicators

## 20.1✅Status Badges & Health Indicators

**Description**: Color-coded pills/dots communicating process or system state (Operational, Degraded, Down, In Progress, Failed). Clickable for detail. Supports animated "live" pulse. 

**References**: Atlassian badges, Statuspage.io, Datadog service map. 

**Use Cases:** API health status, deployment state, pipeline stage, SLA status.

## 20.2✅Toast / Snackbar Notifications

**Description**: Transient, non-blocking messages that appear at screen edges for action confirmations, errors, or info. Support auto-dismiss, manual dismiss, action buttons, and stacking. 

**References**: Material UI Snackbar, Ant Design Message, Stripe dashboard toasts. 

**Use Cases:** Save confirmations, error alerts, undo actions, background task completion.

## 20.3 Inline Validation & Field-Level Feedback

**Description**: Real-time validation messages attached to form fields with success/error/warning states, character counts, strength meters, and contextual help icons. 

**References**: Stripe Checkout (card validation), GitHub (username availability), Auth0 signup. 

**Use Cases:** Form validation, password strength, input format guidance, availability checks.

## 20.4✅Pill (Inline Entity Reference)

**Description**: Reusable inline pill element for mentions, issues, documents, tags, and other entity references. Flows naturally within text content with rounded-end (stadium) shape — explicit exception to the zero-radius theme (ADR-034). 6 colour presets (blue, gray, green, red, purple, orange), 3 sizes (sm/md/lg), dismissible mode, clickable mode with keyboard activation, anchor mode, CSS custom properties for runtime theming, hover callbacks, entrance animation with reduced-motion support.

**References**: Google Docs @mentions, GitHub issue references, Slack channel/user pills, Linear issue tags.

**Use Cases:** @mention pills in text editors, issue/document references, tag chips, inline entity links, STIE token rendering.

**Workflow use (§30)**: renders references in section 30, with the reference states in 30.3.5.

## 20.5✅RichTextInput (Lightweight Rich Text)

**Description**: A lightweight `contenteditable`-based rich text input for per-row editing contexts — todo items, checklist entries, inline detail fields. Uses `document.execCommand` for bold/italic/strikethrough (deprecated but universally supported), manual DOM manipulation only for code wrapping and task list toggling. HTML-primary serialization with optional markdown output via DOM walker. Optional STIE composition via `window.createSmartTextInput`, which is what the code reads (PAT-1). Inline toolbar as lightweight custom div (not the full Toolbar component). Shared singleton `document.selectionchange` listener across instances. Paste sanitization via DOMParser with tag allowlist.

**References**: Notion inline blocks, Linear comment editor, Slack message composer, GitHub issue body editor.

**Use Cases:** Todo item text, checklist descriptions, inline editing fields, comment input with basic formatting, per-row rich text in data grids.

## 20.6✅PersonChip (Person Identity Chip)

**Description**: A compact inline element displaying a person's identity: circular avatar (image or deterministic-colour initials), name, optional email/role, status dot (online/offline/busy/away). Replicates the UserMenu trigger visual style as a standalone reusable element. Three sizes (sm 24px, md 32px, lg 40px), clickable/href modes, avatarOnly mode (just the circular avatar for stacking contexts like PresenceIndicator), hover/click callbacks, metadata `data-*` attributes for consumer integration.

**References**: Google Workspace people chips, Slack user badges, Microsoft 365 persona cards, Figma collaborator avatars.

**Use Cases:** Share dialogs, assignment fields, permission lists, collaborator displays, mention chips, people pickers, presence indicators.

## 20.7✅PeoplePicker (Person Selector)

**Description**: Searchable person selector for share dialogs, assignment fields, and permission lists. Frequent contacts dropdown on focus, async search via callback (`onSearch`) or URL-based (`searchUrl`) with generation counter to prevent stale results. PersonChip integration at sm size for selected chips and md size for dropdown rows. Single-select and multi-select modes, overflow badge (`+N more`), keyboard navigation (ArrowUp/Down, Enter, Escape, Backspace, Home/End), configurable max selections, disabled/readonly states, three size variants (sm/md/lg). Runtime PersonChip bridge via `window.createPersonChip` with inlined initials fallback.

**References**: Google Docs share dialog people field, Slack DM people selector, Jira assignee picker, Microsoft 365 people picker.

**Use Cases:** Share dialogs, task assignment, permission management, team member selection, mention autocomplete, reviewer assignment.

## 20.8✅PresenceIndicator (Avatar Stack)

**Description**: Compact overlapping avatar stack showing who is actively viewing or editing a shared resource. Composes PersonChip in avatarOnly mode (collapsed stack) and full PersonChip (expanded list). Collapsed state uses z-index stacking with white ring borders and negative-margin overlap. Overflow badge when people exceed `maxVisible`. Click/keyboard toggle between collapsed and expanded views. Three size variants (sm 24px, md 32px, lg 40px) mapping to PersonChip sizes. Runtime PersonChip bridge with inlined initials fallback. Disabled state, focus-visible outline, opacity transition, reduced-motion support.

**References**: Google Docs collaborator avatars, Figma multiplayer cursors/avatars, Notion presence indicators, Microsoft 365 co-authoring indicators.

**Use Cases:** Document co-editing presence, real-time collaboration indicators, shared resource viewers, team activity displays.

## 20.9✅ShareDialog (Share Modal)

**Description**: Modal share dialog for enterprise SaaS — composes PeoplePicker for person search/selection and PersonChip for existing access display. Configurable access levels (e.g. Viewer, Commenter, Editor, Owner) via native `<select>` elements. Existing access list with PersonChip + access level dropdown + remove button per row. Diff computation returns `{ added, changed, removed }` comparing current vs original state. Promise-based API (`showShareDialog` returns result or null on cancel) and imperative API (`createShareDialog`). FormDialog overlay pattern (z-index 2000) with ConfirmDialog simplicity. Three size variants (sm/md/lg), focus trap, screen reader live region, async `onShare` callback with loading state, graceful degradation when PeoplePicker/PersonChip not loaded.

**References**: Google Docs/Drive share dialog, Figma share modal, Notion share page, Dropbox sharing, Confluence page restrictions.

**Use Cases:** Document sharing, project permission management, folder access control, resource collaboration invitations.

## 20.10✅TypeBadge (Ontology Type Badge)

**Description**: Small inline chip/badge that visually identifies an ontology type via icon, color, and label. Three size variants (sm/md/lg at 20/28/32px height), three visual variants (filled/outlined/subtle), configurable icon (Bootstrap Icons), hex color, and optional namespace display. Clickable mode with keyboard activation. Runtime window global (`createTypeBadge`). Used by GraphCanvas and RelationshipManager for type identification.

**References**: Notion property type indicators, Linear issue type badges, Jira issue type icons, Azure DevOps work item type pills.

**Use Cases:** Ontology type identification in graph visualizations, relationship lists, search results, breadcrumbs, and entity detail headers.

## 20.11✅Feedback (Rating and Problem Reports)

**Description**: A rating (thumbs, or 5 or 10 stars), an optional comment and problem reports for anything a page shows: an AI result, a document, a page.

- **Two forms:** inline (`createFeedback`) or a dialog over FormDialog (`showFeedbackDialog`).
- **One call per rating:** picks stay local until Submit, or the first pick is sent at once (`commit: "once"`); either way the control then locks.
- **Honest saving:** it never sends anything itself. It shows a save as done only when the caller's promise resolves, and keeps the input with the error in place when it rejects.
- **Display:** an optional summary of everyone's ratings ("12 likes", "4.3 (128 ratings)"), from numbers the caller supplies.
- **Icons:** Bootstrap Icons, Font Awesome and icon-pack classes.
- **Agents:** in the A2UI and MCP Apps catalog, where the agent acknowledges each save.

**References**: ChatGPT and Claude response thumbs, Google Docs "Was this helpful?", app-store star ratings, GitHub issue report flows.

**Use Cases:** Rating AI generations outside a chat, rating documents and help pages, reporting harmful or inaccurate results.

# 21\. Layout Container Components

## 21.1 Background

Java Swing (often confused with Spring) pioneered the concept of layout managers — container components that automatically position and size their children according to an algorithm, eliminating the need for developers to manually specify pixel coordinates. This was arguably the first practical implementation of what we now call "responsive design." The key architectural insight was that layout containers are nestable and composable: a Border Layout's center region might contain a Grid Layout, which in turn contains a Box Layout, and so on. Any level of complexity is achievable through composition of simple layout primitives.

This pattern was adopted and refined by every major UI toolkit since:

| Framework | Layout Containers |
| :---- | :---- |
| Java Swing | BorderLayout, BoxLayout, FlowLayout, GridLayout, GridBagLayout, CardLayout, SpringLayout, GroupLayout |
| WPF/XAML | DockPanel, StackPanel, WrapPanel, Grid, Canvas, UniformGrid |
| JavaFX | BorderPane, HBox, VBox, FlowPane, TilePane, GridPane, StackPane, AnchorPane, SplitPane |
| Flutter | Row, Column, Stack, Wrap, Flex, GridView, ListView, IndexedStack |
| Web (CSS) | Flexbox, CSS Grid |
| Web (Libraries) | GoldenLayout, PhosphorJS, DockSpawn, React Mosaic |

The components below distill these into 10 canonical layout algorithms adapted for the web (Bootstrap 5+ / HTML / CSS), plus composability infrastructure. Each is a container component that accepts arbitrary children and manages their arrangement.

## 21.2 Layout Container Components

**Core Principle:** Composability

All layout containers in this section share the following characteristics:

* Any child can be any component — including another layout container, enabling arbitrary nesting.  
* Responsive by default — the layout algorithm recalculates when the container is resized (window resize, parent reflow, content change, sidebar collapse, etc.).  
* Declarative configuration — developers specify constraints and rules (e.g., "dock north," "flex: 2," "span 3 columns"), not pixel coordinates.  
* Minimum/maximum size hints — children can declare preferred, minimum, and maximum dimensions; the layout algorithm respects these as constraints.  
* Gap/spacing control — configurable inter-child gaps and container padding.  
* Overflow behavior — configurable: clip, scroll, or wrap.

### 21.2.1✅Border Layout Container

**Description:** Divides its area into five regions: North (top), South (bottom), East (right), West (left), and Center. North and South span the full width. East and West fill the remaining height between them. Center takes all remaining space. Each region holds at most one child (which can itself be a layout container). Any region can be empty.

**Algorithm:**

1. The north component gets full width, its preferred height.  
2. The south component gets full width, its preferred height.  
3. The west component gets its preferred width, remaining height (between North and South).  
4. The east component gets its preferred width, remaining height.  
5. The center component fills all remaining space.

**Configuration Properties:**

* north, south, east, west, center — child component slots.  
* gap — spacing between regions (px or rem).  
* northHeight, southHeight, eastWidth, westWidth — optional fixed/min/max overrides.  
* collapsible — array of regions that can be collapsed by the user (e.g., \['west', 'east'\]).

**Framework Origins:** Java Swing BorderLayout, WPF DockPanel, JavaFX BorderPane.

**References (Web):** VS Code (toolbar north, sidebar west, editor center, panel south, status bar south), Outlook (nav west, mail list center, reading pane east), traditional "holy grail" CSS layout.

**Use Cases:**

* Classic application shells: toolbar at top, sidebar navigation at left, content area center, status bar at bottom.  
* Email clients, IDE-style interfaces, admin dashboards.  
* Any layout where edge-docked elements frame a dominant center content area.

**Nesting Example:**  
BorderLayout (app shell)  
├── North: ToolBar  
├── West: BorderLayout (sidebar)  
│   ├── North: SearchBox  
│   ├── Center: TreeView (navigation)  
│   └── South: UserProfile  
├── Center: TabPanel (main content)  
├── East: PropertyInspector (collapsible)  
└── South: StatusBar

### 21.2.2✅Box Layout Container (Stack)

**Description:** Arranges children in a single line along one axis — either horizontal (row) or vertical (column). Children are laid out sequentially and do not wrap. Each child can be assigned a flex factor that determines how much of the remaining space it consumes, or it can use its natural/preferred size.

**Algorithm:**

1. Measure all non-flex children at their preferred size.  
2. Calculate remaining space.  
3. Distribute remaining space among flex children proportionally to their flex factors.  
4. Along the cross axis, children can be aligned (start, center, end, stretch, baseline).

**Configuration Properties:**

* direction — "horizontal" | "vertical".  
* gap — spacing between children.  
* align — cross-axis alignment: "start" | "center" | "end" | "stretch" | "baseline".  
* justify — main-axis distribution: "start" | "center" | "end" | "space-between" | "space-around" | "space-evenly".  
* Per-child: flex (number), minSize, maxSize, alignSelf.

**Framework Origins:** Java Swing BoxLayout, WPF StackPanel, JavaFX HBox/VBox, Flutter Row/Column, CSS Flexbox (single-axis).

**References (Web):** Toolbars (horizontal box of buttons), form layouts (vertical box of fields), any flex row/column in modern CSS.

**Use Cases:**

* Toolbar layouts (horizontal row of buttons/icons with a flex spacer pushing items right).  
* Vertical form layouts (label \+ input stacked vertically).  
* Navigation bars, button bars, breadcrumb rows.  
* Any single-axis sequential arrangement.

### 21.2.3✅Flow Layout Container (Wrap)

**Description:** Arranges children sequentially in a line (horizontal or vertical) and wraps to the next line when the boundary is reached. Unlike Box Layout, children overflow to new rows/columns rather than overflowing or being hidden.

**Algorithm:**

1. Place children sequentially along the primary axis.  
2. When a child would exceed the container's boundary, break to the next line.  
3. Each line independently aligns its children along the cross axis.

**Configuration Properties:**

* direction — "horizontal" (rows, wrapping top-to-bottom) | "vertical" (columns, wrapping left-to-right).  
* gap — spacing between children (horizontal and vertical, can be separate).  
* align — per-line cross-axis alignment.  
* justify — main-axis distribution within each line.  
* alignContent — distribution of lines within the container when there's extra cross-axis space.

**Framework Origins:** Java Swing FlowLayout, WPF WrapPanel, JavaFX FlowPane, Flutter Wrap, CSS Flexbox with flex-wrap: wrap.

**References (Web):** Tag clouds, chip/badge lists, photo galleries, responsive button groups, AWS console resource cards.

**Use Cases:**

* Tag/chip lists that wrap based on container width.  
* Icon/thumbnail grids that reflow responsively.  
* Button groups that adapt to narrow viewports.  
* Any collection of items where the count is dynamic and wrapping is preferred over scrolling.

### 21.2.4✅Grid Layout Container (Uniform)

**Description:** Divides its area into a uniform grid of equal-sized cells arranged in rows and columns. Each child occupies exactly one cell. All cells are the same width and the same height, determined by dividing the container dimensions evenly.

**Configuration Properties:**

* columns — number of columns (or "auto" to compute from child count).  
* rows — number of rows (or "auto").  
* gap — spacing between cells.  
* aspectRatio — optional fixed aspect ratio for cells.  
* Per-child: order — override placement order.

**Framework Origins:** Java Swing GridLayout, WPF UniformGrid, JavaFX TilePane.

**References (Web):** Dashboard tile grids (Grafana tiles), icon grids (Windows/macOS launchers), image galleries, Kanban column headers.

**Use Cases:**

* Dashboard grids where all widgets should be the same size.  
* Settings grids, icon launchers, image thumbnails.  
* Any layout requiring a uniform, predictable cell matrix.

### 21.2.5✅Flex Grid Layout Container (Advanced)

**Description:** A two-dimensional grid with independently sized rows and columns. Rows can have different heights, columns can have different widths. Sizing can be fixed (px), proportional (fr/star), or auto (fit to content). Children can span multiple rows and/or columns. This is the most powerful and flexible layout algorithm.

**Algorithm:**

1. Resolve auto-sized tracks by measuring their content.  
2. Distribute remaining space among proportional (fr) tracks according to their weights.  
3. Place children into their assigned cells (can span multiple cells).  
4. Align children within their cells according to alignment settings.

**Configuration Properties:**

* columns — array of column definitions, e.g., \["200px", "1fr", "2fr", "auto"\].  
* rows — array of row definitions, e.g., \["auto", "1fr", "auto"\].  
* gap — row and column gap.  
* areas — optional named template areas (CSS Grid grid-template-areas pattern).  
* Per-child: column, row, columnSpan, rowSpan, alignSelf, justifySelf.

**Framework Origins:** Java Swing GridBagLayout, WPF Grid (RowDefinitions/ColumnDefinitions), JavaFX GridPane, CSS Grid.

**References (Web):** CSS Grid layouts, data entry forms (label column \+ input column), complex dashboard layouts, Airtable/spreadsheet-like structures.

**Use Cases:**

* Form layouts with label/field columns of different widths.  
* Complex dashboards with widgets of varying sizes.  
* Page layouts mixing fixed sidebars with flexible content areas.  
* Any two-dimensional layout where rows and columns need independent sizing.

**Nesting Example:**  
FlexGrid (form layout)  
├── columns: \["150px", "1fr"\]  
├── rows: \["auto", "auto", "auto", "1fr"\]  
├── \[0,0\]: Label "Name"  
├── \[0,1\]: TextInput  
├── \[1,0\]: Label "Email"  
├── \[1,1\]: TextInput  
├── \[2,0\]: Label "Message"  (alignSelf: "start")  
├── \[2,1\]: TextArea (rowSpan: 2\)  
└── \[3,0\]: (empty)

### 21.2.6✅Card Layout Container (Indexed Stack)

**Description:** Stacks all children on top of each other in the same space, but displays only one at a time. A selection index or key determines which child is visible. Transitions between children can be animated (fade, slide, flip).

**Algorithm:**

1. All children occupy the full container area.  
2. Only the child matching the active index/key is visible.  
3. Container size is determined by either the largest child, the active child, or a fixed size.

**Configuration Properties:**

* activeIndex | activeKey — which child to display.  
* sizing — "largest" (container sized to largest child) | "active" (sized to active child) | "fixed".  
* transition — "none" | "fade" | "slide-left" | "slide-up" | "flip".  
* transitionDuration — animation duration (ms).  
* lazyLoad — if true, only render the active child's DOM (others unmounted).  
* preserveState — if true, inactive children retain their internal state when hidden.

**Framework Origins:** Java Swing CardLayout, JavaFX StackPane (visibility-controlled), Flutter IndexedStack, WPF Frame with navigation.

**References (Web):** Tab content panels (content behind tabs), setup wizards (step content), carousels, multi-step forms, feature flag variants.

**Use Cases:**

* Tab panel content (paired with a tab bar, but the layout itself is just the card stack).  
* Wizard/stepper step content — each step is a card.  
* Feature flags that swap between implementation variants.  
* Multi-view containers where only one view is active at a time (e.g., list view vs. grid view vs. map view).

### 21.2.7✅Layer Layout Container (Z-Stack)

**Description:** Stacks all children on top of each other in the z-axis, with all children simultaneously visible (unlike Card Layout). Children are layered back-to-front in DOM order. Each child can be positioned within the container using anchor offsets (top, right, bottom, left) or alignment.

**Algorithm:**

1. Container size is determined by the largest child or by explicit dimensions.  
2. All children are rendered, layered in z-order.  
3. Each child is positioned by its anchor/alignment settings (defaults to top-left origin).

**Configuration Properties:**

* sizing — "largest" | "fixed" | "fitContent".  
* Per-child: anchor (combination of top, right, bottom, left with offset values), zIndex, align ("top-left", "center", "bottom-right", etc.).

**Framework Origins:** WPF Canvas (with positioning), JavaFX StackPane (all visible), Flutter Stack \+ Positioned.  
References (Web): Overlay UIs (floating action buttons over content), image \+ caption overlays, notification badge positioning, loading overlays, watermarks.

**Use Cases:**

* Floating action button anchored to bottom-right of a content area.  
* Image with caption/badge overlaid at a corner.  
* Loading spinner overlay on top of a data grid.  
* Map with controls anchored at specific positions.  
* Any UI where elements must be layered and independently positioned.

### 21.2.8✅Anchor Layout Container (Constraint)

**Description:** Positions children by declaring constraint relationships between a child's edges and the container's edges (or other children's edges). As the container resizes, children maintain their declared edge distances. A child can be anchored on one edge (floats from the other) or both edges (stretches).

**Algorithm:**

1. For each child, resolve its position based on declared anchor constraints.  
2. If both left and right are anchored, the child stretches horizontally.  
3. If only one horizontal edge is anchored, the child uses its preferred width.  
4. Same logic for vertical edges.

**Configuration Properties:**

* Per-child: anchorTop, anchorBottom, anchorLeft, anchorRight (offset in px/rem from container edge, or null for unanchored).  
* Per-child: anchorCenterH, anchorCenterV — center horizontally/vertically with optional offset.  
* Per-child: minWidth, maxWidth, minHeight, maxHeight.

**Framework Origins:** Java Swing SpringLayout, JavaFX AnchorPane, Flutter Positioned within Stack, WinForms Anchor property, CSS position: absolute with insets.

**References (Web):** Floating panels, dialog positioning, anchored toolbars, responsive elements that maintain edge distances.

**Use Cases:**

* Pinning a "Help" button 20px from bottom-right that stays anchored on resize.  
* A form that stretches horizontally but maintains fixed margins from container edges.  
* Complex layouts where elements have relationships to container edges rather than to siblings.  
* Overlay/HUD elements positioned relative to a parent viewport.

### 21.2.9✅Dock Layout Container (IDE-Style)

**Description:** The most complex layout container — a dockable panel management system where children are panels that can be docked to edges, tabbed together, split, floated, minimized, maximized, and rearranged via drag-and-drop. This is the layout pattern used by IDEs (VS Code, IntelliJ), trading platforms (Bloomberg Terminal), and data analysis tools.

**Algorithm:**

1. Layout is defined by a recursive tree of splits (horizontal or vertical dividers) and tab groups (multiple panels sharing a region).  
2. Drag-and-drop operations restructure the tree (dock to edge, tab into group, split region).  
3. Dividers between splits are draggable to resize.  
4. Panels can be "popped out" to floating windows.  
5. Layout state is serializable for persistence.

**Configuration Properties:**

* layout — a recursive JSON structure defining the split/tab tree.  
* panels — registry of panel components with IDs, titles, icons, and closeable/minimizable flags.  
* enableFloating — allow panels to detach as floating windows.  
* enableDragDrop — allow panel rearrangement.  
* enableTabbing — allow panels to be tabbed together.  
* persistLayout — auto-save/restore layout state (localStorage or callback).  
* theme — visual theme for docking chrome (tabs, dividers, drop indicators).  
* restrictDocking — constrain specific panels to specific regions.

**Framework Origins:** GoldenLayout, PhosphorJS/Lumino (JupyterLab), DockSpawn, Java Swing JDesktopPane (MDI), WPF docking frameworks (AvalonDock, Xceed), Qt QDockWidget.  
References (Web): VS Code, JupyterLab, Bloomberg Terminal, Chrome DevTools, Figma (panels), Blender (layout workspaces), TradingView.

**Use Cases:**

* IDE/code editor workspaces with file explorer, editor tabs, terminal, output, and debug panels.  
* Trading/financial dashboards with customizable panel arrangements.  
* Data analysis workbenches (notebooks, charts, data preview, variables).  
* Admin tools where power users need to customize their workspace layout.  
* Any application where users need spatial control over multiple simultaneous views.

**Nesting Example:**  
DockLayout (IDE workspace)  
├── Split(horizontal)  
│   ├── TabGroup \[weight: 0.2\]  
│   │   ├── Panel: "File Explorer"  
│   │   └── Panel: "Source Control"  
│   ├── Split(vertical) \[weight: 0.6\]  
│   │   ├── TabGroup \[weight: 0.7\]  
│   │   │   ├── Panel: "editor-1.ts" (active)  
│   │   │   └── Panel: "editor-2.ts"  
│   │   └── TabGroup \[weight: 0.3\]  
│   │       ├── Panel: "Terminal"  
│   │       └── Panel: "Problems"  
│   └── TabGroup \[weight: 0.2\]  
│       └── Panel: "Properties"

### 21.2.10✅Split Layout Container (Resizable Panes)

**Description:** Divides space into two or more panes separated by draggable dividers. Panes can be split horizontally or vertically. Each pane has configurable min/max size constraints. Panes can be collapsed to their minimum size (or to zero) by double-clicking the divider or via an API.

**Algorithm:**

1. Panes share the container's space according to their initial size ratios.  
2. When a divider is dragged, the two adjacent panes resize inversely (one grows, the other shrinks).  
3. Min/max constraints are enforced — the divider stops at constraint boundaries.  
4. Nested split layouts are supported (split a pane, which itself contains another split).

**Configuration Properties:**

* direction — "horizontal" | "vertical".  
* panes — array of pane configs with initialSize (px, %, or fr), minSize, maxSize, collapsible (boolean), collapsed (boolean).  
* dividerSize — thickness of the draggable divider (px).  
* dividerStyle — "line" | "dots" | "handle".  
* onResize — callback when panes are resized.  
* persistSizes — save/restore pane sizes.

**Framework Origins:** JavaFX SplitPane, WPF GridSplitter within Grid, Qt QSplitter, CSS Resizable (limited).  
References (Web): VS Code (editor splits), CodeSandbox (editor \+ preview), Figma (layers panel resize), email clients (folder tree | message list | reading pane), Chrome DevTools (elements panel | styles panel).

**Use Cases:**

* Editor \+ preview (markdown, code sandbox).  
* Master \+ detail (list | detail view).  
* Multi-panel workspaces (explorer | editor | console).  
* Any layout where the user needs to control the relative proportions of adjacent content areas.

### 21.2.11✅Stack Layout (Collapsible Panels)

**Description**: A vertical stack of panels, each with a collapsible header (icon, title and chevron) and a content area. Dragging the dividers resizes the panels. A collapsed panel keeps only its 28px header, and the others grow to fill the space. It differs from 21.2.2 Box Layout, which stacks children with no headers. See `components/stacklayout/`.

**References**: VS Code side bar sections, JetBrains tool window groups.

**Use Cases:** Explorer, outline and properties panels in one sidebar, settings groups, inspector sections.

## 21.3 Composability Infrastructure

### 21.3.1 Layout Composition Rules

To make the above containers nestable and interoperable, all layout containers must adhere to:

1. Uniform Container Interface: Every layout container accepts children via a common children collection (or named slots). Every layout container is itself a valid child of any other layout container.

2. Size Negotiation Protocol: Each component (whether layout container or leaf widget) exposes:

   * preferredSize — the ideal dimensions.  
   * minSize — the smallest acceptable dimensions.  
   * maxSize — the largest acceptable dimensions (default: unbounded).  
   * The parent layout queries these and assigns an actualSize within the constraints.  
3. Resize Propagation: When a container's allocated size changes (window resize, divider drag, sibling collapse), it recalculates its children's sizes and propagates recursively downward.

4. Layout Serialization: Every layout tree can be serialized to/deserialized from JSON, enabling layout persistence (save/restore user-customized arrangements).

| // Example: Serialized nested layout{  "type": "border",  "north": {    "type": "component", "id": "toolbar", "height": "48px"  },  "west": {    "type": "split",    "direction": "vertical",    "panes": \[      { "type": "component", "id": "file-explorer", "size": "60%" },      { "type": "component", "id": "outline-view", "size": "40%" }    \]  },  "center": {    "type": "card",    "activeKey": "editor-1",    "children": \[      { "key": "editor-1", "type": "component", "id": "code-editor" },      { "key": "editor-2", "type": "component", "id": "markdown-preview" }    \]  },  "south": {    "type": "box",    "direction": "horizontal",    "children": \[      { "type": "component", "id": "status-indicator", "flex": 0 },      { "type": "component", "id": "status-text", "flex": 1 },      { "type": "component", "id": "line-col-display", "flex": 0 }    \]  }} |
| :---- |

## 21.4 Comparison Matrix

| \# | Layout Container | Algorithm | Axis | Children | Closest CSS Equivalent |
| :---- | :---- | :---- | :---- | :---- | :---- |
| 21.2.1 | Border Layout | 5-region edge docking | Both | Named slots (N/S/E/W/C) | Grid with template areas |
| 21.2.2 | Box Layout | Single-axis stack | H or V | Sequential | flex-direction: row/column |
| 21.2.3 | Flow Layout | Wrapping flow | H or V | Sequential, wrapping | flex-wrap: wrap |
| 21.2.4 | Grid Layout (Uniform) | Equal-sized cell matrix | Both | Grid cells | grid with 1fr tracks |
| 21.2.5 | Flex Grid Layout | Variable row/col grid | Both | Positioned cells | grid with mixed tracks |
| 21.2.6 | Card Layout | Single-visible stack | Z | Indexed/keyed | display: none toggling |
| 21.2.7 | Layer Layout | Z-axis stacking (all visible) | Z | Positioned overlays | position: relative/absolute |
| 21.2.8 | Anchor Layout | Edge-constraint positioning | Both | Independently positioned | position: absolute with insets |
| 21.2.9 | Dock Layout | Recursive split/tab tree | Both | Dockable panels | No CSS equiv (GoldenLayout) |
| 21.2.10 | Split Layout | Draggable dividers | H or V | Resizable panes | CSS resize (limited) |

## 21.5 Priority & Implementation Order

| Priority | Component | Rationale |
| :---- | :---- | :---- |
| P0 | Border Layout | Foundation for every app shell; used by nearly all enterprise SaaS |
| P0 | Box Layout | Most basic building block; used hundreds of times per app |
| P0 | Split Layout | Essential for any multi-panel interface; pairs with existing sidebar/tabbed panel components |
| P1 | Flex Grid Layout | Required for forms, dashboards, complex page layouts |
| P1 | Card Layout | Required for tab content, wizards, view switching |
| P1 | Flow Layout | Required for tag lists, responsive collections |
| P2 | Grid Layout (Uniform) | Simpler subset of Flex Grid; useful for dashboards |
| P2 | Layer Layout | Required for overlays, floating elements, badges |
| P3 | Anchor Layout | Power-user positioning; niche but important for custom layouts |
| P3 | Dock Layout | Complex but differentiating; IDE-class applications only |

# 22\. Work, Execution & Automation Management

This section identifies generic, reusable components distilled from patterns found across enterprise platforms including Pega (case management, decision automation), Azure DevOps (work tracking, sprints, backlogs), JIRA (issue tracking, boards, custom fields), Linear (cycles, projects, roadmaps, triage), Salesforce (dynamic forms, record pages, Lightning components), and Freshdesk (ticket queues, SLA management). Each component is platform-agnostic — designed for reuse across project management, CRM, agentic workflows, and policy control contexts. 

## 22.1 Work Item & Record Management

### 22.1.1 Dynamic Form Builder

**Description**: A configuration-driven form renderer that dynamically generates form layouts from a field schema definition. Supports conditional visibility rules (show/hide fields based on other field values, user role, or context), multi-column sections, field groups, read-only/required overrides, and live validation. The form schema is data-driven — forms are defined in JSON/YAML, not in code.

**Key Capabilities:**

* Field types: text, number, date, select, multiselect, checkbox, rich text, file upload, lookup (relational), calculated.  
* Conditional visibility: "Show field X when field Y \= value Z" with AND/OR logic.  
* Section-level visibility: entire field groups appear/disappear based on rules.  
* Layout control: 1, 2, 3, or 4-column sections, field ordering, field-width hints (half, full, third).  
* Validation: required, regex, min/max, custom async validators (e.g., uniqueness check).  
* Mode switching: edit, view (read-only), and inline-edit modes from the same schema.

**References**: Salesforce Dynamic Forms, Pega Constellation Views, JIRA custom field layouts, Freshdesk ticket forms, HubSpot record pages, Azure DevOps work item forms.

**Use Cases:**

* Custom work item forms that vary by type (bug vs. feature vs. task).  
* Customer onboarding forms that adapt based on customer tier.  
* Case intake forms where different case types show different fields.  
* Any entity where form structure varies by context without code changes.

**Workflow use (§30)**: this builder evaluates visibility rules in the component. Workflow forms resolve them in the host instead (30.3.2). 30.2.7 Screen Builder is a candidate to absorb it if forms become a screen type.

### 22.1.2 Custom Field Definition Manager

**Description**: Admin UI for defining, configuring, and managing custom fields on entities. Supports field types (text, number, date, select, multiselect, checkbox, user-reference, URL), default values, validation rules, field ordering, and field visibility per context.

**Key Capabilities:**

* Create/edit/archive custom fields per entity type.  
* Define select/multiselect option lists with colors and ordering.  
* Set field-level permissions (who can view, who can edit).  
* Map fields to form sections and list/grid columns.  
* Import/export field definitions for cross-environment migration.

**References**: JIRA Custom Fields admin, Azure DevOps Process Customization, Salesforce Object Manager, Linear Custom Properties, Monday.com column types, Airtable field configuration.

**Use Cases:**

* Letting admins extend work items with org-specific fields without developer involvement.  
* CRM record customization (industry-specific fields on Contacts/Accounts).  
* Configurable metadata on any entity type in a multi-tenant SaaS application.

### 22.1.3 Work Item Card (Configurable)

**Description**: A compact, card-based representation of a work item or record designed for use in Kanban boards, list views, and search results. Content and layout are configurable — which fields appear on the card, badge/tag display, avatar chips, priority indicators, and quick-action icons are all schema-driven.

**Key Capabilities:**

* Configurable field slots: title, subtitle, badges, avatar, status dot, priority icon, estimate, due date, labels.  
* Compact and expanded modes (hover/click to expand).  
* Quick actions: assign, change status, set priority — without opening the full record.  
* Visual indicators: overdue highlighting, blocked icon, dependency marker.  
* Drag handle for use in sortable lists and Kanban boards.

**References**: Linear issue cards, JIRA Kanban cards, Azure DevOps board cards, Trello cards, Asana task cards, Freshdesk ticket cards.

**Use Cases:**

* Kanban board cells, backlog list items, search result cards.  
* CRM deal cards in a pipeline view.  
* Support ticket cards in a triage queue.

### 22.1.4 Record Detail Page (Composable)

**Description**: A full-page or slide-out view for a single record/entity, composed of configurable sections: summary header, tabbed detail areas, activity feed, utility panel, and related records. The layout is composable — administrators can add, remove, reorder sections and tabs without code changes.

**Key Capabilities:**

* Summary header: key fields, status badge, assignee avatar, quick-edit.  
* Tabbed content area: Details (dynamic form), Activity (timeline), Comments, Attachments, Related Items, Custom tabs.  
* Utility panel (right dock): followers, tags, SLA timer, linked items, contextual actions.  
* Field-level inline editing with save/cancel.  
* Responsive: collapses utility panel on smaller viewports.

**References**: Salesforce Lightning Record Page, Pega Full Case View, Azure DevOps Work Item Form, Linear Issue Detail, JIRA Issue View, Freshdesk Ticket Detail.

**Use Cases:**

* Work item detail pages (bugs, features, tasks, epics).  
* Customer/contact record pages.  
* Support ticket details with conversation history.  
* Case management pages with lifecycle and utility widgets.

### 22.1.5 ✅ Relationship / Link Manager

**Description**: A component for creating, viewing, and managing typed relationships between entities. Supports directional links (blocks/blocked-by, parent/child, duplicates, relates-to), inline creation of new linked items, and visual indicators of relationship type.

**Key Capabilities:**

* Link type taxonomy: blocks, blocked-by, parent, child, duplicate, relates-to, cloned-from, caused-by (configurable).  
* Inline search and link to existing records.  
* Quick-create linked record without leaving current context.  
* Dependency visualization: mini-graph or list with status indicators.  
* Bidirectional sync: creating "A blocks B" auto-creates "B blocked-by A".

**References**: JIRA Issue Links, Azure DevOps Related Work, Linear Issue Relations, GitHub issue cross-references, Salesforce Related Lists.

**Use Cases:**

* Dependency tracking between work items.  
* Linking support tickets to bug reports.  
* Parent-child hierarchies (epic → feature → story → task).  
* Duplicate detection and merging workflows.

## 22.2. Planning & Tracking Views

### 22.2.1✅Gantt / Timeline Chart

**Status:** built as Gantt, `createGantt` (`components/gantt/`), in `specs/gantt.prd.md`. Built before 31.5.1 On-Call Schedule, which takes its time axis from it. The critical path is not in this version.

**Description**: A horizontal time-axis chart showing items as bars spanning from start to end date. Supports nested hierarchies (expandable groups), dependency arrows between items, progress fill within bars, drag-to-resize dates, and zoom levels (day/week/month/quarter/year).

**Key Capabilities:**

* Hierarchical grouping: items nested under parents (epics → features → stories).  
* Dependency lines: finish-to-start, start-to-start arrows between items.  
* Progress fill: bar partially filled based on % complete or child completion.  
* Drag interactions: move bars (change dates), resize bars (change duration), drag to link dependencies.  
* Today line: vertical marker for current date.  
* Critical path highlighting (optional).  
* Zoom: day, week, month, quarter, year granularity with smooth zoom.

**References**: Linear Roadmap Timeline, Azure DevOps Delivery Plans, JIRA Timeline view (formerly Advanced Roadmap), Microsoft Project, Smartsheet, Monday.com Timeline.

**Use Cases:**

* Product roadmap visualization.  
* Sprint/release planning with dependencies.  
* Project scheduling with milestones.  
* Resource capacity planning across teams.

### 22.2.2 Backlog / Priority List

**Description**: A rank-ordered, drag-to-reorder list of items where vertical position equals priority. Supports grouping by parent/category, inline editing, bulk selection/action, planning pane (drag items to sprints/iterations), and estimation summaries.

**Key Capabilities:**

* Drag-and-drop reordering (sets stack rank / priority).  
* Hierarchical grouping: expand/collapse epics to see child stories.  
* Planning pane: side panel showing sprints/iterations; drag items from backlog into a sprint.  
* Estimation summary: total story points / effort per group.  
* Bulk actions: assign, change status, move to iteration, tag.  
* Forecast line: "Based on velocity, you can complete X items in this sprint."

**References**: Azure DevOps Backlogs, JIRA Backlog view, Linear Backlog, Pivotal Tracker, Shortcut (Clubhouse) backlog.

**Use Cases:**

* Sprint planning: drag stories from product backlog to sprint backlog.  
* Feature prioritization by product managers.  
* Support queue prioritization.  
* Any rank-ordered work queue.

### 22.2.3 Sprint / Cycle Board

**Description**: A time-boxed iteration planning and tracking view combining a Kanban board (columns \= workflow states) with sprint metadata (dates, capacity, burndown). Shows items assigned to the current sprint with progress tracking.

**Key Capabilities:**

* Swimlanes: group rows by assignee, priority, or parent item.  
* Capacity indicators: per-person remaining capacity vs. assigned work.  
* Burndown/burnup sparkline: mini-chart showing sprint progress.  
* Sprint controls: start sprint, complete sprint, roll over incomplete items.  
* Daily standup mode: highlight items that changed status since yesterday.

**References**: Azure DevOps Sprint Taskboard, JIRA Sprint Board, Linear Cycles, Shortcut iterations, Pega worklist.

**Use Cases:**

* Agile sprint execution and daily standups.  
* Time-boxed work cycles with velocity tracking.  
* Iteration planning with capacity constraints.

### 22.2.4 Roadmap / Initiative View

**Description**: A strategic-level view showing long-term initiatives, their constituent projects, and progress over time. Supports timeline (horizontal bars), list (grouped cards), and board (columns by status) layouts. Designed for leadership visibility, not task-level detail.

**Key Capabilities:**

* Initiative grouping: initiatives contain projects contain milestones.  
* Progress rollup: automatic percentage based on child completion.  
* Status indicators: on-track (green), at-risk (yellow), off-track (red), paused (grey).  
* Narrative updates: periodic async status updates per project (like Linear project updates).  
* Multi-team visibility: see projects from all teams in one view.  
* Filtering: by team, lead, quarter, status, label.

**References**: Linear Initiatives/Projects, JIRA Advanced Roadmaps, Azure DevOps Delivery Plans, Productboard roadmap, Aha\! roadmap, Monday.com high-level plans.

**Use Cases:**

* Quarterly OKR tracking.  
* Product roadmap for executive review.  
* Cross-team dependency visibility.  
* Release planning across multiple streams.

## 22.3. Case & Lifecycle Management

### 22.3.1 Case Lifecycle Stage Tracker

**Description**: A horizontal progress bar showing the stages/phases of a case or entity lifecycle, with the current stage highlighted. Each stage can have sub-steps, SLA timers, and completion criteria. Supports linear and branching (conditional) stage progressions.

**Key Capabilities:**

* Visual stage bar: stages as connected nodes/segments with labels, icons, and status (pending, active, complete, skipped, error).  
* Sub-steps within stages (expand to see detail).  
* SLA overlay: time remaining or elapsed per stage, with warning/breach indicators.  
* Conditional branching: stages that only apply based on case attributes (e.g., "Escalation" stage only for high-priority cases).  
* Stage-level actions: "Complete Stage" button, approval gates.  
* History: who completed each stage and when.

**References**: Pega Case Lifecycle (Stages & Steps), Salesforce Path component, ServiceNow workflow stages, Freshdesk ticket lifecycle, Azure DevOps process states.

**Use Cases:**

* Insurance claim processing (intake → assessment → approval → payment).  
* Customer onboarding (signup → verification → setup → activation).  
* IT incident management (detection → triage → resolution → post-mortem).  
* Any entity with a defined lifecycle and stage-based progression.

### 22.3.2✅SLA Timer / Countdown Display

**Status:** built as SlaTimer, `createSlaTimer` (`components/slatimer/`, `specs/slatimer.prd.md`). The 31.5.4 incident header will use it.

**Description**: A visual countdown or elapsed-time indicator showing time remaining against a Service Level Agreement. Supports multiple SLA types per entity (first response, resolution, follow-up), color-coded urgency states, and breach notifications.

**Key Capabilities:**

* Timer display: countdown (time remaining) or elapsed (time since event).  
* Status states: within SLA (green), warning (yellow, approaching breach), breached (red), paused (grey).  
* Multiple SLA policies: different timers for different metrics on the same entity.  
* Business hours awareness: timer pauses outside business hours if configured.  
* Breach escalation: trigger notifications or workflow actions on breach.

**References**: Freshdesk SLA policies and timer display, Zendesk SLA targets, JIRA Service Management SLAs, ServiceNow SLA engine, Pega Service Level Agreements.

**Use Cases:**

* Support ticket first-response and resolution SLAs.  
* Case management compliance timers.  
* Procurement approval deadlines.  
* Any time-bound commitment tracking.

### 22.3.3 Triage / Inbox Queue

**Description**: A prioritized, filterable inbox for items requiring human attention. Items enter the queue automatically (via rules, AI, or submission) and leave via explicit triage actions (accept, reject, reassign, defer, merge). Optimized for rapid processing with keyboard shortcuts and bulk actions.

**Key Capabilities:**

* Sort by: age, priority, SLA urgency, confidence score, source.  
* Quick-triage actions: accept (move to backlog/assign), reject/close, snooze (defer for N hours), reassign, merge with existing.  
* Preview pane: see item details without opening full record (split-view or slide-out).  
* Auto-assignment rules: suggest assignee based on workload, expertise, or round-robin.  
* Keyboard-driven: up/down to navigate, single keypress to triage.  
* Badge/count on sidebar showing unprocessed items.

**References**: Linear Triage view, GitHub Notifications inbox, Freshdesk unassigned ticket queue, email inbox patterns, Pega worklist, Azure DevOps work items "Assigned to me."

**Use Cases:**

* Bug/feature request triage by engineering leads.  
* Support ticket routing and assignment.  
* AI-flagged items requiring human review (pairs with existing HITL Queue component.  
* Content moderation queues.

**Workflow use (§30)**: shows 30.2.6 Proposal Cards as its rows for batch review, with a bulk decision and per-item exceptions.

## 22.4. Automation, Agents & Policy

### 22.4.1 Snippet / Template Manager

**Description**: A CRUD interface for managing reusable text/code/command snippets with variable placeholders, categorization, search, and one-click copy/insert. Supports versioning, sharing (personal vs. team), and usage analytics.

**Key Capabilities:**

* Snippet types: text, code (with language-specific syntax highlighting), command (shell), email template, prompt template.  
* Variable placeholders: {{variable\_name}} with type hints and default values.  
* Organization: folders/categories, tags, favorites.  
* Quick search and insert: Cmd+Shift+S to search and insert at cursor.  
* Sharing: personal, team, organization scope with permission controls.  
* Usage tracking: how often each snippet is used, by whom.  
* Import/export: YAML/JSON bulk import.

**References**: VS Code Snippets, TextExpander, Raycast Snippets, Alfred, Freshdesk canned responses, Intercom saved replies, GitHub saved replies.

**Use Cases:**

* Developer command shortcuts (kubectl, git, docker commands with project-specific variables).  
* Support agent canned responses with customer-name variables.  
* Prompt template library for AI interactions (pairs with Prompt Template Manager).  
* Email templates, code boilerplate, runbook commands.

### 22.4.2 Agent Workflow Monitor (Live)

**Description**: A real-time dashboard showing the status of autonomous or semi-autonomous agent workflows. Each agent run is displayed as a card or row with current step, elapsed time, resources consumed, and action log. Supports pause/resume/cancel controls and live log streaming.

**Key Capabilities:**

* Agent run list: active, queued, completed, failed runs with key metadata.  
* Live step tracker: current step in the workflow with progress indicator (pairs with Steppable Progress).  
* Resource meters: tokens consumed, API calls made, cost accumulator.  
* Live log stream: scrolling output from the agent's actions, with level filtering (info, warning, error).  
* Human intervention: pause agent, provide input, approve/reject pending action, resume or cancel.  
* History: completed run archive with full replay/trace (pairs with Inference Trace Panel).

**References**: GitHub Actions run view, AWS Step Functions execution detail, Zapier task history, n8n execution list, LangSmith trace viewer, Anthropic Claude tool-use visualization.

**Use Cases:**

* Monitoring CI/CD pipeline agents.  
* Tracking AI coding agent progress (Claude Code, Cursor).  
* Supervising automated data processing workflows.  
* Observing multi-step agentic reasoning in production.

### 22.4.3 Policy Rule Editor

**Description**: A structured editor for defining conditional policies (access control rules, automation triggers, business rules, guardrails). Each policy is a set of IF-THEN rules with conditions (field comparisons, role checks, time ranges) and actions (allow, deny, trigger workflow, send notification, set field value).

**Key Capabilities:**

* Rule structure: IF \[conditions\] THEN \[actions\] with optional ELSE.  
* Condition builder: nested AND/OR groups with field-aware operators (reuses Query Builder pattern).  
* Action palette: allow, deny, require approval, trigger workflow, send email, set field, log event.  
* Rule ordering: priority/precedence for conflicting rules (first-match or most-specific wins).  
* Simulation mode: "What would happen if user X tried action Y?" — test rules without enforcing.  
* Version history: who changed what rule, when, with diff.  
* Scope: rules apply to entity types, user groups, or global.

**References**: Pega Decision Tables and When Rules, AWS IAM policy editor, Salesforce Validation Rules, Azure RBAC Conditional Access, Cloudflare WAF rules, OPA/Rego policy editors.

**Use Cases:**

* Access control policies: "Deny delete on production resources unless user is Admin AND request has approval."  
* Automation triggers: "When ticket priority \= Critical AND no response in 15 min, escalate to on-call."  
* Data validation rules: "Reject expense reports where amount \> $10,000 without VP approval."  
* AI guardrails: "Block agent actions that modify production data without human confirmation."

**Workflow use (§30)**: can host 30.2.1 CEL Editor for its conditions when the rules are CEL.

### 22.4.4 Decision Table

**Description**: A tabular rule editor where rows represent conditions and columns represent outcomes. Each cell contains a condition value or action result. The table evaluates top-to-bottom, matching the first (or all) applicable row(s). Simpler and more visual than the Policy Rule Editor for matrix-style decision logic.

**Key Capabilities:**

* Condition columns: field-based conditions with operators (=, \!=, \>, \<, in, between).  
* Result columns: field values, actions, or scores to apply when conditions match.  
* Evaluation mode: first-match (stop at first true row) or all-matches (apply all true rows).  
* Hit policy: unique (exactly one row matches), first (priority order), collect (all matches), rule order.  
* Test data: input a test case and see which row(s) fire, highlighted in the table.  
* Export/import as DMN (Decision Model and Notation) or CSV.

**References**: Pega Decision Tables, Camunda DMN tables, AWS CloudFormation conditions, Excel-style conditional lookup, Red Hat Decision Manager.

**Use Cases:**

* Pricing rules: based on customer tier, volume, and region, determine discount percentage.  
* Routing rules: based on ticket category and priority, determine assigned team.  
* Eligibility rules: based on applicant attributes, determine approval/denial.  
* Feature flags: based on user segment and environment, determine feature availability.

### 22.4.5 Automation Rule Builder (Event → Condition → Action)

**Description**: An event-driven rule builder for creating "when X happens, if Y is true, do Z" automations. Simpler than the full Visual Workflow Builder — designed for single-trigger, single-action rules without complex branching.

**Key Capabilities:**

* Trigger selection: entity events (created, updated, deleted, status changed, field changed, SLA breached).  
* Condition filter: optional conditions that must be true for the action to fire (reuses Query Builder pattern).  
* Action selection: send notification, change field value, assign to user/group, add tag, trigger webhook, create linked record, move to board column.  
* Delay option: execute immediately or after a delay (e.g., "30 minutes after status \= Waiting").  
* Enable/disable toggle per rule.  
* Execution log: history of when each rule fired and what it did.

**References**: JIRA Automation Rules, Linear Workflow Automations, Freshdesk Automations (Dispatch'r, Supervisor, Observer), Salesforce Flow/Process Builder (simple mode), Azure DevOps Service Hooks.

**Use Cases:**

* "When a bug is created with priority \= Critical, assign to on-call engineer and send Slack notification."  
* "When a ticket has been in state Waiting for Customer for 72 hours, send a follow-up email."  
* "When a deal moves to Closed Won, create an onboarding task in the project tracker."  
* "When a PR is merged, move the linked issue to Done."

## 22.5. Burndown, Velocity & Analytics

### 22.5.1 Burndown / Burnup Chart

**Description**: A time-series area/line chart showing work remaining (burndown) or work completed (burnup) against an ideal trajectory over a time-boxed period (sprint/cycle). Shows scope changes and helps teams assess whether they're on track.

**Key Capabilities:**

* Y-axis: story points, issue count, or hours remaining.  
* X-axis: days of the sprint/cycle.  
* Ideal line: linear ideal trajectory from start to zero (burndown) or start to total (burnup).  
* Actual line: daily actual remaining/completed.  
* Scope change indicators: vertical bars or annotations showing when scope was added/removed.  
* Projection line: extrapolated completion date based on current velocity.

**References**: Azure DevOps Sprint Burndown, JIRA Burndown Report, Linear Cycle Progress, Shortcut iteration burndown, Scrum.org burndown guidance.

**Use Cases:**

* Sprint health monitoring during daily standups.  
* Mid-sprint scope change visibility.  
* Release burn-up showing progress toward a release target.

### 22.5.2 Velocity Chart

**Description**: A bar chart showing completed work (story points, issue count, or hours) per sprint/cycle over multiple iterations. Displays average velocity as a reference line for capacity planning.

**Key Capabilities:**

* Bars: one per sprint/cycle, segmented by completed vs. incomplete.  
* Average velocity line: rolling average across recent N sprints.  
* Commitment vs. completion: show both planned and actual per sprint.  
* Tooltip: sprint name, dates, point details.  
* Configurable metric: story points, issue count, or effort hours.

**References**: JIRA Velocity Report, Azure DevOps Velocity widget, Linear Cycle insights, Shortcut velocity chart.

**Use Cases:**

* Sprint planning: "Based on our velocity, we can commit to X points."  
* Trend analysis: "Are we speeding up or slowing down?"  
* Capacity forecasting for roadmap planning.

### 22.5.3 Cumulative Flow Diagram (CFD)

**Description**: A stacked area chart showing the count of items in each workflow state over time. The width of each colored band at any point in time shows how many items are in that state. Widening bands indicate bottlenecks.

**Key Capabilities:**

* Color bands: one per workflow state (e.g., Backlog, In Progress, In Review, Done).  
* X-axis: time (days, weeks).  
* Y-axis: cumulative item count.  
* Band width \= WIP (work in progress) for that state at that time.  
* Tooltips: item counts per state on hover.  
* Interactable: click a band to filter the board/list to items in that state at that date.

**References**: Azure DevOps CFD, JIRA Cumulative Flow Diagram, Kanbanize, LeanKit.

**Use Cases:**

* Identifying bottlenecks (wide "In Review" band \= review queue piling up).  
* Measuring lead time and cycle time visually.  
* Flow efficiency analysis for process improvement.

## 22.6. Communication & Context

### 22.6.1 Mention / Autocomplete Popover

**Description**: A floating popover triggered by a prefix character (@ for users, \# for channels/tags, / for commands, {{ for variables) that provides searchable, keyboard-navigable selection of entities to insert inline.

**Key Capabilities:**

* Trigger prefixes: @ (users), \# (issues, channels, tags), / (slash commands), {{ (variables), configurable.  
* Fuzzy search with avatars, display names, and metadata.  
* Keyboard navigation: arrow keys \+ enter to select.  
* Grouping: recent, suggested, all.  
* Resolves to a linked token (not just text) — clickable to navigate to the referenced entity.

**References**: Slack @mention, GitHub issue/PR references, Linear \# issue linking, Notion @mention and /commands, Salesforce @mention.

**Use Cases:**

* @mentioning team members in comments or descriptions.  
* \#linking issues/tickets inline in notes.  
* /slash commands in chat or editors.  
* {{variable}} insertion in templates and snippets.

### 22.6.2 Rich Activity Log (Unified)

**Description**: A chronological, filterable log combining system events (status changes, field updates, assignments) with human activity (comments, mentions, attachments) in a single unified stream per entity. Each entry has an icon, actor, action description, timestamp, and optional detail expansion.

**Key Capabilities:**

* Entry types: field change (shows old → new), status transition, assignment, comment, attachment, link created, workflow trigger, AI action.  
* Filtering: by type (system vs. human), by actor, by date range.  
* Inline commenting: add a comment directly in the activity stream.  
* Relative timestamps with full datetime on hover.  
* Collapsible grouping: "5 field changes by @admin at 2:30 PM" — expand to see each.

**References**: JIRA Activity Stream, Salesforce Chatter/Activity Timeline, Azure DevOps Work Item History, Linear Activity, GitHub issue timeline, Freshdesk ticket conversation thread.

**Use Cases:**

* Complete audit trail on a work item or case.  
* Unified conversation \+ system-event view on a support ticket.  
* "What happened while I was away?" catch-up on an entity.

## 22.7. Cross-Reference: How These Components Compose

The components in these sections are designed to work together and with existing components. Here are the key composition patterns:

Record Detail Page (§22.1.4)  
├── Summary Header  
│   ├── Case Lifecycle Stage Tracker (§22.3.1)  
│   └── SLA Timer (§22.3.2)  
├── Tab: Details  
│   └── Dynamic Form Builder (§22.1.1) — driven by Custom Fields (§22.1.2)  
├── Tab: Activity  
│   └── Rich Activity Log (§22.6.2) — with Mention Popover (§22.6.1)  
├── Tab: Related  
│   └── Relationship / Link Manager (§22.1.5)  
├── Tab: Automation  
│   └── Automation Rule Builder (§22.4.5)  
└── Utility Panel (Right Dock)  
    ├── Followers widget  
    ├── Tags (Freeform & Taxonomy Tagger §13.3)  
    ├── SLA Timer (§22.3.2)  
    └── Snippet Quick-Insert (§22.4.1)

Project Management Workspace  
├── Border Layout (§21.2.1)  
│   ├── North: Tool/Action Bar (§7.1)  
│   ├── West: Multi-Level Sidebar (§15.4) — with Triage badge count  
│   ├── Center: Card Layout (§21.2.6) — switching between:  
│   │   ├── Kanban Board (§19.1) — with Work Item Cards (§22.1.3)  
│   │   ├── Backlog / Priority List (§22.2.2)  
│   │   ├── Sprint / Cycle Board (§22.2.3)  
│   │   ├── Gantt / Timeline (§22.2.1)  
│   │   └── Composite Data Grid (§5.2) — table view  
│   ├── East: Property Inspector (§19.4) — with Dynamic Form (§22.1.1)  
│   └── South: Split Layout (§21.2.10)  
│       ├── Burndown Chart (§22.5.1)  
│       └── Cumulative Flow Diagram (§22.5.3)

Policy Administration  
├── Policy Rule Editor (§22.4.3)  
│   └── Condition builder reuses Query Builder (§3.4)  
├── Decision Table (§22.4.4)  
│   └── Test mode reuses Data Diff Viewer (§4.3) for before/after  
├── Automation Rule Builder (§22.4.5)  
│   └── Action palette reuses Workflow Builder nodes (§18.1)  
└── Agent Workflow Monitor (§22.4.2)  
    └── Run detail reuses Inference Trace Panel (§9.2) \+ Steppable Progress (§2.2)

# 23\. Operations, Strategy, Change Management, Approval, Orchestration & Infrastructure

## 23.1 Background

This section identifies generic, reusable components distilled from patterns across operations and strategic program management platforms including Planview (strategic portfolio management, OKR alignment, scenario planning), Quantive/WorkBoard (OKR tracking, alignment trees, goal scoring), Asana/ClickUp (goals, portfolios, workload management), Confluence (knowledge pages, templates, spaces), Harness (pipeline orchestration, approval gates, change management), OpsLevel/Backstage (service catalogs, scorecards, developer portals), LinearB/Jellyfish/Swarmia (engineering intelligence, DORA metrics, flow metrics), Trello (automation rules, power-ups), and Zeet (infrastructure deployment, environment management).  
Sections continue from the Work Management / CRM / Agents / Policy addendum (§23).

## 23.2 Strategic Goal & OKR Management

### 23.2.1 OKR Hierarchy Tree

**Description**: A visual, navigable tree showing the hierarchical alignment of Objectives and Key Results from the organization level down through departments, teams, and individuals. Each node displays the objective title, owner, progress bar, confidence indicator, and rollup status from child key results. Supports expand/collapse, drag-and-drop re-parenting, and alignment-line overlays showing which team OKRs support which company OKRs.

**Key Capabilities:**

* Multi-level hierarchy: Company → Department → Team → Individual OKRs.  
* Per-node display: objective title, owner avatar, progress % (auto-calculated from child KRs), confidence score (on-track / at-risk / off-track), time period.  
* Alignment lines: visual connectors between child KR and parent objective it supports, including cross-team alignment (team A's KR supports team B's objective).  
* Drag-and-drop: re-parent objectives or realign KRs to different parent objectives.  
* Filtering: by team, owner, time period, status, confidence level.  
* Expand/collapse: drill down into sub-objectives and KRs or collapse to executive summary.  
* Scoring: weighted KR contribution (not all KRs contribute equally to the objective).

**Cross-References**: Reuses Tree View for hierarchical rendering. Progress indicators reuse Metric Gauge. Alignment lines similar to Dependency arrows in Gantt/Timeline Chart.

**References**: Quantive Alignment View, Planview OKR framework, WorkBoard OKR hierarchy, Betterworks goal tree, Perdoo OKR roadmap, Profit.co OKR tree, Weekdone cascading OKRs.

**Use Cases:**

* Executive review: "How do all departmental goals roll up to our company mission?"  
* Alignment audits: "Which company KRs have no team-level contributors?"  
* Quarterly OKR planning: drag-and-drop goal alignment across teams.  
* Board/investor reporting on strategic execution.

### 23.2.2 Goal Progress Dashboard

**Description**: A multi-goal dashboard showing the progress of all objectives within a selected scope (company, department, team, individual) for a time period. Each goal is rendered as a compact card or row with progress bar, confidence color, owner, due date, and delta-since-last-update indicator. Supports grid, list, and heatmap layouts.

**Key Capabilities:**

* Layout modes: card grid (compact overview), list (sortable table), heatmap (color-coded matrix by team × objective).  
* Progress bar: auto-calculated from weighted child KRs, with target overlay.  
* Confidence indicators: on-track (green), needs-attention (yellow), at-risk (red), not-started (grey) — set manually by owner or auto-computed from trajectory.  
* Delta badges: "↑12% since last check-in" or "↓5% — stalled for 2 weeks."  
* Check-in history: click to expand and see weekly check-in entries with commentary.  
* Filtering and grouping: by team, owner, status, cycle/quarter, label.  
* Scorecard view: quality score per OKR based on specificity, measurability, and alignment.

**Cross-References:** Card grid layout reuses Grid Layout Container. Heatmap layout relates to Heatmap Chart. Delta badges similar to KPI Sparkline.

**References**: Quantive OKRs Overview Dashboard, Planview outcome attainment dashboards, Asana Goals dashboard, ClickUp Goals, Monday.com objectives tracker, Lattice goals, 15Five.

**Use Cases:**

* Weekly leadership meetings: scan all company goals for status.  
* Team standups: "Which of our team OKRs need attention?"  
* Quarterly business reviews with heatmap across departments.  
* Individual performance reviews showing goal achievement history.

### 23.2.3 Scenario Planner / What-If Comparator

**Description**: A side-by-side comparison tool for evaluating alternative investment, resourcing, or prioritization scenarios. Each scenario is a configuration of variables (budget allocation, resource assignment, project inclusion/exclusion, timeline shifts) and the comparator shows the projected impact on outcomes, capacity, cost, and risk for each scenario.

**Key Capabilities:**

* Scenario creation: clone current plan as baseline, create N alternative scenarios by adjusting variables.  
* Variable sliders: budget, headcount, timeline, scope (include/exclude projects).  
* Impact projections: projected outcomes (OKR contribution), total cost, resource utilization %, risk score.  
* Side-by-side view: 2–4 scenarios displayed in parallel columns with matching rows for comparison metrics.  
* Diff highlighting: cells that differ between scenarios are highlighted.  
* Trade-off radar chart: multi-axis visualization showing scenario A vs. B across dimensions (cost, time, risk, value).  
* Save and share scenarios with stakeholders for async review.

**Cross-References:** Diff highlighting reuses Data Diff Viewer patterns. Radar chart relates to existing chart components. Side-by-side layout uses Box Layout.

**References**: Planview scenario planning & what-if analysis, Planisware scenario modeling, Aha\! scenario comparison, Productboard prioritization, Quantive strategy planning whiteboards.

**Use Cases:**

* Portfolio investment decisions: "If we fund Project A instead of B, what's the impact on Q3 OKRs?"  
* Capacity planning: "What if we hire 3 more engineers vs. outsourcing?"  
* Release planning: "What if we defer Feature X to Q4?"  
* Budget trade-offs for executive steering committees.

## 23.3 Approval & Change Management

### 23.3.1 Approval Flow Designer

**Description**: A visual editor for designing multi-step, multi-party approval workflows. Approval flows define who must approve (individuals, roles, groups), in what order (sequential, parallel, or conditional), with what criteria (unanimous, majority, any-one-of), and under what conditions the flow is triggered. The designer produces a reusable approval template that can be attached to any entity type.

**Key Capabilities:**

* Step types: human approval (user/group), automated check (script/rule), conditional gate (if field X \= Y, route to path A else B), delay timer.  
* Routing patterns: sequential (A then B then C), parallel (A and B simultaneously), conditional branching (if amount \> $10K, require VP approval).  
* Approval criteria per step: any-one-of group, majority, unanimous, minimum N approvers.  
* Delegation rules: auto-delegate to backup if primary approver is unavailable for N hours.  
* Escalation: auto-escalate to next-level if not approved within SLA.  
* Visual canvas: drag-and-drop flow designer with connectors (reuses Visual Workflow Builder canvas patterns but specialized for approval semantics).  
* Template library: save flows as reusable templates (e.g., "Standard Change Approval," "Emergency Change," "Budget Approval \> $50K").

**Cross-References:** Canvas reuses Visual Workflow Builder. Condition builder reuses Query Builder. SLA awareness connects to SLA Timer.

**References**: Harness Approval Stages (manual, Jira, ServiceNow, custom), ServiceNow Change Advisory Board workflows, Salesforce Approval Processes, Pega case approval flows, Asana approval tasks, Azure DevOps service hooks with approval gates.

**Use Cases:**

* Change Advisory Board (CAB) approvals for production deployments.  
* Budget/expense approval routing based on amount thresholds.  
* Content publishing workflows (draft → review → legal → publish).  
* Employee onboarding/offboarding approval chains.

### 23.3.2 Approval Task Card

**Description**: A compact, actionable card representing a single pending approval request. Displays the request summary, requester, urgency, due date, context preview, and prominent Approve/Reject buttons. Designed for use in approval inboxes, notification panels, and embedded approval widgets.

**Key Capabilities:**

* Request summary: entity type, title, requester avatar \+ name, submitted timestamp.  
* Context preview: key fields relevant to the decision (e.g., amount, environment, changed items) — configurable per approval type.  
* Action buttons: Approve (with optional comment), Reject (requires comment), Delegate (to another user), Request Info (returns to requester for clarification).  
* Urgency indicator: normal, high, critical — with SLA countdown if applicable.  
* Batch mode: select multiple approval cards and approve/reject in bulk.  
* Inline diff: for change approvals, show before/after comparison (links to Data Diff Viewer.  
* Audit trail link: click to see full approval history and prior decisions.

**Cross-References:** Card layout reuses Work Item Card patterns. Batch mode reuses Bulk Action Bar if defined, or standard multi-select patterns. Diff view connects to Data Diff Viewer.

**References**: Harness manual approval UI (big Approve/Reject buttons), ServiceNow approval records, Salesforce approval task component, GitHub PR review approve/request-changes, Slack interactive approval messages.

**Use Cases:**

* "My Approvals" inbox for managers with 10+ pending items.  
* Slack/Teams notification card for quick approval or rejection without opening the app.  
* Deployment gate approval before production push.  
* Document review approval cards in publishing workflows.

**Workflow use (§30)**: the base of 30.2.6 Proposal Card, which adds the plane, authorship, an evidence summary and an adjust action. It stays a separate component for approvals outside the change spine.

### 23.3.3 Change Request Tracker

**Description**: A specialized work item view for tracking change requests through their lifecycle: submission → assessment → approval → implementation → review → closure. Combines the Case Lifecycle Stage Tracker (§22.3.1) with risk assessment fields, impact analysis, rollback plan documentation, and post-implementation review.

**Key Capabilities:**

* Change types: Standard (pre-approved), Normal (requires CAB), Emergency (expedited approval with post-hoc review).  
* Risk matrix: likelihood × impact grid for change risk assessment (low/medium/high/critical).  
* Impact analysis fields: affected services, affected users, downtime window, rollback plan.  
* Stage progression: submit → assess → schedule → approve → implement → verify → close (configurable per change type).  
* Implementation window: calendar integration showing scheduled change window.  
* Post-implementation review: success/failure, lessons learned, linked incident (if any).  
* Audit trail: complete history of who approved what and when.

**Cross-References:** Stage progression reuses Case Lifecycle Stage Tracker. Risk matrix is a specialized form of Decision Table. The audit trail connects to the Rich Activity Log. Impact analysis uses Relationship / Link Manager for affected-service links.

**References**: ServiceNow Change Management, Harness change management integration (JIRA/ServiceNow tickets as pipeline gates), ITIL change management process, Freshservice change management, BMC Remedy.

**Use Cases:**

* IT change management: tracking infrastructure and application changes.  
* Production deployment change requests with CAB approval.  
* Database migration change requests with rollback plans.  
* Network/firewall change tracking with impact assessment.

**Workflow use (§30)**: keeps the change lifecycle. Its approval stage uses 30.2.6 Proposal Card, and its review uses 30.2.8 Proposal Review.

## 23.4 Orchestration & Pipeline Management

### 23.4.1 Pipeline Execution Visualizer

**Description**: A real-time visual representation of a multi-stage execution pipeline showing stages as connected nodes, current execution state per stage, elapsed/remaining time, and drill-down into step-level detail. Each stage node shows status (pending, running, succeeded, failed, skipped), with animated transitions during live execution.

**Key Capabilities:**

* Pipeline topology: stages as horizontal or vertical node chain with connectors.  
* Stage types: build, test, deploy, approval gate, manual intervention, parallel fan-out/fan-in.  
* Live status: animated running indicator, green/red/yellow/grey status per stage.  
* Parallel execution: branching paths for parallel stages, converging at sync points.  
* Matrix/loop expansion: stages that run N times (per environment, per service) shown as expandable matrix.  
* Drill-down: click a stage to see individual steps, log output, artifacts, and timing.  
* Timeline overlay: horizontal time axis showing actual duration per stage.  
* Retry/rollback controls: per-stage retry, skip, or rollback actions for failed stages.

**Cross-References:** Topology rendering relates to Visual Workflow Builder but is read-only execution view. Step detail connects to Agent Workflow Monitor (§22.4.2) for live log streaming. Timing overlay connects to Gantt/Timeline Chart (§22.2.1).

**References**: Harness Pipeline Studio execution view, GitHub Actions workflow run visualization, GitLab CI/CD pipeline graph, Azure DevOps pipeline run view, Jenkins Blue Ocean, CircleCI pipeline view, AWS CodePipeline.

**Use Cases:**

* CI/CD pipeline monitoring: watching a deployment progress through build → test → staging → production.  
* Data pipeline execution: ETL stages with dependency graph.  
* Multi-environment rollout: progressive deployment across dev → staging → prod.  
* Release train visualization: multiple service pipelines in a coordinated release.

### 23.4.2 Environment Manager

**Description**: A dashboard for managing deployment environments (dev, staging, production, etc.) and their current state. Shows which version/artifact is deployed to each environment, environment health status, recent deployment history, and actions to promote, rollback, or lock an environment.

**Key Capabilities:**

* Environment cards: one per environment showing name, tier (dev/staging/prod), deployed version, deployment timestamp, health status.  
* Version comparison: which environments are on which version, highlighting version drift.  
* Promotion flow: one-click promote from staging → production with approval gate (links to Approval Flow §23.3.1).  
* Rollback: one-click rollback to previous version with confirmation.  
* Lock/freeze: lock an environment to prevent deployments (e.g., during code freeze).  
* Health indicators: integrated health check status (healthy, degraded, down) from monitoring systems.  
* Deployment history: timeline of recent deployments per environment with success/failure.

**Cross-References:** Environment cards use Card Layout patterns. Promotion with approval connects to Approval Flow Designer (§23.3.1). Health status relates to Status Dot/Badge (§20.1). Deployment timeline relates to Rich Activity Log (§22.6.2).

**References**: Harness CD environment management, Zeet environment dashboard, AWS Elastic Beanstalk environments, Heroku pipeline (review → staging → production), Vercel deployment dashboard, Netlify deploy contexts, ArgoCD application dashboard.

**Use Cases:**

* DevOps dashboard: "What version is running in production?"  
* Release management: promote builds through environments with approval gates.  
* Incident response: quickly identify which version is deployed and rollback if needed.  
* Code freeze management: lock production during critical business periods.

### 23.4.3 Deployment Strategy Selector

D**e**scription: A configuration panel for selecting and parameterizing a deployment strategy when promoting a release. Supports common strategies (rolling, blue-green, canary, feature flag) with visual diagrams explaining each strategy and parameter inputs (traffic split percentage, health check interval, rollback threshold).

**Key Capabilities:**

* Strategy catalog: rolling update, blue-green, canary, A/B (traffic split), recreate, feature-flag controlled.  
* Visual explainer: animated diagram per strategy showing how traffic shifts between old and new versions.  
* Parameter inputs: canary (initial traffic %, increment %, interval, success criteria), blue-green (switch trigger, validation period), rolling (batch size, max unavailable).  
* Health check configuration: success threshold, failure threshold, check interval.  
* Auto-rollback rules: "If error rate \> 5% during canary, auto-rollback."  
* Strategy history: which strategy was used for past deployments, with outcomes.

**Cross-References:** Strategy selection feeds into Pipeline Execution Visualizer (§23.4.1). Auto-rollback rules reuse Automation Rule Builder (§22.4.5) pattern. Health parameters relate to SLA Timer (§22.3.2) concepts.

**References**: Harness deployment strategies (canary, blue-green, rolling), Argo Rollouts, Flagger, Istio traffic management, Spinnaker deployment pipelines, AWS CodeDeploy strategies.

**Use Cases:**

* Production deployment: choosing between canary and blue-green for a critical release.  
* Infrastructure migration: rolling update strategy with batch size controls.  
* A/B testing: traffic-split deployment for feature experimentation.  
* Standardizing deployment practices across teams.

## 23.5 Service Catalog & Infrastructure Health

### 23.5.1 Service Catalog Browser

**Description**: A searchable, filterable directory of all services, APIs, libraries, and infrastructure components in the organization. Each entry shows name, description, owner (team), tier (critical/standard/experimental), tech stack, lifecycle status (active/deprecated/sunset), and links to documentation, repos, and dashboards.

**Key Capabilities:**

* Entity types: services, APIs, libraries, ML models, databases, infrastructure components (configurable).  
* Search: full-text search across names, descriptions, tags, and tech stack.  
* Filtering: by team, tier, lifecycle status, tech stack, domain/system, compliance status.  
* Detail view: owner, description, dependencies (upstream/downstream), repositories, documentation links, on-call contacts, recent deployments, health status.  
* Dependency graph: visualize service-to-service dependencies (links to Dependency Topology §23.5.4).  
* Metadata extensibility: custom properties per entity type (cost center, data classification, SLA tier).  
* Ownership clarity: every service has a designated team owner, with escalation contacts.

**Cross-References:** Search and filtering reuse Search Input (§13.5) and Faceted Filter Panel (§13.1). Detail view follows Record Detail Page (§22.1.4) composable pattern. Dependency graph links to new Dependency Topology (§23.5.4). Metadata extends Custom Field Definition Manager (§22.1.2).

**References**: OpsLevel Service Catalog, Backstage Software Catalog, Cortex service catalog, Port.io software catalog, Datadog Service Catalog, Spotify Backstage.

**Use Cases:**

* Developer onboarding: "What services does our team own and where's the documentation?"  
* Incident response: "Who owns this service and who's on call?"  
* Architecture review: "What services use this deprecated library?"  
* Compliance audit: "Which services handle PII and are they compliant?"

### 23.5.2 Service Scorecard

**Description**: A report-card-style view for a single service showing its compliance with organizational standards across multiple dimensions (security, reliability, documentation, observability, ownership). Each dimension has a set of automated checks, and the scorecard shows pass/fail per check with an overall maturity level.

**Key Capabilities:**

* Dimensions/categories: security (e.g., SAST enabled, secrets scanned), reliability (e.g., health checks configured, SLO defined), documentation (e.g., README exists, API docs current), observability (e.g., logging, tracing, alerting configured), ownership (e.g., team assigned, on-call rotation set).  
* Checks per dimension: automated boolean checks (pass/fail) with evidence links.  
* Maturity levels: Bronze, Silver, Gold, Platinum (or custom) based on check thresholds.  
* Progress tracking: maturity level over time — "This service went from Bronze to Silver in Q2."  
* Comparison: compare scorecard across services within a team.  
* Campaign integration: link scorecard checks to improvement campaigns (e.g., "Migrate all services to Node 20").

**Cross-References:** Check results display reuses status indicators from Status Dot/Badge (§20.1). Progress tracking over time connects to Trend Chart concepts. Campaign integration links to Roadmap/Initiative View (§22.2.4).

**References**: OpsLevel Scorecards & Checks (80+ out-of-box checks), Cortex Scorecards, Backstage TechDocs \+ Scorecards, Port.io Scorecards, Spotify's golden path checks.

**Use Cases:**

* Platform team: "How many of our services meet Gold standard?"  
* Security audit: "Which services fail the secrets-scanning check?"  
* Tech debt reduction: tracking migration progress across all services.  
* Engineering all-hands: leaderboard of team scorecard improvements.

### 23.5.3 Resource Capacity Planner

**Description**: A visual planning tool showing resource (people, budget, or compute) allocation across projects, teams, or time periods. Displays capacity as horizontal bars with fill levels indicating utilization percentage. Highlights over-allocation (red) and under-allocation (grey) to help balance workloads.

**Key Capabilities:**

* Resource types: people (by team/individual/skill), budget (by cost center), compute (by environment/cluster).  
* Time axis: weeks, months, or quarters.  
* Allocation bars: per resource/team, showing committed capacity vs. available capacity.  
* Over/under indicators: color-coded (red \= over 100%, yellow \= 80–100%, green \= healthy, grey \= under-utilized).  
* Drag-to-allocate: drag a project allocation block onto a resource row to assign capacity.  
* Scenario mode: create hypothetical allocations to evaluate feasibility before committing (links to Scenario Planner §23.2.3).  
* Roll-up views: aggregate by team, department, or skill group.  
* Integration: pulls assignments from Sprint/Cycle Board (§22.2.3) and Backlog (§22.2.2).

**Cross-References:** Time-axis visualization relates to Gantt/Timeline Chart (§22.2.1). Over-allocation highlighting connects to capacity indicators in Sprint/Cycle Board (§22.2.3). Scenario mode links to Scenario Planner (§23.2.3).

**References**: Planview resource and capacity planning, Asana Workload view, ClickUp Workload view, Monday.com resource management, Smartsheet resource management, Microsoft Project resource leveling, Tempo Planner for Jira.

**Use Cases:**

* Sprint planning: "Is team X over-allocated for next sprint?"  
* Quarterly planning: balancing headcount across strategic initiatives.  
* Hiring decisions: identifying sustained over-allocation as a signal to hire.  
* Budget allocation: distributing budget across projects within constraints.

### 23.5.4 ✅ Dependency Topology Map

**Description**: An interactive, zoomable graph visualization showing the dependency relationships between services, components, or projects. Nodes represent entities, edges represent dependency type (calls, depends-on, blocks, data-flow). Supports grouping by team/domain, highlighting critical paths, and tracing impact of a single node failure.

**Key Capabilities:**

* Graph layout: force-directed, hierarchical, or radial layouts (user-selectable).  
* Node metadata: name, owner, health status, tier — shown on hover or in side panel.  
* Edge types: runtime dependency (API call), build dependency (library), data flow, blocking dependency — each with distinct line style.  
* Impact analysis: click a node → highlight all downstream dependents (blast radius).  
* Critical path: highlight the longest dependency chain or most-depended-upon services.  
* Grouping: cluster nodes by team, domain, or system boundary with visual enclosures.  
* Health overlay: color nodes by health status (healthy/degraded/down) for real-time ops view.  
* Filtering: show only N-degree neighbors of a selected node to reduce complexity.

**Cross-References:** Graph rendering relates to Node-Edge Diagram concepts. Impact analysis relates to Relationship / Link Manager (§22.1.5). Health overlay connects to Service Scorecard (§23.5.2). Grouping uses visual clustering.

**References**: OpsLevel dependency visualization, Backstage System Model, Datadog Service Map, AWS X-Ray service map, Dynatrace Smartscape, PagerDuty service graph, Istio service mesh visualization.

**Use Cases:**

* Incident response: "If service X goes down, what else is affected?" (blast radius analysis).  
* Architecture review: identifying circular dependencies or overly coupled services.  
* Change impact assessment: before deploying to service X, see all downstream consumers.  
* Onboarding: understanding how services connect in the architecture.

## 23.6 Engineering Intelligence & Flow Metrics

### 23.6.1 DORA Metrics Dashboard

**Description**: A dedicated dashboard displaying the four DORA (DevOps Research and Assessment) metrics that measure software delivery performance: Deployment Frequency, Lead Time for Changes, Change Failure Rate, and Mean Time to Recovery. Each metric is displayed as a current value with trend line and benchmark comparison (elite, high, medium, low performer bands).

**Key Capabilities:**

* Four metric cards: one per DORA metric with current value, trend sparkline, and performance band color.  
* Performance bands: Elite, High, Medium, Low (from DORA research) — metric value auto-categorized and color-coded.  
* Trend over time: line chart showing metric value over weeks/months with moving average.  
* Team selector: view metrics for a specific team or aggregate across the organization.  
* Drill-down: click a metric to see contributing data (e.g., individual deployments for deployment frequency, individual incidents for MTTR).  
* Comparison: side-by-side team comparison or benchmark against industry.  
* Correlation view: plot two metrics against each other (e.g., deployment frequency vs. change failure rate) to identify trade-offs.

**Cross-References:** Metric cards reuse Metric Gauge (§10.1) and KPI Sparkline (§10.2). Trend charts reuse existing chart components. Team comparison layout uses Box Layout (§21.2).

**References**: LinearB DORA metrics dashboard (free tier), Jellyfish delivery metrics, Swarmia DORA \+ SPACE metrics, Sleuth DORA tracker, Cortex DORA scorecards, Google Cloud DORA quick check, Datadog DORA metrics.

**Use Cases:**

* Engineering leadership: weekly review of delivery performance.  
* Continuous improvement: tracking DORA metrics after process changes.  
* Team health assessment: identifying teams that may need support.  
* Executive reporting: demonstrating engineering performance trends.

### 23.6.2 Cycle Time Breakdown Chart

**Description**: A segmented bar or funnel chart showing the breakdown of end-to-end cycle time into its constituent phases: coding time, pickup time (waiting for review), review time, merge time, and deployment time. Each segment's width represents the average duration spent in that phase, revealing bottleneck phases.

**Key Capabilities:**

* Phases: coding → pickup (wait for first review) → review → merge → deploy (configurable).  
* Visualization: horizontal stacked bar (each segment \= phase duration) or vertical funnel.  
* Bottleneck highlighting: the widest segment (longest phase) is highlighted as the bottleneck.  
* Percentile bands: show p50, p75, p90 cycle times to understand distribution, not just average.  
* Time filter: last 7 days, 30 days, 90 days, custom range.  
* Team/repo filter: break down by team, repository, or PR size.  
* Trend: compare this period's breakdown to the previous period — "Review time increased by 40%."

**Cross-References:** Segmented bar visualization is a specialized chart. Bottleneck identification concept relates to Cumulative Flow Diagram (§22.5.3). Percentile distribution could use box-plot or histogram sub-components.

**References**: LinearB cycle time analytics, Sleuth cycle time breakdown, Swarmia development cycle time, Jellyfish workflow efficiency, GitHub Copilot Metrics (coding time), Pluralsight Flow (formerly GitPrime) cycle time.

**Use Cases:**

* Process optimization: "Our biggest bottleneck is pickup time — PRs wait too long for first review."  
* Review process improvement: tracking the impact of adding more reviewers.  
* Team retrospectives: data-driven discussion of where time is spent.  
* Setting working agreements: "First review within 4 hours."

### 23.6.3 Investment Allocation Tracker

**Description**: A visualization showing how engineering effort is distributed across work categories: features (new value), maintenance (keeping things running), tech debt (paying down past shortcuts), and bugs (fixing defects). Displayed as a time-series stacked area/bar chart or a current-period pie/donut chart.

**Key Capabilities:**

* Categories: new features, maintenance, tech debt, bugs/defects, operational toil (configurable).  
* Visualization modes: stacked bar (over time), pie/donut (current period), table with percentages.  
* Source data: derived from issue labels/types in work tracking systems (JIRA/Linear issue types → categories).  
* Target vs. actual: overlay target allocation (e.g., "60% features, 20% debt, 10% maintenance, 10% bugs") against actual.  
* Drill-down: click a category to see the specific work items comprising that allocation.  
* Team comparison: compare allocation across teams to identify teams drowning in operational toil.  
* Trend: "Tech debt allocation has been increasing for 3 consecutive quarters."

**Cross-References:** Stacked area chart relates to Cumulative Flow Diagram (§22.5.3) rendering. Pie/donut chart is a standard chart component. Target overlay lines reuse Burndown (§22.5.1) ideal-line pattern.

**References**: Jellyfish engineering investment tracking, Planview investment allocation, LinearB resource allocation, Swarmia business outcomes module, Haystack investment breakdown, Faros engineering metrics.

**Use Cases:**

* Engineering leadership: "Are we spending enough on tech debt reduction?"  
* Board reporting: "70% of engineering effort is on new product features."  
* Quarterly planning: adjusting allocation targets based on strategic priorities.  
* Team health: identifying teams spending \>40% on bugs as a quality signal.

## 23.7 Knowledge & Collaboration

### 23.7.1 Knowledge Page Editor (Structured Wiki)

**Description**: A block-based, rich-text page editor for creating structured knowledge documents (runbooks, RFCs, ADRs, how-to guides, meeting notes). Supports a hierarchy of pages (spaces → sections → pages), templates for common document types, version history, collaborative editing, and inline commenting.

**Key Capabilities:**

* Block types: headings, paragraphs, code blocks (with syntax highlighting), tables, images, callouts (info, warning, tip), embedded diagrams, file attachments, @mentions, task lists.  
* Page hierarchy: spaces (top-level containers) → sections → pages → sub-pages.  
* Templates: pre-defined structures for common document types (RFC, ADR, runbook, meeting notes, post-mortem, sprint retrospective).  
* Version history: full diff between versions, with restore capability.  
* Collaborative editing: real-time multi-user editing with cursors and presence indicators.  
* Inline comments: select text → add comment thread → resolve when addressed.  
* Search: full-text search across all pages with snippet previews.  
* Permissions: per-space and per-page access control (view, edit, admin).

**Cross-References:** Rich text editing relates to mention/autocomplete popover (§22.6.1). Task lists integrate with work item creation. Page hierarchy uses Tree View (§6.1) for navigation. Version diff uses Data Diff Viewer (§4.3).

**References**: Confluence spaces and pages, Notion page hierarchy, GitBook documentation, Slite team wiki, Nuclino, Outline wiki, Coda documents, Almanac, Slab.

**Use Cases:**

* Engineering runbooks: step-by-step operational procedures.  
* Architecture Decision Records (ADRs): documenting decisions with context and rationale.  
* RFCs: request-for-comments documents with inline review.  
* Sprint retrospective notes with action item task lists.  
* Onboarding guides for new team members.

### 23.7.2 Status Update / Check-In Composer

**Description**: A structured form for composing and publishing periodic status updates on projects, initiatives, or OKRs. The form prompts for key fields (overall status, summary, highlights, risks/blockers, next steps) and publishes to a feed where stakeholders can react and comment. Designed to replace "status update meetings" with async written updates.

**Key Capabilities:**

* Status selector: on-track (green), at-risk (yellow), off-track (red), paused (grey), completed (blue).  
* Structured sections: summary (2–3 sentences), highlights (what went well), risks & blockers, next steps, metrics snapshot.  
* Metrics snapshot: auto-pull current KR progress, sprint burndown, or key metrics.  
* Publishing: posts to project's status feed, sends notifications to followers.  
* History: chronological timeline of all status updates for the project.  
* Templates: per-project-type templates (sprint update, initiative update, executive briefing).  
* Reactions and comments: stakeholders can react (👍, ⚠️, 🔥) or add threaded comments.

**Cross-References:** Status feed is a specialized form of Rich Activity Log (§22.6.2). Metrics snapshot pulls from Goal Progress Dashboard (§23.2.2). Comment threads use existing comment/discussion patterns.

**References**: Linear Project Updates, Asana Status Updates, Monday.com project updates, Basecamp check-ins, Range.co check-ins, Lattice updates, Quantive OKR check-ins.

**Use Cases:**

* Weekly project updates: async alternative to status meetings.  
* OKR check-ins: "Here's where we are on KR-3 this week."  
* Executive reporting: initiative leads post monthly updates, executives browse feed.  
* Remote team coordination: written status updates across time zones.

### 23.7.3 Runbook / Playbook Runner

**Description**: An interactive, step-by-step guided execution view for operational runbooks or playbooks. Renders a runbook document as a checklist of steps, where each step can be marked done, skipped, or failed. Supports embedded commands (copy-to-clipboard shell commands), verification checks, timer steps, and escalation links. Designed for incident response, deployment verification, and operational procedures.

**Key Capabilities:**

* Step rendering: ordered list of steps, each with description, expected outcome, and action controls.  
* Step types: manual check (checkbox), command (copy-to-clipboard), verification (automated check with pass/fail), timer (wait N minutes), decision (if/else branch), escalation (link to on-call or runbook section).  
* Progress tracking: overall completion %, elapsed time, current step highlight.  
* Execution log: who completed each step, when, with optional notes.  
* Branching: conditional steps ("If health check fails, go to Rollback section").  
* Collaborative: multiple operators can work on the same runbook instance simultaneously.  
* Runbook library: browse and launch from a catalog of approved runbooks.

**Cross-References:** Step progression relates to Steppable Progress (§2.2). Checklist rendering relates to the Checklist component if defined. Execution log connects to Rich Activity Log (§22.6.2). Command embedding relates to Snippet/Template Manager (§22.4.1) for command snippets.

**References**: PagerDuty Runbook Automation, Rundeck, Transposit incident runbooks, Shoreline.io, Confluence runbook templates (but non-interactive), OpsLevel Actions, FireHydrant runbooks.

**Use Cases:**

* Incident response: executing a pre-defined playbook during a P1 incident.  
* Deployment verification: post-deploy checklist (smoke tests, monitoring checks).  
* Onboarding: guided setup procedures for new developer environments.  
* Compliance: auditable execution of regulated operational procedures.

## 23.8 Cross-Reference: How These Components Compose

Strategic Planning Workspace  
├── Border Layout (§21.2.1)  
│   ├── North: Goal Period Selector (Q1 2026, Q2 2026...)  
│   ├── West: OKR Hierarchy Tree (§23.2.1) — navigable sidebar  
│   ├── Center: Card Layout (§21.2.6) — switching between:  
│   │   ├── Goal Progress Dashboard (§23.2.2) — heatmap view  
│   │   ├── Scenario Planner (§23.2.3) — side-by-side comparison  
│   │   ├── Resource Capacity Planner (§23.5.3) — allocation bars  
│   │   └── Investment Allocation Tracker (§23.6.3) — spend breakdown  
│   └── East: Status Update Feed (§23.7.2) — async project updates

DevOps / Release Management Console  
├── Split Layout (§21.2.10)  
│   ├── Left Pane: Pipeline Execution Visualizer (§23.4.1)  
│   │   ├── Stage nodes with live status  
│   │   ├── Approval Gate stages → Approval Task Card (§23.3.2)  
│   │   └── Deployment stages → Deployment Strategy Selector (§23.4.3)  
│   └── Right Pane: Tabbed View  
│       ├── Tab: Environments → Environment Manager (§23.4.2)  
│       ├── Tab: Services → Service Catalog Browser (§23.5.1)  
│       │   └── Detail → Service Scorecard (§23.5.2)  
│       ├── Tab: Dependencies → Dependency Topology Map (§23.5.4)  
│       └── Tab: Metrics → DORA Metrics Dashboard (§23.6.1)  
│           └── Drill-down → Cycle Time Breakdown (§23.6.2)

Change Management Flow  
├── Change Request Tracker (§23.3.3)  
│   ├── Stage: Submit → Dynamic Form (§22.1.1) with impact fields  
│   ├── Stage: Assess → Risk matrix \+ Dependency Topology (§23.5.4) impact blast radius  
│   ├── Stage: Approve → Approval Flow Designer (§23.3.1) drives approval chain  
│   │   └── Approvers see → Approval Task Cards (§23.3.2)  
│   ├── Stage: Implement → Pipeline Execution Visualizer (§23.4.1)  
│   │   └── Deployment → Deployment Strategy Selector (§23.4.3)  
│   ├── Stage: Verify → Runbook / Playbook Runner (§23.7.3) post-deploy checks  
│   └── Stage: Close → Rich Activity Log (§22.6.2) full audit trail

Operational Knowledge Hub  
├── Multi-Level Sidebar (§15.4) — space/section/page tree  
├── Center: Knowledge Page Editor (§23.7.1)  
│   ├── Embedded: Snippet Manager (§22.4.1) — command snippets in runbooks  
│   ├── Embedded: Mention Popover (§22.6.1) — @people, \#issues  
│   └── Embedded: Mermaid/Diagram rendering (from diagramming tools)  
├── Right Panel: Page metadata  
│   ├── Version history (Data Diff Viewer §4.3)  
│   ├── Inline comments thread  
│   └── Related pages / linked work items (Relationship Manager §22.1.5)

# 24\. Log Console & Enterprise Engagement

## 24.1 Background

This section adds a streaming log console component and enterprise social/engagement components (internal & external) inspired by Yammer/Viva Engage, Workplace by Meta, Salesforce Chatter, Slack, and Microsoft Teams community features. Sections continue from the previous sections.

**Note on Split Pane:** A side-by-side split pane is already covered as Split Layout Container in the Layout Containers addendum. It supports horizontal/vertical splits, draggable dividers, min/max constraints, collapsible panes, nested splits, and size persistence — fully sufficient for side-by-side work.

## 24.2 Developer & Operations Tooling

### 24.2.1✅Log Console

**Description**: A high-performance, streaming log display component that renders structured JSON log lines in a scrollable, color-coded view. Designed for real-time tailing with a fixed-size ring buffer (FIFO eviction when limit is reached). Supports level-based coloring, filtering by log level or search text, timestamp formatting, and auto-scroll with manual scroll-lock.

**Key Capabilities:**

* Log line rendering: Each line shows timestamp, log level badge (colored: grey=TRACE, blue=DEBUG, green=INFO, yellow=WARN, red=ERROR, magenta=FATAL), source/logger name, and message text. Long messages wrap or truncate with expand-on-click.  
* Ring buffer: Configurable max line count (e.g., 5,000 or 50,000 lines). When buffer is full, oldest lines are evicted (FIFO). Memory-efficient — only DOM-renders visible lines (virtual scrolling).  
* Level filtering: Toggle buttons or dropdown to show/hide specific log levels (e.g., show only WARN+ERROR). Filters apply instantly without re-fetching.  
* Text search: Incremental search field that highlights matching lines and provides prev/next match navigation. Supports regex option.  
* Auto-scroll / scroll-lock: Auto-scrolls to bottom as new lines arrive. When user scrolls up manually, auto-scroll pauses (with a "↓ New logs" badge to resume). Resumes on click or when user scrolls back to bottom.  
* Structured data expansion: If a log line contains structured JSON fields beyond the standard ones (e.g., requestId, userId, duration), clicking the line expands to show all fields in a formatted key-value view.  
* Copy & export: Copy selected lines to clipboard. Export visible (filtered) lines to JSON or plain text.  
* Timestamp formatting: Relative ("2s ago"), absolute ("14:32:05.123"), or ISO-8601. User-togglable.  
* Line wrapping toggle: Wrap long lines vs. horizontal scroll.  
* Clear: Button to clear the buffer manually.

**Configuration Properties:**

* maxLines — ring buffer size (default: 10,000).  
* levels — array of log levels to display (default: all).  
* searchText — initial search filter.  
* autoScroll — whether to tail (default: true).  
* timestampFormat — 'relative' | 'absolute' | 'iso'.  
* wrapLines — boolean (default: true).  
* onLine — callback for each new log line (for external processing).  
* colorScheme — mapping of level → color (overridable, defaults to standard: DEBUG=blue, INFO=green, WARN=yellow, ERROR=red).

**Cross-References**: Virtual scrolling for performance relates to Composite Data Grid (§5.2) virtualization. Structured field expansion similar to JSON viewer in Inference Trace Panel (§9.2). Search highlighting reuses Search Input (§13.5) patterns. The Log Console is a natural child component within the Agent Workflow Monitor (§22.4.2), Pipeline Execution Visualizer (§23.4.1), and Runbook/Playbook Runner (§23.7.3).

**References**: Browser DevTools Console, Docker docker logs \--follow, Datadog Log Tail, AWS CloudWatch Logs Insights live tail, Grafana Loki log viewer, Kibana Discover, Seq structured log viewer, VS Code Output/Terminal panel, Heroku heroku logs \--tail.

**Use Cases:**

* Agent workflow monitoring: tailing live output from an AI agent's execution.  
* CI/CD pipeline stage logs: viewing build or deployment output.  
* Application debugging: streaming structured logs from a running service.  
* Infrastructure monitoring: tailing system logs with level filtering.  
* Embedded in Dock Layout (§21.2.9) as a bottom panel, IDE-style.

## 24.3 Enterprise Engagement & Social

### 24.3.1 Social Post Composer

**Description**: A rich-text post creation component for enterprise social feeds. Supports text with formatting, @mentions, \#hashtags, image/file attachments, embedded polls, and audience targeting (all-company, specific group/channel, or external community). The composer adapts to post type: standard update, question, praise/recognition, announcement, or poll.

**Key Capabilities:**

* Post types: Standard update (text \+ media), Question (flagged for answers, best-answer marking), Announcement (pinnable, highlighted), Praise/Recognition (select recipient \+ badge), Poll (question \+ 2–6 options with optional deadline).  
* Rich text: Bold, italic, links, bulleted lists, code inline. Not full document editing — intentionally lightweight.  
* @mentions: Users, teams, groups — triggers notification to mentioned parties. Reuses Mention/Autocomplete Popover (§22.6.1).  
* \#topics / hashtags: Tag posts with topics for discoverability and feed filtering.  
* Attachments: Images (inline preview), files (download card), links (auto-preview with Open Graph card).  
* Audience selector: Post to: Everyone, specific Group/Channel, specific Team, or External Community (if enabled).  
* Scheduling: Post now or schedule for a future date/time.  
* Draft auto-save.

**Cross-References**: @mentions reuse Mention/Autocomplete Popover (§22.6.1). Rich text is a simplified subset of Knowledge Page Editor (§23.7.1). File attachments reuse existing upload patterns. Audience selector is a specialized dropdown.

**References**: Yammer/Viva Engage post composer, Workplace by Meta post creation, Salesforce Chatter publisher, Slack message composer (adapted for social feed), Microsoft Teams community posts, Basecamp message board.

**Use Cases:**

* Company-wide announcements from leadership.  
* Team praise/recognition ("Kudos to @alice for shipping the migration\!").  
* Quick polls for team decisions ("Which date works for the offsite?").  
* Questions posted to a community of practice ("How are others handling X?").  
* External community posts for customer engagement or partner communication.

### 24.3.2 Social Feed

**Description**: A chronological or algorithmically-ranked feed of social posts, displaying each post as a card with author, timestamp, content, attachments, engagement metrics (likes, comments, shares), and inline action buttons. Supports infinite scroll, real-time updates for new posts, and multiple feed scopes (all-company, group, topic, user profile).

**Key Capabilities:**

* Post card rendering: Author avatar \+ name \+ role/title, relative timestamp, post body (with read-more truncation for long posts), attachment previews, poll widget (if poll type), and praise badge (if recognition type).  
* Engagement actions: Like/react (thumbs-up or emoji reaction set), Comment (inline thread), Share/repost (to another group or as a new post with attribution), Bookmark/save.  
* Reactions: Configurable reaction set (like, celebrate, support, insightful, curious, or custom emoji).  
* Feed scopes: All company, Following (people/topics I follow), Group/channel-specific, Topic/hashtag, User profile (posts by a specific person).  
* Sorting: Newest first (chronological), Top (by engagement), or Recommended (algorithmic relevance).  
* Real-time: New posts appear at top with "N new posts" banner (click to load), or auto-insert.  
* Pinned posts: Admins can pin announcements to the top of a feed.  
* Moderation indicators: Flagged-for-review badge, admin-removed placeholder.  
* Infinite scroll with load-more.

**Cross-References:** Post cards are a specialized variant of Work Item Card (§22.1.3) optimized for social content. Comment threads relate to Commenting & Annotation Overlay (§17.2). Feed pagination uses existing infinite-scroll patterns. Real-time updates relate to Activity Feed (§11.2) but with richer social engagement.

**References**: Yammer/Viva Engage home feed, Workplace by Meta News Feed, Salesforce Chatter feed, LinkedIn feed, Microsoft Teams community feed, Basecamp message board, Discourse topic list.

**Use Cases:**

* Company-wide social feed for organizational communication.  
* Team/group channels for project-specific discussions.  
* Topic-based feeds (e.g., \#engineering, \#product, \#remote-work).  
* External customer community forums.  
* Employee recognition feed aggregating all praise posts.

### 24.3.3 Poll / Survey Widget

**Description**: An inline, embeddable poll component that can be placed within social posts, knowledge pages, or standalone. Supports single-choice, multiple-choice, and ranked-choice poll types. Shows real-time results after voting with bar-chart visualization of responses.

**Key Capabilities:**

* Poll types: Single choice (radio), multiple choice (checkbox), ranked choice (drag-to-rank).  
* Options: 2–10 options, each with text label and optional image/emoji.  
* Voting: One vote per user (configurable: anonymous or attributed).  
* Results display: Horizontal bar chart showing percentage per option, total vote count, and winning option highlight. Results shown after voting or after deadline (configurable: instant results vs. results-after-close).  
* Deadline: Optional close date/time after which voting is disabled.  
* Inline embedding: Renders within a social post card, knowledge page, or as a standalone widget.  
* Edit/close controls: Author can edit options (before any votes), close early, or extend deadline.

**Cross-References**: Embeds within Social Post Composer (§24.3.1) and Social Feed (§24.3.2). Can also embed in the Knowledge Page Editor (§23.7.1). The results bar chart is a simplified horizontal bar.

**References**: Yammer polls, Slack polls (Polly integration), Microsoft Teams Polls app, LinkedIn polls, Workplace by Meta polls, Google Forms (lightweight mode), Strawpoll.

**Use Cases:**

* Team decision-making: "Which framework should we adopt?"  
* Company pulse: "How satisfied are you with the new remote work policy?"  
* Sprint retrospectives: voting on action items.  
* External community: customer preference surveys.

### 24.3.4 Praise / Recognition Card

**Description**: A visually distinctive card for peer-to-peer or manager-to-employee recognition. Displays the giver, receiver(s), recognition badge/category (e.g., "Innovation," "Teamwork," "Customer Hero"), message, and optional link to the work being recognized. Designed to be celebratory — uses color, iconography, and optional confetti animation.

**Key Capabilities:**

* Badge categories: Configurable set of recognition types with icon and color (e.g., 🚀 Innovation, 🤝 Teamwork, ⭐ Above & Beyond, 💡 Problem Solver, 🎯 Goal Crusher).  
* Giver & receiver(s): Displays both with avatars. Supports multiple recipients.  
* Message: Short praise message from the giver.  
* Linked work: Optional link to the project, issue, or deliverable being recognized.  
* Engagement: Others can add reactions (celebrate, applaud) and comments.  
* Feed integration: Appears in Social Feed (§24.3.2) with visual distinction from regular posts.  
* Points/gamification (optional): Configurable point value per recognition, with leaderboards.  
* Celebration animation: Optional confetti or sparkle animation on first view.

**Cross-References:** Renders as a specialized card within Social Feed (§24.3.2). Reactions reuse the Social Feed reaction system. Badge categories are managed via admin configuration (similar to Custom Field Definition Manager §22.1.2 option lists).

**References**: Yammer Praise, Bonusly, Lattice Recognition, 15Five High Fives, Slack Kudos bots, Microsoft Teams Praise app, Workday Peakon recognition, Culture Amp Shoutouts.

**Use Cases:**

* Peer recognition: "@bob, thanks for staying late to fix the deploy — 🚀 Above & Beyond\!"  
* Manager kudos: recognizing team members during sprint review.  
* Company values reinforcement: badge categories mapped to company values.  
* Quarterly recognition summary: aggregate praise received per person.

### 24.3.5 Announcement Banner (Targeted)

**Description**: A contextual, targeted announcement component that displays important messages to specific audiences within the social platform or application. More sophisticated than the existing System Banner (§7.3) — supports rich content, audience targeting, scheduling, read-tracking, and acknowledgment requirements.

**Key Capabilities:**

* Content: Rich text body (short — 2-3 paragraphs max), optional image/video, call-to-action button.  
* Targeting: All users, specific groups/teams, specific roles, specific locations, or custom audience segments.  
* Placement: Top of social feed (pinned), in-app banner bar, or dedicated announcements channel.  
* Scheduling: Publish immediately, schedule for future date, or set active window (show from date A to date B).  
* Acknowledgment: Optional "I've read this" button with tracking of who has/hasn't acknowledged.  
* Priority levels: Informational (blue), important (yellow), critical (red), celebration (purple).  
* Read tracking: Admin dashboard showing read/acknowledged rate per audience segment.  
* Archive: Past announcements accessible in an announcement history view.

**Cross-References:** Extends System Banner (§7.3) with targeting and acknowledgment. Places within Social Feed (§24.3.2) as pinned content. Read tracking could surface in Goal Progress Dashboard (§23.2.2) style metrics.

**References**: Yammer announcements, Viva Engage featured conversations, Workplace by Meta important posts, Microsoft Teams channel announcements, Slack channel topic/announcements, SharePoint news, Staffbase employee communications.

**Use Cases:**

* Company-wide policy updates requiring employee acknowledgment.  
* IT maintenance window notifications targeted to affected teams.  
* Product launch announcements to customer-facing teams.  
* External community announcements (new features, events).  
* Emergency communications with read-receipt tracking.

## 24.4 Cross-Reference: How These Components Compose

Enterprise Engagement Platform  
├── Border Layout (§21.2.1)  
│   ├── North: Announcement Banner Targeted (§24.3.5) — critical/pinned  
│   ├── West: Multi-Level Sidebar (§15.4)  
│   │   ├── Home Feed  
│   │   ├── Groups (Engineering, Product, All-Company...)  
│   │   ├── Topics (\#launch, \#kudos, \#ask-anything...)  
│   │   └── My Profile  
│   ├── Center:  
│   │   ├── Top: Social Post Composer (§24.3.1)  
│   │   │   ├── Post type selector (Update, Question, Praise, Poll, Announcement)  
│   │   │   ├── Rich text with @Mentions (§22.6.1)  
│   │   │   └── Inline Poll / Survey Widget (§24.3.3)  
│   │   └── Below: Social Feed (§24.3.2)  
│   │       ├── Post cards with reactions, comments, shares  
│   │       ├── Praise / Recognition Cards (§24.3.4) — visually distinct  
│   │       └── Pinned Announcement posts  
│   └── East: Contextual sidebar  
│       ├── Trending topics  
│       ├── Recent praise leaderboard  
│       └── Upcoming polls

Agent / Pipeline Monitoring Panel (using existing layouts)  
├── Dock Layout (§21.2.9)  
│   ├── Center: Agent Workflow Monitor (§22.4.2) or Pipeline Visualizer (§23.4.1)  
│   ├── Bottom dock panel: Log Console (§24.2.1) — tailing live output  
│   │   ├── Level filter: \[DEBUG\] \[INFO\] \[WARN\] \[ERROR\]  
│   │   ├── Search box with regex  
│   │   └── Auto-scroll with "↓ 47 new lines" badge  
│   └── Right dock panel: Property Inspector (§19.4) — selected step details

Side-by-Side Work (existing Split Layout §21.2.10)  
├── Split Layout (§21.2.10, horizontal)  
│   ├── Left pane: Knowledge Page Editor (§23.7.1) — writing a runbook  
│   └── Right pane: Log Console (§24.2.1) — testing commands against live logs  
│   (divider draggable, both panes independently scrollable)

### 24.4.1 Note: Split Pane Coverage

For side-by-side work, Split Layout Container (§21.2.10) is the designated component. It supports:

* Horizontal or vertical split direction.  
* Draggable dividers with min/max size constraints.  
* Collapsible panes (double-click divider or API).  
* Nested splits (split within a split).  
* Size persistence across sessions.

**Example composition for side-by-side work:** Split Layout (horizontal) → \[Left: any component\] | \[Right: any component\]. This is the pattern used by VS Code editor splits, email clients (list | reading pane), and documentation tools (editor | preview). No additional component is needed — §21.2.10 is the building block, and any two components can be placed in its panes.

# 25\. Smart Text Input Engine

## 25.1 Background

This section specifies a non-UI behavioral component — the Smart Text Input Engine (STIE). Unlike all previous components in the library which are visual, the STIE is a composable middleware layer that enriches any text input element with trigger-based inline references, formulas, and commands. It is designed to be attached to plain text inputs, textareas, rich text editors, and markdown editors — but never to structured inputs (password fields, select dropdowns, date pickers, numeric steppers, editable combo boxes, etc.).  
The engine is deliberately domain-agnostic. It does not know what @ means, what \# resolves to, or how $ formulas evaluate. It provides the detection, coordination, and lifecycle machinery. The host application provides the trigger definitions, autocomplete data sources, resolution logic, and rendering templates.

## 25.2✅Smart Text Input Engine (STIE)

Enterprise applications need consistent inline referencing across dozens of text inputs: @mentioning people in comments, \#linking resources in descriptions, $evaluating formulas in table cells, ^cross-referencing entities in notes. Without a shared engine, each input reimplements trigger detection, popover management, token serialization, and rendering — leading to inconsistent behavior, duplicated code, and integration brittleness.

**Design Principles**

1. Host-delegated semantics. The engine never interprets what a trigger means. It fires an event; the host decides what to show and what to insert.  
2. Attach-anywhere. The engine attaches to any element that accepts text keystrokes. It adapts to the input type's API (plain \<input\>, \<textarea\>, contenteditable, CodeMirror, ProseMirror, Monaco, etc.) through an adapter interface.  
3. Token-in, token-out. The engine's contract is: user types a trigger → engine coordinates resolution → a token is inserted into the text. Tokens have a canonical serialization format for storage and a rendering contract for display.  
4. Composable, not monolithic. The engine is a pipeline of discrete stages that can be individually overridden. An application might use the trigger detection but provide its own popover, or use the token model but provide its own serializer.  
5. Escapable. Users must always be able to type a trigger character literally (e.g., typing @ in an email address without invoking the mention picker). The engine supports escape sequences and context-aware suppression.

**Architecture Overview**  
┌─────────────────────────────────────────────────────┐  
│                   HOST APPLICATION                  │  
│                                                     │  
│  ┌─────────────┐  ┌──────────────┐  ┌────────────┐  │  
│  │ Trigger     │  │ Data Source  │  │ Renderer   │  │  
│  │ Registry    │  │ Providers    │  │ Registry   │  │  
│  │ (config)    │  │ (async)      │  │ (display)  │  │  
│  └──────┬──────┘  └──────┬───────┘  └─────┬──────┘  │  
│         │                │                │         │  
│  ═══════╪════════════════╪════════════════╪═════════│  
│         │      SMART TEXT INPUT ENGINE    │         │  
│         ▼                │                ▼         │  
│  ┌─────────────┐         │         ┌───────────-─┐  │  
│  │  Trigger    │         │         │  Token      │  │  
│  │  Detector   │──event-\>│         │  Renderer   │  │  
│  └──────┬──────┘         │         └──-───▲──────┘  │  
│         │                │                │         │  
│         ▼                ▼                │         │  
│  ┌─────────────┐   ┌─────────────┐  ┌─────┴──────┐  │  
│  │  Popover    │   │  Resolver   │  │  Token     │  │  
│  │  Coordinator│\<--│  (host CB)  │──│  Model     │  │  
│  └──────┬──────┘   └─────────────┘  └─────┬──────┘  │  
│         │                                 │         │  
│         ▼                                 ▼         │  
│  ┌────────────-----─┐               ┌────────────┐  │  
│  │  Input           │               │ Serializer │  │  
│  │  Adapter         │               │ (store/    │  │  
│  │  (textarea,      │               │  parse)    │  │  
│  │  contenteditable,│               └────────────┘  │  
│  │  CodeMirror...)  │                               │  
│  └─────────-----────┘                               │  
└─────────────────────────────────────────────────────┘

## 25.3 Sub-Systems

### 25.3.1 Trigger Registry

The host application registers trigger definitions. Each trigger definition specifies:

| interface TriggerDefinition {  /\*\* The character(s) that activate this trigger. Single char is typical. \*/  trigger: string;                    // e.g., "@", "\#", "$", "^", "{{"  /\*\* Human-readable name for this trigger type. \*/  name: string;                       // e.g., "mention", "resource", "formula", "reference"  /\*\* When should the trigger activate? \*/  activation: {    /\*\* Trigger fires only if preceded by whitespace or start-of-line.     \*  Prevents firing inside email addresses, URLs, etc. \*/    requireWhitespaceBefore: boolean; // default: true    /\*\* Minimum characters typed after trigger before querying the data source.     \*  0 \= show results immediately on trigger char. \*/    minQueryLength: number;           // default: 0    /\*\* Maximum characters after trigger before auto-cancelling     \*  (user probably isn't trying to trigger anymore). \*/    maxQueryLength: number;           // default: 50    /\*\* Cancel the trigger session on these characters. \*/    cancelChars: string\[\];            // default: \[" ", "\\n", "\\t"\] for single-word triggers                                      // empty \[\] for multi-word (e.g., formulas)    /\*\* Allow the trigger char to be escaped (e.g., \\@ types literal @). \*/    escapeChar: string | null;        // default: "\\\\"    /\*\* Context-aware suppression rules. \*/    suppressIn: SuppressContext\[\];    // e.g., \["codeBlock", "url", "inlineCode"\]  };  /\*\* The data source to query for autocomplete candidates. \*/  dataSource: TriggerDataSource;  /\*\* How to render the resolved token in the input (inline display). \*/  tokenRenderer: TokenRenderer;  /\*\* How to serialize/deserialize tokens for storage. \*/  tokenSerializer: TokenSerializer;  /\*\* Optional: restrict to specific input types. \*/  allowedInputTypes?: InputAdapterType\[\];  // e.g., \["textarea", "richtext", "markdown"\]                                            // undefined \= all types} |
| :---- |

**Example registrations:**

| engine.register({  trigger: "@",  name: "mention",  activation: {    requireWhitespaceBefore: true,    minQueryLength: 0,    maxQueryLength: 30,    cancelChars: \[" ", "\\n"\],    escapeChar: "\\\\",    suppressIn: \["codeBlock", "inlineCode"\],  },  dataSource: {    query: async (text) \=\> peopleService.search(text),    // Returns: Array\<{ id, label, sublabel?, icon?, metadata? }\>  },  tokenRenderer: {    type: "pill",    // Render as an inline pill/chip    display: (token) \=\> \`@${token.label}\`,    className: "token-mention",  },  tokenSerializer: {    serialize: (token) \=\> \`@\[${token.label}\](user:${token.id})\`,    // Stored as: @\[Alice Chen\](user:u\_abc123)    deserialize: (raw) \=\> parseMentionSyntax(raw),  },});engine.register({  trigger: "\#",  name: "resource",  activation: {    requireWhitespaceBefore: true,    minQueryLength: 1,    maxQueryLength: 50,    cancelChars: \[" ", "\\n"\],    escapeChar: "\\\\",    suppressIn: \["codeBlock"\],  },  dataSource: {    query: async (text) \=\> resourceService.search(text),    // Could return issues, documents, projects, etc.    // Each result includes: { id, label, sublabel, icon, type }  },  tokenRenderer: {    type: "pill",    display: (token) \=\> \`\#${token.label}\`,    className: (token) \=\> \`token-resource token-${token.metadata.type}\`,  },  tokenSerializer: {    serialize: (token) \=\> \`\#\[${token.label}\](${token.metadata.type}:${token.id})\`,    deserialize: (raw) \=\> parseResourceSyntax(raw),  },});engine.register({  trigger: "$",  name: "formula",  activation: {    requireWhitespaceBefore: true,    minQueryLength: 0,    maxQueryLength: 200,    cancelChars: \[\],       // Formulas can contain spaces \-- never auto-cancel    escapeChar: "\\\\",    suppressIn: \["codeBlock"\],  },  dataSource: {    // Formula triggers use a DIFFERENT interaction model:    // Instead of autocomplete dropdown, they open a formula editor popover.    type: "custom-popover",    component: FormulaEditorPopover,    // The host provides the entire popover UI for this trigger.  },  tokenRenderer: {    type: "computed",    // Render shows the evaluated result, not the formula    display: (token, context) \=\> formulaEngine.evaluate(token.expression, context),    className: "token-formula",    editOnClick: true,   // Clicking re-opens the formula editor  },  tokenSerializer: {    serialize: (token) \=\> \`$\[${token.expression}\]\`,    deserialize: (raw) \=\> parseFormulaSyntax(raw),  },});engine.register({  trigger: "^",  name: "cross-reference",  activation: {    requireWhitespaceBefore: true,    minQueryLength: 1,    maxQueryLength: 100,    cancelChars: \["\\n"\],    escapeChar: "\\\\",    suppressIn: \["codeBlock"\],  },  dataSource: {    query: async (text) \=\> globalSearch.search(text),    // Searches across all entity types in the application.    // Returns results grouped by type: issues, documents, people, projects...    grouped: true,  },  tokenRenderer: {    type: "link",       // Render as a clickable hyperlink    display: (token) \=\> token.label,    href: (token) \=\> \`/app/${token.metadata.type}/${token.id}\`,    className: "token-crossref",  },  tokenSerializer: {    serialize: (token) \=\> \`^\[${token.label}\](${token.metadata.type}:${token.id})\`,    deserialize: (raw) \=\> parseCrossRefSyntax(raw),  },}); |
| :---- |

### 25.3.2 Input Adapter Interface

The engine does not directly manipulate DOM elements. Instead, it communicates through an adapter that abstracts the differences between input types. The host (or a provided adapter library) implements this interface per input type.

| interface InputAdapter {  /\*\* The type identifier for this adapter. \*/  type: InputAdapterType;  // "plaintext" | "textarea" | "contenteditable" | "prosemirror" | "codemirror" | "monaco"  /\*\* Subscribe to keystroke events on the target input. \*/  onKeyDown(handler: (event: KeyEvent) \=\> void): Unsubscribe;  onInput(handler: (event: InputEvent) \=\> void): Unsubscribe;  /\*\* Get the current cursor position (character offset from start). \*/  getCursorPosition(): CursorPosition;  /\*\* Get the text content within a range (for context analysis). \*/  getTextInRange(start: number, end: number): string;  /\*\* Get the character(s) immediately before the cursor (for trigger detection). \*/  getTextBeforeCursor(charCount: number): string;  /\*\* Get the pixel coordinates of the cursor (for popover positioning). \*/  getCursorCoordinates(): { top: number; left: number; height: number };  /\*\* Replace a text range with new content. Used for token insertion. \*/  replaceRange(start: number, end: number, replacement: string | Node): void;  /\*\* Insert a non-editable inline token node at the current position.   \*  For plain text inputs, this inserts the serialized string.   \*  For rich text, this inserts a decorated inline node/widget. \*/  insertToken(token: ResolvedToken, renderer: TokenRenderer): void;  /\*\* Remove a token and replace with its serialized text. \*/  removeToken(tokenId: string): void;  /\*\* Get the full serialized content (with tokens in serialized form). \*/  getSerializedContent(): string;  /\*\* Set content from a serialized string (parsing tokens back to display). \*/  setSerializedContent(content: string, tokenSerializers: TokenSerializer\[\]): void;  /\*\* Get the context at the cursor (is cursor inside a code block, URL, etc.). \*/  getCursorContext(): CursorContext;  /\*\* Focus the input element. \*/  focus(): void;} |
| :---- |

**Provided adapters (included with the engine):**

| Adapter | Target | Token Rendering |
| :---- | :---- | :---- |
| PlainTextAdapter | \<input type="text"\>, \<textarea\> | Tokens stored as serialized syntax in raw text (e.g., @\[Alice\](user:123)). On blur/display, a separate rendering pass converts to visual pills. |
| ContentEditableAdapter | contenteditable divs | Tokens rendered as inline \<span\> elements with contenteditable="false" and data attributes. |
| ProseMirrorAdapter | ProseMirror / TipTap editors | Tokens rendered as ProseMirror inline nodes (Decoration or Node). |
| CodeMirrorAdapter | CodeMirror 6 | Tokens rendered as CodeMirror widgets (Decoration.widget). |
| MonacoAdapter | Monaco Editor | Tokens rendered as Monaco inline decorations. |

The host can implement custom adapters for any other editor.

### 25.3.3 Trigger Detector

The core detection state machine. Runs on every keystroke and manages the lifecycle of a "trigger session."  
States:

IDLE  →  trigger char detected  →  ACTIVE  →  user selects / cancels  →  IDLE  
                                      │  
                                      ├── each keystroke updates query text  
                                      ├── cancelChar or maxQueryLength → CANCELLED → IDLE  
                                      ├── Escape key → CANCELLED → IDLE  
                                      └── selection → RESOLVED → insert token → IDLE

**Detection rules (evaluated per keystroke):**

1. Trigger match: Current char matches a registered trigger's trigger string.  
2. Whitespace-before check: If requireWhitespaceBefore is true, the character before the trigger must be whitespace, start-of-input, or start-of-line. This prevents triggering inside words (e.g., email@domain does not trigger @).  
3. Context suppression: Check getCursorContext() against the trigger's suppressIn list. If the cursor is inside a code block and codeBlock is in suppressIn, don't activate.  
4. Escape check: If the character before the trigger is the escapeChar, consume both characters and emit the literal trigger char.  
   

**Multi-character triggers:** For triggers like {{, the detector buffers partial matches and only activates when the full sequence is typed.

**Concurrent triggers:** Only one trigger session can be active at a time. If user types @ while a \# session is active, the \# session is cancelled and @ begins.

| interface TriggerSession {  triggerId: string;          // Which trigger definition is active  triggerStart: number;       // Cursor position where trigger char was typed  queryText: string;          // Characters typed after the trigger (updated per keystroke)  state: 'active' | 'resolved' | 'cancelled';} |
| :---- |

### 25.3.4 Popover Coordinator

The engine does not render the autocomplete popover itself. Instead, it emits events that tell the host when and where to show a popover, and what data to display. The host renders its own popover UI (or uses the existing Mention/Autocomplete Popover.

| interface PopoverEvents {  /\*\* Fired when a trigger session begins. Host should show a popover. \*/  onOpen(event: {    triggerId: string;    triggerDef: TriggerDefinition;    queryText: string;    position: { top: number; left: number; height: number }; // Cursor coords  }): void;  /\*\* Fired on each keystroke during an active session. Host should update results. \*/  onQueryChange(event: {    triggerId: string;    queryText: string;    position: { top: number; left: number; height: number };  }): void;  /\*\* Fired when the session ends (user cancelled, pressed Escape, etc.).    \*  Host should hide the popover. \*/  onClose(event: {    triggerId: string;    reason: 'cancelled' | 'resolved' | 'blur' | 'escape';  }): void;} |
| :---- |

For standard autocomplete triggers (@, \#, ^), the host calls dataSource.query(queryText) on each onQueryChange, renders results in a popover at the given position, and calls engine.resolve(selectedItem) when the user selects one.

For custom-popover triggers ($ formula), the host renders an entirely different UI (e.g., a formula editor) at the given position, and calls engine.resolve(formulaResult) when the user confirms.  
Keyboard navigation: The engine optionally intercepts arrow keys and Enter during an active session and forwards them to the popover. This is configurable — the host can manage keyboard navigation itself if preferred.

| interface KeyboardDelegation {  /\*\* If true, engine captures ArrowUp/Down/Enter during active session   \*  and emits navigation events instead of modifying the input. \*/  delegateKeyboard: boolean;  // default: true  onNavigate(event: { direction: 'up' | 'down' }): void;  onSelect(): void;   // Enter pressed \-- host should confirm current selection  onDismiss(): void;  // Escape pressed \-- host should close popover} |
| :---- |

### 25.3.5 Token Model

When the user selects an item from the autocomplete (or confirms a formula), the engine inserts a token into the input.

| interface ResolvedToken {  /\*\* Unique instance ID for this specific token occurrence. \*/  instanceId: string;          // Auto-generated UUID  /\*\* The trigger type that created this token. \*/  triggerName: string;         // "mention", "resource", "formula", "cross-reference"  /\*\* The resolved entity ID (from the data source). \*/  id: string;                  // e.g., "u\_abc123", "issue\_456", etc.  /\*\* Display label. \*/  label: string;               // e.g., "Alice Chen", "PROJ-123", "sum(revenue)"  /\*\* Optional sublabel for display. \*/  sublabel?: string;           // e.g., "Engineering Manager", "Feature Request"  /\*\* Optional icon URL or icon identifier. \*/  icon?: string;  /\*\* Arbitrary metadata from the data source. \*/  metadata: Record\<string, any\>;  // e.g., { type: "user", email: "alice@co.com" }  /\*\* The raw text range this token replaced. \*/  sourceRange: { start: number; end: number };} |
| :---- |

**Token lifecycle:**

1. Insertion: Engine calls adapter.insertToken(token, renderer). In rich text editors, this creates an inline non-editable node. In plain text, this inserts the serialized string.  
2. Display: The tokenRenderer determines how the token appears — as a colored pill, a clickable link, a computed value, etc.  
3. Interaction: Tokens can be clicked (to navigate or edit), deleted (backspace removes the whole token as a unit), and hovered (to show a tooltip with metadata).  
4. Serialization: When the input content is saved, tokens are converted to their serialized form (e.g., @\[Alice Chen\](user:u\_abc123)). When content is loaded, serialized tokens are parsed back into display tokens.

### 25.3.6 Token Serializer

Each trigger defines how its tokens are stored and restored. The engine uses a serialization registry to convert between display and storage forms.

| interface TokenSerializer {  /\*\* Convert a ResolvedToken to a string for storage. \*/  serialize(token: ResolvedToken): string;  /\*\*    \* Given a raw content string, find all token occurrences and parse them.   \* Returns an array of { match, startIndex, endIndex, token } for each found token.   \*/  deserialize(rawContent: string): DeserializedToken\[\];}interface DeserializedToken {  rawMatch: string;            // The raw serialized text that was matched  startIndex: number;          // Position in the raw string  endIndex: number;  token: Partial\<ResolvedToken\>; // Parsed token data (may need async enrichment)  needsEnrichment: boolean;    // If true, host should fetch fresh data for this token} |
| :---- |

Serialization format is host-defined. The engine suggests a default markdown-link-inspired syntax but does not enforce it:

| Trigger | Default serialization | Example |
| :---- | :---- | :---- |
| @ mention | @\[Display Name\](user:id) | @\[Alice Chen\](user:u\_abc123) |
| \# resource | \#\[Label\](type:id) | \#\[PROJ-123\](issue:iss\_456) |
| $ formula | $\[expression\] | $\[sum(Q1.revenue, Q2.revenue)\] |
| ^ cross-ref | ^\[Label\](type:id) | ^\[API Design Doc\](doc:d\_789) |

The host can use any serialization format — the engine is agnostic. XML, JSON inline, custom delimiters — all work as long as serialize and deserialize are inverses.

### 25.3.7 Token Renderer

Controls how tokens appear in the input during editing and in read-only display.

| interface TokenRenderer {  /\*\* Rendering style. \*/  type: 'pill' | 'link' | 'computed' | 'inline-text' | 'custom';  /\*\* Generate display text from the token. \*/  display(token: ResolvedToken, context?: RenderContext): string;  /\*\* CSS class(es) to apply. Can be a string or function of token. \*/  className?: string | ((token: ResolvedToken) \=\> string);  /\*\* For 'link' type: generate the href. \*/  href?: (token: ResolvedToken) \=\> string;  /\*\* For 'computed' type: re-evaluate on context changes. \*/  reactive?: boolean;  /\*\* Should clicking the token open an editor/popover? (e.g., formula editing) \*/  editOnClick?: boolean;  /\*\* Tooltip content on hover. \*/  tooltip?: (token: ResolvedToken) \=\> string | TooltipContent;  /\*\* Custom render function for 'custom' type.   \*  Returns an HTML element or framework component. \*/  render?: (token: ResolvedToken, context?: RenderContext) \=\> HTMLElement | Component;} |
| :---- |

**Rendering types:**

| Type | Behavior | Example |
| :---- | :---- | :---- |
| pill | Non-editable inline chip with background color, icon, and label. Deleted as a unit on backspace. | \[@Alice Chen\] as a blue pill |
| link | Styled as a hyperlink. Clickable to navigate. | \#PROJ-123 as an underlined link |
| computed | Shows the evaluated result of an expression. May change when context changes. | $127,500 (result of a formula) |
| inline-text | Styled inline text (no chip border). Lighter visual weight. | ^API Design Doc in italic |
| custom | Host provides a full render function. | Anything — avatar \+ name, sparkline, etc. |

### 25.3.8 Engine API

| interface SmartTextInputEngine {  // \-- Lifecycle \--  attach(element: HTMLElement, adapterType?: InputAdapterType): void;  detach(): void;  // \-- Configuration \--  register(trigger: TriggerDefinition): void;  unregister(triggerName: string): void;  getTriggers(): TriggerDefinition\[\];  // \-- Session control (called by host during active trigger session) \--  resolve(item: DataSourceResult): void;   // User selected an item → insert token  cancel(): void;                           // Programmatically cancel active session  // \-- Token management \--  getTokens(): ResolvedToken\[\];             // All tokens currently in the input  getTokensByType(triggerName: string): ResolvedToken\[\];  removeToken(instanceId: string): void;  replaceToken(instanceId: string, newToken: ResolvedToken): void;  // \-- Content \--  getSerializedContent(): string;           // Full content with tokens serialized  setSerializedContent(content: string): void;  // Load content, deserializing tokens  getPlainTextContent(): string;            // Content with tokens as display text only (no markup)  // \-- Events \--  on(event: 'trigger:open', handler: PopoverEvents\['onOpen'\]): Unsubscribe;  on(event: 'trigger:query', handler: PopoverEvents\['onQueryChange'\]): Unsubscribe;  on(event: 'trigger:close', handler: PopoverEvents\['onClose'\]): Unsubscribe;  on(event: 'token:inserted', handler: (token: ResolvedToken) \=\> void): Unsubscribe;  on(event: 'token:removed', handler: (token: ResolvedToken) \=\> void): Unsubscribe;  on(event: 'token:clicked', handler: (token: ResolvedToken) \=\> void): Unsubscribe;  on(event: 'navigate', handler: KeyboardDelegation\['onNavigate'\]): Unsubscribe;  on(event: 'select', handler: KeyboardDelegation\['onSelect'\]): Unsubscribe;  on(event: 'dismiss', handler: KeyboardDelegation\['onDismiss'\]): Unsubscribe;  on(event: 'content:change', handler: (content: string) \=\> void): Unsubscribe;  // \-- Configuration options \--  setOptions(options: Partial\<EngineOptions\>): void;}interface EngineOptions {  /\*\* Max concurrent trigger sessions (always 1 \-- reserved for future). \*/  maxConcurrentSessions: 1;  /\*\* Debounce interval for data source queries (ms). \*/  queryDebounceMs: number;       // default: 150  /\*\* Whether the engine captures arrow/enter keys during active session. \*/  delegateKeyboard: boolean;     // default: true  /\*\* Whether tokens are deleted as atomic units (whole pill on one backspace). \*/  atomicTokenDeletion: boolean;  // default: true  /\*\* Whether to show the trigger character in the resolved token display. \*/  showTriggerCharInToken: boolean;  // default: true (e.g., "@Alice" vs "Alice")} |
| :---- |

### 25.3.9 Integration Examples

**Attaching to a plain textarea:**

| const engine \= new SmartTextInputEngine();engine.register(mentionTrigger);engine.register(resourceTrigger);engine.attach(document.getElementById('comment-textarea'));// Host renders autocomplete using existing Mention Popover (§22.6.1)engine.on('trigger:open', ({ triggerId, queryText, position }) \=\> {  autocompletePopover.show(position);  autocompletePopover.setQuery(queryText);});engine.on('trigger:query', ({ queryText }) \=\> {  autocompletePopover.setQuery(queryText);});engine.on('trigger:close', () \=\> {  autocompletePopover.hide();});autocompletePopover.on('select', (item) \=\> {  engine.resolve(item);  // Engine inserts the token}); |
| :---- |

**Attaching to a ProseMirror rich text editor:**

| const engine \= new SmartTextInputEngine();engine.register(mentionTrigger);engine.register(formulaTrigger);engine.register(crossRefTrigger);engine.attach(proseMirrorView.dom, 'prosemirror');// Engine uses the ProseMirrorAdapter which inserts tokens as inline nodesSaving and loading content// Saveconst serialized \= engine.getSerializedContent();// → "Hey @\[Alice Chen\](user:u\_abc123), can you look at \#\[PROJ-123\](issue:iss\_456)? //    Budget is $\[sum(Q1.actual)\] which seems high."await api.saveComment(serialized);// Loadconst stored \= await api.getComment(commentId);engine.setSerializedContent(stored);// → Engine parses tokens, calls deserialize, renders pills/links/computed values |
| :---- |

## 25.4 Interaction with Existing Components

| Existing Component | How STIE Integrates |
| :---- | :---- |
| Mention / Autocomplete Popover (§22.6.1) | The STIE replaces §22.6.1's built-in trigger detection and provides a more general engine. The Popover from §22.6.1 becomes the default UI that the host renders in response to STIE's trigger:open / trigger:query / trigger:close events. §22.6.1 is effectively the visual half; STIE is the behavioral half. |
| Markdown Preview Editor (§4.1) | STIE attaches to the markdown editing pane. Tokens are serialized as markdown-link syntax which survives the markdown→HTML render pipeline. |
| Commenting & Annotation Overlay (§17.2) | Comment text inputs use STIE for @mentions and \#issue-linking within comments. |
| Dynamic Form Builder (§22.1.1) | Text and rich-text fields in dynamic forms can have STIE attached. The form schema specifies which triggers are enabled per field. |
| Knowledge Page Editor (§23.7.1) | The wiki editor uses STIE for all inline references. Block types like code blocks are in the suppressIn list — triggers don't fire inside them. |
| Social Post Composer (§24.3.1) | Social posts use STIE for @mentions and \#topics. |
| Snippet / Template Manager (§22.4.1) | The {{ trigger could invoke the template variable picker from the snippet system. |
| Rich Activity Log (§22.6.2) | Rendered token links in activity entries are navigable to the referenced entity. |
| Log Console (§24.2.1) | Excluded — log consoles are read-only output; STIE only attaches to writable text inputs. |

### 25.4.1 Excluded Input Types

The STIE should never be attached to:

* Password fields (\<input type="password"\>)  
* Numeric inputs (\<input type="number"\>)  
* Date/time pickers  
* Select / dropdown / combo-box inputs  
* File upload inputs  
* Read-only / disabled text inputs  
* The Log Console (§24.2.1) — read-only  
* Code editors in "output-only" mode (e.g., terminal/REPL output panes)

The engine's attach() method should validate the target element and warn/throw if attached to an excluded type.

**Accessibility:**

* Screen readers: Tokens are announced as their display text with their type (e.g., "mention: Alice Chen"). When a token is inserted, the screen reader announces "Mentioned Alice Chen."  
* Keyboard navigation: The autocomplete popover is navigable via arrow keys and Enter, consistent with ARIA combobox patterns (role=combobox, role=listbox for results).  
* Focus management: When a trigger session opens, focus remains in the input. The popover is associated via aria-controls and aria-activedescendant.  
* Escape: Always cancels the current trigger session and returns to normal typing.

# 26\. ERP, ITSM, Process Intelligence, Orchestration & Agentic Enterprise

## 26.1 Background & Research Sources

This addendum adds components distilled from enterprise platforms not yet represented in the library's 124 components. Each was identified by cross-referencing platform capabilities against the existing catalog and retaining only genuinely novel interaction patterns.

**Platforms researched:**

* ERP / HCM: SAP Fiori (floorplans, worklets, situation handling, analytical list page), Workday (business process inbox, related actions, org-aware delegation, worklets), PeopleSoft (related actions, worklist, component interfaces).  
* ITSM: ServiceNow (Agent Workspace, Playbooks, Guided Decisions decision trees, configurable workspaces, Process Automation Designer, recommended actions).  
* Process Mining & Insights: SAP Signavio (Process Discovery, Variant Explorer, Conformance Checking, SIGNAL analytics, investigation widgets), Celonis (process maps, conformance overlays, action flows).  
* Workflow Orchestration: Camunda (Operate live instance monitoring, Optimize BPMN heatmaps \+ branch analysis \+ outlier analysis, Tasklist, DMN editor), Orkes/Conductor (task queues, human task orchestration, workflow-as-code, execution timeline), MuleSoft (API management, integration flow monitoring), Pega (case management, situation handling).  
* Agentic Enterprise: OpenAI AgentKit (Agent Builder, Connector Registry, Evals), Microsoft Foundry (Control Plane, agent fleet management, guardrails, Entra Agent ID), Salesforce Agentforce (agentic IT architecture, semantic layer, orchestration layer), Boomi AgentStudio (agent registry, lifecycle management), Kore.ai (agent platform, guardrails), LangSmith/LangGraph (trace viewer, evaluation datasets), n8n, Dust, Orby.

**Filtering methodology:** Each candidate component was checked against all 124 existing components. A component was included only if its core interaction pattern is not already expressible as a configuration or composition of existing components.

## 26.2 Process Mining & Intelligence

### 26.2.1 Process Discovery Map

**Description**: An automatically generated, interactive flow visualization that reconstructs actual process execution paths from event log data. Unlike the Visual Workflow Builder (§18.1) which is a design-time tool for creating intended flows, the Process Discovery Map is an analysis-time visualization showing how processes actually execute — the "as-is" reality, including unexpected paths, rework loops, and edge cases that no one designed.

The map is rendered as a directed graph where nodes represent activities and edges represent transitions between activities, with visual encoding of frequency and duration on both.

**Key Capabilities:**

* Auto-generated from event logs: No manual modeling required. The map is computed from event data (case ID, activity name, timestamp, resource) extracted from ERP, CRM, ITSM, or workflow systems.  
* Frequency encoding: Edge thickness and node size proportional to how often that path/activity occurs. The "happy path" (most common variant) is prominent; rare paths fade.  
* Duration encoding: Toggle to color edges and nodes by average/median/p90 duration. Slow transitions glow red; fast paths stay cool blue/green.  
* Complexity slider: A single control that adjusts how many activities and edges are displayed. At minimum, only the top 1–3 variants are shown. At maximum, the full "spaghetti" graph appears. This makes even complex processes explorable.  
* Animation mode: Animate tokens flowing through the map at configurable speed, showing how cases traverse the process over time. Cases that take unusual paths are highlighted.  
* Interactive drill-down: Click any node to see: number of cases, avg/min/max duration, resource distribution, and list of cases passing through it. Click any edge to see transition statistics and case examples.  
* Rework loop detection: Automatically identifies and highlights loops (activity A → B → A) with loop count annotations.  
* Bottleneck indicators: Nodes or edges with disproportionate wait times are visually flagged (e.g., pulsing outline, warning icon).

**Cross-References:** Rendered as a read-only directed graph, sharing layout algorithms with Dependency Topology Map (§23.5.4). Could be embedded in a dashboard alongside DORA Metrics (§23.6.1). Edge/node encoding relates to the heatmap concept in BPMN Heatmap Overlay (§26.2.2).  
References: SAP Signavio Process Discovery widget, Celonis process explorer, Disco (Fluxicon) process map, ProM framework, UiPath Process Mining, Microsoft Process Advisor.

### 26.2.2 BPMN Heatmap Overlay

**Description**: Takes an existing BPMN process diagram (designed "to-be" model) and overlays aggregated execution data as a color-coded heatmap directly on the diagram's flow nodes and sequence flows. Unlike the Pipeline Execution Visualizer (§23.4.1) which shows live state of a single execution, this component shows aggregated analytics across many completed executions — answering "which parts of this process are slow/frequent/problematic on average?"

**Key Capabilities:**

* Metric modes (user-selectable):  
  * Frequency: Color intensity proportional to how many times each node was executed. High-frequency nodes glow hot (red/orange); low-frequency nodes stay cool (blue/grey).  
  * Duration: Color intensity proportional to average/median/p90 time spent at each node. Long-dwelling nodes glow hot.  
  * Incidents: Color intensity proportional to error/incident count per node. Problem areas light up.  
  * Cost: If cost data is available, overlay estimated cost per node.  
* Target lines: Set KPI targets per node (e.g., "this approval step should take \< 24 hours"). Nodes exceeding their target are highlighted with a warning ring. Nodes within target show green.  
* Idle vs. work time: For human tasks, decompose total duration into work time (actively being processed) vs. idle time (sitting in a queue waiting to be claimed). This distinction reveals whether bottlenecks are caused by task complexity or understaffing.  
* BPMN diagram fidelity: The underlying diagram renders as a standard BPMN 2.0 diagram with all elements (tasks, gateways, events, subprocesses, pools/lanes). The heatmap is a transparent overlay that does not alter the diagram structure.  
* Time range filter: Select a date range to compute heatmap values for specific periods (last 7 days, last quarter, custom). Compare two periods side-by-side to see improvements.  
* Hover details: Hovering over any node shows a tooltip with exact metrics (count, avg duration, p50/p90/p99, incident count, target vs. actual).  
* Click to drill: Clicking a node opens a detail panel showing distribution histograms, outlier analysis, and links to individual case instances.

**Cross-References:** The BPMN diagram rendering reuses patterns from Visual Workflow Builder (§18.1) but in read-only analytics mode. Target value comparison is conceptually similar to Goal Progress Dashboard (§23.2.2). The heatmap overlay concept could generalize to any node-and-edge diagram.  
References: Camunda Optimize heatmaps (frequency, duration, target overlays), SAP Signavio Process Conformance widget, Celonis process analysis, IBM Process Mining.

**Workflow use (§30)**: built on the overlay values in 30.3.1, so GraphCanvas carries the heatmap and this entry configures it.

### 26.2.3 Variant Explorer

Description: A ranked list or parallel-flow visualization showing all distinct execution paths (variants) observed in process event data. Each variant is a unique sequence of activities that cases followed from start to end. Variants are ranked by frequency, duration, cost, or conformance score, allowing analysts to identify the "happy path," costly deviations, and compliance violations.

**Key Capabilities:**

* Variant list: Left panel shows each variant as a compact horizontal flow strip (activity nodes connected by arrows) with summary metrics: case count, % of total cases, avg duration, avg cost, conformance score (% match with to-be model).  
* Ranking controls: Sort variants by frequency (most common first), duration (slowest first), cost (most expensive first), or conformance (least conformant first).  
* Variant comparison: Select 2–3 variants and display them vertically aligned so step-by-step differences are visually apparent (steps present in one but not the other are highlighted).  
* Conformance coloring: If a BPMN reference model is linked, each variant is color-coded: green \= fully conformant, yellow \= minor deviations, red \= major deviations (missing required steps, extra unauthorized steps, wrong ordering).  
* Filter by variant: Clicking a variant filters all other analytics (heatmap, dashboard, case list) to show only cases that followed this specific path.  
* Aggregate statistics: Shows total variant count, top-N coverage (e.g., "the top 5 variants cover 80% of all cases"), and variant proliferation trend over time (growing variant count may indicate process drift).  
* Variant grouping: Group similar variants by shared prefixes or suffixes to identify where processes diverge.

**Cross-References:** Variant flows reuse directed-graph rendering from Process Discovery Map (§26.2.1). Conformance scoring connects to BPMN Heatmap Overlay (§26.2.2). Variant metrics feed into the Goal Progress Dashboard (§23.2.2) and Cycle Time Breakdown (§23.6.2).  
**References**: SAP Signavio Variant Explorer widget, Celonis variant analysis, Disco variant view, ProM Variant Explorer plugin.

### 26.2.4 Conformance Overlay (As-Is vs. To-Be)

**Description**: A split or superimposed view comparing actual process execution (as-is, from event logs) against the designed process model (to-be, BPMN). Deviations are visually highlighted: missing steps, extra steps, out-of-order execution, and unauthorized paths. This is the core component for process compliance auditing.

**Key Capabilities:**

* Overlay mode: The to-be BPMN model is rendered in the background. Actual execution paths from event logs are overlaid with color-coding: green edges/nodes \= conformant, red \= deviation, orange \= partially conformant (correct activity but wrong order), grey \= never executed (designed but never reached).  
* Deviation categories:  
  * Missing activity: A step in the to-be model that was skipped. Shown as a greyed-out or dashed node with a "skipped" badge and count.  
  * Extra activity: A step that occurred in reality but doesn't exist in the to-be model. Shown as an inserted node with a warning indicator.  
  * Wrong order: Activities that executed in a different sequence than designed. Shown with reordering arrows.  
  * Unauthorized path: A transition between activities that has no corresponding edge in the to-be model. Shown as a red dashed edge.  
* Conformance score: Overall score (0–100%) computed as the ratio of conformant cases to total cases, with drill-down per deviation type.  
* Case-level view: Select an individual case to see its specific path highlighted against the to-be model, with deviations annotated.  
* Root cause linkage: For each deviation type, show correlated variables (e.g., "Cases that skipped the approval step were 73% from Region APAC" — uses the same variable correlation analysis as Camunda Optimize's outlier detection).

**Cross-References:** To-be model rendering reuses BPMN Heatmap Overlay (§26.2.2) diagram renderer. Deviation details link to Rich Activity Log (§22.6.2) for case-level audit trails. Conformance scores can feed into Service Scorecard (§23.5.2) as compliance checks.  
References: SAP Signavio Process Conformance widget, Celonis conformance checking, Camunda Optimize outlier analysis, ProM conformance checker, IEEE Task Force on Process Mining conformance standard.

**Workflow use (§30)**: built on the edge states and diff mode in 30.3.1.

## 26.3 Guided Operations & Contextual Actions

### 26.3.1 Guided Decision Tree

**Description**: An interactive, branching questionnaire that guides users (typically support agents, operators, or process workers) step-by-step through diagnosis, troubleshooting, or decision-making. At each node, the user answers a question or performs a check; the answer determines the next question, branching until reaching a resolution (action to take, article to consult, escalation path).  
Unlike the Runbook/Playbook Runner (§23.7.3) which follows a linear or lightly branching sequence of steps to execute, the Guided Decision Tree is fundamentally a diagnostic tool — its purpose is to determine which action to take by navigating a decision tree, not to execute a predefined procedure.

**Key Capabilities:**

* Tree structure: Authored as a tree of question nodes. Each node has: question text, answer options (2–6), optional help text/image/video, and child nodes per answer. Leaf nodes are resolution nodes (recommended action, knowledge article link, escalation trigger, or field auto-fill).  
* Visual progress: Shows current depth in the tree, breadcrumb of answers given so far, and ability to go back to any prior node to change an answer.  
* Dynamic data binding: Questions and answer options can be dynamically populated from the current record's data (e.g., "Is the customer on a Premium plan?" auto-answered from CRM data, or pre-filled to skip the node).  
* Resolution actions: Leaf nodes can trigger automated actions: set field values on the current record, create a linked task, send a notification, insert a canned response, or escalate to a specific team.  
* Analytics: Track which paths are most/least used, which resolutions are most common, where users abandon the tree, and average time-to-resolution per path.  
* Authoring UI: Tree editor for creating and editing decision trees, with drag-and-drop node reordering, bulk import from spreadsheet, and version control.  
* Embeddable: Renders as a panel within a record detail page, agent workspace, or standalone page.

**Cross-References:** The resolution actions integrate with Automation Rule Builder (§22.4.5). The tree editor is a specialized form of the Visual Workflow Builder (§18.1) constrained to tree topology. Can be embedded in the Record Detail Page (§22.1.4) as a sidebar panel.  
References: ServiceNow Guided Decisions (decision tree within Agent Workspace), Salesforce Einstein Next Best Action, Freshdesk decision tree, Zingtree interactive decision trees, Pega Decisioning (Next-Best-Action).

### 26.3.2 Related Actions Menu (Context-Sensitive)

**Description**: A role-aware, state-sensitive action menu that presents all available business operations a user can perform on the current entity in context. Unlike a static dropdown menu or toolbar, this component dynamically computes available actions based on: the entity type, its current state/status, the user's role and permissions, and active business processes.

This is a pervasive pattern in ERP/HCM systems (Workday "Related Actions," PeopleSoft "Related Actions," SAP Fiori "Actions" button) where a single entity (employee, purchase order, asset) participates in dozens of business processes, and the user needs one place to discover and launch all applicable actions.

**Key Capabilities:**

* Dynamic action list: Actions are not hardcoded. They are computed at render time from a registry of business processes, filtered by: entity type \+ current state \+ user role \+ business rules. If a Purchase Order is in "Approved" state, the menu shows "Create Receipt," "Cancel Order," "Create Invoice" but hides "Submit for Approval" (already done).  
* Grouping: Actions organized into categories: common actions (pinned at top), process-specific actions (grouped by business domain: HR, Finance, Procurement, etc.), administrative actions, and navigation shortcuts.  
* Inline preview: Hovering over an action shows a tooltip with: action description, estimated steps, required approvals, and who else needs to act.  
* Quick action vs. full process: Simple actions (change status, assign) execute immediately with a confirmation. Complex actions (promotion, transfer, return) launch a multi-step wizard or business process.  
* Delegation awareness: If actions are delegated to the current user on behalf of someone else, those are shown with a delegation badge ("Acting as @Manager").  
* Recent and favorites: Track user's most-used actions per entity type and surface them at the top. Users can pin favorite actions.  
* Keyboard accessible: Searchable action list (type to filter) for power users who know what action they want.

**Cross-References:** Actions may launch the Dynamic Form Builder (§22.1.1) for data entry, the Case Lifecycle Stage Tracker (§22.3.1) for process visualization, or the Approval Flow (§23.3.1) for multi-step approvals. The menu itself is rendered as a popover or dropdown, similar to Mention/Autocomplete Popover (§22.6.1) but for actions rather than entities.

**References**: Workday Related Actions menu (three-dot menu on any entity), PeopleSoft Related Actions, SAP Fiori "Actions" button with dynamic action list, ServiceNow "Related Links" and record context menu, Oracle Fusion Applications action menu.

### 26.3.3 Worklet / Quick-Action Tile Grid

**Description**: A configurable grid of compact, role-based action tiles displayed on a homepage or dashboard. Each tile (worklet) provides a one-click entry point to a specific task, report, or process, with an optional summary metric or count badge. This is the enterprise equivalent of a phone's home screen — a personalized launchpad for an individual's most important daily actions.  
Unlike a generic card grid (§21.2.6), worklets are specifically task-oriented and role-personalized — the set of tiles shown to an HR manager is completely different from those shown to a procurement officer.

**Key Capabilities:**

* Tile anatomy: Each tile displays: icon, label, optional count badge (e.g., "12 pending approvals"), optional sparkline or progress micro-chart, and a primary action (click to navigate).  
* Role-based assignment: Tiles are assigned to roles by administrators. Users see only tiles relevant to their role(s). Users can also add/remove optional tiles from a catalog.  
* Personalization: Users can reorder tiles via drag-and-drop, resize (compact/standard/wide), and pin favorites.  
* Live counts: Badge counts update in near real-time (e.g., inbox count, open incidents, pending approvals) via polling or push.  
* Tile types: Navigation tile (opens a page), report tile (shows a number and links to a report), process tile (launches a business process), notification tile (shows alert count), and composite tile (mini-chart \+ number \+ link).  
* Configurable grid: Responsive grid layout (4–6 columns on desktop, 2 on tablet, 1 on mobile) with min/max tile sizes.

**Cross-References:** Individual tile counts may come from the Triage/Inbox Queue (§22.3.3), approval pending counts from Approval Task Card (§23.3.2), or OKR progress from Goal Progress Dashboard (§23.2.2). The grid layout uses Card Layout Container (§21.2.6). Tiles serve as the "launch points" for Record Detail Pages (§22.1.4), reports, or process wizards.  
**References**: SAP Fiori Launchpad tiles, Workday Worklets (homepage bubbles), ServiceNow configurable workspace widgets, PeopleSoft homepage tiles, Oracle Fusion Applications springboard.

## 26.4 Agentic Enterprise — Agent Management & Governance

### 26.4.1 Agent Registry / Fleet Dashboard

**Description**: A centralized catalog and operational dashboard for all AI agents deployed within the organization. Analogous to the Service Catalog (§23.5.1) for microservices but purpose-built for AI agents, with metadata covering model configuration, tool access, guardrails, ownership, health, cost, and compliance status.

**Key Capabilities:**

* Agent catalog: Searchable, filterable list of all registered agents with: name, description, purpose/domain (HR, Finance, Support, Engineering), owner team, deployment status (active, paused, retired, development), model version (GPT-4o, Claude Sonnet, Gemini, custom fine-tune), and creation/last-updated dates.  
* Capability summary: Per agent: list of tools/APIs it can access, data sources it can read, actions it can take, scope of authority (read-only, read-write, create, delete).  
* Health indicators: Per agent: active/healthy, degraded (high error rate), paused (admin-halted), cost warning (spending above budget). Aggregate fleet health as a top-level summary bar.  
* Cost tracking: Per agent: token consumption (30-day rolling), API calls, compute cost, cost-per-task. Fleet-level aggregate. Budget caps with alerting.  
* Usage metrics: Per agent: tasks completed, tasks escalated to human, average response time, user satisfaction score, error rate. Trend sparklines (7d, 30d, 90d).  
* Compliance status: Per agent: guardrail configuration (linked to Guardrail Config §26.4.2), last audit date, PII exposure incidents, policy violation count.  
* Lifecycle management: Pause, resume, retire, clone agent from the dashboard. Version history with rollback.  
* Comparison view: Select 2–3 agents to compare metrics side-by-side (useful when evaluating A/B agent variants).

**Cross-References:** Catalog structure mirrors Service Catalog Browser (§23.5.1). Health indicators use the same pattern as Environment Manager (§23.4.2). Cost tracking could feed into Investment Allocation Tracker (§23.6.3). Compliance dimension mirrors Service Scorecard (§23.5.2).  
**References**: Boomi AgentStudio agent registry, Microsoft Foundry Control Plane (fleet visibility, lifecycle management), Salesforce Agentforce model & asset registry, OpenAI Connector Registry, Kore.ai agent platform dashboard.

### 26.4.2 Agent Guardrail Configuration Panel

**Description**: A structured configuration interface for defining behavioral boundaries, safety policies, and operational limits for AI agents. Each agent has a guardrail profile specifying what it can and cannot do, with configurable enforcement levels (block, warn, log-only, escalate).

**Key Capabilities:**

* Tool access control: Per agent: which tools/APIs the agent may invoke, with optional parameters (e.g., agent can call create\_ticket but only for severity \< Critical). Toggle per tool: enabled/disabled/requires-approval.  
* Rate limiting: Maximum actions per minute/hour/day. Maximum tokens per request and per session. Maximum total spend per day/week/month with hard and soft caps.  
* Content policies: Input guardrails (reject prompt injection patterns, filter PII from user inputs, block off-topic queries). Output guardrails (content safety checks, brand tone compliance, hallucination detection thresholds, mandatory disclaimers).  
* Scope constraints: Entity types the agent can access, data classification levels it can view (public, internal, confidential, restricted), geographic restrictions.  
* Escalation triggers: Conditions under which the agent must escalate to a human: confidence below threshold, sensitive topic detected, cost above limit, error rate spike, user request for human, any destructive action (delete, cancel, refund above $X).  
* Enforcement levels per rule: Block (hard stop, action prevented), Warn (agent proceeds but human notified), Log-only (no intervention, recorded for audit), Require-approval (agent pauses, human must approve before proceeding).  
* Simulation mode: "What would happen if..." — run a test scenario against the guardrail profile to see which rules would fire without actually executing.  
* Version history: Full diff between guardrail versions with change author and rationale.

**Cross-References:** The rule structure reuses Policy Rule Editor (§22.4.3) patterns (IF condition THEN action). Tool access toggles are similar to permission management in Custom Field Definition Manager (§22.1.2). Simulation mode mirrors Scenario Planner (§23.2.3). Guardrail profiles are linked per-agent from Agent Registry (§26.4.1).

**References**: Microsoft Foundry guardrails (content filters, task adherence, prompt injection detection), OpenAI AgentKit Guardrails (open-source modular safety layer), Salesforce Agentforce app guardrails (rate limiting, scoped permissions, telemetry), Guardrails AI (input/output validators), NIST AI hijacking evaluation framework.

### 26.4.3 Agent Execution Trace Viewer

**Description**: A detailed, step-by-step trace visualization of a single agent execution run, showing every reasoning step, tool call, input/output, latency, token cost, and decision point. Designed for debugging, quality evaluation, and compliance auditing of agent behavior.

Unlike the Agent Workflow Monitor (§22.4.2) which is a live dashboard showing status of multiple running agents, the Trace Viewer is a post-hoc forensic tool for deep-diving into a single completed (or failed) execution.

**Key Capabilities:**

* Step-by-step trace: Vertical timeline showing each step in the agent's execution: reasoning/planning steps (LLM calls with full prompt and response), tool invocations (tool name, input parameters, output, latency, success/failure), human handoffs (who was asked, what they responded), sub-agent calls (if multi-agent).  
* Expandable detail per step: Click any step to see: full input prompt (with system prompt, context, user message), full output (raw response), token count (input/output), latency, model used, temperature, any guardrails that fired (and enforcement action taken).  
* Visual flow: A waterfall-style visualization showing timing: which steps ran sequentially, which ran in parallel, total elapsed time, and where the agent spent the most time.  
* Diff comparison: Compare two traces side-by-side (e.g., successful run vs. failed run, or v1 agent vs. v2 agent on the same input) to identify divergence points.  
* Annotation & grading: Evaluators can annotate each step with quality grades (correct/incorrect/partially-correct), add comments, and flag specific steps for review. These annotations feed into evaluation datasets.  
* Replay: Re-run the same input through the agent (current or different version) and compare the new trace against the original.  
* Cost rollup: Total cost of the execution broken down by step (LLM calls, tool calls, compute).  
* Guardrail audit trail: Shows every guardrail check that was evaluated during execution, with pass/fail/override results.

**Cross-References:** Step-by-step layout relates to Inference Trace Panel (§9.2) but is much more detailed and covers tool calls, not just reasoning. Waterfall timing relates to Cycle Time Breakdown Chart (§23.6.2). Annotations and grading connect to Commenting & Annotation Overlay (§17.2). Guardrail audit links to Agent Guardrail Configuration Panel (§26.4.2).

**References**: LangSmith trace viewer (step-by-step LLM \+ tool traces with annotation), OpenAI Evals (trace grading, automated prompt optimization), Microsoft Foundry observability (monitoring, evaluating multi-agent systems), Arize Phoenix (LLM observability), Braintrust (eval and tracing), Weights & Biases Weave (agent tracing).

### 26.4.4 Human-in-the-Loop Intervention Panel

**Description**: A structured decision interface presented to a human when an automated or agent workflow reaches a point requiring human judgment, input, or approval. More specialized than the Approval Task Card (§23.3.2) — this component is designed for real-time human-agent collaboration where the human needs full context about what the agent has done, what it wants to do next, and why it's asking for human input.

**Key Capabilities:**

* Context pane: Shows the agent's reasoning trace up to this point: what was the original goal, what steps have been completed, what was the result of each step, and what decision the agent has reached.  
* Agent recommendation: The agent's proposed next action with its confidence score and reasoning explanation. If multiple options were considered, show the top 2–3 with pros/cons.  
* Decision controls: The human can: approve (agent proceeds with its recommendation), override (human selects a different action from available options), provide input (fill in missing data the agent needs), escalate (route to a more senior reviewer), reject (abort the workflow with a reason).  
* Constraint information: Shows which guardrails triggered this intervention: cost limit approaching, confidence below threshold, sensitive data detected, destructive action requiring approval, policy requiring human sign-off.  
* Time sensitivity indicator: SLA countdown or urgency level. Some interventions are time-sensitive (e.g., customer waiting in a queue); others can wait (batch processing review).  
* Batch mode: When multiple similar interventions queue up, the human can review them in batch: see a table of pending decisions with key data columns, and approve/reject in bulk with optional exceptions.  
* Feedback loop: After the human decides, the panel captures the decision rationale (optional comment) and feeds it back to the agent/system for learning and future automation of similar decisions.

**Cross-References:** The approval action buttons extend Approval Task Card (§23.3.2). The context pane showing agent trace connects to Agent Execution Trace Viewer (§26.4.3). Batch mode extends Triage/Inbox Queue (§22.3.3). Time sensitivity uses SLA Timer (§22.3.2). The feedback capture integrates with the evaluation pipeline.

**References**: Orkes Conductor human task orchestration (human task forms with assignment policies, SLA chains), Camunda Tasklist (claim/complete/delegate user tasks in workflow), ServiceNow Agent Workspace recommended actions (AI suggests, human approves), Microsoft Foundry task adherence detection (detecting agent drift, requiring human correction), Pega case management human steps.

**Workflow use (§30)**: shows the agent's context inside 30.2.8 Proposal Review for an external agent's proposal. It stays a separate component for live agent runs.

## 26.5 Analytical Compositions & ERP Patterns

### 26.5.1 Analytical List Page

**Description**: A composite page pattern (not a single widget) that combines a KPI header area with a synchronized analytical chart and a detailed data table, all sharing the same filter context. Changing a filter, clicking a chart segment, or selecting a table row cross-filters all other elements on the page. This is the core pattern for operational analytics in SAP Fiori and is a well-defined page composition that doesn't exist as a component in the current library.

**Key Capabilities:**

* KPI header: A row of 3–6 KPI cards (large number, trend arrow, sparkline) at the top of the page. Clicking a KPI card applies it as a filter to the chart and table below.  
* Visual filter bar: Instead of a traditional text-based filter bar, filters are presented as interactive micro-charts (bar chart for categorical, range slider for numeric, date picker for temporal). Selecting a bar segment or adjusting a range immediately filters both the chart and table.  
* Main chart area: A chart (bar, line, donut, heatmap — user-selectable) showing the primary analytical dimension. Clicking a chart element filters the table to the corresponding subset.  
* Synchronized data table: A full data grid (§5.2) showing the individual records matching the current filter state. Selecting a row can open a detail pane or navigate to a record page.  
* Bidirectional cross-filtering: Filters flow in all directions: KPI → chart → table, chart → table, table selection → chart highlight. All components share a single filter context object.  
* Switchable views: Toggle the main area between chart+table (split), chart-only, or table-only modes.  
* Export: Export the current filtered view (all visible columns and rows) to CSV/XLSX/PDF.

**Cross-References:** This is a composition recipe using existing components: KPI metrics from Metric Card (§10.2) or Summary Card (§10.2), chart from Chart Container (§10.2.1), table from Composite Data Grid (§5.2), and filters from Query Builder (§3.4) or Filter Bar (§13.2). The novel element is the cross-filtering coordinator — a behavioral layer that synchronizes filter state across all child components bidirectionally.

**References**: SAP Fiori Analytical List Page floorplan (KPI tags \+ visual filters \+ chart \+ table), SAP Fiori Overview Page (card-based), Workday analytical reports, Looker cross-filtering dashboards, Tableau dashboard actions.

### 26.5.2 Business Process Instance Viewer

**Description**: A dedicated view showing the complete lifecycle of a single business process instance: all steps that have been completed, who completed them, when, with what data — plus the future steps that remain. This is distinct from the Rich Activity Log (§22.6.2) which shows chronological changes to an entity; the Business Process Instance Viewer is specifically about the process execution trajectory — a linear or branching sequence of designed steps with real execution data.

**Key Capabilities:**

* Stage/step visualization: The designed process is shown as a horizontal or vertical step sequence (similar to Case Lifecycle Stage Tracker §22.3.1). Each step shows: step name, assigned actor, status (completed/in-progress/pending/skipped/error), completion timestamp, and elapsed duration.  
* Completed steps enrichment: For completed steps, show: who completed it, what data was entered/changed (diff view), approval decision (if applicable), and any comments.  
* Current step highlight: The in-progress step is prominently highlighted with a pulsing indicator. Shows who currently owns it, how long it's been in this step, and any SLA countdown.  
* Future steps preview: Steps not yet reached are shown as greyed-out with their expected actors and any conditions that determine whether they'll be reached (conditional branches shown as fork indicators).  
* Process history vs. process definition: Toggle between viewing "what actually happened for this instance" and "what the process design says should happen." Deviations (skipped steps, added steps, reassignments) are highlighted.  
* Delegation trail: If any step was delegated, show the delegation chain (original assignee → delegate, with reason).  
* Recall / send-back: If the process supports it, show controls to send a step back to a prior step (common in Workday/ServiceNow for corrections).

**Cross-References:** Step visualization extends Case Lifecycle Stage Tracker (§22.3.1) with execution data. Step-level data diffs connect to Data Diff Viewer (§4.3). Delegation patterns from Workday/PeopleSoft. Approval steps link to Approval Task Card (§23.3.2). The full process view can be embedded in Record Detail Page (§22.1.4) as a "Process" tab.

**References**: Workday Business Process history (Process tab in inbox/archive showing step-by-step execution), ServiceNow Playbook Experience (stages with activities, completed/pending/locked), PeopleSoft Approval Monitor (chain of approvers with status), SAP workflow log.

## 26.6 Cross-Reference: Composition Patterns

Process Intelligence Hub  
├── Split Layout (§21.2.10, horizontal)  
│   ├── Left pane (60%):  
│   │   ├── Tab: Discovery → Process Discovery Map (§26.2.1)  
│   │   │     (complexity slider, animation mode, click node to drill)  
│   │   ├── Tab: Conformance → Conformance Overlay (§26.2.4)  
│   │   │     (BPMN model \+ actual paths, deviation highlights)  
│   │   ├── Tab: Heatmap → BPMN Heatmap Overlay (§26.2.2)  
│   │   │     (frequency/duration/incident toggles, target lines)  
│   │   └── Tab: Variants → Variant Explorer (§26.2.3)  
│   │         (ranked variant list, conformance coloring, comparison)  
│   └── Right pane (40%):  
│       ├── Filter context (shared across all tabs)  
│       ├── Selected node/variant detail panel  
│       └── Case table (filterable by variant or node)

Agent Operations Center  
├── Border Layout (§21.2.1)  
│   ├── North: Agent fleet health summary bar (from §26.4.1)  
│   ├── West: Agent Registry (§26.4.1) — sidebar catalog  
│   │   (searchable list of all agents with status indicators)  
│   ├── Center: Selected agent detail view  
│   │   ├── Tab: Overview → usage metrics, cost, satisfaction  
│   │   ├── Tab: Guardrails → Guardrail Config Panel (§26.4.2)  
│   │   ├── Tab: Traces → list of recent executions  
│   │   │     (click to open Trace Viewer §26.4.3 in detail)  
│   │   ├── Tab: Interventions → pending Human-in-the-Loop (§26.4.4)  
│   │   │     (batch review mode for queued decisions)  
│   │   └── Tab: Scorecard → Agent Service Scorecard (§23.5.2 adapted)  
│   └── South: Log Console (§24.2.1) — tailing agent output

ERP/HCM Workspace (Workday-style)  
├── Border Layout (§21.2.1)  
│   ├── North: Worklet / Quick-Action Tile Grid (§26.3.3)  
│   │     (role-personalized tiles: "My Team", "Time Off", "Expenses",  
│   │      "Approvals (7)", "Open Reqs (3)", "Compensation")  
│   ├── West: Multi-Level Sidebar (§15.4)  
│   │     (process categories: HR, Finance, Procurement, IT)  
│   ├── Center: Active record → Record Detail Page (§22.1.4)  
│   │   ├── Related Actions Menu (§26.3.2) — on entity header  
│   │   │     (context-sensitive: shows "Promote", "Transfer", "Terminate"  
│   │   │      only if role permits and state allows)  
│   │   ├── Tab: Details → Dynamic Form (§22.1.1)  
│   │   ├── Tab: Process → Business Process Instance Viewer (§26.5.2)  
│   │   │     (step-by-step execution with who/when/what)  
│   │   ├── Tab: Activity → Rich Activity Log (§22.6.2)  
│   │   └── Tab: Related → Relationship Manager (§22.1.5)  
│   └── East: Triage Inbox (§22.3.3)  
│         (pending approvals, to-dos, delegated tasks)

Support Agent Workspace (ServiceNow-style)  
├── Dock Layout (§21.2.9)  
│   ├── Left dock: Case list / Triage Inbox (§22.3.3)  
│   ├── Center: Selected case → Record Detail Page (§22.1.4)  
│   │   ├── Tab: Details → Dynamic Form (§22.1.1)  
│   │   ├── Tab: Playbook → Case Lifecycle Stage Tracker (§22.3.1)  
│   │   │     (stages: Intake → Triage → Resolve → Verify → Close)  
│   │   ├── Tab: Diagnose → Guided Decision Tree (§26.3.1)  
│   │   │     (interactive troubleshooting, auto-fills resolution fields)  
│   │   ├── Tab: Process → Business Process Instance Viewer (§26.5.2)  
│   │   └── Tab: Activity → Rich Activity Log (§22.6.2)  
│   ├── Right dock: AI Agent suggestion panel  
│   │   ├── Agent recommendation → Human-in-the-Loop (§26.4.4)  
│   │   │     (agent suggests resolution, agent provides confidence,  
│   │   │      human approves/overrides/escalates)  
│   │   └── Knowledge suggestions (search results)  
│   └── Bottom dock: Log Console (§24.2.1) — for debugging integrations

Operational Analytics (SAP Analytical List Page pattern)  
├── Analytical List Page (§26.5.1)  
│   ├── KPI Header: \[Total Orders: 12,340 ↑5%\] \[Avg Cycle Time: 3.2d ↓12%\]  
│   │                \[On-Time Rate: 94% →\] \[Open Issues: 47 ↑\]  
│   ├── Visual Filter Bar: \[Status: bar chart\] \[Region: bar chart\]  
│   │                       \[Date: range slider\] \[Amount: histogram\]  
│   ├── Main Chart: Stacked bar (orders by status over time)  
│   │     (click bar segment → filters table below)  
│   └── Data Table: Composite Data Grid (§5.2)  
│         (all individual orders matching current filters)  
│         (click row → navigate to Record Detail Page §22.1.4)

## 26.7 Research Notes: Components Considered But Already Covered

The following patterns were identified during research but are already adequately covered by existing components (listed with their existing coverage):

| Pattern Found | Platform(s) | Already Covered By |
| :---- | :---- | :---- |
| DMN Decision Table editor | Camunda | Decision Table (§22.4.4) |
| BPMN process designer | Camunda Modeler, Signavio | Visual Workflow Builder (§18.1) |
| Task inbox / worklist | Workday, ServiceNow, Camunda Tasklist | Triage / Inbox Queue (§22.3.3) |
| Case lifecycle stages | ServiceNow Playbooks, Pega | Case Lifecycle Stage Tracker (§22.3.1) |
| SLA countdown | ServiceNow, Freshdesk | SLA Timer (§22.3.2) |
| Pipeline execution view | Camunda Operate, Harness | Pipeline Execution Visualizer (§23.4.1) |
| Approval workflow | ServiceNow, Workday, Camunda | Approval Flow Designer (§23.3.1) \+ Approval Task Card (§23.3.2) |
| Org chart | Workday, PeopleSoft | Existing org chart patterns; Dependency Topology Map (§23.5.4) with hierarchical layout |
| Service / API catalog | MuleSoft Anypoint, Backstage | Service Catalog Browser (§23.5.1) |
| Runbook execution | ServiceNow, PagerDuty | Runbook / Playbook Runner (§23.7.3) |
| Agent live monitoring | Orkes, Camunda Operate | Agent Workflow Monitor (§22.4.2) |
| Event-driven automation rules | ServiceNow Flow Designer, Workday BP | Automation Rule Builder (§22.4.5) |
| Knowledge wiki | ServiceNow Knowledge, Confluence | Knowledge Page Editor (§23.7.1) |
| Deployment environments | Zeet, Harness, ArgoCD | Environment Manager (§23.4.2) |

# 27\. Dynamic UI

The Dynamic UI layer is specified in full in `specs/dynamicui.prd.md` and governed by
ADR-140 through ADR-144. These five components are its user-facing surface; the headless
runtime that drives them lives in `runtime/` and is not a component.

## 27.1✅DynamicCanvas

**Description**: The rendered surface of the Dynamic UI layer. Mounts live components onto an infinite, pannable canvas from a `CanvasDocument`, wires them to each other through declarative bindings, and virtualizes anything off screen. Layout is authored as intent (`region` + `size`) and resolved by a deterministic packer; dragging a node promotes it to fixed coordinates the packer then flows around, so the canvas never overrides a position the user chose. Untouched nodes collapse to restorable chips. Consumes the runtime as `window.EnterpriseRuntime`. Registered `NOT_MOUNTABLE` — it is the canvas host, not a canvas citizen.

**References**: PostHog dashboards, Miro, Zethel, Google Gemini in Docs/Slides.

**Use Cases**: Conversational data exploration, agentic workflows where the UI is assembled per question, power-user analysis surfaces.

## 27.2✅WorkspaceShell

**Description**: Chrome for the workspace tier — canvas tabs with pinning, a new-canvas control, a content region the canvas mounts into, and a conditional history scrubber. Presentation only: holds no storage, every control emits and the host decides. NOT to be confused with TenantSwitcher (§15.1), which switches tenants; this switches canvases within one workspace.

**References**: VS Code editor tabs, Figma pages, PostHog dashboard tabs.

**Use Cases**: Multi-project knowledge work, one canvas per topic within a project, rewinding a canvas to an earlier turn.

## 27.3✅ChatDock

**Description**: The conversation surface for a dynamic UI. Docks to the bottom and hovers over the canvas, which slides behind it — deliberately not a pinned sidebar, since the canvas is the work and chat is how you steer it. Turn transcript as a live region, separate select (rewind) and branch (fork) controls, busy state, and draft preservation across state round-trips. No model integration; it emits and the host decides.

**References**: Google Gemini in Docs/Slides, Notion AI, Raycast.

**Use Cases**: Steering a dynamic canvas by natural language, scrubbing back through a session, branching an exploration.

## 27.4✅StickyNote

**Description**: Pinnable note for the dynamic canvas — the knowledge worker's margin scribble. Plain textarea with a five-colour palette, collapsible, read-only mode, and field aliases so DynamicFormSwitcher can drive it. Trivial mount cost by design so that fifty notes stay affordable under the canvas budget. Exercises all three anchor modes.

**References**: Miro sticky notes, Apple Notes, Figma comments.

**Use Cases**: Annotating a canvas mid-investigation, pinning a caveat to a specific table, carrying a reminder across sessions.

## 27.5✅Annotation

**Description**: Callout, arrow and highlight overlays for the dynamic canvas. Inline SVG per annotation rather than a pooled layer, so each stays an ordinary canvas citizen that can be mounted, virtualized, wired and restored like any other node. Click-through so overlays never swallow content clicks; labelled overlays announce, unlabelled decorative ones are hidden from assistive tech.

**References**: Figma annotations, Snagit callouts, Loom drawing tools.

**Use Cases**: Calling out an anomaly in a chart, drawing attention to a row during a walkthrough, marking a region for follow-up.

# 28\. Public Surfaces

Components for public, unauthenticated pages — the marketing site rather than the
application shell. Designed CSS-first: the stylesheet is the contract and works on
hand-authored markup with no script on the page, while a thin factory renders the
same markup for application consumers. Specified in
`specs/marketinghero-sitefooter.prd.md` and governed by ADR-146.

## 28.1✅Marketing Hero

Public-page introduction area: optional eyebrow, heading, supporting paragraph, up to
two actions, and an optional media slot. Stacked, centered, and split layouts, with a
configurable breakpoint at which the split collapses. The eyebrow follows the heading
in the DOM and is lifted above it with `order: -1`, so the heading stays first in
document order (ADR-146, D4).

## 28.2✅Site Footer

Semantic public-site footer: organization details, grouped navigation, contact
details, legal links, and optional build information, in one to four responsive
columns. Each group is a `<nav>` named by its own heading. Unvisited links are muted
and visited links take the accent colour — a deliberate inversion of the usual
convention (ADR-146, D5).

## 28.3✅Auth Card (Login Surface Parity)

**Description**: The canonical login card: brand header, error alert, identity-provider buttons, divider and footer link. One source drives both the app login and the Keycloak fallback login, so its class names and structure are a frozen contract (`CDN_CONTRACT.md` §2). Colors come from runtime `--bs-*` tokens, so it renders in light and dark mode. See `components/authcard/`.

**References**: Keycloak login themes, Auth0 Universal Login.

**Use Cases:** App login, identity-provider login pages, any sign-in surface that must match the app.

## 28.4✅Theme Init (Pre-Paint Theme Script)

**Description**: A tiny, dependency-free script that sets `data-bs-theme` on `<html>` before first paint. A page then opens in the user's theme, with no flash of the wrong mode. It reads the preference the app writes, so every page on the same domain, including the login pages, shows the same theme. See `components/themeinit/`.

**References**: next-themes (its pre-paint theme script).

**Use Cases:** Every page that loads the theme, login pages served by another system, static pages.

## 28.5✅Site Header

The top bar of a public page: the brand, the main links, utility links, up to two actions and a slot for ThemeToggle. Below 992 px a menu button, which the script adds, collapses the links behind a disclosure. With no script, every link shows and wraps. A sticky header sets `--siteheader-height`, so a heading reached by a link stops below it. A static page adopts its own markup with `adopt: true`. Specified in `specs/siteheader.prd.md`.

**Use Cases:** The header of a public site, such as www.knobby.io and outcrop.us.

## 28.6✅Media Frame

One product screenshot or one product video in a frame the theme styles, with an optional caption. A screenshot with a dark copy follows `data-bs-theme`, so ThemeToggle swaps it at once. A video uses the browser's own player, never plays by itself, and needs captions when it has speech. A video with a poster and no source is a placeholder, with a "Video coming soon" label that hides itself once the source arrives. It needs no script. Specified in `specs/mediaframe.prd.md`.

**Use Cases:** Product screenshots and videos on www.knobby.io and in Outcrop's guides.

## 28.7✅Consent Banner

Asks a visitor whether a public site may use cookies by category, with "Accept all" and "Reject all" of equal weight and a settings view with one switch per category, "Strictly necessary" always on. It is a region fixed to the bottom of the viewport, not a dialog, and sets `--consentbanner-height`. It stores the answer through ConsentCore, asks again for a new `policyVersion` or after `maxAgeDays`, reopens from any element with `data-consent-open`, and tells the site through `onChange`, the `consentchange` event and, optionally, Google Consent Mode. A withdrawal deletes the category's first-party cookies. With a recorder, a grant waits for it. Specified in `specs/consent.prd.md`.

**Use Cases:** Consent to analytics cookies on www.knobby.io and outcrop.us.

## 28.8✅Consent Prompt

Asks about one stated purpose, such as "Use my content to improve AI features", inline or inside a dialog the host owns. "Allow" and "Do not allow" have equal weight, and a granted purpose shows "Withdraw". Each decision goes through the page's ConsentCore, so the app's recorder keeps a record with a hash of the text the person saw. A grant waits for the recorder and offers "Try again" when it fails, and a spinner shows while the app's saved decisions load. A new `purposeVersion` asks again. Specified in `specs/consent.prd.md`.

**Use Cases:** The knobby.io app's consent to AI purposes.

## 28.9✅Site Section

The region of a public page that holds its text, tables and media between MarketingHero and SiteFooter. Its content sits in the page width, in line with the header, the hero and the footer, and running text keeps to a readable measure while a table, a figure or a component takes the full width. An optional header holds an eyebrow, a heading and a lede, left-aligned or centered. A section can sit on the muted or the emphasis band, and `sitesection-prose` keeps long text to the measure. Sections follow one another with no spacing classes. It styles what Markdown writes, and a pull quote. It needs no script. Specified in `specs/sitesection.prd.md`.

**Use Cases:** The sections of www.knobby.io and outcrop.us pages, and their Vision and Legal pages.

## 28.10✅Feature Grid

A grid of short items on a public page, in two, three or four columns, one column on a phone and at most two below 992 px. Each item has an optional icon in a tile that holds any icon pack's glyph, a title, a sentence or two, and an optional link or badge. Items are plain or tiles. A linked tile is one link with one focus stop and a ring round the tile, and a numbered grid shows each item's number as a large figure. Items in a row have one height, with their links at the bottom. It needs no script. Specified in `specs/featuregrid.prd.md`.

**Use Cases:** Audiences, capabilities, trust points, roadmap items, beliefs and contact channels on www.knobby.io and outcrop.us.

## 28.11✅Feature Row

A product image beside text on a public page. The text has an eyebrow, a heading one step below a section title, a short paragraph, points with a check mark, and a link or up to two buttons. From 992 px up the media, a MediaFrame, takes 7 of 12 columns, or half with `featurerow-equal`, and `featurerow-reverse` moves it to the left. Below 992 px the text comes first. The markup keeps the text first in both orientations, so the reading order never changes. Rows sit in a SiteSection and keep its rhythm between them. It needs no script. Specified in `specs/featurerow.prd.md`.

**Use Cases:** One row per app on the www.knobby.io home page, one per thing a capability does, and one per difference on a Compare page.

## 28.12✅CTA Band

The strong band near the end of a public page, just before SiteFooter: a heading, one sentence and up to two actions. It sits on the primary band by default, or on the muted band with `ctaband-muted`, and restyles the page's own `btn-primary` and `btn-outline-secondary` so both keep AA contrast and a visible focus ring on the band, in light and dark modes. Centered, or split with `ctaband-split` from 768 px up. Its background runs the full window and its content sits in the page width. It needs no script. Specified in `specs/ctaband.prd.md`.

**Use Cases:** The end of the www.knobby.io home, Platform, capability, Roadmap, Vision and Compare pages.

## 28.13✅Stack Diagram

A platform drawn as stacked layers in HTML and CSS: two to five layers, top to bottom, each a label and a row of items that wraps, with one layer emphasized by a heavier border and an optional rail on the right that spans every layer. An item is plain text or a link, with an optional text badge. Below 768 px the rail sits under the layers. A figure named by its caption, holding a list of layers that each hold a list of items, so a screen reader announces the structure. It needs no script. Specified in `specs/stackdiagram.prd.md`.

**Use Cases:** The platform picture on the www.knobby.io home and Platform pages.

## 28.14✅FAQ List

A list of questions whose answers open in place, built on `details` and `summary`, so it needs no script. Each question is a row with a divider, at the item-title size, with a chevron that turns when the row opens and the browser's marker hidden in every engine. The whole row is the target, 44 px under a coarse pointer, with the theme's focus ring. Find in page still opens a closed answer. Questions are plain text, with group headings outside the list. `faqlist-split` puts a section header on the left from 992 px up. Specified in `specs/faqlist.prd.md`.

**Use Cases:** The Support and Compare pages of www.knobby.io, and later Docs and Security.

## 28.15✅Comparison Table

A static table that compares products row by row: capabilities in rows, grouped by area with a header row across every column, and products in columns. Marks show "Yes", "Partly", "No" or "Planned" as a glyph with its word, or the glyph alone with the word read aloud. One column can be highlighted by a border and a tint, and cells can hold short text and link to footnotes below the table. The table scrolls inside a named, focusable container with a sticky header row and first column, so the page never scrolls sideways. It needs no script. Specified in `specs/comparisontable.prd.md`. The interactive comparison stays open as 19.3.

**Use Cases:** The Compare pages of www.knobby.io.

## 28.16✅Logo Cloud

A short heading, such as "Trusted by" or "Works with", over a row of organization logos that wraps, centered or aligned left, every logo 40 px tall. One muted tone by default, so no brand's colors take over the page, or full color with `logocloud-color`. Each logo can have a light and a dark copy that follow `data-bs-theme`, as MediaFrame's images do, with the hidden copy at `display: none` so a screen reader hears the name once. Every image's alt is the organization's name, and a linked logo takes its name from it. An optional line such as "and 40 more" sits under the row. It needs no script. Specified in `specs/logocloud.prd.md`.

**Use Cases:** Customers under the www.knobby.io home page hero, and integrations on the Platform page, once they may be named.

## 28.17✅Testimonials

Customer quotes on a public page: one featured quote, centered at a larger size, or a grid of two or three in equal tiles that stack below 768 px. Each quote is a `figure` with a `blockquote` and a `figcaption` that names the person, their role and their organization, with an optional photo and logo, both decoration, and an optional link. The stylesheet adds the quotation marks, so the text stays clean to copy and translate. Quotes never rotate. It needs no script. Specified in `specs/testimonials.prd.md`.

**Use Cases:** Customer quotes on the www.knobby.io home and capability pages, once customers give written permission.

## 28.18✅Stat Band

A row of two to four large figures on a public page, each with a short label, such as "40% less time in status meetings", and an optional list of sources that the figures link to. A description list: each label is a `dt` and its figure a `dd` in one group, so a screen reader reads the label with its figure, and the stylesheet shows the figure above the label at the page's figure size. One figure to a line on a phone, two from 576 px, all from 768 px. It sits in a SiteSection and takes the section's band. Nothing counts up. It needs no script. Specified in `specs/statband.prd.md`.

**Use Cases:** Customer results and platform figures on the www.knobby.io home and capability pages, once they can be sourced.

## 28.19✅Pricing Table

Two to four plan cards on a public page, each with a name, a one-line description, a price or text such as "Contact us", one action and a list of what it includes. One plan can be highlighted by a heavier border and a text badge. From 992 px the plans share rows, so their prices and actions line up. An optional monthly and yearly switch is two native radio buttons, and the stylesheet shows the prices of the one that is checked, so it works with no script. The optional script announces each switch politely, on its own markup or on a static page's with `adopt: true`. Specified in `specs/pricingtable.prd.md`.

**Use Cases:** The www.knobby.io Pricing page, once pricing is published.

## 28.20✅Site Backdrop

A light and a dark image fixed behind a whole public page, under every component, faint enough that every component above it stays readable. The page writes it as markup, with no inline style. The stylesheet shows the copy that matches the theme, covers the window, halves the image, and lets a plain SiteSection and MarketingHero show it, while the bands keep their backgrounds. Decoration only, with no motion, hidden under forced colors and in print. Specified in `specs/sitebackdrop.prd.md`.

**Use Cases:** The www.knobby.io home page, a faint field of knobs and dials that carries the name.

# 29\. Summary Matrix

| \# | Component | Category | Status |
| :---- | :---- | :---- | :---- |
| 1.1 | Date Picker | Pickers | DONE |
| 1.2 | Time Picker | Pickers | DONE |
| 1.3 | Duration Picker | Pickers | DONE |
| 1.4 | CRON Picker | Pickers | DONE |
| 1.5 | Timezone Picker | Pickers | DONE |
| 1.6 | Period Picker | Pickers | DONE |
| 1.7 | Sprint Picker | Pickers | DONE |
| 1.8 | Layout Picker | Pickers | DONE |
| 2.1 | Infinite Progress Modal | Progress | DONE |
| 2.2 | Steppable Progress Modal | Progress | DONE |
| 2.3 | Confirm Dialog | Progress | DONE |
| 2.4 | Error Dialog | Progress | DONE |
| 2.5 | Form Dialog | Progress | DONE |
| 2.6 | Ribbon | Dialogs & Overlays | DONE |
| 2.7 | Ribbon Builder | Dialogs & Overlays | DONE |
| 2.8 | Busy Spinner | Progress | DONE |
| 3.1 | Editable Combo Box | Data Entry | DONE |
| 3.2 | Multiselect Combo Box | Data Entry | DONE |
| 3.3 | Non-Password Masked Entry & View | Data Entry | DONE |
| 3.4 | Query Builder (Structured) | Data Entry | NEW |
| 3.5 | Color Picker | Data Entry | DONE |
| 3.6 | Slider | Data Entry | DONE |
| 3.7 | Font Dropdown | Data Entry | DONE |
| 3.8 | Symbol Picker | Data Entry | DONE |
| 3.9 | Angle Picker | Data Entry | DONE |
| 3.10 | Gradient Picker | Data Entry | DONE |
| 3.11 | Orientation Picker | Pickers | DONE |
| 3.12 | Sizes Picker | Pickers | DONE |
| 3.13 | Margins Picker | Pickers | DONE |
| 3.14 | Tool Color Picker | Pickers | DONE |
| 3.15 | Columns Picker | Pickers | DONE |
| 3.16 | Spacing Picker | Pickers | DONE |
| 4.1 | Markdown Editor \+ Viewer with Tab & Side-by-Side Views | Rich Content | DONE |
| 4.2 | Code Editor (JSON/YAML/General Purpose) | Rich Content | DONE |
| 4.3 | Data Diff Viewer | Rich Content | NEW |
| 4.4 | LaTeX Editor | Rich Content | DONE |
| 5.1 | Data Grid | Data Grids | DONE |
| 5.2 | Composite Data Grid | Data Grids | NEW |
| 5.3 | Pivot Table Builder | Data Grids | NEW |
| 5.4 | Visual Table Editor | Data Grids | DONE |
| 6.1 | Tree View | Tree Structures | DONE |
| 6.2 | Tree Grid | Tree Structures | DONE |
| 7.1 | Tool / Action Bar | Toolbars | DONE |
| 7.2 | Status Bar | Toolbars | DONE |
| 7.3 | Banner Bar | Toolbars | DONE |
| 7.4 | Graph Toolbar | Toolbars | DONE |
| 7.5 | LineWidthPicker | Toolbars | DONE |
| 7.6 | LineTypePicker | Toolbars | DONE |
| 7.7 | LineShapePicker | Toolbars | DONE |
| 7.8 | LineEndingPicker | Toolbars | DONE |
| 7.9 | Magnifier | Toolbars | DONE |
| 7.10 | Ruler | Toolbars | DONE |
| 7.11 | Inline Toolbar | Toolbars & Status | DONE |
| 8.1 | Tabbed Panel (Top or Bottom Dock) | Containers | DONE |
| 8.2 | Sidebar (Left or Right Dock) | Containers | DONE |
| 8.3 | NavRail (App-level Primary Navigation) | Containers | DONE |
| 9.1 | Conversation Container with MCP UI | AI/ML | DONE |
| 9.2 | Inference Trace Panel | AI/ML | NEW |
| 9.3 | Reasoning Accordion (Chain of Thought) | AI/ML | DONE |
| 9.4 | Human-in-the-Loop (HITL) Queue | AI/ML | NEW |
| 9.5 | Model Performance Monitor | AI/ML | NEW |
| 9.6 | Prompt Template Manager | AI/ML | DONE |
| 9.7 | Reasoning Explorer (Composite Component) | AI/ML | NEW |
| 9.8 | Beam / Lane View | AI/ML | NEW |
| 9.9 | Reasoning Sankey Diagram | AI/ML | NEW |
| 10.1 | Gauge (Time / Value) | Metrics | DONE |
| 10.2 | KPI / Metric Card | Metrics | DONE |
| 10.2.1 | Chart Panel (Chart.js wrapper) | Metrics & Visualization | DONE |
| 10.3 | Dashboard Grid | Metrics | NEW |
| 10.4 | SpineMap (Capability Map) | Metrics | DONE |
| 10.5 | GraphCanvas (SVG Graph Visualization) | Metrics | DONE |
| 10.6 | GraphCanvasMx (maxGraph Graph Visualization) | Metrics | DONE |
| 10.7 | Graph Legend | Metrics | DONE |
| 10.8 | Graph Minimap | Metrics | DONE |
| 11.1 | Event Timeline | Events | DONE |
| 11.2 | Activity Feed | Events | DONE |
| 11.3 | Changelog / Release Notes Display | Events | NEW |
| 11.4 | Vertical Timeline | Events | DONE |
| 12.1 | Walkthrough (Guided Tour) | UX | DONE |
| 12.2 | Command Palette (AI-Enhanced) | UX | DONE |
| 12.3 | Contextual Onboarding Hotspots | UX | NEW |
| 12.4 | Empty State | UX | DONE |
| 12.5 | Skeleton Loader | UX | DONE |
| 12.6 | DocViewer (Documentation Layout) | UX | DONE |
| 12.7 | HelpDrawer (Contextual Help Panel) | UX | DONE |
| 12.8 | HelpTooltip (Contextual Help Icon) | UX | DONE |
| 12.9 | HoverCard (Informational Hover Preview) | UX | DONE |
| 12.10 | Context Menu | UX & Onboarding | DONE |
| 12.11 | Gesture Recognizer (Touch, Mouse and Pen) | UX | DONE |
| 13.1 | Facet Filter Sidebar | Filtering | NEW |
| 13.2 | Facet-Aware Search Bar | Filtering | DONE |
| 13.3 | Freeform & Taxonomy Tagger | Filtering | DONE |
| 13.4 | Saved Views / Saved Filters | Filtering | NEW |
| 13.5 | Search Box | Filtering | DONE |
| 13.6 | Query Language Syntax Colors | Filtering | DONE |
| 13.7 | Query Expression Builder | Filtering | DONE |
| 14.1 | File Upload / Download Manager | Content | DONE |
| 14.2 | Screenshot & Video Capture | Content | NEW |
| 14.3 | File Explorer / Asset Browser | Content | DONE |
| 14.4 | ExplorerPicker (Resource Selection) | Content | DONE |
| 15.1 | Multi-Tenant Switcher | Navigation | DONE |
| 15.2 | Draggable Workspace Tabs | Navigation | NEW |
| 15.3 | Breadcrumb Navigation (Contextual) | Navigation | DONE |
| 15.4 | Multi-Level Collapsible Sidebar | Navigation | NEW |
| 15.5 | User Menu | Navigation | DONE |
| 15.6 | App Launcher | Navigation | DONE |
| 16.1 | RBAC Permission Matrix | Governance | DONE |
| 16.2 | Immutable Audit Log Viewer | Governance | DONE |
| 16.3 | Secret / API Key Manager | Governance | NEW |
| 17.1 | Notification Center (In-App Bell) | Communication | DONE |
| 17.2 | Commenting & Annotation Overlay | Communication | DONE |
| 17.3 | Comment Thread | Communication & Collaboration | NEW |
| 17.4 | Comment Panel | Communication & Collaboration | NEW |
| 18.1 | Visual Workflow Builder (Node Canvas) | Workflows | NEW |
| 18.2 | Multi-Stage Stepper (Wizard) | Workflows | DONE |
| 18.3 | Approval Flow Indicator | Workflows | NEW |
| 19.1 | Kanban Board | Layout | NEW |
| 19.2 | Calendar / Scheduler View | Layout | NEW |
| 19.3 | Comparison Table | Layout | NEW |
| 19.4 | Property Inspector (Slide-out Drawer) | Layout | DONE |
| 19.5 | Split / Resizable Panes | Layout | DONE |
| 20.1 | Status Badges & Health Indicators | Feedback | DONE |
| 20.2 | Toast / Snackbar Notifications | Feedback | DONE |
| 20.3 | Inline Validation & Field-Level Feedback | Feedback | NEW |
| 20.4 | Pill (Inline Entity Reference) | Feedback | DONE |
| 20.5 | RichTextInput (Lightweight Rich Text) | Input | DONE |
| 20.6 | PersonChip (Person Identity Chip) | People | DONE |
| 20.7 | PeoplePicker (Person Selector) | People | DONE |
| 20.8 | PresenceIndicator (Avatar Stack) | People | DONE |
| 20.9 | ShareDialog (Share Modal) | People | DONE |
| 20.10 | TypeBadge (Ontology Type Badge) | Feedback | DONE |
| 20.11 | Feedback (Rating and Problem Reports) | System Feedback & Indicators | DONE |
| 21.2.1 | Border Layout Container | Layout Containers | DONE |
| 21.2.2 | Box Layout Container (Stack) | Layout Containers | DONE |
| 21.2.3 | Flow Layout Container (Wrap) | Layout Containers | DONE |
| 21.2.4 | Grid Layout Container (Uniform) | Layout Containers | DONE |
| 21.2.5 | Flex Grid Layout Container (Advanced) | Layout Containers | DONE |
| 21.2.6 | Card Layout Container (Indexed Stack) | Layout Containers | DONE |
| 21.2.7 | Layer Layout Container (Z-Stack) | Layout Containers | DONE |
| 21.2.8 | Anchor Layout Container (Constraint) | Layout Containers | DONE |
| 21.2.9 | Dock Layout Container (IDE-Style) | Layout Containers | DONE |
| 21.2.10 | Split Layout Container (Resizable Panes) | Layout Containers | DONE |
| 21.2.11 | Stack Layout (Collapsible Panels) | Layout Containers | DONE |
| 22.1.1 | Dynamic Form Builder | Work Item & Record | NEW |
| 22.1.2 | Custom Field Definition Manager | Work Item & Record | NEW |
| 22.1.3 | Work Item Card (Configurable) | Work Item & Record | NEW |
| 22.1.4 | Record Detail Page (Composable) | Work Item & Record | NEW |
| 22.1.5 | Relationship / Link Manager | Work Item & Record | DONE |
| 22.2.1 | Gantt / Timeline Chart | Planning & Tracking | DONE |
| 22.2.2 | Backlog / Priority List | Planning & Tracking | NEW |
| 22.2.3 | Sprint / Cycle Board | Planning & Tracking | NEW |
| 22.2.4 | Roadmap / Initiative View | Planning & Tracking | NEW |
| 22.3.1 | Case Lifecycle Stage Tracker | Case & Lifecycle | NEW |
| 22.3.2 | SLA Timer / Countdown Display | Case & Lifecycle | DONE |
| 22.3.3 | Triage / Inbox Queue | Case & Lifecycle | NEW |
| 22.4.1 | Snippet / Template Manager | Automation & Policy | NEW |
| 22.4.2 | Agent Workflow Monitor (Live) | Automation & Policy | NEW |
| 22.4.3 | Policy Rule Editor | Automation & Policy | NEW |
| 22.4.4 | Decision Table | Automation & Policy | NEW |
| 22.4.5 | Automation Rule Builder (Event → Condition → Action) | Automation & Policy | NEW |
| 22.5.1 | Burndown / Burnup Chart | Analytics | NEW |
| 22.5.2 | Velocity Chart | Analytics | NEW |
| 22.5.3 | Cumulative Flow Diagram (CFD) | Analytics | NEW |
| 22.6.1 | Mention / Autocomplete Popover | Communication | NEW |
| 22.6.2 | Rich Activity Log (Unified) | Communication | NEW |
| 23.2.1 | OKR Hierarchy Tree | Strategic Goals & OKR | NEW |
| 23.2.2 | Goal Progress Dashboard | Strategic Goals & OKR | NEW |
| 23.2.3 | Scenario Planner / What-If Comparator | Strategic Goals & OKR | NEW |
| 23.3.1 | Approval Flow Designer | Approval & Change Mgmt | NEW |
| 23.3.2 | Approval Task Card | Approval & Change Mgmt | NEW |
| 23.3.3 | Change Request Tracker | Approval & Change Mgmt | NEW |
| 23.4.1 | Pipeline Execution Visualizer | Orchestration & Pipeline | NEW |
| 23.4.2 | Environment Manager | Orchestration & Pipeline | NEW |
| 23.4.3 | Deployment Strategy Selector | Orchestration & Pipeline | NEW |
| 23.5.1 | Service Catalog Browser | Service Catalog & Infra | NEW |
| 23.5.2 | Service Scorecard | Service Catalog & Infra | NEW |
| 23.5.3 | Resource Capacity Planner | Service Catalog & Infra | NEW |
| 23.5.4 | Dependency Topology Map | Service Catalog & Infra | DONE |
| 23.6.1 | DORA Metrics Dashboard | Eng Intelligence & Flow | NEW |
| 23.6.2 | Cycle Time Breakdown Chart | Eng Intelligence & Flow | NEW |
| 23.6.3 | Investment Allocation Tracker | Eng Intelligence & Flow | NEW |
| 23.7.1 | Knowledge Page Editor (Structured Wiki) | Knowledge & Collaboration | NEW |
| 23.7.2 | Status Update / Check-In Composer | Knowledge & Collaboration | NEW |
| 23.7.3 | Runbook / Playbook Runner | Knowledge & Collaboration | NEW |
| 24.2.1 | Log Console | Dev & Ops Tooling | DONE |
| 24.3.1 | Social Post Composer | Enterprise Engagement | NEW |
| 24.3.2 | Social Feed | Enterprise Engagement | NEW |
| 24.3.3 | Poll / Survey Widget | Enterprise Engagement | NEW |
| 24.3.4 | Praise / Recognition Card | Enterprise Engagement | NEW |
| 24.3.5 | Announcement Banner (Targeted) | Enterprise Engagement | NEW |
| 25.2 | Smart Text Input Engine (STIE) | Behavioral / Non-UI | DONE |
| 26.2.1 | Process Discovery Map | Process Mining | NEW |
| 26.2.2 | BPMN Heatmap Overlay | Process Mining | NEW |
| 26.2.3 | Variant Explorer | Process Mining | NEW |
| 26.2.4 | Conformance Overlay (As-Is vs. To-Be) | Process Mining | NEW |
| 26.3.1 | Guided Decision Tree | Guided Operations | NEW |
| 26.3.2 | Related Actions Menu (Context-Sensitive) | ERP Patterns | NEW |
| 26.3.3 | Worklet / Quick-Action Tile Grid | ERP Patterns | NEW |
| 26.4.1 | Agent Registry / Fleet Dashboard | Agentic Enterprise | NEW |
| 26.4.2 | Agent Guardrail Configuration Panel | Agentic Enterprise | NEW |
| 26.4.3 | Agent Execution Trace Viewer | Agentic Enterprise | NEW |
| 26.4.4 | Human-in-the-Loop Intervention Panel | Agentic Enterprise | NEW |
| 26.5.1 | Analytical List Page | ERP Patterns | NEW |
| 26.5.2 | Business Process Instance Viewer | ERP / ITSM Patterns | NEW |
| 27.1 | DynamicCanvas | Dynamic UI | DONE |
| 27.2 | WorkspaceShell | Dynamic UI | DONE |
| 27.3 | ChatDock | Dynamic UI | DONE |
| 27.4 | StickyNote | Dynamic UI | DONE |
| 27.5 | Annotation | Dynamic UI | DONE |
| 28.1 | Marketing Hero | Public Surfaces | DONE |
| 28.2 | Site Footer | Public Surfaces | DONE |
| 28.3 | Auth Card (Login Surface Parity) | Identity & Auth | DONE |
| 28.4 | Theme Init (Pre-Paint Theme Script) | Identity & Auth | DONE |
| 28.5 | Site Header | Public Surfaces | DONE |
| 28.6 | Media Frame | Public Surfaces | DONE |
| 28.7 | Consent Banner | Public Surfaces | DONE |
| 28.8 | Consent Prompt | Public Surfaces | DONE |
| 28.9 | Site Section | Public Surfaces | DONE |
| 28.10 | Feature Grid | Public Surfaces | DONE |
| 28.11 | Feature Row | Public Surfaces | DONE |
| 28.12 | CTA Band | Public Surfaces | DONE |
| 28.13 | Stack Diagram | Public Surfaces | DONE |
| 28.14 | FAQ List | Public Surfaces | DONE |
| 28.15 | Comparison Table | Public Surfaces | DONE |
| 28.16 | Logo Cloud | Public Surfaces | DONE |
| 28.17 | Testimonials | Public Surfaces | DONE |
| 28.18 | Stat Band | Public Surfaces | DONE |
| 28.19 | Pricing Table | Public Surfaces | DONE |
| 28.20 | Site Backdrop | Public Surfaces | DONE |
| 30.2.1 | CEL Editor | Workflow System | NEW |
| 30.2.2 | Protected Value | Workflow System | NEW |
| 30.2.3 | Evidence-Linked Prose | Workflow System | NEW |
| 30.2.4 | Point-in-Time Control | Workflow System | NEW |
| 30.2.5 | Evidence Panel | Workflow System | NEW |
| 30.2.6 | Proposal Card | Workflow System | NEW |
| 30.2.7 | Screen Builder (Planned, Tentative) | Workflow System | NEW (tentative) |
| 30.2.8 | Proposal Review | Workflow System | NEW |
| 30.3.1 | GraphCanvas (10.5, 10.6) | Workflow System | NEW (extension) |
| 30.3.2 | Form Dialog (2.5) and Multi-Stage Stepper (18.2) | Workflow System | NEW (extension) |
| 30.3.3 | Chart Panel (10.2.1) | Workflow System | NEW (extension) |
| 30.3.4 | Data Grid (5.1) | Workflow System | NEW (extension) |
| 30.3.5 | Pill (20.4) | Workflow System | NEW (extension) |
| 30.3.6 | Event Timeline (11.1) and Immutable Audit Log Viewer (16.2) | Workflow System | NEW (extension) |
| 31.2.1 | Rich Button | Buttons | DONE |
| 31.2.2 | Split Button | Buttons | DONE |
| 31.2.3 | Progress Button | Buttons | DONE |
| 31.2.4 | State Switch | Data Entry | NEW |
| 31.2.5 | Choice Cards | Data Entry | DONE |
| 31.2.6 | Number Input | Data Entry | DONE |
| 31.2.7 | Readout and Readout List | Metrics | DONE |
| 31.2.8 | Alert Frame | System Feedback | NEW |
| 31.2.9 | Voice Recorder | AI and Communication | NEW |
| 31.2.10 | Control Lock | Collaboration | DONE |
| 31.2.11 | Verdict Toggle | Data Entry | NEW |
| 31.2.12 | On-Screen Number Pad | Data Entry | NEW |
| 31.3.1 | NotificationCenter alerts | Communication | DONE |
| 31.3.2 | Gauge trend | Metrics | NEW (extension) |
| 31.3.3 | Calendar compact forms | Layout | NEW (extension) |
| 31.3.4 | Stepper dots and run states | Workflows | NEW (extension) |
| 31.3.5 | ConfirmDialog slide to confirm | Progress | DONE |
| 31.3.6 | Shell clock | Navigation | NEW (extension) |
| 31.3.7 | Toolbar icon-pair toggles | Toolbars | NEW (extension) |
| 31.4.1 | ChartPanel kinds | Metrics | DONE |
| 31.4.2 | ChartPanel lines, bands and markers | Metrics | DONE |
| 31.4.3 | ChartPanel time axis, zoom and linking | Metrics | DONE |
| 31.4.4 | ChartPanel export and patterns | Metrics | NEW (extension) |
| 31.4.5 | Heatmap and Calendar Heatmap | Metrics | DONE |
| 31.4.6 | Treemap and Sunburst | Metrics | NEW |
| 31.4.7 | Funnel | Metrics | NEW |
| 31.4.8 | Box Plot | Metrics | NEW |
| 31.4.9 | Other chart kinds | Metrics | NEW |
| 31.5.1 | On-Call Schedule | Operations | DONE |
| 31.5.2 | Escalation Policy Editor | Operations | NEW |
| 31.5.3 | Alert Console | Operations | NEW |
| 31.5.4 | Incident Header and Responder Roster | Operations | DONE |
| 31.5.5 | Uptime Bar | Operations | DONE |
| 31.5.6 | Service Status Board | Operations | NEW |
| 31.5.7 | Maintenance Window | Operations | NEW |
| 31.5.8 | Event Timeline incident log | Operations | NEW (extension) |

Library totals (2026-12-18): 261 entries. 141 are implemented, 103 are planned components, and 17 are planned extensions to existing components (30.3 and §31). The library has 145 component directories. Each row's number is its heading number above.

# 30\. Workflow System Components

## 30.1 Background

This section adds what the workflow system needs beyond the existing catalog. The workflow system has five workstreams: the semantic kernel and its ledger, process-integrated apps, AI-powered change management, policy controls, and workflow insights. A second SaaS product needs the same workflow capabilities, so each entry is a reusable component with a contract, not a screen.

The section comes from an addendum written outside this repository. It is adapted here in two ways:

* **Smaller components first.** Each new component composes existing or planned smaller components rather than absorbing them. So 3.4 Query Builder, 4.3 Data Diff Viewer, 23.3.2 Approval Task Card and 26.4.4 Human-in-the-Loop Intervention Panel stay separate entries. Products outside the workflow system can then use them alone. The addendum's single "Proposal Card and Proposal Review" entry is split into 30.2.6 and 30.2.8 for the same reason.
* **This library's conventions.** Options and fields are camelCase. String values are kebab-case. A component reports user actions through `on<Event>` callbacks and its `on(channel)` channels. A request that needs an answer from the host is a provider. A provider is an async option, called with a request and an `AbortSignal`, such as CommandPalette `source` or FacetSearch `loadValues`. Over A2UI, a provider becomes `on<Request>` with its answer at `<request>Result`, and a channel becomes `on<Channel>`. 30.5 maps each name in the addendum to the name used here.

Four ground rules apply to every entry in this section:

1. **Components carry no business logic.** The host resolves visibility, protection, entitlement, drift, conformance, health and authorship. The component receives a state and renders it.
2. **Components consume and produce JSON.** Where a value's native form is a CEL expression, the component consumes and produces CEL text. The host translates between CEL and any other format it needs.
3. **Components are theme-agnostic.** These entries specify behavior, contracts and use. The theme decides appearance.
4. **A value the user may not see never reaches the component.** The host sends the filtered projection. No component renders a value and then hides it.

Three shared contracts appear in several entries:

**Protection.** Every data-bearing component accepts a `protection` per field:

| `protection` | Meaning | Render rule |
| :---- | :---- | :---- |
| `"visible"` | The user may read the value | Render the value |
| `"masked"` | The user may know the field has a value | Render a fixed-width mask. Never derive its length from the value. Offer no copy action. |
| `"redacted"` | The user may know the field exists and why it is hidden | Render the label and the host's `reason` |
| `"suppressed"` | An aggregate is withheld, for example because a group is below the minimum size | Render the label and the host's `reason` |

A fifth case, absent, has no value: the host leaves the field out, and the component reserves no space for it. There is no client-side reveal. Visibility changes only when the host sends a new projection.

**Authorship.** Rendered content can carry `authorship: { authoredBy, confirmed }`, where `authoredBy` is `"human"`, `"platform"` or `"external-agent"`, and `confirmed` is a boolean. Components expose authorship as data attributes for the theme. Where the host allows confirmation, they report it through `onConfirm`. Components do not decide how authorship looks.

**Reference state.** A reference is a value that names another record. It carries a `referenceState` of `"current"`, `"drifted"` (the record changed since capture) or `"unresolvable"`. The host computes the state. The component renders it and offers navigation. 20.4 Pill renders references, with the extension in 30.3.5.

## 30.2 New Components

### 30.2.1 CEL Editor

**Description**: An editor for one Common Expression Language (CEL) expression, with three synchronized modes: natural language, builder and code. All three read and write the same CEL text. The host supplies an environment schema: variables with types, functions, macros and enumerated values. The editor uses it for completion, value pickers and operator menus. Highlighting and tokenizing run in the component, from the CEL grammar. Semantic checks, translation and evaluation run in the host, through providers.

**Built from:**

* **Code mode:** 4.2 Code Editor with a CEL language mode. CodeMirror's stream parser, lint and autocomplete modules are already vendored, so CEL needs no new served dependency. Diagnostics from the host appear in the gutter.
* **Builder mode:** 3.4 Query Builder, which stays a separate, CEL-agnostic component that edits a JSON condition tree. The CEL Editor maps the subset of CEL the builder can represent to and from that tree. When the expression holds anything outside that subset, builder mode turns read-only and offers "Edit in code". The editor never rewrites an expression to fit the builder.
* **Natural-language mode:** a prompt input. The host answers with CEL marked `authoredBy: "platform"` and `confirmed: false`, which the user accepts, adjusts in another mode, or discards.
* **Test panel:** a sample-context editor, the result, and an optional step trace from the host.
* **Version comparison:** 4.3 Data Diff Viewer.

**Contract:**

* Options: `schema` (environment schema, JSON), `value` (CEL text), `modes`, `samples`, `readOnly`.
* Providers: `translate({ text, schema }, signal)` answers CEL text with authorship. `compile({ value }, signal)` answers diagnostics with positions. `evaluate({ value, context }, signal)` answers a result and an optional trace.
* Events: `onChange({ value, tree? })`, where `tree` is the builder's JSON when the user authored in builder mode. `onModeChange({ mode })`. `onAcceptProposal({ value })`.
* States: `"valid"`, `"invalid"`, `"pending"`, `"builder-unavailable"`, `"read-only"`.

**Cross-References**: 3.4 Query Builder (builder mode), 4.2 Code Editor (code mode), 4.3 Data Diff Viewer (versions). 22.4.3 Policy Rule Editor and 22.4.5 Automation Rule Builder can host it for their conditions. A saved expression enters the change spine as a proposal, through 30.2.6.

**References**: Google CEL playground, Jira JQL editor, Segment audience builder, Monaco Editor diagnostics.

**Use Cases:** Policy rules, timeline service-level constraints, condition subscriptions, routing conditions, field visibility rules (authored here, evaluated by the host), computed fields.

### 30.2.2 Protected Value

**Description**: A field-level primitive that renders one value in one protection state. It is the single implementation of masked, redacted and suppressed rendering, so every data-bearing component shows the same signal for a protected value. It never receives a value it may not show. It differs from 3.3 Non-Password Masked Entry, which lets the user reveal the value. This primitive offers no reveal.

**Key Capabilities:**

* Renders `"visible"`, `"masked"`, `"redacted"` and `"suppressed"` by the shared contract in 30.1.
* A `type` hint gives `"masked"` a fixed width per type, never per value.
* Shows the host's `reason` for `"redacted"` and `"suppressed"` on demand, through 12.9 HoverCard.
* Optionally offers "Request access", which the host routes to its access flow.

**Contract:**

* Options: `protection`, `value` (only when `"visible"`), `reason`, `type`.
* Events: `onRequestAccess()`.
* States: the four protection values above.

**Cross-References**: Used by 2.5 Form Dialog (30.3.2), 5.1 Data Grid (30.3.4), and 11.1 Event Timeline and 16.2 Immutable Audit Log Viewer (30.3.6). Also used by 30.2.3, 30.2.5, 30.2.6 and 17.3.

**References**: Stripe dashboard masked keys (display only), Google Workspace DLP redaction markers.

**Use Cases:** Entity forms and detail pages, inbox previews, ledger timelines, analytics tables with small-group suppression, evidence samples.

### 30.2.3 Evidence-Linked Prose

**Description**: A block of sentences in which each sentence carries references to the events, decisions or records that support it. It renders readable prose with an evidence marker per sentence. Selecting a marker opens the reference, and hovering shows a summary. Protected spans inside a sentence render through 30.2.2. The block carries authorship, because the platform usually writes it.

**Built from:** 20.4 Pill for references, with reference states (30.3.5). 12.9 HoverCard for summaries. 30.2.2 Protected Value for protected spans. The token model of 25 Smart Text Input Engine can carry the inline references.

**Key Capabilities:**

* Sentence-level reference lists, each reference with an id, a type and a label.
* Partial rendering when some references are unavailable to the user: the sentence stays, and its marker shows as unavailable.
* Inline protected spans.
* An optional "More detail" action that asks the host for the next level.

**Contract:**

* Options: `sentences` (each with `text`, `references` and `protectedSpans`), `authorship`.
* Events: `onOpenReference({ reference })`, `onHoverReference({ reference })`, `onExpand()`.
* States: `"loading"`, `"ready"`, `"partial"`, `"empty"`.

**Cross-References**: Pairs with 10.2.1 Chart Panel when the host places a timeline chart below. Reads from the same event stream as 11.1 Event Timeline.

**References**: Perplexity inline citations, Google Scholar snippet links, pinpoint citations in legal briefs.

**Use Cases:** Instance narrative, process biography, change summary on a proposal, anomaly explanation.

### 30.2.4 Point-in-Time Control

**Description**: A control that sets an "as of" time for every projection on a page. The user picks a date, time and time zone, or snaps to a host marker, such as a version publication or a deployment. While the page is historical, a persistent banner shows the as-of time and offers "Return to live". The control reports the time, and the host refetches every projection. It also offers "Restore", which it reports as an intent. The host performs the restore as a new version.

**Built from:** 1.1 Date Picker, 1.2 Time Picker and 1.5 Timezone Picker, all shipped. 7.3 Banner Bar for the persistent banner. 2.3 Confirm Dialog for the restore intent, with a required justification when the host asks for one.

**Contract:**

* Options: `asOf`, `markers`, `min`, `max`, `timeZone`, `canRestore`, `restoreNeedsJustification`.
* Events: `onChange({ asOf })`, `onReturnToLive()`, `onRequestRestore({ asOf, justification })`.
* States: `"live"`, `"historical"`, `"pending"`.

**Cross-References**: Pairs with 4.3 Data Diff Viewer to compare two points in time.

**References**: Grafana time range picker, Google Docs version history, Datadog time selector, Git history views.

**Use Cases:** An auditor's view of a process as of a date, instance replay, baseline comparison, restoring a prior definition version.

### 30.2.5 Evidence Panel

**Description**: A panel that shows the evidence behind a proposal, an anomaly or an autonomy level. It shows observation counts, rates, baseline and observed windows, magnitude, confidence, and sample references. It renders the numbers it receives and computes nothing.

**Built from:** 10.2 KPI / Metric Card for metric rows, with a comparison value as its secondary stat. 20.4 Pill and 30.2.2 Protected Value for samples. 10.2.1 Chart Panel for host-supplied series, using the band and distribution kinds in 30.3.3.

**Contract:**

* Options: `metrics` (label, value, unit, optional comparison), `windows` (baseline and observed), `samples` (with reference state and protection), `series` (optional).
* Events: `onOpenSample({ sample })`, `onOpenChart()`.
* States: `"loading"`, `"ready"`, `"partial"`, `"empty"`.

**Cross-References**: Embedded in 30.2.6 Proposal Card (summary) and 30.2.8 Proposal Review (full).

**References**: LangSmith evaluation summaries, Datadog anomaly detail cards, Optimizely experiment results.

**Use Cases:** Proposal review, anomaly review, autonomy level display, justification of a service-level proposal.

### 30.2.6 Proposal Card

**Description**: The card for one proposed change in the change spine. It shows the change, and its proposer with authorship. It shows the plane it touches: `"definition"`, `"instance-operations"`, `"governance"` or `"data"`. It also shows an evidence summary, due information, and the decision actions the host allows. An anomaly card is a variant, with the plane `"observation"` and the actions accept, fold into baseline, or ignore.

**Built from:** 23.3.2 Approval Task Card, which supplies the card anatomy, the actions and the required comment. The proposal adds the plane, authorship, the evidence summary (30.2.5) and the adjust action. For a batch, 22.3.3 Triage / Inbox Queue lists these cards as rows. It supplies the shared columns, and a bulk decision with per-item exceptions.

**Key Capabilities:**

* Actions: accept, adjust, decline, delegate, request information. The host decides which appear, and which require a comment.
* Opens the full review in 30.2.8.
* Appears inline in 9.1 Conversation Container and in 22.3.3 Triage / Inbox Queue.

**Contract:**

* Options: `proposalId`, `plane`, `title`, `summary`, `proposer`, `authorship`, `evidence`, `diffs`, `actions`, `due`, `commentRequired`.
* Events: `onDecide({ action, comment, adjustments })`, `onOpenReview()`, `onOpenEvidence()`, `onOpenDiff({ diff })`, `onDelegate({ to })`.
* States: `"pending"`, `"pending-confirmation"`, `"decided"`, `"expired"`, `"superseded"`.

**Cross-References**: 23.3.2 Approval Task Card (base), 22.3.3 Triage / Inbox Queue (batch), 9.1 Conversation Container (inline). 23.3.3 Change Request Tracker keeps the lifecycle and uses this card at its approval stage.

**References**: GitHub pull request review, Harness manual approval, ServiceNow approval records, LangSmith annotation queues.

**Use Cases:** Definition change, policy change, service-level proposal, delegate proposal, anomaly review, external agent proposal.

### 30.2.7 Screen Builder (Planned, Tentative)

**Description**: A design-time editor that produces a screen specification. It reads a component manifest from the host. It offers a palette, a canvas of section 21 layout containers, a structure tree, a property inspector and a live preview. It exports the specification as JSON. Bindings are by name only: field ids and data source names from the project vocabulary. The builder never reads data. It is the 2.7 Ribbon Builder pattern applied to screens. The candidate specification format is the `CanvasDocument` of 27.1 DynamicCanvas, which would make DynamicCanvas the renderer for builder output.

**Sequencing**: The specification schema comes first, the renderer second and the builder third. The builder is the schema's second consumer, after platform-generated screens. Whatever the builder saves enters the change spine as a proposal, through 30.2.6. If forms become a screen type, 22.1.1 Dynamic Form Builder is a candidate to retire into this component.

**Built from:** 6.1 Tree View (structure), 19.4 Property Inspector (properties), section 21 layout containers (canvas), 27.1 DynamicCanvas (candidate renderer).

**Contract:**

* Options: `manifest`, `spec`, `vocabulary`, `sampleData`.
* Events: `onChange({ spec })`, `onSave({ spec })`, `onExport({ spec })`, `onPreview()`.
* States: `"valid"`, `"invalid"`, `"preview"`, `"read-only"`.

**References**: Retool editor, Appsmith canvas, Salesforce Lightning App Builder, Figma-to-spec export tools.

**Use Cases:** Author-edited front doors, app screens with declared bindings, human adjustment of platform-generated screens.

### 30.2.8 Proposal Review

**Description**: The full-page review of one proposal. It composes a diff, the evidence, an anchored discussion and the decision actions behind a confirmation. It is a composition of smaller components, in the way 22.1.4 Record Detail Page is.

**Built from:**

* **Diff:** 4.3 Data Diff Viewer, or GraphCanvas diff mode (30.3.1) for a process definition.
* **Evidence:** 30.2.5 Evidence Panel.
* **Discussion:** 17.4 Comment Panel and 17.3 Comment Thread, with threads anchored to a field, a delta or a graph node. 17.2 Commenting & Annotation Overlay places the pins on the diff.
* **Decision:** the 30.2.6 Proposal Card actions, with 2.3 Confirm Dialog and a required comment where the host asks for one.
* **Agent context:** for an external agent's proposal, 26.4.4 Human-in-the-Loop Intervention Panel shows what the agent did and why.

**Contract:**

* Options: the 30.2.6 options, plus `threads`.
* Events: the 30.2.6 events, plus the 17.3 and 17.4 events.
* States: the 30.2.6 states.

**References**: GitHub pull request review, Gerrit change review, Figma comment review.

**Use Cases:** Definition change review, policy change review, external agent proposal review.

## 30.3 Required Extensions to Existing Components

### 30.3.1 GraphCanvas (10.5, 10.6)

The workflow system renders process definitions, running instances and definition changes on GraphCanvas. Each feature consumes document JSON and reports events. None derives layout from business data.

* **Lane grouping:** group nodes by lane, with a per-lane edit state (`"editable"`, `"read-only"`, `"hidden"`) from the host. The existing group-by-namespace layout is the base.
* **Port node type:** a node with a version label and a pin state. Selecting it reports `onOpenPortContract`.
* **Edge states:** `"normal"`, `"drifted"`, `"unauthorized"`, `"never-executed"`, each with an entry in 10.7 Graph Legend.
* **Overlay values:** a map from node or edge id to a value on a scale, drawn as intensity, with a legend. The host computes the values. 26.2.2 BPMN Heatmap Overlay and 26.2.4 Conformance Overlay are built on this and on edge states, not separately.
* **Transient subgraphs:** a node that expands into a host-supplied subgraph and collapses back to a summary badge.
* **Parent-child nesting:** grouped nodes inside a containment boundary, distinct from lanes.
* **Diff mode:** two graph documents in. Each node and edge is tagged `"added"`, `"removed"`, `"changed"` or `"unchanged"`. They draw as an overlay or as synchronized side-by-side views, with next and previous change navigation.

### 30.3.2 Form Dialog (2.5) and Multi-Stage Stepper (18.2)

* **Repeated field groups** with add, remove and reorder, within host-declared minimum and maximum counts.
* **Drafts:** a debounced `onDraft({ values, versionToken })`. The host decides where drafts are stored.
* **Reference fields** with the shared reference states. An inline "Add new" opens another form, which returns the new id.
* **Protection per field,** through 30.2.2.
* **Refresh on trigger fields:** the form specification names the fields whose change needs the host. The form calls a `refresh({ values }, signal)` provider, and the host answers with a new field set. The affected sections show a pending state until the answer arrives. The form merges the new fields and keeps the values of fields that remain. No rule runs in the component. This differs from 22.1.1 Dynamic Form Builder, which evaluates visibility rules itself.
* **Read-only context fields:** fields sourced from other tables are marked apart from bound fields, and never sent on submit.
* **Help anchors** per field, which 12.7 HelpDrawer can scroll to.

### 30.3.3 Chart Panel (10.2.1)

* **Band kind:** a central line with a shaded band between two percentiles, such as the 50th and the 90th, and an optional target marker.
* **Distribution kind:** a histogram or a cumulative curve, with a marker at the current value.
* **Two-series timeline:** actual against expected per step, with step labels on the horizontal axis.
* **Multi-track timeline** for correlation, or the same through tracks on 11.1 Event Timeline. The host picks one, not both.
* The visually hidden table fallback carries over to every new kind.

### 30.3.4 Data Grid (5.1)

* **Edit session:** start a session and hold cell edits in a local buffer, with dirty markers. Show per-cell validation states from the host (20.3 Inline Validation). Commit one batch, with row version tokens.
* **Conflict state** per row when the host rejects a commit, with the server's value beside the entered value.
* **Discard session,** with confirmation through 2.3 Confirm Dialog.
* **Protected and suppressed cells,** through 30.2.2.

### 30.3.5 Pill (20.4)

* **Reference states:** `referenceState` of `"current"`, `"drifted"` or `"unresolvable"`, from the host, exposed for the theme. A drifted pill can open the reference as captured or as it is now.
* **Unavailable references:** a pill for a reference the user may not open shows as unavailable and opens nothing.

### 30.3.6 Event Timeline (11.1) and Immutable Audit Log Viewer (16.2)

* **Protected values** in event and change details, through 30.2.2.
* **Authorship** on each entry, by the shared contract in 30.1.

## 30.4 Cross-Reference: How These Components Compose

```
Instance outlook
├── 22.3.1 Case Lifecycle Stage Tracker (position, holder, health)
├── 30.2.3 Evidence-Linked Prose (narrative)
├── 10.2.1 Chart Panel (two-series timeline, band forecast, 30.3.3)
├── 30.2.5 Evidence Panel (comparative evidence)
├── 30.2.6 Proposal Card (service-level proposal, delegate proposal)
└── 30.2.4 Point-in-Time Control (replay)

Proposal review
├── 30.2.8 Proposal Review
│   ├── 4.3 Data Diff Viewer, or GraphCanvas diff mode (30.3.1)
│   ├── 30.2.5 Evidence Panel
│   ├── 17.4 Comment Panel and 17.3 Comment Thread (anchored)
│   ├── 30.2.6 Proposal Card actions, with 2.3 Confirm Dialog
│   └── 26.4.4 Human-in-the-Loop Intervention Panel (external agents)
├── 22.3.3 Triage / Inbox Queue (batch of 30.2.6 cards)
└── 9.1 Conversation Container (inline card)

Policy and condition authoring
├── 30.2.1 CEL Editor
│   ├── code mode: 4.2 Code Editor with a CEL language mode
│   ├── builder mode: 3.4 Query Builder
│   └── natural-language mode: host translation
├── 22.4.3 Policy Rule Editor (hosts the CEL Editor for conditions)
└── 30.2.6 Proposal Card (a saved expression enters the change spine)

App screen
├── 27.1 DynamicCanvas, or section 21 layout containers (renderer)
├── 2.5 Form Dialog with 30.3.2
├── 5.1 Data Grid with 30.3.4
├── 30.2.2 Protected Value (every field)
└── 30.2.7 Screen Builder (design time, tentative)
```

## 30.5 Names in the Addendum and in This Library

The addendum's contracts used kebab-case event names and snake_case fields. This section uses the library's names:

| Addendum | This library | Over A2UI |
| :---- | :---- | :---- |
| `authored_by`, `external_agent` | `authorship.authoredBy`, `"external-agent"` | the same, in the data model |
| `request-translate`, `request-compile`, `request-evaluate` | providers `translate`, `compile`, `evaluate` | `onTranslate` and `translateResult`, and likewise |
| `request-refresh` (Form Dialog) | provider `refresh` | `onRefresh` and `refreshResult` |
| `change`, `mode-change`, `accept-proposal` | `onChange`, `onModeChange`, `onAcceptProposal` | `onChange`, `onModeChange`, `onAcceptProposal` |
| `open-reference`, `hover-reference`, `expand` | `onOpenReference`, `onHoverReference`, `onExpand` | the same |
| `return-to-live`, `request-restore` | `onReturnToLive`, `onRequestRestore` | the same |
| `decide`, `open-review`, `open-evidence`, `open-diff`, `delegate` | `onDecide`, `onOpenReview`, `onOpenEvidence`, `onOpenDiff`, `onDelegate` | the same |
| `request-access`, `confirm` | `onRequestAccess`, `onConfirm` | the same |
| `draft`, `open-port-contract` | `onDraft`, `onOpenPortContract` | the same |
| "Proposal Card and Proposal Review" (30.2.6) | 30.2.6 Proposal Card and 30.2.8 Proposal Review | |

# 31\. General Components, Charts and Operations

**Status:** accepted by the owner on 15 December 2026. 31.2.1 Rich Button, 31.2.2 Split Button, 31.2.3 Progress Button, 31.2.5 Choice Cards, 31.2.6 Number Input, 31.2.7 Readout and Readout List, 31.2.10 Control Lock, 31.3.1 NotificationCenter alerts, 31.3.5 ConfirmDialog slide to confirm, 31.4.1 ChartPanel kinds, 31.4.2 ChartPanel lines, bands and markers, 31.4.5 Heatmap, 31.5.1 On-Call Schedule, 31.5.4 Incident Header and Responder Roster, and 31.5.5 Uptime Bar are built. Each heading gives the entry's priority. 31.7 records the owner's decisions.

## 31.1 Background

This section adds new components and extensions for rich web applications. It comes from a survey of three kinds of product: design systems for control and monitoring screens, a full charting library, and incident management tools. We kept what a general web application would use: operations dashboards, incident tools, monitoring, approval flows and AI tools that act on a person's behalf. We left out what only one industry needs, such as navigation instruments, plant equipment symbols and piping diagrams.

Each entry names our nearest component, so a reader can see whether it is new or a variation on one of ours.

**P1** is broadly useful and small to build. **P2** is useful in fewer applications, or larger. **P3** is for special settings, such as a kiosk.

## 31.2 New Components

### 31.2.1✅Rich Button (P1)

**Status:** built as RichButton, `createRichButton` (`components/richbutton/`, `specs/richbutton.prd.md`).

**Description**: A button with a label, a one- or two-line description, and optional leading and trailing icons, laid out vertically or horizontally. It is for an action that a short label cannot explain, such as "Import from CSV: columns are matched by name".

**Key Capabilities:**

* Label on one line, and a description of up to two lines, cut with an ellipsis and complete in the accessible name.
* Leading icon, such as the action's symbol, and trailing icon, such as a chevron for "goes somewhere".
* Vertical layout, icon above text, for a tile. Horizontal layout, icon beside text, for a list.
* Full width and full height options, so a set of rich buttons can fill a grid.
* Disabled state with a reason, shown through 12.8 HelpTooltip.

**Cross-References**: 12.4 EmptyState actions, and 2.5 FormDialog and 18.2 Multi-Stage Stepper when they start with "How do you want to begin?". A group of rich buttons with one selection is 31.2.5 Choice Cards.

**References**: Windows command link, GitHub "Create new" chooser.

**Use Cases:** Empty-state actions, wizard first steps, a settings page's main actions, an app launcher's large tiles.

### 31.2.2✅Split Button (P1)

**Status:** built as SplitButton, `createSplitButton` (`components/splitbutton/`, `specs/splitbutton.prd.md`).

**Description**: A standalone button with a primary action and a menu of related actions. Toolbar (7.1) and Ribbon (2.6) already draw split buttons inside themselves. This makes the same control usable anywhere, such as a form footer or a card.

**Key Capabilities:**

* Primary part runs the default action. Menu part opens a 12.10 ContextMenu of the others.
* Each part can be disabled on its own, for example when only the default is unavailable.
* Optional "remember the last choice", so the primary part becomes the action picked last.
* The menu can hold checkboxes, for an action with options, such as "Export, with comments".
* The keyboard opens the menu with `Alt` + `ArrowDown`, as a combobox does.

**Cross-References**: shares its menu with 12.10 ContextMenu, and its look with the split buttons of 7.1 Toolbar and 2.6 Ribbon.

**References**: Microsoft Fluent Split Button, GitHub "Merge pull request" button.

**Use Cases:** Save and Save as, Merge and Squash and merge, Export as PDF and other formats, Send and Schedule send.

### 31.2.3✅Progress Button (P1)

**Status:** built as ProgressButton, `createProgressButton` (`components/progressbutton/`, `specs/progressbutton.prd.md`).

**Description**: A button that starts a long action and shows its progress in itself, as a thin bar or as a ring around an icon. The person can see the action is running without another indicator, and the button cannot be pressed twice by mistake.

**Key Capabilities:**

* Linear type: a text button with a bar along it. Circular type: an icon button inside a progress ring, with an optional label below.
* A known percentage, or an open-ended "working" state.
* Disabled while running, with an optional Cancel.
* A finished state with a check, and a failed state with a reason, which return to normal after a set time.
* Announces start, finish and failure to a screen reader.

**Cross-References**: 2.1 and 2.2 Progress Modal for an action that must block the page. 14.1 FileUpload for uploads with a file list.

**References**: Material progress buttons.

**Use Cases:** Export, generate a report, run an agent task, sync, deploy.

### 31.2.4 State Switch (P2)

**Description**: A large two-state switch for a consequential setting, which names both the state and the action. The track says "Running", and the handle says "Stop". It can ask for a full drag, so a tap does not flip it by mistake.

**Key Capabilities:**

* State label and action label, both read by a screen reader.
* Variants for a normal state, an active state such as "Running", and a pending state while the host confirms.
* Optional drag-to-toggle with a threshold. A key press always works, with a confirm step when drag is on.
* Optional description below.

**Cross-References**: Bootstrap's form switch for an ordinary on and off. 31.3.5 ConfirmDialog's slide to confirm for a one-time action.

**References**: industrial start and stop controls.

**Use Cases:** Maintenance mode, a kill switch for a feature flag, start or stop a pipeline, take a service out of rotation.

### 31.2.5✅Choice Cards (P1)

**Status:** built as ChoiceCards, `createChoiceCards` (`components/choicecards/`, `specs/choicecards.prd.md`).

**Description**: A set of options shown as raised cards, where the person picks one, or several when allowed. Each card can carry a title, a description, an icon and a badge. It is a radio group or checkbox group with room to explain each option.

**Key Capabilities:**

* Single choice with radio semantics and arrow-key movement, or multiple choice with checkbox semantics.
* Card content: icon, title, description, an optional badge such as "Recommended", and an optional price or value line.
* Vertical list or responsive grid.
* Required state and form participation, so it works inside 2.5 FormDialog.
* A disabled option with a reason.

**Cross-References**: 31.2.1 Rich Button for actions instead of choices. The pickers of section 1 for long lists.

**References**: Stripe plan pickers, Vercel "Choose a template".

**Use Cases:** Plan or tier choice, a wizard's "what kind of project", export format, sharing level.

### 31.2.6✅Number Input (P1)

**Status:** built as NumberInput, `createNumberInput` (`components/numberinput/`, `specs/numberinput.prd.md`).

**Description**: A field for a number with a unit, local separators, limits and step buttons. MaskedEntry (3.3) formats text, and the browser's `<input type="number">` handles neither units nor separators well.

**Key Capabilities:**

* Unit shown in the field, such as "ms", "%" or "GB".
* Separators and fraction digits from the locale, with the value kept as a number.
* Minimum, maximum and step. Step buttons as plus and minus, up and down, or left and right. `ArrowUp`, `ArrowDown`, `PageUp` and `PageDown` step, with the spinbutton role.
* A read-only stepper mode, where only the buttons change the value, for a touch screen.
* Error text, helper text and label, as other form fields.

**Cross-References**: 3.6 Slider for a range the person drags. 3.3 MaskedEntry for formatted text. 30.3.2 FormDialog fields.

**References**: Fluent SpinButton, Polaris TextField with type number.

**Use Cases:** Quotas, timeouts, prices, sizes, thresholds in alert rules.

### 31.2.7✅Readout and Readout List (P1)

**Status:** built as Readout, `createReadout` (`components/readout/`), and ReadoutList, `createReadoutList` (`components/readoutlist/`), both in `specs/readout.prd.md`.

**Description**: A compact display of a live value with its label, unit and source, and optionally its target value. A Readout List stacks readouts as rows and lines up their columns. It is denser than a MetricCard (10.2), for a panel with many values.

**Key Capabilities:**

* Value, unit, label and source, laid out vertically or horizontally.
* An optional target value, shown beside the value, and an optional suggested value from the system.
* **Data quality:** a value can be marked stale, estimated or invalid, and it then looks different and says so to a screen reader. This is the main idea worth taking.
* An alert state from the host's thresholds.
* In a list, the unit, value, target and source columns line up across rows.

**Cross-References**: 10.2 MetricCard for a headline number. 10.1 Gauge for a value on a scale. 19.4 PropertyInspector for editable properties.

**References**: monitoring panels in control room software.

**Use Cases:** Monitoring panels, IoT and device detail, service health side panels, a run's live statistics.

### 31.2.8 Alert Frame (P2)

**Description**: A border around a region of the page that shows it needs attention, with an optional flap that holds a severity icon. It marks where the problem is, where a banner only says that there is one.

**Key Capabilities:**

* Severities: alarm, warning and caution, each with its own color token and icon, and not by color alone.
* Thickness and flap variants: no flap, a small flap at a corner, or a labeled flap.
* Optional blink for an unacknowledged alarm, off under `prefers-reduced-motion`.
* The region gets an accessible description of the alert.

**Cross-References**: 7.3 BannerBar for a page-wide message. 31.3.1 for the alert list it pairs with.

**Use Cases:** A failing panel on a dashboard, a form section with a blocking problem, a map region in an incident.

### 31.2.9 Voice Recorder (P2)

**Description**: A control for recording a voice note or a spoken prompt, which shows a live waveform, the time and play and pause. It belongs beside a chat input.

**Key Capabilities:**

* Live waveform from the microphone's level, which fits its width.
* Record, pause, play back, discard and send.
* Duration counter and an optional maximum.
* The host receives the audio as a Blob. The component sends nothing itself.
* Permission and error states, such as "Microphone blocked".

**Cross-References**: 9.1 Conversation and 27.3 ChatDock, which would offer it next to the message box. 14.1 FileUpload for the attachment that results.

**References**: WhatsApp and Slack voice notes.

**Use Cases:** A spoken prompt to an AI assistant, a voice note in a comment thread, a dictated incident note.

### 31.2.10✅Control Lock (P2)

**Status:** built as ControlLock, `createControlLock` (`components/controllock/`, `specs/controllock.prd.md`). The 31.5.4 responder roster will use it.

**Description**: A control that shows who holds control of a shared thing, and lets a person take or release it. It can be an edit lock, or the ownership of an incident or a session.

**Key Capabilities:**

* States: free, held by me, held by someone else (with their PersonChip), and requested.
* Take, release and request, with the host deciding each one.
* A reason or location line, such as "Editing in the London office".
* Announces a change of holder.

**Cross-References**: 20.6 PersonChip, 20.8 PresenceIndicator, 23.3 Approval & Change Management. 31.5.4 Responder Roster uses it for the incident commander.

**References**: document check-out in SharePoint, incident commander in PagerDuty.

**Use Cases:** One editor at a time for a policy or a diagram, the incident commander role, a remote session's controller.

### 31.2.11 Verdict Toggle (P2)

**Description**: A three-part switch with fail, unset and pass, as icons. It records a quick judgment on an item, where a checkbox has no "not yet decided" and a select is slow.

**Key Capabilities:**

* Three states with icons and labels: fail, unset and pass. Unset is the default.
* Radio-group semantics and arrow keys.
* Optional comment request on fail.

**Cross-References**: 9.4 Human-in-the-Loop Queue, 23.3 Approval & Change Management, 31.2.5 Choice Cards for more than three options.

**Use Cases:** QA checklists, review of AI output item by item, acceptance criteria, audit checks.

### 31.2.12 On-Screen Number Pad (P3)

**Description**: A number pad on the page, for a kiosk or a touch terminal where the system keyboard is missing or covers too much. It can float or sit in the page.

**Key Capabilities:**

* Digits, a decimal separator from the locale, backspace and Enter.
* Optional arithmetic row, and an optional symbols mode.
* Attaches to a 31.2.6 Number Input, or to any field.
* Keys are 44 px or larger.

**Use Cases:** PIN entry, point of sale, shop-floor terminals, kiosks.

## 31.3 Extensions to Existing Components

### 31.3.1✅NotificationCenter (17.1): alerts that need acknowledgment (P1)

Monitoring tools separate three kinds of message: **alerts** that need a person to act, **notifications** that inform, and **advice**, which is the system's suggestion with actions. Our NotificationCenter treats all messages alike. It gains:

* A severity for alerts (alarm, warning and caution) with counts per severity on its bell button.
* **Acknowledge**, one or all, so an alert stays listed until a person has seen it, even when its cause has cleared.
* **Shelve** an alert for a set time, and **silence** its sound.
* An "advice" kind for the system's or an agent's suggestions, each with accept and dismiss actions, which ties into the AI components of section 9.

NotificationCenter keeps this light form. 31.5.3 Alert Console is the full form for operations tools.

**Built** (specs/notificationcenter.prd.md section 7). The owner dropped sound and Silence on 18 December 2026, so there is no sound to silence. The host removes an alert once its cause has ended, and acknowledging only marks it.

### 31.3.2 Gauge (10.1): a trend variant (P2)

A sparkline of recent values beside a vertical scale, with the current value marked. Our Gauge has tile, ring and bar shapes, and none shows where the value has been.

### 31.3.3 19.2 Calendar / Scheduler View: compact forms (P2)

The planned calendar should include two compact forms: a **week strip** with event dots for a narrow panel, and an **agenda list** of one day's events. Both fit a side panel, where a month grid does not.

### 31.3.4 Stepper (18.2): dots, and live run states (P3)

* A **dots** form for a carousel or a short onboarding.
* **Live states** on each step (waiting, running, done, failed and skipped) with a connector between steps, for the run of an automation or a pipeline.

### 31.3.5✅ConfirmDialog (2.3): slide to confirm (P1)

**Status:** built as the `slide` option of ConfirmDialog (`components/confirmdialog/`, `specs/confirmdialog-slide.prd.md`).

A slide mode for an action that must not happen by accident. In place of the confirm button, the dialog shows a track with a handle that the person drags to the end. It is a deliberate gesture, and it suits touch better than a second click.

* Drag the handle past most of the track to confirm. A shorter drag springs back.
* A label on the track, such as "Slide to delete 12 records", and an optional leading icon.
* **Keyboard and screen reader path:** the handle is a button. `Enter` or `Space` asks for a second press within a short time, which a live region announces. Without this, the dialog would need a pointer (`UI_EXPERIENCE.md` and `TOUCH_EXPERIENCE.md`).
* Follows `TOUCH_EXPERIENCE.md`: pointer capture, `pointercancel` springs back, `touch-action: pan-y` on the track.
* The confirm button stays the default. A dialog that does not ask for the slide works as it does today.

**References**: iOS "slide to power off".

**Use Cases:** Delete or purge, force a deploy, stop a running process, approve a payment.

### 31.3.6 WorkspaceShell (27.2) or StatusBar (7.2): a clock (P3)

A clock in the shell's header, with an optional second time zone, for operations work across zones. It needs no new component.

### 31.3.7 Toolbar (7.1): toggle buttons with two icons (P3)

A persistent toggle that swaps its icon with its state, such as microphone on and off, with `aria-pressed`. Toolbar already has toggle buttons. This adds the icon pair and a standalone form.

## 31.4 Charts

ChartPanel (10.2.1) draws four kinds today: bar, line, area and sparkline. It has no pie, no stacking, no second axis, no reference lines and no zoom. §30.3.3 already plans band, distribution and two-series kinds. This section fills the rest of the gap for dashboards and reports.

**Chart.js draws every chart in this section.** Where it lacks a kind, a Chart.js plugin draws it. Each plugin is served from `/lib/` and pinned, as Chart.js is. There is no second chart library, and no chart is drawn in our own SVG.

**Already in the list:** Gauge (10.1), GraphCanvas for network graphs (10.5), TreeView for trees (6.1), Reasoning Sankey (9.9), Gantt (22.2.1), burndown, velocity and cumulative flow (22.5), and the DORA dashboard (23.6.1).

### 31.4.1✅ChartPanel: more kinds that Chart.js draws (P1)

Chart.js, which ChartPanel wraps, draws these without a plugin. Each is a new `kind` with the same options, theme and screen reader table.

* **Pie and donut**, with a center label for the donut, such as the total.
* **Stacked and 100% stacked** bar and area, and **horizontal** bar.
* **Combined** bar and line, with an optional **second value axis**.
* **Scatter and bubble**, for two or three measures per item.
* **Radar**, for a profile across a few dimensions, such as a service scorecard (23.5.2).
* **Polar area**, where each sector's radius shows its value.
* **Waterfall**, drawn as floating bars, for a total and the changes that make it.

### 31.4.2✅ChartPanel: reference lines, bands and event markers (P1)

* **Lines** for a threshold, a target or a service level objective, each with a label.
* **Bands** for a range, such as the normal range or an incident's time window.
* **Event markers** on a time axis, such as deploys, incidents and config changes, each with a hover card and a click event to the host.
* Each one is in the screen reader table as well.

**Drawn with**: the `chartjs-plugin-annotation` plugin.

### 31.4.3✅ChartPanel: time axis, zoom and linked charts (P1)

* A real **time axis** that shows gaps in the data, instead of one label per point.
* **Zoom and pan** with the wheel, a pinch, the keyboard, or a range slider under the chart. Pinch follows `TOUCH_EXPERIENCE.md`.
* **Brush selection** of a time range, sent to the host, so a dashboard can filter its other panels by it.
* **Linked charts:** charts in one group share a crosshair and a tooltip position, so the person can compare panels at one point in time.
* **Downsampling** of long series, so a chart with many thousands of points stays fast.

**Drawn with**: the `chartjs-plugin-zoom` plugin for zoom, pan and brush, and a Chart.js date adapter for the time axis. Chart.js's own decimation does the downsampling. ChartPanel links charts through Chart.js events.

### 31.4.4 ChartPanel: export and patterns (P2)

* **Export** as PNG, and the data as CSV, from the expand menu.
* **Patterns** on bars and sectors as well as colors, for people who cannot tell the colors apart.

**Drawn with**: Chart.js alone.

### 31.4.5✅Heatmap and Calendar Heatmap (P1)

**Status:** built as Heatmap, `createHeatmap` (`components/heatmap/`), in `specs/heatmap.prd.md`. One configurable component with `form: "matrix"` or `"calendar"`, as the owner chose on 18 December 2026. It draws with `chartjs-chart-matrix` 3.1.0, served in `/lib/`.

**Description**: A grid of cells whose color shows a value, with a continuous or stepped color legend. The calendar form lays a year out as days in weeks.

**Key Capabilities:**

* Matrix form with labeled rows and columns, such as hour of day by day of week.
* Calendar form for one year, or a few months, with month labels.
* Color legend that is continuous or stepped, and that can filter the cells by range.
* A hover card per cell, and keyboard movement across cells, with the value read out.

**Drawn with**: the `chartjs-chart-matrix` plugin, for both forms.

**References**: Apache ECharts heatmap and calendar, GitHub contribution graph, PagerDuty interruption reports.

**Use Cases:** Pages by hour and weekday, error rate by service and hour, activity by day, latency by percentile and time.

### 31.4.6 Treemap and Sunburst (P2)

**Description**: Nested rectangles, or nested rings, whose area shows each part's share of a whole. The person can drill into a branch and back out through a breadcrumb.

**Key Capabilities:**

* Size by one measure, and color by a second, such as cost and its change.
* Drill down and up, with 15.3 Breadcrumb for the path.
* Labels that hide when a part is too small, with the full value in the hover card and in the screen reader table.

**Drawn with**: the `chartjs-chart-treemap` plugin for the treemap. The sunburst is Chart.js's own doughnut, with one ring for each level.

**References**: Apache ECharts treemap and sunburst.

**Use Cases:** Cloud cost by team and service, storage use by folder, bundle size by module, time spent by category.

### 31.4.7 Funnel (P2)

**Description**: Stages as bars that narrow, with the count and the conversion rate between each pair of stages.

**Drawn with**: the `chartjs-chart-funnel` plugin.

**References**: Apache ECharts funnel, product analytics funnels.

**Use Cases:** Sign-up and onboarding steps, a sales pipeline, the stages of an approval flow.

### 31.4.8 Box Plot (P3)

**Description**: The spread of a measure per group, as a box from the first to the third quartile, the median, whiskers and outliers.

**Drawn with**: the `@sgratzl/chartjs-chart-boxplot` plugin.

**References**: Apache ECharts boxplot.

**Use Cases:** Latency by endpoint, build time by repository, cycle time by team (23.6.2).

### 31.4.9 Other kinds (P3)

Built only when an application asks for them. Each has a Chart.js plugin:

* **Candlestick** for prices, with the `chartjs-chart-financial` plugin.
* **Parallel coordinates** for many measures per item, with the `chartjs-chart-pcp` plugin.
* **Choropleth map**, with the `chartjs-chart-geo` plugin and map data the host supplies.

## 31.5 Operations and Incident Response

The list already has much of what an incident tool needs: Event Timeline (11.1), SLA Timer (22.3.2), Triage Queue (22.3.3), Case Lifecycle Stage Tracker (22.3.1), Change Request Tracker (23.3.3), Service Catalog (23.5.1), Dependency Topology Map (23.5.4), Status Update Composer (23.7.2), Runbook Runner (23.7.3) and the DORA dashboard (23.6.1). These entries fill the gaps.

### 31.5.1✅On-Call Schedule (P1)

**Status:** built as OnCallSchedule, `createOnCallSchedule` (`components/oncallschedule/`), and OnCallNow, `createOnCallNow` (`components/oncallnow/`), both in `specs/oncallschedule.prd.md`. The host passes each layer's shifts, and the component computes the final schedule and its gaps, as the owner chose on 18 December 2026. Who is on call now and next is OnCallNow, and also the schedule's summary layout.

**Description**: A timeline of who is on call. A schedule has layers, each a rotation of people with a handoff time. Later layers take precedence over earlier ones, overrides take precedence over all layers, and the result is the final schedule.

**Key Capabilities:**

* Rows for each layer, a row for overrides, and a row for the final schedule, on a shared time axis of a day, a week or a month.
* Each shift shows the person's PersonChip, and the hover card gives the start, the end and the time zone.
* **Who is on call now and next,** as a small form for a side panel or a service page.
* Create an override by dragging across a range or from a form, with the host deciding. A swap request between two people.
* Times in the viewer's time zone, with the schedule's own zone on hover.
* Gaps, where nobody is on call, are marked as an error.

**Cross-References**: 19.2 Calendar for ordinary events. 22.2.1 Gantt for the time axis. 20.6 PersonChip. 1.5 Timezone Picker.

**References**: PagerDuty schedules, Opsgenie schedules, Datadog On-Call.

**Use Cases:** Engineering on-call, support coverage, a security rotation, a facilities duty roster.

### 31.5.2 Escalation Policy Editor (P2)

**Description**: An ordered list of levels. Each level names who is notified, such as people, schedules or a team, and how long to wait before the next level. The policy can repeat a set number of times.

**Key Capabilities:**

* Add, remove and reorder levels, with the keyboard as well as by dragging.
* Targets per level through 20.7 PeoplePicker and a schedule picker.
* A wait time per level, with a minimum the host sets.
* A plain sentence preview: "If nobody acknowledges in 15 minutes, notify the team lead."
* A read-only form for a service page.

**Cross-References**: 23.3.1 Approval Flow Designer for branching flows. 22.4.5 Automation Rule Builder for conditions.

**References**: PagerDuty escalation policies, Opsgenie escalations.

**Use Cases:** Incident paging, support escalation, approval escalation after a deadline.

### 31.5.3 Alert Console (P2)

**Description**: A list of alerts and incidents for operations staff, with their state, urgency and owner, and fast actions on one or many.

**Key Capabilities:**

* States: triggered, acknowledged and resolved, or states the host names.
* Urgency and priority, with 20.1 status badges.
* **Grouping** of related alerts under one incident, with a count, and a way to split them.
* Actions: acknowledge, resolve, snooze, reassign and escalate, on one row or on a selection.
* Keyboard-first, as 22.3.3 Triage Queue is.
* New alerts arrive live without moving the row under the person's pointer or focus.

**Cross-References**: 31.3.1 for alerts in NotificationCenter. 22.3.3 Triage Queue, 5.1 DataGrid.

**References**: PagerDuty incidents list, Opsgenie alerts.

**Use Cases:** A network or security operations center, a support desk's urgent queue, alerts from an AI agent's runs.

### 31.5.4✅Incident Header and Responder Roster (P1)

**Status:** built as IncidentHeader, `createIncidentHeader` (`components/incidentheader/`), and ResponderRoster, `createResponderRoster` (`components/responderroster/`), both in `specs/incidentheader.prd.md`.

**Description**: The top of an incident's page. It shows the incident's title, state, severity, elapsed time and affected services, with its main actions. The roster beside it shows the incident roles and the responders.

**Key Capabilities:**

* State, severity and priority, each changeable from the header, with the host deciding.
* Elapsed time since the start, and the time since the last status update, through 22.3.2 SLA Timer.
* Affected services as 20.4 Pills.
* Actions: acknowledge, escalate, add responders, post an update (23.7.2), and resolve.
* **Roles**, such as incident commander and stakeholder liaison, each held through 31.2.10 Control Lock.
* **Responders** with their state: requested, accepted, declined or no answer, and the time since the request. Request again from the row.
* Sticks to the top as the page scrolls, and shrinks to one line.

**Cross-References**: 11.1 Event Timeline for the incident's log. 22.1.4 Record Detail Page for the rest of the page. 20.6 PersonChip and 20.8 PresenceIndicator.

**References**: PagerDuty incident roles and responders, incident.io incident pages.

**Use Cases:** Incident pages, a major support case, a security event, an outage review.

### 31.5.5✅Uptime Bar (P1)

**Status:** built as UptimeBar, `createUptimeBar` (`components/uptimebar/`, `specs/uptimebar.prd.md`).

**Description**: A row of thin segments, one per day or hour, each colored by availability, with the overall percentage. It shows a service's recent history at a glance.

**Key Capabilities:**

* A day or an hour per segment, over a range the host sets, such as 90 days.
* Color by status from the 20.1 status tokens, and a pattern for each status as well.
* A hover card per segment with the availability and the incidents on that day.
* Keyboard movement across segments, with the date and value read out.
* Shrinks to fewer, wider segments on a narrow screen.

**References**: Atlassian Statuspage, PagerDuty status pages.

**Use Cases:** Status pages, service catalog rows, a vendor's history in a review.

### 31.5.6 Service Status Board (P2)

**Description**: A list of services or components in groups, each with its current state and 31.5.5 Uptime Bar, with active incidents and planned maintenance above. It works as an internal board or as a public status page.

**Key Capabilities:**

* Groups that expand and collapse, with the worst state shown on the group.
* Active incidents with their latest update, and planned maintenance with its window.
* A subscribe action that the host handles.
* A compact form for a dashboard tile.

**Cross-References**: 23.5.1 Service Catalog Browser, 20.1 Status Badges, 31.5.7 Maintenance Window.

**References**: Atlassian Statuspage, PagerDuty status pages, cloud provider health dashboards.

**Use Cases:** A public status page, an internal health board, a customer's view of their tenant's services.

### 31.5.7 Maintenance Window (P3)

**Description**: A form and a list for planned periods when alerts are held for some services, with the start, the end, the services and a reason.

**Cross-References**: 19.2 Calendar to show the windows. 23.3.3 Change Request Tracker for the change behind a window.

**References**: PagerDuty maintenance windows.

**Use Cases:** Planned upgrades, a database migration, a vendor's announced downtime.

### 31.5.8 Event Timeline (11.1): an incident log (P2)

* **Pin** an entry as a key moment, so the review shows only the pinned entries.
* Filter by kind, such as alerts, actions, status updates and chat.
* Add a note at a point in time after the fact, marked as added later.

## 31.6 Already Covered

| Idea | Our component |
| :---- | :---- |
| Tooltips and pinned hover detail | 12.8 HelpTooltip, 12.9 HoverCard with tap to pin |
| Toasts with actions | Toast |
| Top bar, app menu, user menu | WorkspaceShell, AppLauncher, NavRail, Sidebar, UserMenu |
| Breadcrumb, pagination, tree navigation | Breadcrumb, DataGrid's pagination, TreeView |
| Tabs and accordions | TabbedPanel, ReasoningAccordion, Bootstrap's accordion |
| Badges, status dots, tags and chips | StatusBadge, Pill, Tagger, FacetSearch |
| Range slider with two thumbs | Slider |
| Segmented and grouped toggle buttons | Toolbar's segmented groups, Bootstrap's button groups |
| Menus and drop-down buttons | ContextMenu, Bootstrap dropdowns |
| Modal forms | FormDialog |
| Gauges, horizontal, vertical and radial | Gauge |
| Tables | DataGrid |
| Network graphs and trees as charts | GraphCanvas, SpineMap, TreeView |
| MTTA and MTTR over time | MetricCard and ChartPanel, in 23.6.1 DORA dashboard |
| Runbooks and status updates | 23.7.3 Runbook Runner, 23.7.2 Status Update Composer |

## 31.7 Owner Decisions, 15 December 2026

1. **Every entry is accepted**, with the priorities shown.
2. **Rich Button and Choice Cards stay two components.** Two are simpler to use.
3. **Slide to Confirm is a mode of ConfirmDialog** (31.3.5), not a separate component. State Switch keeps its own optional drag, because it is a setting that stays on the page.
4. **Alerts come in two forms.** NotificationCenter gets the light form (31.3.1). 31.5.3 Alert Console is the full form for operations tools.
5. **No theme changes.** ThemeToggle stays as it is. There is no display menu, no dusk theme and no text size control.
6. **Chart.js draws every chart**, with its plugins where it lacks a kind (31.4).
7. **The operations components live in this library**, as the rest of section 23 does.
