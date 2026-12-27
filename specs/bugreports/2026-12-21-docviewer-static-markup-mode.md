# DocViewer for documentation that the server has already rendered

**Date**: 2026-12-21
**Component**: DocViewer
**Severity**: A request. Nothing is broken. It is needed before the www.knobby.io documentation goes live.
**Filed by**: Website team (www.knobby.io)

---

## What we ask

Please give DocViewer a mode that adopts markup that is already in the page. In this mode, DocViewer does not render the content, the contents tree or the outline itself. It adds its behavior to the markup that the server sent.

Please also declare the DocViewer stylesheet the markup contract, as MarketingHero and SiteFooter do. A static page should get the full layout from the stylesheet and the documented classes alone.

## Why now

The user documentation for knobby.io will live at `www.knobby.io/docs/`. The site is a static site on Cloudflare, and search engines index it from its first deploy. A build step renders each page from Markdown to HTML.

Today DocViewer builds the whole layout in the browser. It takes Markdown inline or from a `url`, renders it with MarkdownRenderer and fills `innerHTML`. Search engines and AI crawlers that do not run JavaScript then see an empty page. A visitor without JavaScript sees nothing. The page also does work in the browser that the build has already done.

We want to use DocViewer and not a local copy of its layout, so that a theme change reaches the documentation and the app together.

## What the mode must do

### Markup

1. Document the markup of the three columns: the contents tree, the content and the "On this page" outline. Document each class and each required attribute.
2. Lay the page out correctly from the stylesheet alone, before the script runs and without it.
3. Let the contents tree be a nested list of links, with `aria-current="page"` on the current page. Let the outline be a list of links to the headings of the page.
4. Let the server mark which contents branches are open, so that the open state is right on first paint.

### Behavior the script adds

5. Find the markup through a container element and an option such as `adopt: true`. Do not replace any node that the server sent.
6. Add the keyboard behavior of the contents tree that DocViewer has today: the arrow keys, Enter, and expand and collapse.
7. Add the outline scroll tracking, with the same IntersectionObserver behavior as today.
8. Add the toggle that shows the contents on a narrow screen, with the same 44 pixel touch targets.
9. Add the copy buttons on code blocks and the image and video wrappers, as the content enhancements do today.
10. Treat each page as a separate document. A link in the contents tree loads a new page from the server. Do not fetch and swap the content in place in this mode.

### Text and language

11. Take the visible strings from options. Make the default title of the outline "On this page", in sentence case. Today it is "On This Page".

### Other needs

12. Load no library in this mode that the page does not need. The adopt mode needs no Markdown parser, so it must not require MarkdownRenderer or `marked`.
13. Keep the light and dark modes, the touch behavior and the accessibility work that DocViewer has today.

## What we will do with it

The www.knobby.io build will write the DocViewer markup for every documentation page and load the DocViewer script in the adopt mode. A search box above the contents tree will use Pagefind, which builds its index at build time.

Please tell us the release that carries the mode.
