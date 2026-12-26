# Roadmap

Planned improvements based on reliability and maintainability first:

## Completed / In Progress (`v0.2.0`)
- Honest, complete project documentation (`README.md`, `CONTRIBUTING.md`, `SECURITY.md`).
- MIT license and issue/PR templates.
- Input validation and transaction error handlers in `db.js`.
- Persistent alert-threshold suppression in `notifications.js` (fixed `75%`/`90%` key collision).
- Same-origin `GET` guard and cache version bump in `sw.js`.
- Zero-dependency unit tests (`node --test`) and GitHub Actions CI.

## Next
- [ ] Add CSV export alongside JSON backup.
- [ ] Add Playwright end-to-end smoke tests for offline mode and IndexedDB CRUD.
- [ ] Add search and category filtering on the Expenses page.
- [ ] Complete keyboard focus trap and contrast audit across modals.
- [ ] Publish first tagged release (`v1.0.0`) after review and browser verification.
- [ ] Add opt-in screenshots in `docs/` demonstrating dashboard, budgets, and analytics.
