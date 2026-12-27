# DocViewer — Product Requirements

## Overview
Full-page three-column documentation layout with hierarchical TOC, Vditor-rendered content, and auto-generated "On this page" outline.

## Factory
- `createDocViewer(options)` — returns DocViewerHandle

## Options (DocViewerOptions)
| Field | Type | Default | Description |
|-------|------|---------|-------------|
| container | HTMLElement | required | Parent element |
| pages | DocPage[] | required, unless adopt | Array of documentation pages |
| adopt | boolean | false | Adopts the server's documentation markup (see Adopt mode) |
| labels | DocViewerLabels | English | contents, search, outline, copy, copied, toggle |
| activePage | string | — | Initial page ID |
| showToc | boolean | true | Show left TOC panel |
| showOutline | boolean | true | Show right outline panel |
| tocWidth | number | 260 | Left panel width in px |
| outlineWidth | number | 220 | Right panel width in px |
| onPageChange | (pageId) => void | — | Page navigation callback |
| onReady | () => void | — | Content rendered callback |

## DocPage
| Field | Type | Required | Description |
|-------|------|----------|-------------|
| id | string | yes | Unique page identifier |
| title | string | yes | Display title in TOC |
| markdown | string | no | Inline markdown content |
| url | string | no | URL to fetch markdown from |
| children | DocPage[] | no | Nested child pages for TOC tree |
| icon | string | no | Bootstrap Icons class |

## Public API (DocViewerHandle)
| Method | Description |
|--------|-------------|
| navigateTo(pageId) | Navigate to a specific page |
| getActivePage() | Returns current page ID |
| expandTocNode(pageId) | Expand a TOC tree node |
| collapseTocNode(pageId) | Collapse a TOC tree node |
| searchToc(query) | Filter TOC tree by search query |
| getElement() | Returns root HTMLElement |
| destroy() | Clean up |

## Layout
- CSS Grid: `260px 1fr 220px` columns (configurable)
- Left column: hierarchical TOC tree with search input
- Center column: rendered markdown content + prev/next nav
- Right column: "On this page" outline from H2/H3 headings

## Content Enhancements
- Code blocks: copy-to-clipboard button overlay
- Images: CSS drop-shadow
- Videos: responsive 16:9 wrapper
- Headings: auto-assigned anchor IDs for deep linking

## Outline
- Auto-generated from H2/H3 headings in rendered content
- IntersectionObserver highlights current visible section
- Click scrolls to section

## Responsive
- < 1200px: outline panel hides
- < 768px: TOC panel hides, hamburger toggle appears

## Navigation
- Prev/Next links at top and bottom of content area
- Derived from flat page order (depth-first TOC traversal)

## Dependencies
- Vditor ≥3.11.2 via CDN (window.Vditor)

## Keyboard
| Key | Action |
|-----|--------|
| Arrow keys | Navigate TOC tree |
| Enter | Select TOC item |

## Security
- Vditor.preview() with sanitize:true
- textContent fallback without Vditor

## Adopt mode (2026-12-22)

`specs/bugreports/2026-12-21-docviewer-static-markup-mode.md`, from the www.knobby.io team, asks for a mode that adopts documentation the server has already rendered, so crawlers and visitors without JavaScript read the page. `specs/bugreports/2026-12-21-outcrop-static-website-theme-support.md`, from the Outcrop team, asks for the same with no contents tree.

| # | Decision | Choice |
|---|---|---|
| A1 | Opt in | `adopt: true`, with `pages` then optional. The type makes `pages` optional, and the factory still throws without pages in render mode, so existing callers see no change. |
| A2 | The contract | `.docviewer.docviewer-page` and the classes in the README's "Canonical markup" table. The stylesheet lays the page out with no script. A unit test adopts the README's markup and checks that no node is replaced. |
| A3 | The layout | A CSS grid whose areas follow the panels the markup holds, through `:has()`: three columns at 1200 px and wider, the contents beside the article from 768 px with the outline above the article, and one above the other below 768 px. A page with no contents tree, as Outcrop's, gives the article that room. The widths are `--docviewer-toc-width` and `--docviewer-outline-width`. Render mode keeps its inline grid, so existing users see no change. |
| A4 | The page scrolls | An adopted page scrolls as a document, not inside the viewer. The contents and the outline stick below `--siteheader-height`, so they sit under a sticky SiteHeader, and scroll on their own (`data-dui-region` `docviewer:toc` and `docviewer:outline`). |
| A5 | The contents | Nested lists of links, with `aria-current="page"` on the current one, in a `nav`. A branch is a `<details>`, whose `open` the server sets, so it is right on first paint, and which opens and closes without a script. Its title is plain text in the `summary`: a link inside a `summary` would nest one control in another. No tree roles: a list of links in a `nav` is what a reader expects of site navigation. |
| A6 | Keys | `ArrowRight` opens a branch from its title. `ArrowLeft` closes it, from its title or a link inside it, and leaves the focus on the title, as render mode's keys open and close a node. `Enter` follows a link natively. `Escape` closes the open contents on a narrow screen and returns the focus to the toggle, as SiteHeader's menu does. |
| A7 | The outline | The server writes the links, each to `#id`. They work without a script, and stop below a sticky header through `scroll-padding-top`. The script tracks the headings against the viewport, not the content panel, and marks the current link `active`, as render mode does. Below 1200 px the outline stays in the page, above the article, so its links stay usable on a phone. |
| A8 | The toggle | In the markup with `hidden`. The script removes `hidden` and marks the root `docviewer-enhanced`, and the stylesheet folds the contents behind the toggle below 768 px only on that class, as SiteHeader does. Without a script the contents show above the article. |
| A9 | Enhancements | The copy buttons, the image style and the iframe frame of render mode, added to the adopted article. The copy button's position moved from an inline style to the stylesheet, in both modes. |
| A10 | Each page a document | No fetch, no previous and next buttons and no search box. `navigateTo` throws. `expandTocNode` and `collapseTocNode` open a branch by its `details` id, and `searchToc` hides the entries that do not match. |
| A11 | No Markdown parser | Adopt mode never reads `window.createMarkdownRenderer`, so a page loads neither MarkdownRenderer nor `marked`. |
| A12 | Teardown | `destroy()` removes the listeners and the observer, and takes off everything the script added: the classes, the attributes, the ids it gave headings, the copy buttons and the iframe frames. The markup is left as the server sent it. |
| A13 | Sentence case | The outline's title defaults to "On this page" in both modes, through `labels.outline`. This is the one change render mode's users see. Every other string is in `labels` with its old default. |

Ribbon: no change. A documentation layout is not a Ribbon control.
