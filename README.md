# NFL head coaches and time spent trailing

[Explore the chart](https://jeff-alytics.github.io/nfl-coach-trailing/)

Regular-season game-clock time since 2000, with overtime and interim coaching assignments included. The chart records cumulative seconds trailing divided by cumulative seconds coached at each game endpoint. It omits two games from 2000 without play-by-play. See the chart for details.

The historical series and schedule come from [nflverse play-by-play](https://github.com/nflverse/nflverse-data/releases/tag/pbp) and [nflverse schedules](https://github.com/nflverse/nfldata). The December 18, 2026 schedule snapshot identifies the coaches for the remaining games. Data adapted from nflverse under [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/).

GitHub Actions checks ESPN during game windows for the remainder of the 2026 regular season. Each event ID has one provisional record in site/live.json. Each morning the workflow replaces provisional totals with completed nflverse results when available. Checks end January 15, 2027. A scheduled run may be delayed or skipped. Use the manual workflow trigger for an additional refresh.

Only the site directory is published by GitHub Pages.
