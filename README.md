# Daynity V2

A calm, private daily dashboard with three illustrated scenes (Morning Meadow, Golden Coast, Alpine Night), built with React 19, Vite 5, Lucide icons, custom CSS, and local Fraunces + DM Sans fonts.

Made by **RHLIVERSE**.

## Run from `Daynity/app`

```sh
npm ci
npm test
npm run dev
```

## Build, Offline Preview, and Checks

```sh
npm run build
npm run preview
npm run offline
```

`npm run offline` builds `dist/`, embeds all fonts, WebP scenes, SVG brand assets, CSS, and JS into a self-contained `Daynity-Preview.html` (also copied to `../Daynity-V2-Preview.html`).

## Supported Quick Log Syntax (`Ctrl/Cmd + K`)

- `water 2` — Increment today's water count by 2 glasses
- `steps 6200` — Set today's absolute step total
- `steps +500` — Increment today's step total by 500
- `sleep 7.5` or `slept 7h 30m` — Set sleep duration in half-hour steps
- `spent 80 on coffee` — Add an expense in your default currency
- `spent ₹150 on lunch #food yesterday` — Add a tagged expense with currency & date
- `note A quiet walk` — Append a line to today's journal
- `task revise arrays 25m tomorrow` — Create a dated task with estimate
- `focus 25m on database revision` — Prepare a focus session (waits for Start)
- `done morning walk` — Mark a matching habit done (prompts if multiple match)
- `water 1 + note Finished chapter 3` — Chain multiple commands with `+` (multi-line paste also supported)

## Storage, Migration & Recovery

- Primary storage key: `daynity-v1` (upgraded idempotently to `version: 2`, preserving `mld-v1` untouched if present).
- Focus timer state: `daynity-focus-v2` and `daynity-focus-done-v2` (personal only; `#demo/*` is strictly isolated in memory).
- Backups: Export JSON or formula-safe CSV from **Customize → Data**. JSON restore offers **Merge** (by stable ID) or **Replace all** with confirmation.
- Presentation mode visually masks names, birthdays, amounts, and notes on screen without altering stored data.

## Credits & Licenses

- Product: **Daynity** · Creator credit: **RHLIVERSE**.
- Starting point: Mini Life Dashboard (credited in original source to berkindev; retained in `../original/`).
- Font licenses: `public/fonts/dm-sans-OFL.txt` and `public/fonts/fraunces-OFL.txt`.
- Dependency notices: `public/third-party.txt`.
