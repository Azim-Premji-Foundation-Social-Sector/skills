# Source

`SKILL.md` and `references/LCP.md`, `references/INP.md`, `references/CLS.md` are the
**`core-web-vitals` skill from Addy Osmani's
[web-quality-skills](https://github.com/addyosmani/web-quality-skills)**, copied unchanged from
<https://github.com/addyosmani/web-quality-skills/tree/afa8da942115f2961fdbfa80807ea0b232ff6c00/skills/core-web-vitals>
at commit `afa8da9` (2026-08-24). Licensed under MIT; see `LICENSE.md`.

**Don't edit these files.** Put team-specific rules in our own skills.

It links to `../performance/references/`, which is in this repo too.

**Known issue upstream:** the "Vue/Nuxt" quick fix `<component :is="() => import('./Heavy.vue')" />`
doesn't lazy-load in Vue 3. Use `defineAsyncComponent(() => import('./Heavy.vue'))`, as
`vue-architecture` §9 says. The Nuxt-only `<NuxtImg>` lines don't apply to our Vite + frappe-ui
apps.

To update to a newer upstream commit:

```bash
SHA=<new full commit SHA>
for f in SKILL.md references/LCP.md references/INP.md references/CLS.md; do
  curl -fsSL "https://raw.githubusercontent.com/addyosmani/web-quality-skills/$SHA/skills/core-web-vitals/$f" -o "$f"
done
```

Then update the commit above, add a CHANGELOG entry, and bump the version in
`.claude-plugin/plugin.json`.
