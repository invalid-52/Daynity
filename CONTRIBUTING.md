# Contributing to Daynity

Use a branch from `main` and keep the change focused. Explain the user problem, the behavior after the change and how you checked it. Include desktop and narrow-screen captures for visual changes. Use the [demo](https://daynity.vercel.app/#demo/today) for screenshots.

## Before a pull request

1. Install Node.js 24 and run `npm ci` from the repository root.
2. Start `npm run dev` and exercise the affected controls with a pointer and keyboard.
3. Add a regression case to `tests/` for changed logic. Cover local dates, empty records, existing backups and the difference between a missing value and zero where relevant.
4. Run `npm run format`, review the diff, then run `npm run lint`, `npm test`, and `npm run offline`.
5. Follow the [browser test instructions](docs/guide.md#quality-checks). Confirm the demo cannot change personal records.

Keep entries local, preserve storage keys and migrations, and include any required asset notices. Keep credentials, user exports, generated builds and browser profiles out of commits. Ask the maintainer about rights before redistributing artwork or source.

Open a pull request against `main` and check CI and the Vercel preview. Report suspected vulnerabilities [privately](SECURITY.md).
