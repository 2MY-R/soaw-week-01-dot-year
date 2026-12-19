# Week 01 - Dot Year
**Type:** web   **Repo:** soaw-week-01-dot-year

This is the PRD. Agree it in conversation before building. If the pitch or "First prod MVP" is empty, stop.

## Pitch (one sentence)

A phone page of 365 dots for this calendar year: tap a day to colour its mood, and save the grid as an image.

## Who it's for (one line)

One person, on their phone, keeping a private picture of how the year felt.

## First prod MVP

The stripped-back path you build first. It must be shippable on its own if the week runs out.

- Sign in with an email one-time code before colouring.
- The page shows a grid of 365 dots for the current calendar year, and tapping a dot sets, changes, or clears its mood colour.
- Colours load and save for that signed-in user (same year on another browser).
- One action saves the whole grid as an image.

## Must work if time remains

- Sign out and sign back in as the same person, and the colours are still there.

## Beta (v1.0) - private beta for friends

- Year select: every year from the sign-up year to the current year.
- Tap a dot to inspect it; a "Colour this day" action (or tapping the selected dot again) opens the wheel.
- Today ring; future days in the current year are disabled.
- Grid / Months view toggle, remembered per device.
- Light / dark / system theme, remembered per device; empty dots readable in both.
- Sign-in explainer with example grid and privacy line; link-preview image, manifest and icon.
- "Saving… / Saved" status; no save right after load.
- Export shares the image on phones (download fallback), in the active view and theme, with no link.
- Resend code with cooldown, friendlier errors, skeleton loading.
- Delete my data (mood rows), privacy line, Vercel Web Analytics.

## v1.1 - views and curated exports

- Views: Year / Month / Week / Day, anchored on the selected day, with previous/next inside the year.
- Label toggles (remembered per device): month marks, dates, weekdays, hex codes. Screen and export both follow them.
- Year chips for this and last year, dropdown for older years.
- At-a-glance numbers: days coloured, days left, % of the year gone.
- Recent colours as one-tap chips in the colour dialog.
- Export formats: Story 9:16, phone Lock Screen, Square post, Print / save as PDF (A4 or Letter). Each uses the current view, period and labels.

## v1.2 - quick wins

- Tapping a dot never moves the grid: the day panel keeps a fixed slot above it.
- One-tap "Colour today" when today has no colour yet.
- Retry for a failed save (re-sends the last grid) and a failed load.

## Explicitly NOT this week

- Words on a day.
- A second screen (stats stay as three numbers on the main page).
- A link that opens someone else's grid.
- Passwords or OAuth providers (Google/Apple).
- Merging a pre-login local draft into a signed-in year.

## Parked ideas

- Accounts polish and streaks, after this path is solid.
- Custom mood names and colours (mood palette + legend).
- A 366th dot for leap years (needed before 1 Jan 2028).
- Deleting the auth user itself (needs the service role key).
- Sync conflicts across devices (last save wins).
- CSV export.
- Navigating across a year boundary from Month/Week/Day (use the year chips).
- Claiming colours made before sign-in.

## Lessons learned (fill in at the end)

-
