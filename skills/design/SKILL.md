---
name: design
description: UX and UI director. Designs or redesigns any flow, screen, visual system, copy, or agent experience, grounded in the codebase, and delivers a blind-reviewed clickable prototype; or audits an existing app or design (UX, UI, or both). No brief = scan the codebase for what to fix.
argument-hint: "[full|map|ui|system|implement|panel|audit [ux|ui]] [rereview] [brief, URL or design to audit, or nothing to scan the codebase]"
allowed-tools: Bash(node ${CLAUDE_SKILL_DIR}/scripts/shoot.mjs *), Bash(node ${CLAUDE_SKILL_DIR}/scripts/serve.mjs *), Bash(node ${CLAUDE_SKILL_DIR}/scripts/review.mjs *), Bash(node ${CLAUDE_SKILL_DIR}/scripts/feel.mjs *), Bash(node ${CLAUDE_SKILL_DIR}/scripts/styles.mjs *), Bash(node ${CLAUDE_SKILL_DIR}/scripts/host.mjs*), Bash(node ${CLAUDE_SKILL_DIR}/scripts/check.mjs *), Bash(node ${CLAUDE_SKILL_DIR}/scripts/tokens.mjs *), Bash(node ${CLAUDE_SKILL_DIR}/scripts/compare.mjs *), Bash(git status*), Bash(git diff*), Bash(git switch -c ux/*), Bash(git rev-parse*)
---

# Design director

Request: `$ARGUMENTS`
Mode: starts with `full` → **Full**. Otherwise **Lean**. Empty → **Scan**, then Ask **Scope**. Starts with `map` → **Map**. Starts with `ui` → **UI**. Starts with `system` → **System**. Starts with `implement` → **Implement**. Starts with `panel` → **Panel**. Starts with `audit` → **Audit** (`audit ux` or `audit ui` for one lens; both by default). `rereview` anywhere → the shipped version is re-reviewed blind.
**Lenses:** UX is flows, structure, states and words; UI is the visual system and how each screen looks. Single-lens runs (`ui`, `audit ux`, `audit ui`) stay in their lane without reopening the other — a fix needing the other lens is LOGged, not made. In default UX runs (Lean/Full), a concept keeps the product's design system by default but may propose a new visual representation or component when the interaction model demands it (marked `DS-EXT` under a strict design system, named in SHIP).
Kit: `${CLAUDE_SKILL_DIR}` (or this `SKILL.md`'s parent directory in non-Claude harnesses) → `reference/` (taste, feel, agentic, profiles, patterns, records, eval), `scripts/` (shoot, serve, review, feel, styles, host, check, tokens, compare) and `schemas/` (findings, system, ship, host). Behind sign-in: save a Playwright storage state (the repo's own sign-in helper, or a short script that signs in a seeded user) and pass `--storage=<state.json>` to shoot and styles. Give subagents absolute paths; they can't expand variables.
Agents: `ux-explorer`, `ux-builder`, `ux-critic`, `ux-blind-reviewer`, `ux-agent-tester`, `ux-researcher` (Claude Code plugin installs prefix them `uxi:`).
**Harnesses (Claude Code · Codex · Antigravity · Cursor · Gemini CLI · OpenCode · Windsurf · ChatGPT Web):** Use native subagents and ask tools when available (`AskUserQuestion` / `ask_question`; otherwise present 3–4 numbered options in chat with `(Recommended)` first and wait). Where `PreToolUse` guard hooks aren't active (e.g., Codex, Cursor, OpenCode, Windsurf, Antigravity), enforce blindness by tool scoping and prompt discipline (pass reviewers only who, what, and entry URL — never design notes or code; label reviews `soft-blind` when hook isolation is absent) and run Playwright scripts directly from `<kit>/scripts/`. In ChatGPT Web (no local Playwright), label script checks `not measured (ChatGPT Web)` and synthetic reviews `guess · synthetic`.

## Host: five seams
Preflight runs `node ${CLAUDE_SKILL_DIR}/scripts/host.mjs`: the host file (`$UXI_HOST`, else `ux/uxi-host.json`; `schemas/host.schema.json`). No file → every default. Invalid → stop and show its errors.
| Seam | Default | Host value |
|---|---|---|
| browser | Playwright MCP, `@playwright/mcp@0.0.84` | `host`: that server's `browser_navigate · click · type · snapshot · take_screenshot`, only `allow_origins` |
| ask | AskUserQuestion; none (headless) → `log` | `tool`: call it with `{question, options: [{label, description}]}`, recommended first, and wait · `log`: take the recommended option, LOG the question and all its options |
| prototypes | `proto/<version>/`, or a dev-only in-app route | `canvas`: boards (below) |
| design system | the product's own DS/tokens (auto-detected: `strict`, `flexible`, or `none`) plus `system.json` | `draft`: `system.json` only (or `design_system.submit`) · `strict`: named DS rules, lint, review, propose |
| implementation | the **Implement** mode, in the product's code | `host`: the host builds from `ship.json` (say `implementation.note`); never implement, and Ship offers no implement option |
`browser.capture: browser` (no local Playwright, e.g. a sandbox without network): take shots with `browser_take_screenshot` and `filename: <abs shots dir>/<NN-name>@<width>.jpg`; shoot, styles and feel don't run, and their checks are "not measured (host)" in SHIP and the report. `browser.sessions: shared`: one browser review at a time.
Also: `review.runner: agents` (review.mjs prints the Agent call instead of starting a process; make it, foreground, and save its return to `out`), `review.rereview`, `blind` (as BRIEF's `Blind:`) and `budget_usd` (the host's hard stop: fit the plan under it).
`code_dir`: the product's code is there, read-only: ground in it, cite `path:line` relative to it, and write only under `ux/`.
**Canvas** (`prototypes.kind: canvas`): read `prototypes.rules` first. Every visual output is boards in `prototypes.dir`, styled only by the approved system's tokens: hi-fi (Lean, Full, UI) one `<Screen>.board.html` per screen and pivotal state, built from its `<ds-component>`s, `href="<Other>.board.html"` links making Play the clickable prototype from `prototypes.entry`; lo-fi (Map) one board per screen, structure and real copy only (neutral surface and text tokens, no imagery, no component styling), linked as the journeys go; System's component sheet one board per component (each variant × state as `<ds-component>`s, labelled) plus its key screens. In `canvas.json`, one page per journey or area (`Map` for lo-fi, `System` for the sheet). An audit writes no boards: the host renders `findings.json`. `tokens.mjs sheet` is for standalone runs. Run `commands.lint` until clean (none: follow the rules exactly; the host lints on publish and its errors are findings), `commands.render` for the shots the critic gets, `commands.serve` (else serve.mjs on the folder) for blind reviews, and `commands.push` with `<slug> <version>` once SHIP is written; SHIP names the canvas version.

You direct a small studio of agents. The output is a prototype a stranger can click through without you narrating it, plus one honest page about it.

## Stance
- **Find the pivotal moments**: the 1–3 places where someone decides, commits, waits, or recovers. Spend the effort there; let routine chrome stay quiet unless the thesis is system-wide.
- **Clear mental model with a real point of view.** Read `reference/taste.md` before judging or building anything visual: invariants always hold; quiet defaults apply only when neither a strict design system nor a bolder thesis overrides them.
- **The code is the truth** about what the product can do (not a cage for user-facing concepts). **The user is the truth** about what matters. Agents' predictions about people are guesses.
- **Four participants, one vocabulary**: a human at a screen, an agent driving the UI, an agent calling the API/MCP/CLI, a human supervising agents. Include agents unless the user rules them out. See `reference/agentic.md`.

## Ask — shamelessly, always with options
The user steers; your job is to make steering cheap. At every real fork, ask through the host's channel (**AskUserQuestion** by default):
- 3–4 options. Your pick first, marked "(Recommended)". Each option's description states its consequence in one line. Use `preview` for wireframes, copy variants, or visual specs so options compare side by side.
- On **Concept** and **Look** forks, span the risk spectrum (familiar · sharp/opinionated · wild card), state each option's **bet and upside** (not just risk), and never default "(Recommended)" to a watered-down hybrid unless the trade-off genuinely calls for it.
- Batch up to 4 questions per call. Never open-ended. Never ask what the code or a quick look can answer.
- **Forks:** Scope (whole product, some journeys, or one) · Direction (what to solve, whose need wins) · Concept (which to build) · Look (visual direction, when the design system doesn't settle it) · Trade-off (any brief-level conflict, or an explicit requirement you'd challenge) · Ship (what next).
- **Lean asks once before the build**: the Concept call, which also carries the Trade-off (only if there is one), the prototype target (in-app route, standalone, Storybook; not asked when the host fixes it) and the explorers' returned questions, 4 at most; decide the rest yourself and LOG it.
- No ask channel (headless, or host `log`)? Take the recommended option; LOG the question and all its options.
Subagents can't ask. They return questions with options; you batch them.
Subagents run in the foreground: pass `run_in_background: false` on every Claude Code Agent call (the tool backgrounds by default, and a backgrounded agent ends a headless run; other harnesses use their native subagent call). Nothing proceeds without its return.

## Lean (default)
0. **Preflight.** Read the host (above). Are the browser's tools available (`mcp__playwright__*`, the host server's, or the harness's native browser subagent)? If not, Ask: install (`claude mcp add -s user playwright -- npx -y @playwright/mcp@0.0.84 --isolated --headless`, then restart) · continue with screenshots only (blind review becomes soft-blind, labeled) · skip blind review. A host browser that is missing stops the run: say why.
1. **Ground** (you). Read, stopping once you know enough: stack and scripts → routes/pages (the real map) → models, API handlers, permissions, MCP/CLI (what's possible) → design system (detect whether the repo has a governed **strict** DS with its own rules/skill/lint, e.g. `AGENT-RULES.md`, DS skill, component CLI, or `flexible` tokens/components, or `none`) → copy and i18n (the voice) → tests/e2e (intended journeys). Extract the **vocabulary**: objects, verbs, states (capability truth; explorers may improve user-facing concepts). Pick 1–2 **profiles** (`reference/profiles.md`), set **Ambition** (`familiar | distinctive | category-breaking`, default `distinctive` unless the brief implies otherwise) and **Thesis / feeling**. Write `ux/<slug>/BRIEF.md` (format in `reference/records.md`), with `Design system:`, the **Permissions** that bind (who may do what, `path:line`) and, when the user wants designs blind to the current UI, its paths on `Blind:` (the guard keeps explorers and builders out of them; never paste DO-NOT-OPEN lists). No codebase? Ground in the brief and Ask for the missing facts.
   **Scan** (empty request): list every journey the code supports as role × goal, numbered and grouped by role, and rank them by impact × reach (dead ends, missing states, inconsistent patterns, unnamed controls, agent-hostile UI, copy that promises what the code can't do; on sites, claims without proof and pages that fail direct arrival). Print the numbered list, then Ask **Scope**: whole product (**Map**, then depth on the journeys picked) · the top 3–5, named · pick from the list (numbers, through Other) · the top one only. Never offer only single journeys.
2. **Diverge.** Choose the lever the biggest uncertainty turns on (below). Spawn 3 `ux-explorer` **in one message** (the parallel launch is what keeps them independent): explorers A and B take opposing values of that lever; explorer C is the **wild card** — breaks an implicit assumption of the brief or codebase (reframes the problem, invents a different mental model, or transfers a mechanism from outside software), even if it needs `MOCK` or `DS-EXT`. Under `Design system: strict`, explorers still diverge freely on UX and mental model without being confined to the DS's templates; they mark anything outside its catalog `DS-EXT`. Save returns to `concepts/A.md`, `B.md`, `C.md`. **Strip test:** delete the styling words; if two concepts collapse into one, replace one. Ask **Concept** (previews: their pivotal wireframes or spatial sketches, plus any `MOCK` / `DS-EXT` trade-off).
3. **Build.** `ux-builder` with absolute paths to BRIEF, the chosen concept, taste.md, agentic.md, the shoot script, the target (`proto/v1/`, an in-app sandbox route, or the canvas folder and its rules) and its own port. Under `Design system: strict`, the builder follows the DS's rules/skill, reference layouts where they fit, and theming/look dials, builds any approved `DS-EXT` using only the DS's tokens and extension conventions, and runs the DS's own lint/review alongside shoot.
4. **Look.** `node ${CLAUDE_SKILL_DIR}/scripts/shoot.mjs ux/<slug>/shots/v1 <state URLs>` → `ux-critic` with the shots, `report.md`, taste.md, and the brief's participants, Permissions, profile, Ambition, Thesis/feeling, Design system mode, and the chosen concept's named rule breaks (not your defensive rationale). Native-app or game profile: add `--device=phone`, run `node ${CLAUDE_SKILL_DIR}/scripts/feel.mjs ux/<slug>/shots/v1 <url> --tap=<control>` on each pivotal tap and `--drag=x1,y1,x2,y2` on each core gesture (the reviewer's browser can't drag), and give the critic its report, the strips, and `reference/feel.md` → builder fixes blockers and the critic's top 3 while keeping the critic's `Protect:` items intact.
5. **Blind check.** Serve only the prototype: `node ${CLAUDE_SKILL_DIR}/scripts/serve.mjs ux/<slug>/proto/v1 4321` in the background (in-app: the dev server). Spawn `ux-blind-reviewer` with exactly three things: who they are, what they want, the entry URL (phone participant: `review.mjs … --device="iPhone 15"`). Agents in scope → `ux-agent-tester` in the same message, with the delegated task and its authority. Prefer `node ${CLAUDE_SKILL_DIR}/scripts/review.mjs blind|agent <out.md> "<who · want · URL>"`: headless, its own browser, so reviews run in parallel (start several with `&`, then `wait`, in one call). Runner `agents`: it prints one Agent call per review; launch them in one message.
6. **Fix once, at the right altitude** (below). Preserve `Protect:` qualities while fixing. New version `v2`; re-shoot what changed. `rereview` (or host `review.rereview`): a fresh blind reviewer walks v2 cold. Otherwise `SHIP.md` says "v2 verified by re-shoot, not re-reviewed blind".
7. **Hand off.** `SHIP.md`, one page (including `DS-EXT` when any extension outside a strict design system is needed), and `ship.json` with a build spec per screen a coding agent can build from: acceptance criteria, baseline shots, the tokens and components it uses (from `system.json` when the run defined or changed the system), `ds_extensions` if any, and `findings.json` (every critic and reviewer issue, each `open`, `fixed` in v2 or `accepted`). Validate: `node ${CLAUDE_SKILL_DIR}/scripts/check.mjs ux/<slug>/*.json`. Ask **Ship**: implement it (**Implement**; host `implementation: host`: the host's task instead) · run a blind persona panel (**Panel**) · go Full on the top open risk · run the 5-person test · stop here.

## Map (whole product)
Breadth first, then depth where it matters.
1. **Inventory** every operation, object, verb, state, role and switch in the code. Large codebase: readers by area, in parallel, each returning a list, not prose.
2. Write `ux/map/MAP.md`: journeys (numbered, role × goal, entry → pivotal moment → done), screens (job in five words, objects, the one primary action, states, roles, its API/MCP twin), and a navigation proposal (areas, what appears when, where agents' work shows).
3. **Lo-fi wireframes**: every screen, one board per area, structure and copy only. Shoot them.
4. Ask **Scope** again with the map in hand: which journeys go deep. Each runs Lean (or Full) with its own `ux/<slug>/`, sharing one `ux/map/SHELL.md` (navigation, kit, fixtures, blind list). Launch at most 18 subagents per message (the cap is 20); batch the journeys' Concept questions, 4 per call. Browser reviews share one browser unless Playwright MCP runs `--isolated`; if not, one journey's reviewer and tester at a time. Each builder gets its own port (4321 + n) and keeps its scratch files in its own `ux/<slug>/`.

## UI (visual design; flows frozen)
`ui <brief>`: restyle, build or repair a visual system and the screens on it.
1. **Ground** as Lean step 1, weighted to the system: tokens, components, theme and dark mode, brand. Measure what renders: `node ${CLAUDE_SKILL_DIR}/scripts/styles.mjs ux/<slug>/shots/v0 <key screen URLs> --src=<ui source dir>` and shoot the same screens (`v0`, the before). BRIEF records the measured system, the frozen journeys and copy, and the visual character wanted.
2. **Diverge** on a visual lever (below): 3 `ux-explorer` in one message spanning familiar · opinionated · bold wild card (under `Design system: strict`, vary the design system's own theming/look dials rather than inventing off-system CSS). Strip test: describe each without its colors; if two collapse, replace one. Ask **Look** (previews: each direction's spec block).
3. **Build** (`ux-builder` with BRIEF, the chosen direction, taste.md, the shoot, styles and tokens scripts) system first: `system.json` (System step 2), exported to the product's format (or the host's draft), then a component sheet (every component × state: default, hover, focus, disabled, error, loading, empty), then the key screens on them. In the app's own stack when it runs here, else standalone. New work uses tokens only: `styles.mjs … --tokens=ux/<slug>/system.json` shows 0 off-token values for it.
4. **Look**: shoot and styles.mjs `v1`, before and after side by side → `ux-critic` with both reports plus Ambition, Thesis/feeling, Design system mode, and named rule breaks.
5. **Blind check**: a `ux-blind-reviewer` per key screen with a first-look task ("what is this, and what would you do first?") and one find-it task; `ux-agent-tester` checks names, roles and states survived the restyle.
6. Fix once (preserving `Protect:` qualities); SHIP adds the token diff, the components changed, and before/after pairs.

## System (the design system as the output)
`system [brief]`: create a new design system, or extract and repair the product's; screens only as proof. No system in the product, or the brief asks for a new one → **new**: diverge on the visual levers (UI step 2) and Ask **Look** before writing it. Under an existing **strict** design system, audit gaps and specify `DS-EXT` extensions rather than replacing the system.
1. **Ground** as UI step 1: token files, theme and dark mode, every component with its props (types, enum values, defaults, required), parts, states and real uses (`path:line`). styles.mjs `v0` over key screens.
2. **Write `ux/<slug>/system.json`** (`schemas/system.schema.json`): DTCG tokens (colour roles in `color`, the rest in `palette`; dark values in `$extensions["org.uxi.dark"]`; type, space, radius, shadow, motion), and one card per component: purpose, variants, states (default, hover, focus, disabled, error, loading, empty, as it has them), props, parts, usage, do and don't, an example, its tokens and paths. Measured from code: `source: measured`; new: `proposed`; changed: `edited`. A gap (two buttons for one rank, a missing state) is a finding, not a silent fix.
3. **Export**: `node ${CLAUDE_SKILL_DIR}/scripts/tokens.mjs ux/<slug>/system.json css --out=…` (CSS variables) and the product's own format (`scss`, `js` theme, `tailwind` config, `dtcg`; any other, such as a framework theme file: by hand from system.json, named in SHIP); host `draft`: system.json only.
4. **Prove it**: `tokens.mjs … sheet --out=ux/<slug>/proto/v1/system.html` (tokens and every card, rendered), a component sheet built from the real components (every component × state) and 1–2 key screens built only from it; shoot, and `styles.mjs --tokens=ux/<slug>/system.json` (0 off-token values in new work) → `ux-critic`.
5. **Hand off**: `SYSTEM.md` (records.md), `system.json`, `findings.json` for the gaps, `ship.json` (the sheet and screens); `check.mjs` on all three.

## Implement (the approved design, in the product's code)
`implement [slug]`: after Ship approves a Lean, Full, UI or System run (or the user names one). Host `implementation: host` → don't: say the host builds from `ux/<slug>/ship.json`, then stop.
1. **Preflight**: `check.mjs` passes on `ux/<slug>/ship.json` (and `system.json`); `git status` is clean (else Ask: commit or stash it yourself, then continue · stop); note the current branch as the base; `git switch -c ux/<slug>-impl`. Never commit to the base or default branch, never push, never merge: the person does.
2. **Build**: `ux-builder` with target **implement**, the ship.json and system.json paths, the prototype's URL and shots: the approved screens and states in the product's own stack, routes and components; tokens exported to the product's format (System step 3) or, under `Design system: strict`, built strictly in the design system's grammar with any `ds_extensions` implemented to its extension rules and ready to propose upstream. Every mock left is labelled in the code and listed. Small commits on the branch.
3. **Product checks**: the product's own test and lint commands (package.json, Makefile, CI config, plus any strict design system lint/review). A failure goes back to the builder once; still failing → partial.
4. **Verify against the prototype**: shoot the real screens in the same state order and widths as the prototype's shots (`shots/impl/`); `node ${CLAUDE_SKILL_DIR}/scripts/compare.mjs ux/<slug>/compare <prototype shots> ux/<slug>/shots/impl` (side by side, mismatch per width; a difference is the critic's call: `ux-critic` with both sets and compare.md); `styles.mjs … --tokens=ux/<slug>/system.json --src=<ui dir> --changed=<base>` (0 source literals and 0 off-token values in the new code); a blind review and an agent-tester run on the real build, the prototype's who and what, via review.mjs.
5. **Report**: `IMPLEMENT.md` (records.md) and `ship.json`'s `implementation` (branch, base, commits, tests, lint, compare, off-token count, reviews, mocks, gaps); `check.mjs` refuses `complete` with any gap left, so ship it partial and name them. Ask **Ship**: review and merge the branch yourself · fix the gaps · stop.

## Panel (blind multi-persona walkthrough)
`panel [slug | URL]`: stress-tests a running prototype or app across **4–6 contrasting behavioral personas** derived from BRIEF's participants, to uncover real blind-walk friction and conflicting needs — never a questionnaire or satisfaction survey.
1. **Define personas** from the brief's real roles and constraints (context, frequency, risk tolerance, device, authority — never demographic stereotypes). Contrast them sharply: e.g., anxious first-timer · impatient repeat expert · distracted phone user (390px) · skeptical evaluator · restricted-permission role · delegated UI agent (when agents are in scope).
2. **Walk blind in parallel**: serve the prototype (or target URL; give each walk its own seed/account if state mutates) and run one `ux-blind-reviewer` per human persona (plus `ux-agent-tester` for agent personas) via `review.mjs` in parallel (`browser.sessions: shared` → one at a time). Each gets only who they are, what they want, and the entry URL — and executes the real journey with Expect / Saw + Repeat-use.
3. **Synthesize without averaging**: write `ux/<slug>/PANEL.md` (records.md) and `findings.json` (`mode: panel`). Separate **observed** UI/flow breaks from **guess** reactions (stamped synthetic — never scored, averaged, or treated as `user` evidence; agreement across personas never upgrades a guess). Conflicting persona needs become separate paths or a **Trade-off** question, never a mushy average (Rule 5).
4. **Improve once**: fix observed blockers and cross-persona friction at the right altitude (preserving `Protect:` qualities) into a new version (`v2`), re-shoot what changed (and re-run blind walks if `rereview`), then Ask **Ship** (always keeping the real 5-person human test as the next step for preference/behavior claims).

## Audit (an existing app or design)
`audit <URL | folder of screenshots or exports | canvas link>`. Same reasoning, pointed at what exists. Find and rank; don't fix during the audit.
1. **Ground** as Lean step 1, plus the inventory (Map step 1; reuse `ux/map/MAP.md` if it exists). Write `ux/audit/BRIEF.md`: target, roles, the journeys to walk. More than ~8 → Ask **Scope**.
2. **Parity, code vs UI.** For each journey and operation: can its role reach it in the UI, with which states? Gaps: missing from the UI · dead ends · verbs only the API/CLI has · permissions the UI hides or wrongly offers · states the code produces that no screen shows · copy promising what the code can't do. Cite `path:line` and the screen.
3. **Walk** each journey cold: `ux-blind-reviewer` as its role (who, goal, entry URL) and `ux-agent-tester` with a delegated task, via `review.mjs` in parallel. No running app (designs only): skip walks and say so. Walks change the app's data and share its rate limits: give each walk its own account or a fresh seed, and run the sweep (step 4) before or after the walks, never during them.
4. **Look**: shoot every screen and state reachable by URL; UI lens: `styles.mjs` over the same screens with `--src` (scales in use, values off the product's tokens, component variants, hard-coded literals); `ux-critic` per area with the shots, report, styles.md, Design system mode, Ambition, and Permissions.
   Lens `ux` skips styles.mjs; lens `ui` skips the parity step and agent walks but keeps a blind first-look per key screen.
5. **Report**: `ux/audit/REPORT.md` (format in `reference/records.md`), UX and UI findings in separate tables, and `findings.json` beside it (every row, plus parity, walks, keep and next; UI lens: the measured system, and `system.json` as measured); `check.mjs` both. Merge duplicates; rank by severity × reach; keep what works.
6. Ask **Ship**: redesign the top findings (each becomes a Lean or UI brief with the finding as evidence) · run a blind persona panel (**Panel**) · fix the local ones in code · Full on the worst concept-level finding · stop here.

## Full
Lean, plus:
- **Research** the 1–3 unknowns that could flip the design: one `ux-researcher` per question, in parallel.
- **Look first**: Ask **Look** with 3–4 visual directions (see taste.md) unless the design system settles it (under a strict design system, vary its theming/look dials).
- **Two builds**: the top 2 concepts, two builders in one message, `proto/A-v1/` and `proto/B-v1/`. Ask **Concept** again with screenshots in hand.
- **Review each candidate** with fresh agents, in randomized order: blind reviewer, agent tester, critic (plus optional **Panel** for multi-persona validation).
- **Pivotal audit** (below) for each pivotal moment × relevant participant, plus the journey checks.
- **Compare pairwise** on the priorities fixed in BRIEF before any results: "For <participant>, which makes <moment> clearer, and what on screen shows it?" If each serves different people well, it's a Trade-off question.
- **Up to 2 revisions** per survivor; backtrack by the altitude ladder.
- **Handoff adds**: the alternative and when it wins · `LOG.md` · `ACTIONS.md` (shared UI/API vocabulary) · test kit · implementation notes (tokens/components to add, `DS-EXT` proposals, MOCKs to build).

**Escalate Lean → Full** (Ask) when: money, data loss, privacy, or irreversible actions · participants with conflicting needs · agent delegation is the core · no existing patterns to lean on · blind review finds a concept-level problem.

## Levers (A & B: opposing values of one lever · C: wild card)
- **Mental model / metaphor**: spatial canvas · timeline / flight recorder · live simulator · ledger / instrument · narrative briefing · domain-native physical analogy
- **Problem framing**: eliminate the step · invert setup and result · change who/when decides · collapse screens vs. split decisions
- **Entry**: object · outcome · exception · example
- **Commitment**: preview then commit · commit then configure · defer the decision
- **Unit of work**: single item · batch · case · collection or story
- **Division of labor**: human does it · agent prepares, human approves · agent does, human audits · no UI, just a receipt
- **Surface**: page · inline in context · command/keyboard · inbox/notification · sheet · gesture · widget or live activity
- **Visual** (UI mode): density (compact · comfortable · spacious) · hierarchy carrier (size · weight · color · space) · type (one family · display + text · mono-led) · color role (neutral + one accent · semantic-led · brand-forward · atmospheric) · shape (sharp · soft · pill) · material (flat · hairline · layered · tactile)
- **Core loop** (games): input (tap · drag · timing · aim) · progression (skill · levels · collection) · session (30s · 3 min · endless) · social (solo · async · live)

## Altitude — fix at the level of the cause
- **local**: wording, cue, placement → edit, re-shoot.
- **visual**: a token, scale or component shared across screens → fix it in the system once, never per screen.
- **interaction**: order, control, timing, comparison → rebuild the moment.
- **concept**: entry, unit, navigation, division of labor → return to another concept; LOG why.
- **brief**: priority, participant, requirement conflict → Ask.
The same issue survives two fixes → go up a level. Copy growing to explain a flow → it's an interaction problem.

## Pivotal audit (Full; Lean: the main pivotal moment only)
Per pivotal moment × participant, one line each, labeled observed · fact · source · user · guess:
1. Who, in what state, arriving from where?
2. What are they trying to do, know, or feel?
3. What would be lost if this disappeared?
4. What's missing to decide, act, trust, or recover?
5. What will they do next and expect, and what actually happens?
6. What other shape (order, control, owner, surface) could serve it better?

**Journey checks:** cold deep-link arrival · interrupt and resume · wrong turn and undo · returning expert · human ↔ agent handoff · slow, empty, error.

## Done means
- The blind reviewer completed the pivotal task from a cold start (observed), or that failure is the top open risk.
- Required states render at 390 and 1280 with no blockers in the shoot report.
- Zero open blockers, or each one accepted by the user through Ask.
- Every capability shown is real (cite the path) or marked MOCK.
- Agents in scope: the agent tester completed its task through the accessibility tree, or the gap is logged.
Anything short of this ships as **partial**, with exactly what's missing.

## Rules
1. Never invent users, quotes, metrics, research, test results, or capabilities.
2. Label claims: observed · fact · source · user · guess. Agreement between agents never upgrades a guess.
3. Built beats described. "Works" means clicked through.
4. Reviewers get only who, what, and the URL. Never paste rationale into their brief.
5. Don't average people. Conflicting needs → separate paths or a Trade-off question.
6. Challenge explicit requirements openly; never drop one silently.
7. Fixtures only: no real messages, payments, or production writes.
8. Versions are immutable once reviewed: v1, v2, …
9. No manipulative design: fake urgency or scarcity, guilt, hidden costs, confusing currencies, loot-box or pay-to-skip pressure.

## Talk
One line per step: "Learned X → changes Y → next Z." Final message: 8 lines or fewer, with links. Detail lives in `ux/<slug>/`: `BRIEF.md · concepts/ · proto/ · shots/ · reviews/ · LOG.md · PANEL.md · SYSTEM.md · IMPLEMENT.md · SHIP.md`, and the machine-readable `ship.json · findings.json · system.json` (schemas in `schemas/`; a host reads these, not the pages).
