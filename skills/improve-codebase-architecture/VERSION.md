# Source

`SKILL.md`, `HTML-REPORT.md` and `agents/openai.yaml` are the
**`improve-codebase-architecture` skill by Matt Pocock (AI Hero)**, copied unchanged from
<https://github.com/mattpocock/skills/tree/558baad362af1352fb24c7998d758ba15ed8d581/skills/engineering/improve-codebase-architecture>
at commit `558baad` (2026-12-28). Licensed under MIT; see `LICENSE.md` (© 2026 Matt Pocock).

**Don't edit these files.** Put team-specific architecture rules in our own skills.

It has `disable-model-invocation: true`: Claude never starts it by itself. Type
`/improve-codebase-architecture` to run it. It writes an HTML report to the OS temp folder
(nothing lands in the repo), then walks through the candidate you pick.

It calls other skills:

- `codebase-design`: architecture vocabulary.
- `grilling` and `domain-modeling`: the follow-up discussion and the glossary/ADR updates.

All three are in this repo, copied from the same upstream commit.

It also reads `GLOSSARY.md` and `docs/adr/` in the project if they exist, and may offer to
create or update them during the discussion.

To update to a newer upstream commit:

```bash
SHA=<new full commit SHA>
for f in SKILL.md HTML-REPORT.md agents/openai.yaml; do
  curl -fsSL "https://raw.githubusercontent.com/mattpocock/skills/$SHA/skills/engineering/improve-codebase-architecture/$f" -o "$f"
done
```

Then update the commit above, add a CHANGELOG entry, and bump the version in
`.claude-plugin/plugin.json`.
