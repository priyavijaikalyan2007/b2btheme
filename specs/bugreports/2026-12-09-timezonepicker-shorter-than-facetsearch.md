# The compact TimezonePicker is 2 px shorter than FacetSearch beside it

**Date**: 2026-12-09
**Component**: TimezonePicker (compact), FacetSearch (`size: "default"`)
**Severity**: Low. It looks slightly uneven.
**Filed by**: Apps team

---

## What we see

The apps' search page puts three controls in one row: FacetSearch, the compact TimezonePicker, and a default-size Bootstrap button. Measured in Chromium, with both components at their default sizes:

| Control | Height |
|---|---|
| FacetSearch | 36 px |
| Bootstrap `.btn`, default size | 35.75 px |
| TimezonePicker, compact | 33.7 px |

So the zone picker's bottom edge sits about 2 px above the other two.

## What we ask

Make the compact TimezonePicker's trigger the same height as a default form control and FacetSearch, so the three line up. If the compact size is meant to be shorter, a `size` option that matches FacetSearch's sizes would let a page choose.

## How to check

On the apps' search page, the bar, the zone picker and "Edit visually" share their top and bottom edges.

🤖 Generated with [Claude Code](https://claude.com/claude-code)
