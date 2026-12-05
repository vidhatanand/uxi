# Records — keep them short

**Evidence labels**, used everywhere:
- **observed**: seen in the running prototype (cite the shot or trace step)
- **fact**: from code or docs (cite `path:line`)
- **source**: from something you read (cite URL and section)
- **user**: from real people (cite the study and its scope), or the user's stated preference
- **guess**: model judgment. It stays a guess no matter how many agents agree. A creative thesis or design bet is still labeled `guess` until observed — honest about uncertainty, not a reason to retreat to convention.

**Severity**: block · friction · minor · taste
**Altitude**: local · visual · interaction · concept · brief

## BRIEF.md (one page)
```
# <Title> · lean|full · v1
Job: <what must become possible, in the user's words>
Profile: <from profiles.md>; priorities for comparison, fixed now: <…>
Ambition: familiar | distinctive | category-breaking
Thesis / feeling: <point of view and intended feel, or "set in Concept">
Participants:
- <name> (human | ui-agent | api-agent | supervisor): state, knows, wants, device/access, authority
Truths: can … (path) · can't … · unknown …
Vocabulary: objects · verbs · states (code truth; user-facing concepts may improve on it)
Design system: strict (<name>, rules/skill/lint path) | flexible (<tokens/components>) | none · gaps
Permissions: <role> may|can't <verb> <object> (path:line) — the rules critics judge by
Blind: <paths the owner wants designs blind to, comma-separated, or none> — the guard enforces them
Pivotal moments: 1) … 2) …
Hard requirements: …   Preferences: …
Unknowns that would flip the design: … → ask | research | assume (logged)
```

## Issue (one line)
`[severity][altitude][label] participant@state — what happens → consequence → fix · test`

Example:
`[block][interaction][observed] maintainer@first-run — "Choose runner" appears before the repo is scanned; the options look identical → uninformed choice → show the scan's findings first · test: can they say what changes?`

## LOG.md (one line per decision)
`v1 · 2026-11-04 · Chose B over A because <reason> (label) · reopen if <condition>`

## SHIP.md (one page)
```
# <Title> · <version> · complete | partial
Open: <URL or command>
Model: <one sentence> · Serves: <participants>
Why this over <alternative>; when the alternative wins
Checked (observed): …
Believed (guess): …
Open blockers and risks: …
MOCK: …
DS-EXT: <new components/patterns needed outside a strict design system, or "none">
Screens: <name> · <URL or board> · baseline <shot> · <n> acceptance criteria · components <…> (full spec: ship.json)
Next: the 5-person test · panel · DS-EXT proposals · implementation notes
```

## REPORT.md (audit)
```
# Audit · <target> · <date>
Scope: <roles × journeys walked> · not covered: …
Verdict: <one sentence>
| # | Finding (issue line) | Reach (roles, journeys) | Where (URL · path:line) | Shot |   (one table for UX, one for UI)
UI system: <measured: sizes, colors, radii, button variants, off-token values, source literals> (styles.md)
Parity gaps: <operation> — <in code, not in UI | in UI, refused by code | …> (path)
Walks: <journey · role · completed | stuck at … | blocked>
Keep: what works, and why
Next: the top 3 to redesign, each as a one-line Lean brief
```

## SYSTEM.md (system mode; one page)
```
# <System> · measured | proposed | edited · <version>
Tokens: <groups and counts> · dark: yes|no · exports: <format → path>
Components: <name> — <purpose> · <variants> · <states> (one line each; cards in system.json)
Measured: <styles.mjs --tokens: off-token values in new work, in the product today>
Gaps: <finding ids> · Next: …
```

## IMPLEMENT.md (implement mode; one page)
```
# <Title> · implemented on <branch> (from <base>) · complete | partial
Built: <screens and states> · tokens → <files> · components <added | changed>
Checks: <command> pass|fail · … · new code: <n> off-token values
Against the prototype: <screen@width mismatch %, verdict> · pairs in compare/
Reviews (real build): blind <result> · agent <result>
Mocks left (labelled in code): …   Gaps: …
Merge: the person reviews and merges <branch>; nothing was pushed.
```

## PANEL.md (panel mode; one page)
```
# Panel · <Title> · <version> · synthetic blind walkthroughs (not real user research)
Personas: <4–6 behavioral profiles: role, constraint, frequency, device, authority>
Walks (observed): <persona · device · completed | stuck at … | blocked · key Expect/Saw break>
Conflicts (do not average): <Persona A needs X vs Persona B needs Y → separate path | Trade-off question>
Repeat-use & discoveries (guess · synthetic): <what clicked once seen; whether 20×/day use feels fast or tedious>
Top fixes applied (→ <next version>): <observed issues fixed, Protect: kept intact>
Still unproven (needs real 5-person test): <preferences, willingness to trust/adopt, domain comprehension>
```

## Machine-readable (`schemas/`)
Beside the pages, for hosts and coding agents; the schema is the format, and `scripts/check.mjs` validates.
- `findings.json` (`uxi.findings/1`): `mode` (`audit | lean | full | ui | system | map | panel`), each issue line split into fields (`severity`, `altitude`, `label`, `participant`, `state`, `what` → `consequence` → `fix`, `test`), plus `lens` ux|ui, `paths` (`path:line`), `urls`, `shots`; and the report's scope, verdict, parity, walks, keep, next.
- `system.json` (`uxi.system/1`): DTCG tokens and component cards (props with type, enum values, default, required; parts; states; usage, do, don't; example).
- `ship.json` (`uxi.ship/1`): SHIP's fields (including top-level and per-screen `ds_extensions`) and, per screen, URL or board, states, baseline shots, acceptance criteria, tokens and components used; after **Implement**, its `implementation` (branch, checks, comparison, reviews, gaps).
- `uxi-host.json` (`uxi.host/1`, validated via `host.mjs` or `check.mjs --schema=host`): the five host seams (`browser`, `ask`, `prototypes`, `design_system` including `kind: "strict"`, `implementation`) plus `review`, `code_dir`, `blind`, and `budget_usd`.

## Test kit (Full; optional in Lean)
Five people who match `<participant>`. One setup line. 3–5 tasks phrased as goals, not instructions. For each task: the success criterion, what to watch for, and the result that would change the design. After each task, ask: "What do you think happens when you click X?"

## ACTIONS.md (Full, or whenever agents participate)
| Verb | Object | Inputs | Preconditions and permission | Result | Reversible? | UI surface | API/MCP name |
|---|---|---|---|---|---|---|---|

## Journey scorecard (Full; one per candidate journey)
Dimensions: fit · clarity · action/feedback · effort · recovery · coherence · access · character · coordination.
Scale: 0 missing or contradicts · 1 major issue · 2 plausible, with a material issue · 3 adequate, with a clear basis · 4 strong, demonstrated · ? unknown · N/A (say why).
Each cell holds a value, a label, and one reason. No totals and no averages; selection is pairwise (see SKILL.md).
