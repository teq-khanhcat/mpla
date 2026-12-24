# System Architecture

## 1. Overview
A single Next.js (TypeScript) app for both UI and API, with Postgres, the Gemini API, and a Leaflet + OpenStreetMap map.

```mermaid
flowchart LR
    UI[Browser] --> API[Next.js API]
    API --> DB[(Postgres)]
    API --> P[Planner]
    P --> F[Filter places] --> M[Model] --> V[Validate]
    V -- Invalid, retry up to 2 times --> M
    V -- Valid --> DB
```

## 2. Responsibilities

| Code | Model |
|---|---|
| Takes the lowest budget, intersects free time | Picks and orders places based on interests |
| Filters by opening hours, price, group size, food to avoid | Produces 2–3 distinct options |
| Computes distance, travel time, cost | Writes the trade-offs |
| Validates output before saving | |

The model only receives the filtered places and the combined preferences, never member names or individual budgets.

## 3. Data model

| Table | Main fields |
|---|---|
| groups | id, name, area, date, start_time, end_time, invite_token, admin_token_hash, status, confirmed_itinerary_id |
| members | id, group_id, name, member_token_hash, budget, interests[], avoid[], free_from, free_to |
| places | id, name, category, lat, lng, price_per_person, opening_hours, min_group, max_group, tags[], source, checked_at, hidden |
| itineraries | id, group_id, stops (jsonb), cost_per_person, tradeoff, created_at |
| votes | group_id, member_id, itinerary_id; key (group_id, member_id) |

`status`: `collecting` → `generating` → `voting` → `confirmed`. If generation fails, return to the previous status.

## 4. API

| Method and path | Caller | Purpose |
|---|---|---|
| POST /api/groups | Anyone | Create a group |
| GET /api/groups/:invite | Anyone with the link | View group, itineraries, who has submitted |
| POST /api/groups/:invite/members | Anyone with the link | Add a member, return a member token |
| PATCH /api/groups/:invite/me | Member | Edit preferences |
| POST /api/groups/:invite/generate | Organizer | Generate itineraries |
| PUT /api/groups/:invite/vote | Member | Vote |
| POST /api/groups/:invite/confirm | Organizer | Confirm the plan |
| /api/admin/places | Admin | Manage places |

An organizer who wants to vote also joins as a member.

## 5. Model output format

```json
{
  "itineraries": [
    {
      "stops": [{ "place_id": "p12", "arrive": "17:00", "leave": "18:30" }],
      "tradeoff": "Cheaper but farther away"
    }
  ]
}
```

## 6. Output validation
- Valid JSON format.
- Each `place_id` is in the filtered list and not repeated within an itinerary.
- Arrival and departure fall within opening hours and the shared time window.
- Gaps between stops are long enough to travel.
- Total cost (computed by code) does not exceed the lowest budget.

## 7. Security
- Random, sufficiently long tokens. Organizer and member tokens are stored only as hashes.
- The API checks permissions on the server and never returns other members' budgets.
- API key and admin password live in environment variables.
- Limit the number of generations per group.
- User input is treated as data, with length limits before it goes into the prompt.

## 8. Model failure
Set a timeout, return an error message, keep the data. For demos, use a sample group with a saved itinerary.

## 9. Data pipeline
```
OpenStreetMap -> data/places.draft.csv
  -> pnpm places:suggest -> data/research-queue.txt (owner approves)
  -> research with evidence -> data/places.review.csv (owner sets approved=yes)
  -> pnpm places:finalize -> data/places.csv
  -> pnpm places:import (--apply) -> Postgres
```
Parsing and validation live in `src/lib/places.ts`; the model is not used to produce place data.

## 10. Open decisions
- Travel time estimation formula.
- Specific model and quota.
- How long group data is kept.