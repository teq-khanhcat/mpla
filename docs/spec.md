# Spec: Group Outing Planner (working title)

> Draft. Items marked (assumption) still need to be validated.

## 1. Users
Groups of 4–8 friends who want to eat, hang out or shop in an area they don't know well. Pilot area: District 1, Ho Chi Minh City (assumption).

## 2. Problem (assumption, interview 5 people)
- Everyone has a different budget, taste and availability.
- Deciding in a group chat takes a long time and often goes nowhere.
- Place search tools don't really help a group agree on one itinerary.

## 3. Main flow
1. The organizer enters the area, date and time window, then shares a link.
2. Each member enters a name, budget, interests, food to avoid and free time.
3. The system proposes 2–3 itineraries and explains the trade-offs of each.
4. The group votes and the organizer confirms one.

## 4. In scope (v1)
- Create a group and join by link, no account needed.
- Preference form.
- An agent that builds itineraries from places in the database.
- Code checks for budget, opening hours and travel time.
- Voting and confirmation.
- Admin page to add and edit places.

## 5. Out of scope (v1)
Reservations, payments, real-time crowd levels, multiple cities, in-app chat, native mobile app.

## 6. Rules
- The budget limit is the lowest budget in the group.
- Food to avoid and shared free time are hard constraints.
- The agent must not add places that are not in the database.
- If there are not enough matching places, say which constraint is blocking.
- Only the organizer can confirm the plan and edit group details (via a separate admin link).
- One vote per member, changeable until the plan is confirmed.
- If the model fails or hits its quota: show an error, keep the entered data, allow retry.

## 7. Data
About 50 real places: name, category, coordinates, price level per person, opening hours, suitable group size, food/interest tags, source, date checked. Provenance: each place keeps its source and date checked, researched values have evidence URLs in the review file, and a human approves every row before import. See `places-data.md`.

## 8. Constraints
- About 2 weeks.
- No budget: free tiers only.
- Coding with the company-provided Copilot.
- No company data or real personal data sent to free-tier models.

## 9. Definition of done
- [ ] 4 people can join by link and complete the flow through to a confirmed plan.
- [ ] Every displayed itinerary passes the budget and opening-hours checks.
- [ ] 10 sample scenarios (including a too-low budget and no overlapping time) give correct results.
- [ ] The demo still works with a saved itinerary when the model is unavailable.

## 10. Open questions
- Exact deadline and criteria for each level?
- Does the company allow sending code or data to external services?