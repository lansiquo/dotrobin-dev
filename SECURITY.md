# Security policy

This repository is the source of https://dotrobin.dev, a static site served by GitHub Pages.

## Reporting a vulnerability

Email lansiquo@gmail.com with "security" in the subject. Please do not open a public issue or pull request for a vulnerability. No response time is promised.

For the tools, use their own policies:

- sast-triage: https://github.com/lansiquo/sast-triage/security/policy
- sca-triage: https://github.com/lansiquo/sca-triage/security/policy

## Scope

In scope: the site's HTML, CSS and JavaScript in `site/`, the scripts in `.github/scripts/`, and the workflows in `.github/workflows/`.

Known and out of scope, because GitHub Pages does not let a site set response headers:

- No `Strict-Transport-Security` header, so no HSTS preload.
- The content security policy is a `<meta>` tag, so it cannot carry `frame-ancestors`; the site can be framed.
- No `X-Content-Type-Options`, `Permissions-Policy` or cross-origin isolation headers.

The site sets no cookies and loads nothing from other hosts.
