---
applyTo: "src/**/*.tsx"
---
# UI rules

See docs/user-flow.md.

## MUI
- Use Material UI (`@mui/material`) for all UI components. Do not mix in other UI libraries or Tailwind.
- Set up MUI for the Next.js App Router with `AppRouterCacheProvider`.
- Define colors, typography and spacing in one theme file: `src/theme.ts`.
- Style with the theme and the `sx` prop. No hard-coded colors.
- Use only free packages. Never add MUI X Pro or Premium.

## Structure
- Components only handle display and interaction. Business logic lives in `src/lib/`.
- Use Server Components by default; add "use client" only when needed.
- Split a component when it gets long or is reused.

## States
- Data screens must have loading, empty, error and success states.
- Disable buttons while submitting.
- If submitting fails, keep what the user entered.

## Display
- Design for mobile first.
- UI text is in Vietnamese.
- Show money in VND (e.g. 300.000 ₫) and times in Asia/Ho_Chi_Minh.
- Label travel time and cost as estimates.

## Accessibility
- Inputs have labels and work with the keyboard.
- Never use color alone to show status.

## Never
- Show another member's budget.
- Log the organizer token or show it to members.