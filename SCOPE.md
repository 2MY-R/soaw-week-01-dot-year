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

## Explicitly NOT this week

- Words on a day.
- Stats, or a second screen.
- A link that opens someone else's grid.
- Passwords or OAuth providers (Google/Apple).
- Merging a pre-login local draft into a signed-in year.

## Parked ideas

- Accounts polish and streaks, after this path is solid.
- Custom mood names and colours (mood palette + legend).
- A 366th dot for leap years (needed before 1 Jan 2028).
- Deleting the auth user itself (needs the service role key).
- Sync conflicts across devices (last save wins).
- Anything beyond one saved image.
- Claiming colours made before sign-in.

## Lessons learned (fill in at the end)

-
