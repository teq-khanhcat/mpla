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

## Agent mistakes

| Date | Task | What the agent got wrong | How it was caught | What was fixed (code, AGENTS.md) |
|---|---|---|---|---|
| | | | | |