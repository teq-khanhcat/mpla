# Task List

Work from top to bottom. A task is done when it meets its criteria, tests and lint pass, and it is committed.

## Phase 1: Thin slice
- [ ] **T1. Initialize the project** (Next.js, strict TypeScript, lint, Vitest, `.env.example`). Done when: `npm run dev` and `npm test` work.
- [ ] **T2. Try a model call** through `src/lib/model.ts`. Done when: a Vietnamese input returns JSON matching the Zod schema, and errors and timeouts are handled.
- [x] **T2b. Visual foundation.** Done when: `src/theme.ts` holds the palette, typography and shape from `docs/design.md`; Be Vietnam Pro loads through `next/font`; PageLayout, SectionCard, PrimaryButton, OutlineButton, FormField and ChipSelect exist in `src/components/`; the home page uses these; lint, type-check, test and build pass.
- [ ] **T3. End-to-end slice** with 5 sample places. Done when: entering a budget and time shows one itinerary on screen.

## Phase 2: Core
- [ ] **T4. Database and schema** following `architecture.md`. Done when: migrations run on an empty database.
- [ ] **T5. Places:** import 50 places from CSV through `src/lib/places.ts`. Done when: bad rows are reported and each place has a source and date checked. Needs T5c's output (`data/places.csv`) for real data.
- [ ] **T5d. Widen the OSM collector.** Done when: the draft includes snack, shopping and walk rows, `opening_hours` is optional, the report shows per-category counts, tests pass, and the owner has rerun the collector and regenerated the queue.
- [ ] **T5c. AI-assisted place research with human approval.** Done when: `pnpm places:suggest` builds a queue that the owner approved; `data/places.review.csv` has researched rows with source, evidence URLs and confidence (empty cells explained, nothing invented); `pnpm places:finalize` keeps only approved rows and is tested; lint, type-check, test and build pass.
- [ ] **T6. Filtering and validation:** budget, opening hours, group size, food to avoid, travel time. Done when: each condition and edge case has a test.
- [ ] **T7. Group creation with invite and organizer links.** Done when: tokens are stored as designed and an invalid link shows a not-found page.
- [ ] **T8. Preference form.** Done when: several people can submit and nobody sees another person's budget.
- [ ] **T9. Generate 2–3 itineraries.** Done when: invalid output is retried up to 2 times, and too few places shows the blocking constraint.

## Phase 3: Finish
- [ ] **T10. Voting and confirmation.** Done when: one vote per person and nothing can be edited after confirmation.
- [ ] **T11. Map and timeline.** Done when: it works well on a phone and credits OpenStreetMap.
- [ ] **T12. Admin page.** Done when: the admin API cannot be called without logging in.

## Phase 4: Prepare to submit
- [ ] **T13. Run 10 sample scenarios**, record pass/fail and fixes.
- [ ] **T14. Deploy and demo data**, with a saved itinerary for model failures.
- [ ] **T15. README, decisions.md, demo rehearsal**, and practice having the agent add a small feature.

## If behind schedule
Cut in this order: T12 (import by CSV instead), then the map in T11. Keep the flow from group creation to confirmation.