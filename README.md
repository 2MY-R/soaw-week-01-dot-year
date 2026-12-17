# Dot Year

A phone page of 365 dots for this calendar year. Sign in with email, tap a day to colour its mood, then save the grid as an image. Colours sync for your account.

## Setup

1. Create a Supabase project (or use the existing `dot-year` project).
2. Run the SQL in [`supabase/migrations/20261217140000_year_moods.sql`](supabase/migrations/20261217140000_year_moods.sql) in the SQL editor (already applied on the hosted project).
3. Auth → [URL Configuration](https://supabase.com/dashboard/project/gfxfvkfbnatbirswavqn/auth/url-configuration):
   - **Local:** Site URL `http://localhost:3000`, Redirect URLs `http://localhost:3000/auth/confirm`
   - **Production:** Site URL = your Vercel URL, and add `https://<your-app>.vercel.app/auth/confirm` to Redirect URLs (keep localhost entries for local work)
4. Copy `.env.example` to `.env.local` and fill in the project URL and anon key.

No email-template edits and no custom SMTP needed for magic links. Free-plan projects created after June 2026 can’t change templates on the built-in mailer — the app uses the default `ConfirmationURL` → PKCE `code` flow.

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

Production deploys from `main` on Vercel. After the first deploy, update Supabase Auth URL Configuration with the live origin and `/auth/confirm` redirect.
