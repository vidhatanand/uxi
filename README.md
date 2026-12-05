# uxi — UX design intelligence for AI coding agents

Point it at a codebase with a brief, or with no brief at all. It reads the code to learn what the product can actually do, asks you for direction with 3–4 options at every real fork, explores structurally different concepts (plus a wild-card paradigm breaker) in parallel, and builds a clickable prototype to a high taste bar. Then it reviews that prototype blind — as a human, a multi-persona panel, and an AI agent — and hands off one honest page.

Built for marketing and content sites, creative sites, e-commerce, SaaS and business apps, developer tools, consumer mobile-first web, native apps and mobile games (phone-true prototypes, measured feel), AI and agent-native products, and dashboards (`skills/design/reference/profiles.md`).

Works across **Claude Code**, **OpenAI Codex**, **Antigravity**, **Cursor / Gemini CLI / OpenCode / Windsurf** (open Agent Skills standard), and **ChatGPT Web**.

## Install
Needs Node 18+ and Playwright for screenshots and measured checks:
```bash
npm i -g playwright && npx playwright install chromium
```

### Claude Code (plugin — full support with hooks and subagents)
```bash
claude plugin marketplace add vidhatanand/uxi
claude plugin install uxi@uxi
```
Update later with `claude plugin marketplace update uxi`. For blind browser reviews, add Playwright MCP:
```bash
claude mcp add -s user playwright -- npx -y @playwright/mcp@0.0.84 --isolated --headless
```
`-s user` so it works in any repo; `--isolated` gives each review its own browser, so reviews can run in parallel. The version is pinned (as in `review.mjs`); raise it deliberately.

The director and its agents read the plugin's `reference/` files, which live outside your project: allow that read once when prompted. Unattended (`claude -p`), pass `--add-dir <plugin root>` (`claude plugin list` shows it) or the reads are denied, set `CLAUDE_CODE_PRINT_BG_WAIT_CEILING_MS=0`, and send the prompt on stdin.

### Codex, Antigravity, Cursor, Gemini CLI, OpenCode & Windsurf
Clone the repo once and run `./install.sh` for your harness:
```bash
git clone https://github.com/vidhatanand/uxi.git && cd uxi

./install.sh --codex         # OpenAI Codex (~/.codex/skills/uxi)
./install.sh --antigravity   # Antigravity native plugin (~/.gemini/config/plugins/uxi)
./install.sh --agents        # Open Agent Skills (~/.agents/skills/uxi: Codex, Cursor, Gemini CLI, OpenCode, Windsurf)
./install.sh --all           # Install globally for Codex, ~/.agents/skills/uxi, and Antigravity
./install.sh /path/to/repo   # Copy into one project's .claude/ folder (command becomes /design)
```
In non-Claude harnesses where `PreToolUse` guard hooks aren't active, blindness is enforced by tool scoping and prompt discipline (and reviews without hook isolation are labeled `soft-blind`). Questions use the harness's native ask tool (`AskUserQuestion` / `ask_question`) or numbered 1–4 options in chat.

### ChatGPT Web
Point ChatGPT at `https://github.com/vidhatanand/uxi` (or upload `skills/design/SKILL.md`, `skills/design/reference/*.md`, and `agents/*.md` to a ChatGPT Project / Custom GPT) and ask it to act as the UXI Design Director. Local Playwright checks (`shoot.mjs`, `feel.mjs`, `styles.mjs`) are labeled `not measured (ChatGPT Web)` and synthetic reviews stay labeled `guess · synthetic`.

## Use
Commands below use Claude Code syntax (`/uxi:design ...`). In **Codex**, **Antigravity**, **Cursor**, **Gemini CLI**, **OpenCode**, **Windsurf**, and **ChatGPT Web**, invoke the `uxi` skill directly (e.g., `$uxi panel …` or `"use uxi to audit …"`).

| Command | What happens |
|---|---|
| `/uxi:design` | Scans the codebase, lists every journey it supports, and asks the scope: whole product, the top few, ones you pick, or one |
| `/uxi:design map` | **Map**: every journey and screen from the code, a navigation proposal and lo-fi wireframes; then you pick journeys to take deep |
| `/uxi:design <brief>` | **Lean**: ground in code → 3 concepts → build 1 → look → blind check → one fix → handoff |
| `/uxi:design ui <brief>` | **UI**: the visual system and screens, flows frozen. Measures what renders against your tokens, 3 visual directions, tokens → component sheet → screens, before/after, blind first-look |
| `/uxi:design audit <url or designs>` | **Audit** an existing app or design: what the code can do vs what the UI offers, blind walks per role (human and agent), taste checks; a ranked `ux/audit/REPORT.md` with UX and UI findings apart, then you pick what to redesign. `audit ux` or `audit ui` for one lens |
| `/uxi:design system [brief]` | **System**: the design system as the output: DTCG tokens and a card per component (props, parts, states, usage, do and don't, example) in `system.json`, new or repaired, exported to CSS variables and your format (Tailwind config, a JS theme, SCSS, DTCG), rendered as a sheet, proven on a component sheet and measured against itself |
| `/uxi:design implement [slug]` | **Implement**: after you approve a design, builds it into your real code on a branch (`ux/<slug>-impl`), in your stack and components, runs your tests and lint (plus any strict design system lint/review), then checks the build against the approved prototype (screenshots side by side per width, 0 off-token values in the new code, a blind review and an agent test on the real build). Gaps ship as partial; it never pushes or merges |
| `/uxi:design panel [slug or url]` | **Panel**: derives 4–6 contrasting behavioral personas from the brief (context, frequency, risk tolerance, device, authority), walks them blind in parallel through the running prototype/app via `review.mjs`, surfaces observed breaks and unaveraged conflicts in `PANEL.md` + `findings.json`, and runs one targeted fix pass. Synthetic feelings stay labeled `guess` and never replace real users |
| `/uxi:design full <brief>` | **Full**: adds research (authoritative usability studies + exemplar/cross-domain craft), visual directions, 2 builds, reviews of each candidate, a pivotal-moment audit, pairwise comparison, up to 2 revisions, and a test kit |

Open your coding agent in the product's repo and run one of these (or upload the skill to ChatGPT Web). A brief can be three words; it asks for the rest, always with 3–4 options, recommended first (spanning familiar · opinionated · wild card on Concept and Look forks). Output lands in `ux/<slug>/`: `BRIEF.md · concepts/ · proto/ · shots/ · reviews/ · LOG.md · PANEL.md · SYSTEM.md · IMPLEMENT.md · ACTIONS.md · SHIP.md` plus `ship.json · findings.json · system.json`. Start with `SHIP.md`: how to open the prototype, what was checked, open risks, what's mocked (`MOCK`), and any extensions needed outside a strict design system (`DS-EXT`). Add `rereview` to a request to have the shipped version re-reviewed blind. An audit writes `ux/audit/`: `REPORT.md` (ranked findings with code paths, what to keep, the top 3 as briefs) · `PARITY.md` (what the code can do that the UI doesn't offer, and the reverse) · `reviews/` · `shots/` · `findings.json`.

**Creative divergence without slop.** `BRIEF.md` sets **Ambition** (`familiar | distinctive | category-breaking`) and **Thesis / feeling**. Two parallel explorers take opposing values of the sharpest lever (including *Mental model / metaphor* and *Problem framing*); the third is a **wild card** that challenges an implicit assumption or borrows a mechanism from outside software. `taste.md` separates **invariants** (contrast, legibility, reflow, touch targets, honest states, reduced motion) from **quiet defaults** (which concepts may intentionally break if named). `ux-critic` judges whether the creative bet landed, flags generic/point-of-view-free work on ambitious briefs, and emits a **`Protect:`** list so v2 fixes never flatten what made v1 original. `ux-blind-reviewer` distinguishes learnable novelty (**discovery**) from broken usability and checks **repeat-use** (20×/day feel) alongside cold start.

**Design system compatibility (strict, flexible, or none).** UXI stays strictly separate from any design system (such as Polaris, Carbon, Material, or shadcn) — no system is hardcoded into UXI. During grounding, UXI detects whether the repo has a governed **strict** design system (rules, skill, lint/review CLI), `flexible` tokens/components, or `none` (or you can pin `design_system.kind: "strict"` in `ux/uxi-host.json`). Under a strict design system, explorers still diverge freely on UX and mental models without being boxed into existing templates — marking anything outside the system's catalog **`DS-EXT`** (`ds_extensions` in `ship.json`). Builders and implementers then realize the chosen concept strictly inside the design system's grammar, theming/look dials, and extension conventions (e.g., `x-` components ready to propose upstream) and run the system's own lint/review checks alongside UXI's.

**Machine-readable results.** Beside the pages, every run writes JSON a tool or coding agent can read, versioned by its `schema` field and validated by `scripts/check.mjs` against `skills/design/schemas/`: `findings.json` (each issue as fields: severity, altitude, evidence label, participant@state, what happens → consequence → fix, `path:line`, shots, lens), `system.json` (tokens and component cards) and `ship.json` (per screen: acceptance criteria, baseline screenshots, tokens, components, `mock`, and `ds_extensions`: a build spec).

**UX and UI.** One director, two lenses. UX is flows, structure, states and words; UI is the visual system and how each screen looks. Single-lens runs (`ui`, `audit ux`, `audit ui`) stay in their lane without reopening the other — a fix needing the other lens is logged, not made. In default UX runs (Lean/Full), a concept keeps the product's design system by default but may propose a new visual representation or component when the interaction model demands it (`DS-EXT` under a strict design system). Pages behind sign-in: pass `--storage=<state.json>` (a saved Playwright session) to shoot and styles.

**Native apps and mobile games.** Say so in the brief ("native iOS…", "mobile game…"). Prototypes are phone-true (390×844, touch, safe areas), screenshotted on a phone as well as at widths, and `feel.mjs` measures each pivotal tap and core gesture (response time, dropped frames, filmstrip). Reviewers act by touch and, in a game, play it: when they got the goal, time to first success, where they'd quit. Haptics, widgets and system moments are represented and labelled MOCK; SHIP adds native build notes. Patterns are hypotheses, not templates, and manipulative design (fake urgency, loot-box pressure, guilt) is a blocker.

## Hosts
uxi runs alone. A product that embeds it puts a host file at `ux/uxi-host.json` (or names one in `UXI_HOST`; schema `skills/design/schemas/host.schema.json`) to change five seams; with no file, everything is as above.

| Seam | Default | A host can choose |
|---|---|---|
| Browser for blind reviews | Playwright MCP (pinned) | its own MCP server with Playwright-named tools, limited to `allow_origins` |
| Questions | AskUserQuestion (headless: the recommended option, logged) | a tool taking a question and options |
| Prototypes | `proto/` or a dev-only in-app route | canvas boards, with its new/lint/render/push commands |
| Design system | the product's own DS/tokens (auto-detected: `strict`, `flexible`, or `none`) | a draft made from `system.json`, or `strict` (named rules, lint, review, propose commands) |
| Implementation | the `implement` mode, in your code | its own pipeline from `ship.json` (e.g. approved board → task → delivery run → visual acceptance) |

Also `code_dir` (the product's code, read-only, when it isn't the working directory), `review.runner: agents` (reviews become subagents in the host's session, which it can count and sandbox, instead of `claude -p` processes), `blind` (paths explorers and builders may not open: "stay blind to the current UI", enforced by the guard; a BRIEF's `Blind:` line does the same) and `budget_usd`. `node skills/design/scripts/host.mjs` prints what a run will use. A custom host browser MCP server (default generic slot: `host_browser`) can expose Playwright-named browser tools listed in the reviewer agents (`test/records/host-example.json`).

## The studio
| Agent | Job | Can use |
|---|---|---|
| director (the skill) | Grounds, asks, decides, integrates | Everything |
| `ux-explorer` ×3 | Two opposing lever concepts + one wild-card paradigm breaker, launched in parallel | Read-only code; can't see other concepts |
| `ux-builder` | Clickable prototype (or real code in `implement`), real copy, real states, respects strict DS | Code and files |
| `ux-critic` | Taste, ambition/POV check, `Protect:` list, and measured checks on screenshots | Screenshots, report |
| `ux-blind-reviewer` | First-time participant (and Panel persona walks): Expect → Saw, discoveries, repeat-use; on a phone, by touch; in a game, plays | Browser only; no notes, no code |
| `ux-agent-tester` | An AI agent using the UI | Accessibility tree only |
| `ux-researcher` | One decision-changing question (usability canons + exemplar/cross-domain craft) | Web |

Blindness is enforced rather than requested: tool allowlists, plus a guard hook (`hooks/guard.mjs`) that blocks reviewers from local files, design notes, source and origins the host doesn't allow, blocks explorers from sibling concepts, and keeps explorers and builders out of blind paths.

## Repo
```
.claude-plugin/                 plugin + marketplace manifests and 512×512 icon
install.sh                      multi-harness installer (--claude, --codex, --antigravity, --agents, --all)
skills/design/SKILL.md          the director: lean, full, scan, map, ui, system, implement, panel, audit
skills/design/reference/        taste · feel · agentic · profiles · patterns · records · eval
skills/design/scripts/          shoot.mjs (screenshots + checks) · serve.mjs (serves only the prototype) · review.mjs (headless blind review, own browser, or an Agent call) · feel.mjs (tap and drag response, dropped frames, filmstrip) · styles.mjs (visual system in use vs tokens or system.json, component variants, hard-coded literals) · host.mjs (the host file) · check.mjs (validates the JSON outputs) · tokens.mjs (system.json → css, scss, js, tailwind, dtcg, a rendered sheet) · compare.mjs (build vs prototype, side by side)
skills/design/schemas/          findings · system · ship · host (JSON Schema)
agents/                         six subagents
hooks/                          guard.mjs + hooks.json
HANDOFF.md                      architecture decisions, release status, and contributor conventions
CHANGELOG.md                    release history
LICENSE                         MIT license
test/                           fixtures, Tidewater dogfood app, example records + run.sh
```

## Test
```bash
./test/run.sh
claude plugin validate . --profile directory
```
