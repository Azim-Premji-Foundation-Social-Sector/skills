---
name: pr
description: Write pull request descriptions in the team format: Why, What changed, How to test, Risk and rollback, Deployment notes. Use whenever opening a PR or writing or updating a PR body.
---

# Pull request descriptions

A PR description has three readers: the **reviewer** deciding whether it's correct, the
**person deploying** it, and someone reading the history months later. Write for all three:
plain, professional language, facts over adjectives, no slang or emojis.

## Title
Same style as the commit: `type(scope): summary`, imperative, at most 72 characters.
Example: `fix(leave): stop double-counting half-day leave in the balance`.

## Template

```markdown
## Why
<One or two sentences: the problem or need, and who it affects. Link the issue: "Closes #123".>

## What changed
- <One bullet per change, in the project's domain terms.>
- <Optional: one small diagram, file tree or diff sketch when it makes the change clearer.>

## How to test
1. <Steps or commands a reviewer can run.>
2. <Expected result.>

**Results:** <before → after: test output, numbers, or screenshots for UI changes.>
**Not tested:** <what wasn't run, and why. Omit if everything was.>

## Risk and rollback
**Risk:** <Low | Medium | High>. <What could break, and for whom.>
**Rollback:** <how to undo it: revert, plus any data, patch or settings steps.>

## Deployment notes
<Steps in order, or "None.">
```

## Writing each section

**Why.** The problem, not the solution. Say who notices it (applicants, finance staff, admins).
If there's an issue or ticket, link it. Skip "This PR aims to…".

**What changed.** One bullet per change a reviewer should know about, grouped by area when
there are many. Use the project's own terms (from `GLOSSARY.md`, or `spec/GLOSSARY.md` in
Frappe apps); if there's no glossary, use the names in the code. Add **one** visual only when it
explains faster than words: see [references/visuals.md](references/visuals.md) for which kind
to pick. Mention what you deliberately did *not* change if a reviewer would expect it.

**How to test.** Steps someone else can follow without asking you: the site or page, the user or
role to log in as, the data to use, what to click or run, and what they should see. Then the
evidence you collected:
- **Tests:** the command and its result (`bench --site test run-tests --module … → 12 passed`).
  For a bug fix, name the test that failed before and passes now.
- **UI changes:** before and after screenshots, at desktop and 360px width if layout changed.
- **Permission changes:** results for a full-access user, a restricted user, and a direct API call.
- **Performance changes:** the measurement before and after, with the conditions.

Never write "tested locally" on its own. If something wasn't tested, say so and why.

**Risk and rollback.** Pick the level honestly:

| Risk | Typical changes |
|---|---|
| **Low** | New, additive code behind existing permissions; docs; styling; easy to revert |
| **Medium** | Changes behaviour users will notice; shared code, hooks or APIs other code calls; new background jobs |
| **High** | Data migrations or patches that rewrite data; permission or role changes; removing or renaming fields or DocTypes; anything money, marks or legal records depend on |

Then say how to undo it. A plain revert is enough for Low. For changes that can't simply be
reverted (a patch that rewrote data, a deleted field), say so plainly and give the recovery path:
take a backup first, keep the old column until verified, a reverse patch.

**Deployment notes.** Everything the deployer must do, in order. For Frappe apps, check each:
- app branches are as expected before migrating (a DocType missing from the code gets deleted);
- `bench --site <site> migrate`, naming the new patches it will run;
- `bench build --app <app>` if frontend files changed;
- `bench restart` (or the supervisor/systemd equivalent);
- `bench --site <site> clear-cache` after permission or hook changes;
- new settings, fixtures, roles or scheduler jobs to configure, and environment variables.

Write "None." when there's nothing to do, so the deployer knows you checked.

## Style
- Short. Bullets over paragraphs. No headings beyond the five above; drop none of them (write
  "None." instead).
- Present tense for what the change does ("Adds…", "Fixes…").
- Keep unrelated changes out of the PR, or list them under **What changed** with the reason.
- When review changes the PR, update the description so it still matches the code.
- No secrets, internal credentials or personal data in descriptions or screenshots.

A complete example: [references/example.md](references/example.md).
