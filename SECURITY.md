# Security and privacy

## Reporting a vulnerability

Contact the repository owner [invalid-52](https://github.com/invalid-52) through a private channel already shared with the maintainer. Include affected screens, browser, reproduction steps with fictional data and the impact. Keep personal exports, credentials and sensitive details out of issues, screenshots and pull requests.

## Data boundaries

- The app stores entries and preferences in browser local storage. Anyone with access to this browser profile may read them. Presentation mode masks selected fields visually. It does not encrypt entries or protect every screen.
- JSON backups, expense CSV files and the contents of future letters are plain text. Keep exports in a protected location. Check the totals selected for a postcard before sharing it.
- Restore only backups you trust. Keep a separate current export before merging or replacing data. If storage is blocked or full, download a backup before closing the page.
- The production site serves static files over HTTPS. The app has no sign-in service, analytics SDK or personal data endpoint. Hosting requests still reach Vercel. A local file, development server and production domain have separate storage.

## Maintenance

Run `npm audit` on the lockfile and verify changes with lint, tests, the production build and browser checks. Preserve the content policy, use same-origin assets and keep credentials out of client code. Review dependency and font notices when upgrading.
