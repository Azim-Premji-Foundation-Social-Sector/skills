# Source

`SKILL.md`, `references/MEASUREMENT.md` and `references/RUM.md` are the **`performance` skill
from Addy Osmani's [web-quality-skills](https://github.com/addyosmani/web-quality-skills)**,
copied unchanged from
<https://github.com/addyosmani/web-quality-skills/tree/afa8da942115f2961fdbfa80807ea0b232ff6c00/skills/performance>
at commit `afa8da9` (2026-08-24). Licensed under MIT; see `LICENSE.md`.

**Don't edit these files.** Put team-specific rules in our own skills (Vue and frappe-ui
performance: `vue-architecture` §9; Frappe backend speed: `frappe-backend` and
`frappe-code-review` §3).

It links to `../core-web-vitals/`, which is in this repo too. It works best when Claude can
record a browser trace (Chrome DevTools MCP); without one it falls back to Lighthouse or
PageSpeed Insights, or labels findings as hypotheses.

To update to a newer upstream commit:

```bash
SHA=<new full commit SHA>
for f in SKILL.md references/MEASUREMENT.md references/RUM.md; do
  curl -fsSL "https://raw.githubusercontent.com/addyosmani/web-quality-skills/$SHA/skills/performance/$f" -o "$f"
done
```

Then update the commit above, add a CHANGELOG entry, and bump the version in
`.claude-plugin/plugin.json`.
