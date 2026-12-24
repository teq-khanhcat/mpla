---
applyTo: "data/**,scripts/**"
---
# Data rules

See docs/places-data.md (provenance and research workflow).

- Never invent or guess place data. Leave the cell empty and explain in `research_notes`.
- Every researched value needs evidence URLs in the review file; `source` names the real sources.
- A row reaches `data/places.csv` only with `approved=yes` set by the owner.
- Do not edit `data/places.draft.csv`. Do not write `data/places.csv` by hand.
- Generate and hand-edit research queues only under the exclusion and candidate-matching rules in `docs/places-data.md`.
- No crawlers or scrapers; fetch single pages. Keep copied text to short facts.
- Do not send repo code, environment variables or user data to any website.
- No real personal data in `data/`.
- Scripts never overwrite an existing output file without `--force`.
