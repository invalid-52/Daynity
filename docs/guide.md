# Daynity project guide

[Live dashboard](https://daynity.vercel.app/) · [Sample tour](https://daynity.vercel.app/#demo/today) · [Gallery](screenshots/README.md) · [README](../README.md)

## Using Daynity

Opening several trackers to answer a simple question about yesterday takes time. Daynity keeps those records together by local date. Start with the defaults and reveal more widgets through **Customize → Widgets**. Hiding a card keeps its history.

| Area            | What you can do                                                                                                                                                                                                                               |
| --------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Today           | See the date, clock and progress through the day, month and year. Add a birthday to see age, elapsed days and weeks, the next birthday and an illustrative life grid. Track upcoming milestones.                                              |
| Habits          | Create, edit, schedule or pause habits. Mark them complete and open the streak detail. Checkmarks start fresh each local day.                                                                                                                 |
| Wellness        | Tap glasses, display volume using a chosen glass size, record hours or calculate overnight sleep, and set or increment a manual step total.                                                                                                   |
| Spending        | Add, edit or delete expenses in INR, USD, EUR, GBP or TRY. See category totals, set a monthly budget, and add or undo fixed contributions to a savings goal. Currencies stay separate.                                                        |
| Journal         | Write a daily note, add a highlight, lesson and tags, mark a favorite, or leave a letter to display on a future date. Revisit older notes on the same calendar date.                                                                          |
| Planning        | Capture tasks with estimates, priority, due date, energy and context. Build a dated timeline, review overlaps, reorder blocks, create routines or use the student template. Find a fitting task based on the minutes available.               |
| Check-in        | Pick a mood and an intention, choose up to three priorities, or scale habits down for a lighter day. In the evening, reflect, handle unfinished tasks and leave a note for tomorrow.                                                          |
| Focus           | Choose a preset or custom timer, a stopwatch or work and break cycles. Toggle full screen, sound and volume. Save a distracting thought to tasks or the journal. Completed work countdowns count on the local date of their scheduled finish. |
| Insights        | Switch between charts and a table for 7, 30, 90 or 365 days or a custom range of up to 400 days. Explore five weeks of heatmap cells, review a week or month, correct a day, pin a change, or compare trial and baseline averages.            |
| Week in Bloom   | Select any of seven points on a landscape or use the day buttons. Download an SVG with the dates and selected totals. Check the summary before sharing.                                                                                       |
| Custom trackers | Add a named checkbox, count, duration, rating or number field. View its history in the trend selector.                                                                                                                                        |

## Scenes and controls

The illustrations carry the color of each scene into the controls. Morning Meadow uses greens, Golden Coast warms the page and Alpine Night uses dark blues. Choose a scene, follow the local clock, or override the palette with light, dark or system appearance. Change text size, clock format, week start, motion and the initial page in Customize.

**Set the mood** applies a local set of word rules. Try `quiet night, deep focus`, review each proposed change and uncheck any you want to skip. Apply the preview and save. The Study, Work, Weekend and Travel presets change presentation while keeping the same records.

Use Tab to reach controls, Escape to dismiss a dialog and the labeled arrow buttons to reorder items. The Today navigation wraps to a separate row on small screens. Long charts scroll horizontally and include a table alternative. Motion can be reduced in the app or through the operating system.

## Quick Log

Press `Ctrl + K` or `Cmd + K` from Today, Focus or Insights. On Today, the plus button opens the same panel. Select the entries to save. Multiple commands work on separate lines or with a spaced plus sign.

| Example                               | Result                                                   |
| ------------------------------------- | -------------------------------------------------------- |
| `water 2 + steps +500`                | Add two glasses and 500 steps.                           |
| `steps 6200`                          | Replace today's step total.                              |
| `slept 7h 30m`                        | Record 7.5 hours.                                        |
| `spent ₹150 on lunch #food yesterday` | Add a dated food expense.                                |
| `done walk`                           | Find a matching habit and choose among multiple matches. |
| `note Finished the sketch`            | Append a line to the journal.                            |
| `task review notes 20m tomorrow`      | Create a dated task with an estimate.                    |
| `focus 25m on reading`                | Prepare a countdown and wait for Start.                  |

The Search tab finds actions, widgets, tasks and recent dates. Including journal excerpts is opt-in. Undo a Quick Log batch before making another edit or navigating away.

## Architecture

React renders the interface and Lucide supplies the icons. Vite bundles the JavaScript and CSS. The app uses local WebP illustrations and WOFF2 fonts, native dialogs, Web Audio, local storage and a production service worker. Routes such as `#today`, `#insights` and `#demo/focus` are browser fragments. A deep link requests the same HTML document.

```mermaid
flowchart TD
    UI[React views] --> Mode{Sample mode?}
    Mode -->|Yes| Sample[In-memory example records]
    Mode -->|No| Model[Profile and dated records]
    Model <--> Local[(Browser local storage)]
    Model --> Backup[JSON backup and expense CSV]
    Backup -->|Validated JSON| Model
    Model --> Analysis[Charts, reviews and postcards]
    Sample --> Analysis
    Timer[Personal focus timer] <--> Local
    Timer -->|Completed work| Model
```

| Path                                         | Responsibility                                                                           |
| -------------------------------------------- | ---------------------------------------------------------------------------------------- |
| `src/main.jsx`, `src/App.jsx`                | Mounting, routing, mode isolation, clock, storage and timer coordination                 |
| `src/components/`                            | Landing, Today widgets, planning, check-ins, Focus, Insights, dialogs and scene controls |
| `src/model.js`                               | Dates, money, record defaults, migration, validation and merge                           |
| `src/quick.js`, `src/personalize.js`         | Command parsing and local layout rules                                                   |
| `src/focusTimer.js`, `src/insightsEngine.js` | Timer transitions, summaries and experiment calculations                                 |
| `src/styles.css`, `public/`                  | Responsive styles, brand, scenes, fonts, notices and offline shell                       |
| `scripts/`, `tests/`, `.github/workflows/`   | Single-file packaging, checks and CI                                                     |
| `docs/`                                      | Guide, release notes and demo gallery                                                    |

## Storage and recovery

The dashboard record uses `daynity-v1` with schema revision 2. The schema number is independent of the software release. The loader can import the older `mld-v1` record from the same origin and leaves the original key untouched. Personal timer state and recent completion IDs use `daynity-focus-v2` and `daynity-focus-done-v2`. Storage events update other open tabs. Avoid editing the same record simultaneously.

1. Download a JSON backup from **Customize → Data** before switching browser, origin or device. It includes the dashboard and logged minutes. A running timer and parked thoughts are separate.
2. In the destination profile, select the JSON file and review its day count. The import limit is 10 MB. A CSV is an expense report and cannot restore the dashboard.
3. **Merge** keeps the local profile, combines lists by ID, favors existing habit and expense IDs and retains the larger water and focus totals. An incoming recorded sleep or step value can replace the local one. Other same-day fields can change. Keep both originals.
4. **Replace all** asks for confirmation and replaces the dashboard record. Verify a few dates and the profile before discarding any backup.

The app requires no cloud account. Data is unencrypted. Private browsing, storage limits or clearing site data can remove records. Presentation mode masks selected text on screen. Use the sample for public demonstrations. See [Security](../SECURITY.md).

## Development and deployment

With repository access and Node.js 24 installed, run the following.

```sh
git clone https://github.com/invalid-52/Daynity.git
cd Daynity
npm ci
npm run dev
```

| Command                | Purpose                                                                                 |
| ---------------------- | --------------------------------------------------------------------------------------- |
| `npm run dev`          | Start Vite with hot reload.                                                             |
| `npm run format`       | Format sources, configuration and docs with Prettier.                                   |
| `npm run lint`         | Run ESLint and check formatting.                                                        |
| `npm test`             | Run the Node test suite.                                                                |
| `npm run build`        | Build the static site into `dist/` and inject the asset list into the worker.           |
| `npm run preview`      | Serve the built site locally.                                                           |
| `npm run test:browser` | Exercise a running preview in an isolated browser context.                              |
| `npm run offline`      | Build and inline the app, illustrations, fonts and notices into `Daynity-Preview.html`. |

The linked [Vercel project](https://vercel.com/invalid-52s-projects/daynity) builds from the repository root. Use the Vite preset, Node.js 24, `npm ci`, `npm run build` and output directory `dist`. No environment variables or backend services are required. The Git integration builds production from `main` and previews from eligible branches. [GitHub Actions](https://github.com/invalid-52/Daynity/actions) checks changes independently. Only Vercel deploys.

The [Vercel configuration](../vercel.json) sets response headers. Hashed bundles can be cached for a year. The browser revalidates the worker. After the first successful installation, its cache includes scripts, styles, fonts and illustrations. Wait for the site to load online before relying on offline access. For a different domain, update canonical and social metadata, robots, sitemap and documentation.

## Quality checks

Run `npm run lint`, `npm test` and `npm run build`. In one terminal use `npm run preview -- --host 127.0.0.1 --port 4379 --strictPort`. In a second terminal use `npm run test:browser` with Microsoft Edge installed, or `npm run test:browser -- http://127.0.0.1:4379/ chrome` with Google Chrome installed.

The suite uses a disposable profile. It exercises the sample, personal edits, export and restore, focus, analytics, navigation and cached offline reloads. It checks the four main views at 320, 375, 390, 768, 1024, 1280, 1440 and 1920 CSS pixels. CI runs lint, unit tests, build and single-file packaging. Browser tests are separate.

## Limitations and next steps

Records do not sync between devices. Steps are entered manually, expense totals stay in their original currencies and experiments only describe recorded data. Some browser features, including full screen, local-file storage and offline caching, vary by device. The downloadable HTML works best for trying the app. A consistent HTTPS address is preferable for daily tracking.

Future work could include broader real-device and screen reader tests, richer backup conflict previews and flexible savings contributions.

## Credits and licenses

Made by **RHLIVERSE**. The starting project was Mini Life Dashboard, credited to **berkindev** in the supplied original source and **berkinyilmaz** in its README. The source artwork, Daynity logo and personal branding retain their existing ownership.

[DM Sans](../public/fonts/dm-sans-OFL.txt) and [Fraunces](../public/fonts/fraunces-OFL.txt) are bundled with their SIL Open Font Licenses. See [third-party notices](../public/third-party.txt) for Lucide, React, React DOM and Scheduler. No separate project license has been granted here.

[Changelog](../CHANGELOG.md) · [Release notes](release.md) · [Contributing](../CONTRIBUTING.md)
