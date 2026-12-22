# Changelog

Changes are grouped using Keep a Changelog conventions. Daynity follows Semantic Versioning. Dates use UTC.

## [Unreleased]

## [1.0.0] - 2026-12-22

### Added

- Introduced Today, Insights and Focus with three illustrated scenes, a guided sample tour, scheduled scenes and configurable widgets.
- Added habits, water, sleep, steps, calendar and life milestones, expenses, budgets, savings goals, custom trackers, journal sections and future letters.
- Added morning and evening check-ins, lighter days, task suggestions, a timeline, routines, Quick Log, a stopwatch and persistent focus sessions.
- Added weekly postcards, charts, a table, period reviews, habit streaks, a heatmap and personal experiments.
- Included JSON backup and restore, expense CSV, an offline preview, production caching, CI and browser regression tests.

### Fixed

- Kept sample navigation and Quick Log undo separate from personal records. Excluded unchecked increments from subsequent previews.
- Added confirmation before replacing data, upgraded older backups on import and checked nested collections.
- Corrected narrow-screen controls, keyboard labels, scheduled scene rendering, timeline overlaps and truncated long-range charts and tables.
- Included the generated scripts, styles and local fonts in the offline cache.

### Security

- Updated the build toolchain, added response security headers and improved CSV escaping for leading whitespace.

[Unreleased]: https://github.com/invalid-52/Daynity/compare/v1.0.0...main
[1.0.0]: https://github.com/invalid-52/Daynity/releases/tag/v1.0.0
