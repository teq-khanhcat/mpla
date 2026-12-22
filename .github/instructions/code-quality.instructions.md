---
applyTo: "**/*.{ts,tsx}"
---
# Code quality

- No `any`, `as any`, `@ts-ignore` or swallowed errors.
- Parse input with Zod at system boundaries; internal code takes parsed types.
- Model states as discriminated unions, not many nullable fields.
- Use `null`/`undefined` for missing values, never `""`.
- Keep it simple. Avoid shallow wrappers and needless side effects.
- One name per concept. Booleans start with is/has/can/should.
- Include units in names (`durationMinutes`, `priceVnd`).
- Follow existing patterns and don't duplicate logic.