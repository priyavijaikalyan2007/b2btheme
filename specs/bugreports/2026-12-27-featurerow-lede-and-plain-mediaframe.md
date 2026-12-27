# FeatureRow lede and title size, and a MediaFrame without its frame, for illustrations

**Date**: 2026-12-27
**Component**: FeatureRow and MediaFrame, in the Public Surfaces group.
**Severity**: A request. The website's home page pictures wait for item 1. Items 2 and 3 improve them.
**Filed by**: Website team (www.knobby.io)

---

## Why

The website's home page is getting three illustrations, each beside a section's text in a FeatureRow: a control panel, the same panel in a tangle, and the panel aligned. We rendered the rows with test images, at 390 and 1440 pixels in both modes. The layout works. Three things hold it back, and the website may not add CSS of its own to fix them.

## What we ask

### 1. A larger first paragraph in FeatureRow (`featurerow-lede`)

Today every FeatureRow paragraph is body text in the secondary colour (`.featurerow-text > p:not([class])`). The home page's problem section opens with the two sentences that matter most. In a SiteSection they use `sitesection-lede`, at the `--theme-lede` size. Moved into a row beside a picture, they shrink to body size and read as small print next to a large image.

Please offer a lede paragraph, for example:

```html
<div class="featurerow-text">
  <h2 class="featurerow-title" id="the-problem">As organizations grow, decisions take longer</h2>
  <p class="featurerow-lede">A change agreed in one meeting can take days to reach the people who need it.</p>
  <p>AI agents now produce more work every day.</p>
</div>
```

- The same size and colour as `sitesection-lede`, so a row and a section read alike.
- On the emphasis band it takes the band's ink, as the other row text does.
- Optional, and at most one, before the plain paragraphs.

### 2. The title size follows the heading level

The README says the page chooses the level: `h3` under a section's `h2`, or `h2` on its own. On its own, our row's `h2` renders at the same size as a row under a section header, smaller than every other section title on the page. Please size an `h2.featurerow-title` like `sitesection-title`, or offer a modifier for it.

### 3. A MediaFrame with no frame, for illustrations (`mediaframe-plain`)

MediaFrame draws a border, rounded corners, a raised surface background and a shadow around the media (`.mediaframe-media`). That suits a screenshot, which needs an edge. An illustration made on the page's own background colour looks boxed in. Please offer a modifier that keeps everything else (the light and dark images, the ratio, no cropping, no layout shift) and drops the border, rounded corners, background and shadow.

## Notes

- The emphasis band is the inverse surface. The website draws the illustration for that row on the band's own colour in each mode, so nothing is asked of the theme for it.
- The earlier SiteBackdrop request (`2026-12-27-sitebackdrop-for-public-pages.md`) is separate and still stands.

🤖 Generated with [Claude Code](https://claude.com/claude-code)
