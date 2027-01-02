# Bug report: static.knobby.io allows crawling before launch

**Reported:** 2 January 2027, by the knobby.io website team (`~/Work/knobby/apps-website`, branch `website`)
**Component:** the CDN host static.knobby.io: its `robots.txt` and response headers
**Read at:** theme commit `274b1f4f`, and live on static.knobby.io on 2 January 2027
**Asked for by:** the owner, on 2 January 2027: indexing must be off everywhere until launch, because the launch may use a different company or site name.

## What happens

`https://static.knobby.io/robots.txt` answers 200 with Cloudflare's managed content-signals preamble and nothing else. It has 24 lines, and every one is a comment or blank. It has no `User-agent` and no `Disallow` line, so a crawler may fetch everything. Files such as `sbom.cdx.json` answer with no `X-Robots-Tag` header.

auth.knobby.io serves the same comment-only preamble, so it probably comes from Cloudflare's managed robots.txt setting for the knobby.io zone rather than from the theme's files. If so, the owner can change it in the Cloudflare dashboard, and this report only needs the theme team to confirm what the CDN serves. auth.knobby.io is less exposed, because its pages send `X-Robots-Tag: none`.

The knobby.io pages load theme files from this host, and the open-source page links to `https://static.knobby.io/sbom.cdx.json`. So a crawler that reaches the site can follow it here.

## What is asked

Until the owner says the product has launched:

1. Serve a `robots.txt` on static.knobby.io that blocks crawling: `User-agent: *` then `Disallow: /`. If Cloudflare's managed robots.txt is on for the zone, either turn it off for this host or make sure the served file carries the `Disallow` rule.
2. Send `X-Robots-Tag: noindex` on every response from static.knobby.io.

Stylesheets and scripts still load for pages on other hosts, because `robots.txt` and `noindex` do not affect a browser. If static.knobby.io shares its configuration with another host that must stay indexable, such as static.outcrop.us, apply this to static.knobby.io only.

## How to check

```
curl -s https://static.knobby.io/robots.txt | grep -v '^#'
curl -sI https://static.knobby.io/sbom.cdx.json | grep -i x-robots-tag
```

Expect `User-agent: *` and `Disallow: /`, then `x-robots-tag: noindex`.
