# Source

`SKILL.md`, `DEEPENING.md`, `DESIGN-IT-TWICE.md` and `agents/openai.yaml` are the
**`codebase-design` skill by Matt Pocock (AI Hero)**, copied unchanged from
<https://github.com/mattpocock/skills/tree/558baad362af1352fb24c7998d758ba15ed8d581/skills/engineering/codebase-design>
at commit `558baad` (2026-12-28). Licensed under MIT; see `LICENSE.md` (© 2026 Matt Pocock).

**Don't edit these files.** Put team-specific design rules in our own skills.

It's the shared deep-module vocabulary (module, interface, depth, seam, adapter, leverage,
locality). `improve-codebase-architecture` loads it; Claude also uses it on its own when you
design or restructure a module.

To update to a newer upstream commit:

```bash
SHA=<new full commit SHA>
for f in SKILL.md DEEPENING.md DESIGN-IT-TWICE.md agents/openai.yaml; do
  curl -fsSL "https://raw.githubusercontent.com/mattpocock/skills/$SHA/skills/engineering/codebase-design/$f" -o "$f"
done
```

Then update the commit above, add a CHANGELOG entry, and bump the version in
`.claude-plugin/plugin.json`.
