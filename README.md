# Dot Year

A phone page of 365 dots for this calendar year. Sign in with a 6-digit email code, tap a day to colour its mood, then save the grid as an image. Colours sync for your account.

**Live:** https://soaw-week-01-dot-year.vercel.app

## Setup

1. Create a Supabase project (or use the existing `dot-year` project).
2. Run the SQL in [`supabase/migrations/20261217140000_year_moods.sql`](supabase/migrations/20261217140000_year_moods.sql) in the SQL editor (already applied on the hosted project).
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

Production deploys from `main` on Vercel.
