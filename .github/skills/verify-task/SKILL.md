---
name: verify-task
description: Checks whether a task in docs/tasks.md is complete. Use after finishing a task or when asked if a task is done.
---
# Verify a task

## Input
The task ID, e.g. T6. If missing, ask for it.

## Steps
1. Read the task's "Done when" criteria in docs/tasks.md.
2. Run `pnpm test`, `pnpm lint`, `pnpm exec tsc --noEmit`.
3. Match each criterion to evidence: a test, command output or code.
4. Check `git status` and the diff for out-of-scope changes.

## Report
| Criterion | Pass / Fail / Needs human check | Evidence |

## Rules
- Never report a pass without running the commands. If one fails, show the error.
- Mark visual checks (UI, phone) as "Needs human check" and list the steps.
- Only verify, don't fix. Suggest a fix and wait for approval.
- Don't tick the task in tasks.md unless every criterion passes.

Reply in English.