# Production parity baseline

Baseline: Mindigital Timesheet production V11.50, 2026-11-30.

## Workflow

1. New requirements are implemented here first.
2. Verify locally with `npm run verify`.
3. Review the GitHub Pages prototype.
4. Only after explicit approval may the same interaction be ported into the Rust production application.

## Current UI parity

- Login: Chinese-first, WeCom primary login, collapsible email-code login, ISO27001 badge, anonymous feedback.
- App shell: production topbar, language switch, admin/back button, user guide, user menu.
- Timesheet: Monday-first calendar, current-month selection rules, incomplete/partial/completed states, today and selection separation.
- Daily editor: work location popover, work-item search, 0.5-hour input, requirement picker, remark, row actions, copy previous workday, save gating.
- Approval/non-workday: locked workdays show an approval gate; non-workdays show the read-only notice.
- Leave: mock system Leave rows are read-only.
- Admin: five production tabs: basic configuration, roster, export, feedback, API keys.
- Configuration: business-line/product/purpose summary, dimension editing, per-line combination enable/disable.
- Responsive: desktop two-column layout and 390px stacked layout.

## Explicit prototype boundaries

- Authentication is mocked; no real WeCom OAuth, email delivery, JWT, or account verification.
- Data is generated in the browser and resets on refresh.
- Requirement, roster, export, feedback, and API-key operations are front-end simulations.
- The user-guide link opens the production manual.
- Backend validation, permissions, audit, notification delivery, and real Excel generation are not implemented here.
