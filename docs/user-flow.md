# User Flow

## Roles
- **Organizer:** creates the group, shares the link, generates itineraries, confirms the plan. Keeps a separate admin link for the group.
- **Member:** enters preferences and votes.
- **Admin:** manages place data.

## Overview

```mermaid
flowchart TD
    A[Create group] --> B[Share link]
    B --> C[Members enter preferences]
    C --> D[Organizer clicks Generate]
    D --> E{Enough matching places?}
    E -- No --> F[Show blocking constraint] --> C
    E -- Yes --> G[Show 2-3 itineraries]
    G --> H[Vote]
    H --> I[Organizer confirms]
    I --> J[Confirmed plan page]
```

## Steps

### 1. Create a group
- Input: group name, area, date, time window.
- Output: an invite link and an organizer link.
- Errors: missing fields, past date, end time before start time.

### 2. Enter preferences
- Open the invite link and enter: name, budget, interests, food to avoid, free time.
- Editable until the organizer generates itineraries, and again before regenerating.
- The screen shows who has submitted. Other people's budgets are hidden.

### 3. Generate itineraries
- The organizer clicks **Generate** once at least 2 people have submitted.
- Show a loading state and block repeated clicks.
- Each itinerary includes: stops in order, arrival and departure times, estimated cost per person, estimated travel time, trade-offs.
- Regenerating clears existing votes, after a confirmation prompt.

### 4. Vote and confirm
- One vote per member, changeable until the plan is confirmed.
- The organizer can confirm an itinerary even if not everyone has voted.
- After confirmation: no more preference edits or voting. The invite link opens the confirmed plan.

## Error cases

| Situation | System behavior |
|---|---|
| No overlapping free time | Say so and ask members to adjust their times |
| Budget too low | State that the lowest budget is not enough, without naming the person |
| Not enough places | State the blocking constraint |
| Model error or quota reached | Keep the data and allow retry |
| Invalid link | Show a "Group not found" page |

## Admin flow
Log in with the admin password → view the place list → add, edit, hide → record source and date checked.