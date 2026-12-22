# Design guide

How mpla looks and feels. Works together with `.github/instructions/ui.instructions.md`.
All visual values live in `src/theme.ts`; this file explains the intent. Never write hex values in components.

## 0. References
- `docs/ui-sketches/wireframes.png`: static layout of the four main screens.
- `docs/ui-sketches/wireframes-animated.svg`: same screens with motion; open it in a browser.
- If an image and this file disagree, this file wins.

## 1. Feel
Cute, fresh and playful, like planning an outing with friends. Candy Pop pastels on a warm white page, one strong purple for actions.
Playful in color and wording, but information stays clear: one main action per screen.

## 2. Color

| Token | Hex | Use |
|---|---|---|
| primary | `#6B4FE0` | Buttons, links, timeline line, focus (white text on it) |
| primary.light | `#8067F7` | Decorative fills and illustrations only |
| primary.tint | `#EFEAFF` | Soft cards, trade-off pill |
| butter | `#FFD166` | Highlights, top-voted badge (dark text on it) |
| mint | `#75D9B0` | Success fills (dark text on it) |
| mint.text | `#187A4F` | Success text and icons |
| peach | `#FF91A4` | Reactions, hearts, fills and icons only |
| sky | `#A8C7FF` | Map and illustration accents |
| background | `#FFFBF6` | Page background |
| surface | `#FFFFFF` | Cards |
| text.primary | `#241F3A` | Headings and body |
| text.secondary | `#6B6785` | Hints, captions, estimates |
| divider | `#E8E3F3` | Borders |
| error | `#C0392B` | Errors only |

Screen background tints (top fade to background): create group peach `#FFD9E2`, preferences mint `#CDF3E2`, results sky `#D3E3FF`, confirmed butter `#FFEDB8`.

Rules:
- White text only on `primary` (`#6B4FE0`). `#8067F7` has about 4:1 contrast with white, so it is for decoration only.
- Butter, mint, peach and sky are fills. Never put light text on them or use them for small text.
- Purple is the only action color. At most 2 pastel hues per card.
- Never show state by color alone; pair it with an icon or text.

## 3. Typography
- Font: Be Vietnam Pro via `next/font`, with a system sans-serif fallback.
- H1 24px bold, H2 20px semibold, body 14px, inputs 16px (avoids mobile zoom), caption 12px, button 16px semibold.

## 4. Shape and spacing
- Spacing unit 8px, through the MUI theme.
- Cards radius 20px with a soft purple-tinted shadow, padding 16px on mobile and 24px on desktop.
- Inputs radius 14px, primary buttons fully rounded (pill), chips fully rounded. Buttons and inputs at least 48px tall.
- Single column on mobile. Max width 480px for forms and 640px for results, centered. Page padding 16px.

## 5. Screens
Follow the wireframes:

1. Create group: name, area (fixed to Quận 1), date, time window, button "Tạo nhóm".
2. Invite: invite link with copy, Share button, member list with status, "Tạo lịch trình" disabled until at least 2 members have submitted.
3. Preferences: name, budget, interest chips, avoid chips, free time, "Gửi thông tin".
4. Generating: skeleton cards and a friendly message.
5. Results: 2–3 itinerary cards (timeline, estimated cost and travel time, trade-off line, map preview, vote count, "Bình chọn").
6. Confirmed: chosen itinerary, map, "Chia sẻ kế hoạch".
7. Admin places: searchable table and add form. Plain styling is fine.

Desktop: same content, centered. Results become a grid of 2–3 cards. **No sidebar navigation in v1.**

## 6. Components
Build once in `src/components/`, then reuse.

| Component | Notes |
|---|---|
| `PageLayout` | Padding, max width, back button, title, screen tint |
| `SectionCard` | White or tint card |
| `PrimaryButton`, `OutlineButton` | Pill, loading and disabled states |
| `FormField` | Label, input, hint, error |
| `ChipSelect` | Selectable chips with "+ Thêm" |
| `MemberRow` | Avatar, name, status chip |
| `ItineraryCard` | Timeline, totals, trade-off, vote button and count, optional top-voted badge |
| `Timeline` | Vertical line, colored dots, time, name, category and price |
| `MapPreview` | Leaflet map with route, labeled as estimate |
| `StatusMessage` | Empty, error and success with an icon |

## 7. Chips and timeline colors
- Interest chips: one pastel hue per category (peach for eating, butter for cafe, mint for shopping, sky for walking), dark text, a × icon when selected.
- Avoid chips: neutral lavender tint.
- Timeline dots take the color of the stop category, with a purple outline.

## 8. Motion
- Playful but short. Entrance: items rise and fade in (200–300ms, staggered 100–150ms). Chips pop in. Timelines and map routes draw in. Votes release floating hearts. Confirmation draws a check mark and drops confetti.
- Looping is for decoration only (floating mascot, twinkling stars, shimmering skeletons). Never loop on forms or text.
- Animate only `transform` and `opacity`. Prefer plain CSS and MUI's built-in transitions; do not add an animation library without approval.
- Respect `prefers-reduced-motion`: turn all of the above off.
- Build the main flow first. Confetti and hearts come last.

## 9. Content
- Vietnamese, friendly and short, address the user as "bạn". Light emoji only in success messages.
- Money `150.000 ₫`, times `17:00`, timezone Asia/Ho_Chi_Minh.
- **Cost and travel time are always estimates.** A tilde alone is not enough: add the caption "Ước tính".
- Preferences form says: "Ngân sách của bạn chỉ mình bạn thấy". This must be true in the API and the UI.
- Errors say what to do next, with no technical details.

## 10. Mascot and assets
- The wireframe mascot is a placeholder. Real artwork is supplied by the owner. Until then use a simple placeholder shape or leave an empty slot.
- **Do not generate, fetch or download images yourself.**
- Use the text "mpla" in purple as the logo until a logo file exists.

## 11. States and accessibility
- Every data screen shows loading (skeleton), empty (what to do next), error (how to retry) and success. Buttons disable while submitting.
- Visible focus ring, touch targets at least 44px, labeled inputs, errors announced with `aria-live`.

## 12. Do not
- Add another UI library or Tailwind.
- Hard-code colors, sizes or spacing in components.
- Use more than one primary button per screen.
- Show another member's budget anywhere.
- Build features not in `docs/spec.md` (sidebar, chat, booking, social login).