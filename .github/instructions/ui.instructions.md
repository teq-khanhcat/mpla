---
applyTo: "src/**/*.tsx,src/theme.ts"
---
# UI rules

Follow docs/design.md. It decides colors, type, shape, motion and screen content.
The images in docs/ui-sketches/ are layout references only; if they disagree
with design.md, design.md wins. Flows are in docs/user-flow.md.

## MUI
- Use Material UI (`@mui/material`) for all UI components. Do not mix in other UI libraries or Tailwind.
- Set up MUI for the Next.js App Router with `AppRouterCacheProvider`.
- Define colors, typography, shape and component overrides in one file: `src/theme.ts`.
  Values come from design.md, never invented.
- Style with the theme and the `sx` prop. No hard-coded colors, font sizes or spacing in components.
- Use only free packages. Never add MUI X Pro or Premium.

## Components
- Reuse the shared components in `src/components/` (PageLayout, SectionCard, PrimaryButton,
  FormField, ChipSelect, ItineraryCard, Timeline, StatusMessage...). Do not create one-off versions.
- If a needed component is missing, add it to `src/components/` first, then use it.
- One primary button per screen.

## Structure
- Components only handle display and interaction. Business logic lives in `src/lib/`.
- Use Server Components by default; add "use client" only when needed.
- Split a component when it gets long or is reused.

## States
- Data screens must have loading (skeleton), empty, error and success states.
- Disable buttons while submitting.
- If submitting fails, keep what the user entered.

## Display
- Design mobile first (375px), then check 768px and 1280px. No sidebar in v1.
- UI text is in Vietnamese, friendly and short, addressing the user as "bạn".
- Show money in VND (e.g. 300.000 ₫) and times in Asia/Ho_Chi_Minh.
- Label travel time and cost as estimates with the caption "Ước tính".

## Motion
- Use plain CSS and MUI's built-in transitions. Do not add an animation library without approval.
- Animate only `transform` and `opacity`. Respect `prefers-reduced-motion`.
- Decorative effects (confetti, mascot, floating hearts) are done last, after the main flow works.

## Assets
- Do not generate, fetch or download images. The mascot and logo are supplied by the owner.
  Use a simple placeholder until they exist.

## Accessibility
- Inputs have labels and work with the keyboard.
- Visible focus ring and touch targets of at least 44px.
- Never use color alone to show status.

## Never
- Show another member's budget.
- Log the organizer token or show it to members.
- Build screens or features that are not in docs/spec.md.