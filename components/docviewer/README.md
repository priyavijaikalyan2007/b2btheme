# DocViewer

Full-page three-column documentation layout.

## Overview

DocViewer renders documentation in a three-column CSS Grid layout: a hierarchical TOC tree on the left, MarkdownRenderer-rendered content in the center, and an "On this page" outline on the right with IntersectionObserver-based scroll tracking.

A static documentation site whose build already renders each page uses [adopt mode](#static-pages-adopt-mode): the server sends the markup, the stylesheet lays it out with no script, and DocViewer adds its behavior to it.

## Usage

```html
<!-- marked, which MarkdownRenderer parses with (required) -->
<script src="https://cdn.jsdelivr.net/npm/marked@15.0.7/marked.min.js"
        integrity="sha384-H+hy9ULve6xfxRkWIh/YOtvDdpXgV2fmAGQkIDTxIgZwNoaoBal14Di2YTMR6MzR"
        crossorigin="anonymous"></script>

<!-- MarkdownRenderer (required). DocViewer calls
     window.createMarkdownRenderer and throws without it. -->
<script src="components/markdownrenderer/markdownrenderer.js"></script>

<!-- DocViewer -->
<link rel="stylesheet" href="components/docviewer/docviewer.css" />
<script src="components/docviewer/docviewer.js"></script>
```

```javascript
var viewer = createDocViewer({
    container: document.getElementById("docs-container"),
    pages: [
        {
            id: "intro",
            title: "Introduction",
            markdown: "# Introduction\n\nWelcome to the docs.",
            children: [
                { id: "getting-started", title: "Getting Started", url: "/docs/getting-started.md" },
                { id: "installation", title: "Installation", url: "/docs/installation.md" }
            ]
        },
        {
            id: "api",
            title: "API Reference",
            icon: "bi-code-slash",
            url: "/docs/api.md"
        }
    ],
    activePage: "intro",
    onPageChange: function(pageId) { console.log("Page:", pageId); }
});

// Navigate programmatically
viewer.navigateTo("api");
```

## Factory

| Function | Returns | Description |
|----------|---------|-------------|
| `createDocViewer(options)` | `DocViewerHandle` | Creates documentation viewer |

## Options

| Property | Type | Default | Description |
|----------|------|---------|-------------|
| `container` | `HTMLElement` | Required | Parent element |
| `pages` | `DocPage[]` | Required, unless `adopt` | Page tree |
| `adopt` | `boolean` | `false` | Adopts the documentation markup in the container. See [adopt mode](#static-pages-adopt-mode). |
| `labels` | `DocViewerLabels` | English | `contents` ("Contents"), `search` ("Search..."), `outline` ("On this page"), `copy` ("Copy"), `copied` ("Copied!") and `toggle` ("Toggle table of contents"). |
| `activePage` | `string` | First page | Initial page ID |
| `showToc` | `boolean` | `true` | Show TOC panel |
| `showOutline` | `boolean` | `true` | Show outline panel |
| `tocWidth` | `number` | `260` | TOC width in px |
| `outlineWidth` | `number` | `220` | Outline width in px |
| `onPageChange` | `(pageId) => void` | — | Navigation callback |
| `onReady` | `() => void` | — | Render complete callback |

## DocPage

| Property | Type | Required | Description |
|----------|------|----------|-------------|
| `id` | `string` | Yes | Unique identifier |
| `title` | `string` | Yes | TOC display title |
| `markdown` | `string` | No | Inline markdown |
| `url` | `string` | No | URL to fetch |
| `children` | `DocPage[]` | No | Child pages |
| `icon` | `string` | No | Bootstrap Icons class |

## API

| Method | Description |
|--------|-------------|
| `navigateTo(pageId)` | Navigate to page |
| `getActivePage()` | Current page ID |
| `expandTocNode(pageId)` | Expand TOC node |
| `collapseTocNode(pageId)` | Collapse TOC node |
| `searchToc(query)` | Filter TOC |
| `getElement()` | Root element |
| `destroy()` | Clean up |

## Layout

Three-column CSS Grid: `260px 1fr 220px` (configurable).

### Content Enhancements

- **Code blocks**: copy-to-clipboard button
- **Images**: CSS drop-shadow
- **Videos**: responsive 16:9 wrapper
- **Headings**: auto-assigned anchor IDs

### Responsive

- **< 1200px**: outline panel hides
- **< 768px**: TOC hides, hamburger toggle appears

## Static pages: adopt mode

A static site whose build renders each page from Markdown writes the markup below, and links `docviewer.css`. With no script, the stylesheet lays out the page, and every link works. Search engines and visitors without JavaScript read the whole page. `createDocViewer({ container, adopt: true })`, from the page's own external script, then adds behavior to the markup. It replaces no node and needs no MarkdownRenderer or `marked`.

### Canonical markup

```html
<div class="docviewer docviewer-page">
  <button class="docviewer-toc-toggle" type="button" aria-expanded="false" aria-controls="docs-contents" hidden>Contents</button>
  <nav class="docviewer-toc" id="docs-contents" aria-label="Contents">
    <ul class="docviewer-tree">
      <li><a href="/docs/">Introduction</a></li>
      <li>
        <details class="docviewer-branch" id="guides" open>
          <summary>Guides</summary>
          <ul class="docviewer-tree">
            <li><a href="/docs/guides/start/" aria-current="page">Getting started</a></li>
            <li><a href="/docs/guides/agents/">Agents</a></li>
          </ul>
        </details>
      </li>
    </ul>
  </nav>
  <div class="docviewer-content">
    <article class="docviewer-article">
      <h1>Getting started</h1>
      <h2 id="install">Install</h2>
      <pre><code>npm install @knobby/cli</code></pre>
      <h3 id="check">Check the install</h3>
      <p>Run the version command.</p>
    </article>
  </div>
  <aside class="docviewer-outline" aria-label="On this page">
    <p class="docviewer-outline-title">On this page</p>
    <ul class="docviewer-outline-list">
      <li class="docviewer-outline-item"><a class="docviewer-outline-link" href="#install">Install</a></li>
      <li class="docviewer-outline-item docviewer-outline-sub"><a class="docviewer-outline-link" href="#check">Check the install</a></li>
    </ul>
  </aside>
</div>
```

| Class or attribute | Where | Meaning |
|---|---|---|
| `docviewer docviewer-page` | The root | A page that scrolls as a document. The stylesheet lays it out. |
| `docviewer-toc-toggle`, with `hidden` | A button | Shows the contents below 768 px. The script removes `hidden`. `aria-controls` names the contents' `id`. |
| `docviewer-toc` | A `nav` | The contents. Leave it out for a page with no contents tree: the article then takes its room. |
| `docviewer-tree` | Each `ul` of the contents | Nested lists of links. |
| `aria-current="page"` | The current page's link | Marks it, with a bar beside it. |
| `docviewer-branch`, with `open` | A `details` | A branch, with its title in the `summary`. `open` shows it open on first paint. Give it an `id` for `expandTocNode` and `collapseTocNode`. |
| `docviewer-content` and `docviewer-article` | The article | The page's own HTML: its title, date, tags and headings with their ids. |
| `docviewer-outline` | An `aside` | "On this page". Leave it out for a page with no outline. |
| `docviewer-outline-link`, with `href="#id"` | Each outline link | Names a heading of the article by its `id`. `docviewer-outline-sub` marks a level 3 heading. |

### The layout, from the stylesheet alone

- **At 1200 px and wider:** the contents, the article and the outline in three columns. The contents and the outline stick below a sticky SiteHeader, through `--siteheader-height`, and scroll on their own.
- **From 768 px:** the contents beside the article, and the outline above the article.
- **Below 768 px:** the contents, then the outline, then the article, one above the other. With the script, the contents fold behind the toggle.
- **With no contents tree,** the article and the outline alone. With neither, the article alone.
- **A long code block** scrolls within itself, and the page stays within the window.
- **Widths:** `--docviewer-toc-width` (260 px) and `--docviewer-outline-width` (220 px) on the root.

### What the script adds

- **The toggle** for the contents below 768 px. `Escape` in the open contents closes them, and returns the focus to the toggle.
- **The tree's keys:** `ArrowRight` on a branch's title opens it. `ArrowLeft` closes it, from its title or from a link inside it, and moves the focus to the title. `Enter` follows a link. A branch's title also opens and closes with `Enter` or `Space`, without the script.
- **The outline's tracking:** as a heading crosses the top of the window, its outline link shows as current. An outline link is an ordinary link to `#id`, so it works without the script, and stops below a sticky SiteHeader.
- **The content enhancements:** a copy button on each code block, the image style and the 16:9 frame for an `iframe`, as in render mode.
- **Each page is its own document.** A link in the contents loads the next page from the server. There are no previous and next buttons, and no search box, since a static site brings its own, such as Pagefind.

### The handle in adopt mode

| Method | In adopt mode |
|---|---|
| `getActivePage()` | The `href` of the link with `aria-current="page"`, or `""`. |
| `expandTocNode(id)` / `collapseTocNode(id)` | Opens or closes the `details` with that `id`. Throws when there is none. |
| `searchToc(query)` | Hides each contents entry whose text does not hold the query. |
| `navigateTo(id)` | Throws: each page is its own document. |
| `destroy()` | Removes the listeners and everything the script added. The markup stays as the server sent it. |

```html
<link rel="stylesheet" href="https://static.knobby.io/components/docviewer/docviewer.css">
<script src="https://static.knobby.io/components/docviewer/docviewer.js" defer></script>
<script src="/js/docs.js" defer></script>
```

```js
// docs.js
createDocViewer({ container: document.querySelector("main"), adopt: true });
```

## Pointer and touch

`TOUCH_EXPERIENCE.md` section 6.3 applies. The document is text, so a long press selects it, and a tap on a link follows it.

- **The copy button shows on a device without hover**, and on keyboard focus. With hover it shows while a pointer is over the code (#181).
- **The collapsible contents** fills `100dvh`, so Safari's toolbar does not cover its bottom.
- **Targets.** Under a coarse pointer, the contents entries, the contents toggle and the copy button are 44 px. Hover colors show only on a device with hover.

## Keyboard

| Key | Action |
|-----|--------|
| `Arrow keys` | Navigate TOC tree |
| `Enter` | Select TOC item |
| `ArrowRight` | Expand TOC node |
| `ArrowLeft` | Collapse TOC node |

In adopt mode, `ArrowRight` and `ArrowLeft` open and close a branch, `Enter` follows a link, and `Escape` closes the open contents on a narrow screen. See [adopt mode](#what-the-script-adds).

## Dependencies

- **MarkdownRenderer** (`window.createMarkdownRenderer`) — **required in render mode.** Adopt mode does not use it.
  DocViewer throws without it rather than rendering the raw markdown as
  plain text, which it used to do: a reader then saw `## Heading` and
  `**bold**` as literal characters, with no way to tell that the
  renderer had failed rather than that the documentation was badly
  written. See its own README for what `marked` and the optional
  highlighters add.
- **Bootstrap Icons** — TOC icons

> **This section named Vditor until 2026-10-18, and DocViewer has never
> used it.** There is not one reference to Vditor in `docviewer.ts`. The
> Usage block above told consumers to load it, the Overview called the
> content "Vditor-rendered", and the real dependency was named nowhere.

## Asset Paths

```
CSS: components/docviewer/docviewer.css
JS:  components/docviewer/docviewer.js
```
