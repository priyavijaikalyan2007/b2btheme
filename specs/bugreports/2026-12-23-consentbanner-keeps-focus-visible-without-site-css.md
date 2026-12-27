# ConsentBanner: keep a focused element visible without site CSS

**Date**: 2026-12-23
**Component**: ConsentBanner
**Severity**: A defect for static sites without local CSS. A focused element near the bottom of the page can sit under the banner, which fails WCAG 2.2 success criterion 2.4.11, Focus Not Obscured (Minimum).
**Filed by**: Website team (www.knobby.io)

---

## What happens

ConsentBanner sets `--consentbanner-height` on `<html>`, and its README asks the site to add:

```css
body { padding-bottom: var(--consentbanner-height, 0); }
```

www.knobby.io has no local CSS by design, so it cannot add the rule. With the banner open, a visitor who tabs to the footer's last links can focus an element hidden under the banner.

Opt-in is now the rule for every visitor of www.knobby.io, so every first visit shows the banner.

## What we ask

Please ship the rule in `consentbanner.css`, so that every consumer gets it. For example:

```css
html { scroll-padding-bottom: var(--consentbanner-height, 0); }
body { padding-bottom: var(--consentbanner-height, 0); }
```

`scroll-padding-bottom` makes the browser scroll a newly focused element above the banner. The padding lets the last content of the page scroll clear of it. Both fall back to 0 when the banner is closed, since the property is then unset or 0.

If a consumer must opt out, a class such as `consentbanner-no-page-padding` on `<html>` would do.

## How to verify

1. Open a page with the banner showing, at 390 by 844 pixels.
2. Tab through to the last link in the footer.
3. Check that each focused element is fully visible above the banner.
4. Close the banner. Check that the page's bottom padding returns to 0.

## Added on 25 December 2026: the banner's content does not sit in the page width

Since the foundations shipped on 24 December, SiteHeader, MarketingHero, SiteSection and SiteFooter all hold their content in `--theme-page-width` (1200 px) with `--theme-page-gutter`. ConsentBanner still uses its own column: `.consentbanner-inner { max-width: 1100px; margin: 0 auto; padding: .8125rem 1.21875rem }`.

Measured on www.knobby.io's local build with SiteSection, on 25 December 2026:

| Window | Header, hero, body and footer start at | The banner's text starts at |
|---|---|---|
| 1440 px | 120 px | 190 px |

So the banner's text sits 70 px to the right of every other edge on the page, and its buttons end 70 px short of the header's.

**Ask:** give `.consentbanner-inner` the same page-width rule as the other public components, so its text starts on the page edge and its buttons end on it. The website adds no CSS of its own for this.
