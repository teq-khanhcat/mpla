# Places data format

File: `data/places.csv` (UTF-8, header row required).

| Column | Rule |
|---|---|
| name | Required, unique within the file |
| category | One of: eat, cafe, shopping, walk, snack |
| lat, lng | Decimal degrees inside District 1, HCMC |
| price_per_person | Integer VND, 0 means free |
| opening_hours | `Mon-Sun 07:00-22:00`. Several ranges separated by `|`, e.g. `Mon-Fri 07:00-22:00|Sat-Sun 08:00-23:00`. Past midnight is allowed: `Fri-Sat 18:00-02:00` |
| min_group, max_group | Integers, min <= max |
| tags | Separated by `|`. Include food tags used by "avoid" filters: seafood, spicy, fatty. Also vibe tags such as quiet, crowded, photo-spot |
| source | URL or short text describing where you checked it |
| checked_at | ISO date, e.g. 2026-12-22 |

## Provenance and research workflow

Pipeline: `data/places.draft.csv` (OpenStreetMap) -> research -> `data/places.review.csv` -> owner approval -> `pnpm places:finalize` -> `data/places.csv` -> `pnpm places:import`.

The research step may be done by any assistant that has working web search (Copilot in this environment has none, see decision #14), under the same rules below. The owner still approves every row.

### Draft collector: OSM tags to category
`pnpm places:collect` queries OpenStreetMap once (Overpass) and writes `data/places.draft.csv`. Every element needs a `name`; `opening_hours` is optional and the cell is left empty when OSM has none or it cannot be converted safely. Price and group size stay empty, `needs_review=yes` on every row. First matching rule wins (table in `src/lib/osm-places.ts`, `CATEGORY_RULES`):

| category | OSM tags |
|---|---|
| snack | `amenity=cafe` or `fast_food` with cuisine containing `ice_cream`, `dessert`, `bubble_tea` or `crepe`; `amenity=ice_cream`; `shop=bakery`, `confectionery` |
| eat | `amenity=restaurant`, `fast_food`, `food_court` |
| cafe | `amenity=cafe` |
| shopping | `amenity=marketplace`; `shop=mall`, `department_store` |
| walk | `tourism=attraction`; `leisure=park`; `highway=pedestrian` |

Duplicate names and places outside District 1 are skipped and counted. The run ends with a table per category: found, kept with hours, kept without hours, skipped by reason. Use `--offline` to rebuild from `data/raw/overpass.json`.

### Research queue
`data/research-queue.txt` lists the place names to research, one per line, exactly as in the draft. It is an internal work list, not app data. `pnpm places:suggest` samples the draft by category; its default quota targets 300 names (`eat=160,cafe=70,snack=30,shopping=12,walk=28`). The actual list can be shorter when exclusions leave a category below quota. The same seed and options give the same list.

The suggester reads `data/raw/overpass.json` to exclude candidates when a matching OSM name is tagged or clearly named as:
- vegetarian/vegan (`cuisine`, `diet:vegetarian`, `diet:vegan`, or name keywords including `chay`)
- a market, grocery/convenience store, or supermarket
- a canteen
- a government office
- a hotel, motel, hostel, guest house, or serviced apartment
- a residential building, massage service, bus/transit service, or pick-up/drop-off point

The remaining candidates must already be in the draft's supported outing categories: eating, cafes/snacks, shopping destinations, parks/attractions, or pedestrian areas. If an OSM candidate has exclusion tags under its name, that name is excluded from the queue. The command reports how many draft rows were excluded and the eligible pool size per category. Do not bypass these exclusions when hand-editing the queue.

The owner approves the final queue before any research starts. Regenerate it after updating the collector or its source data. An existing queue is never overwritten without `--force`.

```
pnpm places:suggest                          # seed 1, default target 300 names
pnpm places:suggest --seed 2 --exclude-chains
pnpm places:suggest --quota eat=160,cafe=70,snack=30,shopping=12,walk=28 --force
pnpm places:suggest --prefer-hours
```

A category missing from `--quota` gets quota 0. Sampling is uniform across eligible rows in each category by default, regardless of whether opening hours are present. Pass `--prefer-hours` to put rows with opening hours first. If a category has fewer eligible rows than its quota, the command reports the shortfall.

### Review file
`data/places.review.csv` has the columns of `places.csv` plus:

| Column | Rule |
|---|---|
| evidence | Page URLs for the researched values, separated by `|` |
| confidence | `high`: two independent sources agree, or an official page. `medium`: one source. `low`: indirect or outdated |
| research_notes | Short note, required when a cell is left empty (say why) |
| approved | `yes` only after the owner checked the row. Empty means not approved |

`needs_review` may still be present in the review file. `pnpm places:finalize` drops it, together with evidence, confidence, research_notes and approved. It keeps only `approved=yes` rows and never edits values.

Rules:
- Never invent or guess. If a value cannot be found, leave the cell empty and explain in `research_notes`. Memory is not a source.
- Every researched value needs evidence URLs. Prefer the place's own page, then Google Maps, then reputable sites.
- `source` names the real sources used (e.g. `OpenStreetMap; place website; Google Maps`). `evidence` holds the full URLs.
- `checked_at` is the research date in Asia/Ho_Chi_Minh.
- Keep copied text to short facts only. No crawler or scraper; fetch single pages.
- `min_group` and `max_group` are not researched. They are filled from the table below, only after the owner marks decision #12 as decided.

### Default group size per category (pending owner approval)

| category | min_group | max_group |
|---|---|---|
| eat | 2 | 10 |
| cafe | 1 | 8 |
| shopping | 1 | 10 |
| walk | 1 | 12 |
| snack | 1 | 6 |
