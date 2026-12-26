# Security Policy

## Supported Versions

Only the latest version on the `master` branch receives security updates.

## Reporting a Vulnerability

If you discover a security issue (for example, XSS via imported data, unsafe DOM rendering, or service-worker cache issues):

1. **Do not** open a public issue with exploit details.
2. Report it privately using GitHub's **Security → Advisories → Report a vulnerability** feature on this repository.
3. Include steps to reproduce, the affected file(s), and any suggested fix.

## Scope Notes

- All expense data is stored locally in the user's browser (IndexedDB). There is no backend server, authentication service, or telemetry endpoint.
- Never commit `.env` files, API keys, or real personal financial exports in issues or pull requests.

We aim to acknowledge valid reports within 7 days and coordinate a fix before public disclosure.
