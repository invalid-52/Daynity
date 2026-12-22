<p align="center">
  <img src="public/brand/daynity.svg" width="88" alt="Daynity logo">
</p>

<h1 align="center">Daynity</h1>
<p align="center"><em>Life, one day at a time.</em></p>

<p align="center">
  <a href="https://daynity.vercel.app/"><strong>Open Daynity</strong></a> ·
  <a href="https://daynity.vercel.app/#demo/today">Try the demo</a>
</p>

Daynity is a personal dashboard for planning your day, tracking everyday habits and looking back on the week. Start with a few things you care about and arrange them on one page. There’s no account to create, and your entries stay in your browser.

The first time you open your dashboard, enter a first name or nickname for your daily greeting, or choose **Skip**. You can change it later in **Customize → Personal**.

Your greeting, clock and daily entries follow your device’s time zone. A new day starts at local midnight, and past entries stay on the dates you logged them. Daynity doesn’t need location permission.

## Features

### Today

- **Habits and wellness** — Choose the days you want to practice a habit, check it off and follow your streak. Tap to log water, enter your steps or calculate sleep from bedtime and wake time.
- **Daily planning** — Set a morning intention and choose up to three priorities. Add tasks to your inbox, build a routine or block time on a timeline that flags overlaps. If you only have a few minutes, Daynity can suggest a task that fits your time, energy and location.
- **Spending and savings** — Record expenses by category, set a monthly budget and track savings goals. Totals stay separate for each currency.
- **Journal and check-ins** — Record your mood, write a highlight or lesson, tag an entry or leave a letter for a future date. The evening review lets you move unfinished tasks and leave a note for tomorrow.
- **Time and milestones** — See how much of the day, month and year has passed. Add a birthday or count down to a personal milestone.

### Quick Log

Press `Ctrl + K` or `Cmd + K`, or tap **+** on Today. Type a command, check the preview and choose what to save.

| Try typing                            | What happens                                               |
| ------------------------------------- | ---------------------------------------------------------- |
| `water 2 + steps +500`                | Adds two glasses of water and 500 steps to today’s totals. |
| `slept 7h 30m`                        | Records seven and a half hours of sleep.                   |
| `spent ₹150 on lunch #food yesterday` | Adds lunch to yesterday’s food expenses.                   |
| `task review notes 20m tomorrow`      | Creates a task for tomorrow with a 20-minute estimate.     |
| `focus 25m on reading`                | Prepares a focus session and waits for you to start.       |

### Focus

Use a countdown, a stopwatch or alternating work and break sessions. Turn on ambient sound, adjust the volume or go full screen. When a thought interrupts you, park it and send it to your tasks or journal later. Your personal timer continues across pages and reloads.

### Insights

Explore a week, month, year or custom date range in a chart or table. Select a day to revisit your notes or correct an entry. A heatmap shows patterns across five weeks, and personal experiments let you compare a baseline with a trial period.

**Week in Bloom** turns seven days into an illustrated landscape. Select a day to see its details or download a postcard with the totals you choose.

## Customization

Open **Customize** on Today or Insights to make the dashboard your own.

- **Scenes** — New dashboards switch to Morning Meadow at 6 am, Golden Coast at noon and Alpine Night at 8 pm. Pick a scene to keep it all day. To resume the schedule, turn on **Customize → Set the mood → Auto-switch scene by local time**. You can also choose light, dark or system appearance.
- **Set the mood** — Try `quiet night, deep focus`. Daynity suggests Alpine Night and moves planning, time and journal cards toward the top. Review each suggestion, uncheck any you don’t want, then select **Apply preview** and **Save changes**. The suggestions use local keyword rules.
- **Widgets** — Search, reorder or hide cards without deleting their history. Build your own tracker for a checkbox, count, duration, rating or number. For example, create a count called “Pages read” and follow it in Insights.
- **Personal settings** — Change your greeting, daily reminder, preferred currency, water serving size and wellness goals. Choose your first day of the week, text size and motion preferences. The clock follows your browser’s regional format by default. You can switch to a 12-hour or 24-hour display.
- **Lighter days** — Select **Take it easy** on Today to choose one essential task and smaller habit goals just for the day. Your usual goals return tomorrow.

For a quick starting point, choose a layout preset.

| Layout  | What it puts first                                         |
| ------- | ---------------------------------------------------------- |
| Study   | Tasks, short study blocks, habits and your journal.        |
| Work    | Your timeline, habits, hydration and steps.                |
| Weekend | Week in Bloom, habits, steps and reflection.               |
| Travel  | Expenses, walking, water and daily notes with larger text. |

## Privacy and backups

Daynity saves entries in this browser profile on this device. Use **Customize → Data** to download a JSON backup before clearing site data or changing devices. You can merge a backup, replace your dashboard after confirmation or export expenses as a CSV.

Backups are plain text. Presentation mode masks selected fields on screen. For sharing the app, [try the sample dashboard](https://daynity.vercel.app/#demo/today), which uses fictional data and resets on reload.

## Run locally

Daynity uses React, Vite, Lucide icons and CSS. With Node.js and npm installed, run these commands from the repository root.

```sh
npm ci
npm run dev
```

Open the address Vite prints. No API keys or environment file are needed. Use `npm test` and `npm run lint` to check your changes, then `npm run build` and `npm run preview` to try the production build.

[Project guide](docs/guide.md) · [Contributing](CONTRIBUTING.md) · [Security](SECURITY.md)

## Credits

Daynity grew out of Mini Life Dashboard by berkindev. The [project guide](docs/guide.md#credits-and-licenses) includes the font licenses and third-party notices.

**Made by RHLIVERSE**
