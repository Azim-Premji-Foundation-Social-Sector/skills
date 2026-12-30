# Source

`SKILL.md`, `agents/openai.yaml` are the **`grilling` skill by Matt Pocock (AI Hero)**,
copied unchanged from
<https://github.com/mattpocock/skills/tree/558baad362af1352fb24c7998d758ba15ed8d581/skills/productivity/grilling>
at commit `558baad` (2026-12-28). Licensed under MIT; see `LICENSE.md` (© 2026 Matt Pocock).

**Don't edit these files.** Put team-specific rules in our own skills.

Claude interviews you about a plan in numbered rounds, each question with its recommended answer,
until every decision is settled. Say "grill me" or type `/grilling`.
`improve-codebase-architecture` uses it after you pick a candidate.

To update to a newer upstream commit:

```bash
SHA=<new full commit SHA>
for f in SKILL.md agents/openai.yaml; do
  curl -fsSL "https://raw.githubusercontent.com/mattpocock/skills/$SHA/skills/productivity/grilling/$f" -o "$f"
done
```

Then update the commit above, add a CHANGELOG entry, and bump the version in
`.claude-plugin/plugin.json`.
