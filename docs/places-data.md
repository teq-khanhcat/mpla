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