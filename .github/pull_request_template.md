## Summary
Describe what changed and why.

## Checklist
- [ ] Zero runtime dependencies preserved
- [ ] `node --check app.js db.js charts.js notifications.js sw.js` passes
- [ ] `node --test tests/core.test.js` passes
- [ ] `CACHE_NAME` bumped in `sw.js` if cached assets changed
- [ ] No `.env`, secrets, or personal data included
