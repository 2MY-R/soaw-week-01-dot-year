# Dot Year

A phone page of 365 dots for your year. Sign in with an email code, tap a day to inspect it, tap again (or "Colour this day") to colour its mood, then save or share the grid as an image. Colours sync for your account.

- Pick any year from the one you signed up in to now (chips for this and last year).
- Year / Month / Week / Day views with prev/next, plus label toggles (month marks, weekdays, dates, hex codes) remembered per device.
- At-a-glance stats (coloured, days left, % of year gone) and one-tap recent colours.
- Export the current view as a Story, Lock Screen, Square post, or print-ready A4 / Letter page.
- Light / Dark / Auto theme. Today glows; future days are locked.
- "Delete my data" removes every saved colour.

**Live:** https://soaw-week-01-dot-year.vercel.app

## Setup

1. Create a Supabase project (or use the existing `dot-year` project).
2. Run the SQL files in [`supabase/migrations/`](supabase/migrations/) in order in the SQL editor (already applied on the hosted project).
3. Auth → [URL Configuration](https://supabase.com/dashboard/project/gfxfvkfbnatbirswavqn/auth/url-configuration):
   - **Local:** Site URL `http://localhost:3000`
   - **Production:** Site URL `https://soaw-week-01-dot-year.vercel.app`
   - Keep `/auth/confirm` redirect URLs if you still use link-based emails.
4. **Custom SMTP via Resend** (required for OTP codes + more than 2 emails/hour):
   1. Verify a sending domain in [Resend Domains](https://resend.com/domains).
   2. Create an API key (Sending access).
   3. Supabase → Authentication → Email → SMTP Settings:
      - Host `smtp.resend.com`, Port `465`, User `resend`, Pass = API key
      - Sender e.g. `Dot Year <noreply@your-domain.com>`
   4. Raise the email rate limit under Authentication → Rate Limits (Dashboard sets ~30/hour when SMTP is enabled).
   5. Edit **Magic Link** and **Confirm sign up** templates so the body includes the code, e.g. `Your code is {{ .Token }}` (drop the clickable link if you want code-only).
5. Copy `.env.example` to `.env.local` and fill in the project URL and anon key.

Built-in Supabase email is capped at **2 messages/hour** and (on new free projects) blocks template edits — not enough for production OTP.

```bash
pnpm install
pnpm dev
```

Open [http://localhost:3000](http://localhost:3000).

```bash
pnpm test
pnpm lint
pnpm build
```

## Env

| Variable | Purpose |
| --- | --- |
| `NEXT_PUBLIC_SUPABASE_URL` | Supabase project URL |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | Supabase anon (publishable) key |

Set the same two variables in the Vercel project (Production + Preview).

## Deploy

Production deploys from `main` on Vercel. Page views use Vercel Web Analytics: enable it under the project's Analytics tab.
