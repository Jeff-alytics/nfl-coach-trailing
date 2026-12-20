# NFL head coaches and time spent trailing

[Explore the chart](https://jeff-alytics.github.io/nfl-coach-trailing/)

Regular-season game-clock time since 2000, with overtime and interim coaching assignments included. The chart records cumulative seconds trailing divided by cumulative seconds coached at each game endpoint. It omits two games from 2000 without play-by-play. See the chart for details.

The historical series and schedule come from [nflverse play-by-play](https://github.com/nflverse/nflverse-data/releases/tag/pbp) and [nflverse schedules](https://github.com/nflverse/nfldata). The December 18, 2026 schedule snapshot identifies the coaches for the remaining games. Data adapted from nflverse under [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/).

GitHub Actions checks ESPN during game windows for the remainder of the 2026 regular season. Each event ID has one provisional record in site/live.json. Each morning the workflow replaces provisional totals with completed nflverse results when available. Checks end January 15, 2027. A scheduled run may be delayed or skipped. Use the manual workflow trigger for an additional refresh.

Only the site directory is published by GitHub Pages.

## Franchise comparisons

Choose a team for that franchise's regular-season minutes since 2000. Full career counts all teams for those coaches within the same period. St. Louis and Los Angeles Rams, San Diego and Los Angeles Chargers, and Oakland and Las Vegas Raiders are each one franchise. Gray background lines show other coaches' league-wide careers. The CSV exports the filtered coaches only.

[See the Saints](https://jeff-alytics.github.io/nfl-coach-trailing/?team=NO) or [compare their careers](https://jeff-alytics.github.io/nfl-coach-trailing/?team=NO&view=career).

## Coaching credits

The [correction log](coach-corrections.csv) lists 86 reassigned games across 12 franchises, plus Jerry Rosburg's name correction on two Denver games. The chart follows recorded head coaching credits, including credited interim appointments. Temporary game-day coverage stays with the coach of record. The corrected game counts were compared with [Pro Football Reference](https://www.pro-football-reference.com/coaches/) through December 13, 2026, allowing for pre-2000 games and two missing play-by-play files. The [NFL Record & Fact Book](https://static.www.nfl.com/image/upload/league/apps/league-site/media-guides/2026/2026-Record-and-Fact-Book.pdf) and the sources in the log document the changes.

The two games omitted for missing play-by-play are San Diego at Kansas City on September 17, 2000 and Buffalo at Miami on October 8, 2000. Final scores were reconciled for 16 Jacksonville games in 2001 and 2002 and Detroit at New Orleans in 2011.
## Game-day scheduler

The scheduled-only Cloudflare Worker in [scheduler/worker.mjs](scheduler/worker.mjs) calls the GitHub workflow with `live_only` enabled. Cloudflare uses the UTC cron expression `4,19,34,49 0-6,16-23 * 1,12 *`. The Worker checks the remaining regular-season game dates through the overnight window following January 10, 2027. The GitHub schedule remains a backup and handles daily nflverse reconciliation. GitHub runs and Pages deployments can still take time.

The Worker needs a Cloudflare secret named `GH_DISPATCH_TOKEN` with Actions read and write access limited to this repository. It skips dispatches when the secret is missing. Update the deployed Worker separately when changing its source. Remove the trigger after the season.
