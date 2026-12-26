# UPI Expense Tracker

[![CI](https://github.com/coderpoker/upi-expense-tracker/actions/workflows/ci.yml/badge.svg)](https://github.com/coderpoker/upi-expense-tracker/actions/workflows/ci.yml)
[![License: MIT](https://img.shields.io/badge/License-MIT-blue.svg)](LICENSE)
[![Live Demo](https://img.shields.io/badge/Demo-GitHub%20Pages-success)](https://coderpoker.github.io/upi-expense-tracker/)

A lightweight, mobile-first Progressive Web App for tracking everyday UPI expenses, managing budgets, and reviewing spending patterns — built with zero runtime dependencies.

**Live demo:** [https://coderpoker.github.io/upi-expense-tracker/](https://coderpoker.github.io/upi-expense-tracker/)

## Features

- **Expense tracking:** Record, edit, and delete expenses by category, merchant, date, time, UPI app, and notes.
- **Budget management:** Set daily, weekly, and monthly spending limits with live progress bars.
- **Spending dashboard:** View today's, weekly, and monthly totals alongside a 7-day sparkline.
- **Analytics:** Category donut breakdown and 7-day bar chart rendered with native HTML5 Canvas.
- **Budget notifications:** Browser alerts at 75%, 90%, and 100% thresholds, with alert state persisted in `localStorage`.
- **Offline support:** App-shell caching via service worker (`network-first` for navigation, `cache-first` for same-origin assets).
- **Local-first storage:** Expenses, budgets, and settings stored in browser IndexedDB (`upi_expense_tracker`).
- **JSON export & import:** Back up and restore expenses and budgets as validated JSON.
- **Installable PWA:** Web app manifest and icons for installing on supported mobile and desktop browsers.

## Technology

- HTML5, CSS3, Vanilla JavaScript
- IndexedDB
- Service Workers & Web App Manifest
- Browser Notifications API
- Native Canvas 2D charts
- Node.js built-in test runner (`node --test`) for automated verification

> This app is strictly local-first. It does **not** connect to bank accounts, scrape SMS messages, or sync to any backend server.

## Getting Started

1. Clone the repository:
   ```bash
   git clone https://github.com/coderpoker/upi-expense-tracker.git
   cd upi-expense-tracker
   ```
2. Serve the directory over HTTP (required for service workers and PWA installability):
   ```bash
   python -m http.server 8000
   ```
   Or with Node:
   ```bash
   npx serve .
   ```
3. Open `http://localhost:8000` in a modern browser.

## Running Checks

Requires Node.js 20+ (no `npm install` needed):

```bash
node --check app.js db.js charts.js notifications.js sw.js
node --test tests/core.test.js
```

## Project Structure

```text
upi-expense-tracker/
├── index.html          # App shell & modals
├── styles.css          # Mobile-first dark theme UI
├── app.js              # UI state, navigation, forms, export/import handlers
├── db.js               # IndexedDB wrapper with input validation
├── charts.js           # Zero-dependency Canvas 2D chart renderer
├── notifications.js    # Budget threshold alerts & status calculation
├── sw.js               # Service worker for offline app shell
├── manifest.json       # PWA manifest
├── icons/              # App icons (192x192, 512x512)
└── tests/
    └── core.test.js    # Unit tests for validation, thresholds, SW assets
```

## Data and Privacy

All records stay in your browser's IndexedDB. Clearing site data permanently removes local expenses and budgets, and there is no cloud backup or account recovery. Use the **Export** button regularly to save a JSON backup.

## Roadmap

See [ROADMAP.md](ROADMAP.md) for planned improvements and open areas where contributions help.

## Contributing

Bug reports, tests, accessibility fixes, and documentation PRs are welcome. Please read [CONTRIBUTING.md](CONTRIBUTING.md) before submitting a pull request.

## Security

Please report security vulnerabilities responsibly as described in [SECURITY.md](SECURITY.md).

## License

Released under the [MIT License](LICENSE).
