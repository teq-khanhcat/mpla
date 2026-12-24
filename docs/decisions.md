# Decision Log

Each entry: what was chosen, why, and the trade-off. If you change your mind, add a new entry instead of deleting the old one.
"Proposed" means I have not yet confirmed or validated it.

| # | Decision | Why | Trade-off | Status |
|---|---|---|---|---|
| 1 | Focus on group planning, not place search | Clearer difference from Google Maps | More complex flow | proposed |
| 2 | Enter about 50 places by hand | No payment card, stable demo | Little data, may go out of date | proposed |
| 3 | Leaflet + OpenStreetMap for the map | Free, no card needed | Travel time is only an estimate | proposed |
| 4 | Gemini API free tier | No cost | Quota limits, fake data only | proposed |
| 5 | Code filters and validates, the model only picks and orders | Less made-up output, budgets stay private | Less model autonomy, closer to a pipeline than an agent | proposed |
| 6 | No accounts, use links and tokens | Joining a group is quick | Losing the organizer link means losing control | proposed |
| 7 | Budget follows the lowest in the group | Everyone can afford it | Fewer options | proposed |
| 8 | Drizzle ORM + `postgres` driver, Postgres local for dev | Schema in TypeScript, migrations, lightweight | Smaller community than Prisma | decided |
| 9 | AI-assisted place research with human approval: the agent researches in chat, the owner approves each row | Faster than typing 50 places by hand, no made-up data | Owner review time; web sources can be wrong or outdated | proposed |
| 10 | `data/places.review.csv` is the audit trail (evidence URLs, confidence, notes, approved) | Every value can be traced and re-checked | Extra file and columns to maintain | proposed |
| 11 | No paid grounding or scraping for research; single pages fetched by the agent only | No cost, no terms-of-service risk | Slower, fewer sources per place | proposed |
| 12 | Default min_group and max_group per category (table in `places-data.md`) | Group size is hard to find online | Defaults may not fit every place | proposed |
| 13 | The research queue comes from `pnpm places:suggest` (seeded, reproducible) or is hand-edited; the owner approves the final queue before any research | Unbiased sample, same seed gives the same list, no wasted research | Random sample may miss places the owner cares about | proposed |
| 14 | This environment has no usable web search (Google, DuckDuckGo and Bing are blocked or unusable), so place research is done outside Copilot by any assistant with web search; each row still carries evidence URLs and confidence, and the owner approves every row. The current queue is not approved; the collector is widened first (T5d) and the queue regenerated | Copilot cannot find sources, and guessing would break the "never invent" rule | Research happens outside this repo's tooling; results must be brought back into `places.review.csv` | decided |
| 15 | Widen the OSM collector (T5d): `opening_hours` is no longer required (empty when missing or not safely convertible), and snack, shopping and walk tags are queried; one mapping table in `osm-places.ts` | The draft had only 2 shopping, 2 snack and 0 walk rows | More draft rows lack hours and need research; `walk` rows (parks, pedestrian streets) have no price or hours and may be low quality | proposed |
| 16 | Removed the hours preference because it biased samples toward well-edited places (vegetarian share 11% overall vs 29% among rows with hours). | Avoids biasing research toward better-documented places | A uniform sample may include places whose opening hours still need research; `--prefer-hours` remains available | proposed |

## Agent mistakes

| Date | Task | What the agent got wrong | How it was caught | What was fixed (code, AGENTS.md) |
|---|---|---|---|---|
| | | | | |