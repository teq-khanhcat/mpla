---
applyTo: "src/app/api/**"
---
# API rules

See docs/architecture.md, sections 4 and 7.

## Structure
- Route handlers only parse, authorize, call `src/lib/`, and respond.
- Validate body and params with Zod before any logic.

## Auth
- Check the member, organizer or admin token on the server for every write.
- Compare token hashes; never store or log raw member or admin tokens.
- A token for one group must not work on another.

## Responses
- Errors: `{ error: { code, message } }`.
- Status: 400 invalid input, 401 missing token, 403 not allowed,
  404 not found, 409 wrong group status, 429 limit reached.
- Return only the fields the client needs. Never return other members' budgets or token hashes.

## Behavior
- Check group status before generate, vote, confirm and preference edits.
- Block a second generate while one is running.

## Tests
- Each write route has tests for success, invalid input and wrong permission.