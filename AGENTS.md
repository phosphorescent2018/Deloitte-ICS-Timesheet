# Prototype-first rules

- All new product requirements are implemented in this repository first.
- Do not modify or deploy the Rust production repository, production servers, or production Wiki until the user explicitly asks to promote the prototype.
- GitHub Pages deployment in this repository is a prototype deployment, not a production release.
- Production UI baseline: Mindigital Timesheet V11.50.
- Before changing a screen, read its component, mock data, i18n, and CSS together.
- After each change, run `npm run verify` and check login, timesheet, and admin pages at 1440px and 390px.
- Keep demo data non-sensitive. Never commit production screenshots, employee data, tokens, cookies, passwords, or `.env` files.
- Prototype data may reset on refresh; every response must label mock-only behavior honestly.
