---
name: grill-scope
description: >-
  Grill a ship idea down to one week and a short PRD. Use during the scoping
  phase, when starting a ship week, choosing an idea, cutting scope, or when
  SCOPE.md is empty or vague. Trigger on grill, scope, what should we ship,
  or cut this down.
---

# Grill the scope

Cut the idea until it can ship this week. Work happens through the week. Sunday evening is the latest ship time, not a one-day build. The output is a confirmed `SCOPE.md`, not a design.

Read `docs/IDEAS.md` and `docs/ROADMAP.md` yourself when they are in this repo. The idea bank is examples, not a schedule. Do not assign an idea to a week. Do not look up facts by asking the user.

Do not scaffold, write product code, or discuss implementation (schema, components, file layout, tests). Park anything that is not needed to ship.

## How to ask

Work in rounds. A round is every question you can ask without assuming an answer you do not have yet. Ask the whole round at once, then wait.

```
**Q1** — **<title>**: <question>

→ <recommended answer>

---

**Q2** — **<title>**: <question>

→ <recommended answer>
```

Word each question so "yes" accepts the recommendation. Recommend the smaller ship. Name what you moved to "Explicitly NOT" or "Parked" in that recommendation.

## The tree

Settle only these. Two rounds is the normal case. A third round only if a bullet is still not something a person can see happen.

1. **One interaction.** What can a stranger do, start to finish, when this is shipped? If they have not named an idea, this is the only question in the round. Ask what they want to ship. Recommend an example from `docs/IDEAS.md` only if they ask for one.
2. **Who it's for.** One line. Often follows from the interaction; recommend it instead of interviewing.
3. **Ship type.** `web` (a live URL), `python` (a repo someone can clone and run), or `blank`. A thing you open on a phone is `web`. An algorithm or CLI is `python`.
4. **First prod MVP.** The stripped-back path built first. One or two observable bullets. It must be shippable alone if the week runs out. Recommend cutting polish, accounts, and anything that is not needed for that one interaction.
5. **Must work if time remains.** Zero to three more observable bullets. Recommend parking anything that needs auth, a database, payments, an admin UI, or a second interaction, unless they insist and it still ships this week.
6. **Explicitly NOT.** The cut that makes this week finish.
7. **Parked.** Everything else they said.

## When to stop

The tree is done when those seven are filled and the user confirms the draft below. Show the draft, then wait. Do not scaffold before they confirm.

```markdown
# Week NN - <title>
**Type:** web | python | blank

## Pitch (one sentence)

## Who it's for (one line)

## First prod MVP
-

## Must work if time remains
-

## Explicitly NOT this week
-

## Parked ideas
-
```

After they confirm: scaffold with `scripts/new_week.py` if this is the hub, then write this draft into the new ship's `SCOPE.md`. If this is already the ship repo, write it to `SCOPE.md` here. Then stop. The next build step is the first-prod MVP, not polish.
