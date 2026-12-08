# Ship Checklist - Week 01: Dot Year

Work through the week. Ship by Sunday evening. Rule: **ship whatever works.**

## 1. Scope Lock
- [ ] Idea cut down with the grill-scope skill (from `docs/IDEAS.md` or your own). The idea bank is not a schedule.
- [ ] `SCOPE.md` agreed as the PRD: pitch, who it's for, first-prod MVP, remaining must-work; everything else under Parked
- [ ] Ship type chosen: live URL / repo / algorithm

## 2. First prod MVP
- [ ] Scaffolded, then only the stripped-back MVP from `SCOPE.md`
- [ ] One interaction works end to end once (ugly is fine)
- [ ] Could deploy this alone if Sunday came now
- [ ] No polish and no extra features yet

## 3. Finish within scope
- [ ] Only remaining "Must work if time remains" bullets from `SCOPE.md`
- [ ] New ideas go to Parked, not into the build
- [ ] Feature freeze before Sunday

## 4. Build Check
- [ ] Web: `pnpm build` and `pnpm lint` pass (use your package manager)
- [ ] Python: `uv run ruff check .` and `uv run pytest` pass
- [ ] README steps work from a clean clone

## 5. Deploy by Sunday
- [ ] Web: merge `dev` into `main`, import the repo in Vercel, set env vars, open the live URL on your phone
- [ ] Repo/algorithm: README with description, usage example and licence; push to GitHub; tag a release
- [ ] No secrets committed

## 6. Public Share (you handle this)
- [ ] Screenshot/GIF and live URL added to README
- [ ] Hub `docs/ROADMAP.md` updated: status, URL, hours, lessons
- [ ] Posted

Hours spent: __    Lessons: __
