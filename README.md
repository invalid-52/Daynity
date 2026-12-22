<p align="center">
  <img src="public/brand/daynity.svg" width="88" alt="Daynity logo">
</p>

<h1 align="center">Daynity</h1>
<p align="center"><em>Life, one day at a time.</em></p>

<p align="center">
  <a href="https://daynity.vercel.app/"><strong>Open Daynity</strong></a> ·
  <a href="https://daynity.vercel.app/#demo/today">Try the demo</a> ·
  <a href="docs/screenshots/README.md">See screenshots</a>
</p>

Daynity is a personal dashboard for planning your day, tracking everyday habits and looking back on the week. You can start with a glass of water, a task or a few lines in your journal. No account is required.

![Today in Morning Meadow with Mira’s sample habits, steps and water intake](docs/screenshots/meadow.webp)

## What you can do

- **Today** brings habits, water, sleep, steps, expenses and your journal together. Add tasks, build routines or set a lighter goal for a busy day.
- **Quick Log** lets you record several things at once. Press `Ctrl + K` or `Cmd + K`, try `water 2 + steps +500`, then review the changes before saving.
- **Focus** offers a countdown, stopwatch and ambient sound. Park a thought and send it to your task list or journal later.
- **Insights** shows trends, streaks and a calendar heatmap. Revisit a past day or turn your week into a postcard.

Choose **Morning Meadow**, **Golden Coast** or **Alpine Night** in Customize. You can also change the order of the widgets, hide the ones you don’t use and set your own goals.

| Insights                                                           | Focus                                                       |
| ------------------------------------------------------------------ | ----------------------------------------------------------- |
| ![Sample trends and Week in Bloom](docs/screenshots/insights.webp) | ![Focus timer in Alpine Night](docs/screenshots/focus.webp) |

All screenshots use sample data. [View the mobile layout and other scenes](docs/screenshots/README.md).

## Your data

Entries stay in this browser profile on this device. Before clearing site data or switching devices, download a JSON backup from **Customize → Data**. You can restore it there or export expenses as a CSV. The demo keeps changes in memory and resets on reload.

## Run locally

Daynity uses React, Vite, Lucide icons and CSS. With Node.js and npm installed, run these commands from the repository root.

```sh
npm ci
npm run dev
```

Open the address Vite prints. No API keys or environment file are needed.

Use `npm test` and `npm run lint` to check your changes. Run `npm run build` and `npm run preview` to try the production build.

[Project guide](docs/guide.md) · [Contributing](CONTRIBUTING.md) · [Security](SECURITY.md)

## Credits

Daynity grew out of Mini Life Dashboard by berkindev. The [project guide](docs/guide.md#credits-and-licenses) includes the font licenses and third-party notices.

**Made by RHLIVERSE**
