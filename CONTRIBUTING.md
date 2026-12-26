# Contributing to UPI Expense Tracker

Thank you for helping improve UPI Expense Tracker.

## Ways to Contribute

- Report bugs or UI/accessibility issues using the bug report template.
- Add unit tests for edge cases in `db.js`, `notifications.js`, or `sw.js`.
- Improve keyboard navigation, screen-reader labels, and contrast.
- Keep documentation accurate and aligned with implemented behavior.

## Local Setup

No build step or package installation is required to run the app.

1. Fork and clone the repository.
2. Create a feature branch:
   ```bash
   git checkout -b fix/short-description
   ```
3. Serve locally:
   ```bash
   python -m http.server 8000
   ```
4. Make focused changes following the existing vanilla JS style (zero runtime dependencies).

## Checks Before Opening a PR

Run the syntax check and unit test suite with Node.js 20+:

```bash
node --check app.js db.js charts.js notifications.js sw.js
node --test tests/core.test.js
```

If you change cached assets or `sw.js`, bump `CACHE_NAME` in `sw.js`.

## Pull Request Guidelines

- Keep PRs small and focused on one issue or feature.
- Do not commit `.env` files, personal exports, or unrelated projects.
- Update `README.md` or tests whenever behavior changes.
- Describe how you tested the change manually and/or automatically.

## License

By contributing, you agree that your contributions will be licensed under the [MIT License](LICENSE).
