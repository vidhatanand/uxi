# Changelog

All notable changes to `uxi` are documented here.

## Unreleased

### Docs & reference alignment
- Folded `CLAUDE.md` into `HANDOFF.md` and removed root `CLAUDE.md`, clearing the plugin-directory validation warning (`claude plugin validate . --profile directory` now passes with 0 warnings).
- Synced every documentation and reference page (`README.md`, `HANDOFF.md`, `skills/design/SKILL.md`, `reference/records.md`, `reference/profiles.md`, `reference/patterns.md`, `reference/eval.md`, `agents/ux-builder.md`, `test/fixture-app/README.md`) with `v2.5.0`–`v2.5.1` multi-harness, creative divergence (`Ambition`, `Protect:`, wild-card), strict design system (`DS-EXT`), and `panel` changes.
- Replaced remaining internal design-system example names with generic public examples across `README.md`, `CHANGELOG.md`, `host.schema.json`, and `test/run.sh`.

## 2.5.1 — 2026-12-04

### Public plugin release & multi-harness support
- **All standard coding harnesses**: updated `SKILL.md` and `install.sh` (`--claude`, `--codex`, `--antigravity`, `--agents`, `--all`) so `uxi` installs cleanly in **Claude Code**, **OpenAI Codex**, **Antigravity**, and any **Agent Skills** harness (Cursor, Gemini CLI, OpenCode, Windsurf), plus documented ChatGPT Web usage.
- **Public plugin directory readiness**: added MIT `LICENSE`, `.claude-plugin/icon.png` (512×512), and `author` / `license` / `homepage` / `repository` metadata in `.claude-plugin/plugin.json` and `.claude-plugin/marketplace.json`; validated with `claude plugin validate . --profile directory`.
- **Generic host seam**: replaced internal example host names with generic `host_browser` / `example-host` / `<ds-component>` defaults across agents, hooks, scripts, docs, and fixtures.

## 2.5.0 — 2026-12-04

### Creative divergence & anti-convergence
- **Ambition & thesis in `BRIEF.md`**: added `Ambition: familiar | distinctive | category-breaking` and `Thesis / feeling` so novelty vs. cold-start convention is an explicit choice.
- **Wild-card explorer & higher-altitude levers**: added `Mental model / metaphor` and `Problem framing` levers; Explorer C is now a mandatory **wild card** that challenges implicit assumptions or transfers mechanisms from outside software. Explorers may return a spatial/visual/interaction sketch when an 18-line ASCII wireframe would flatten the concept (budget raised to 380 words) and may improve user-facing concepts over database/API nouns.
- **Taste invariants vs. quiet defaults**: split `reference/taste.md` into universal **Invariants** (contrast, legibility, reflow, touch targets, honest states, reduced motion) and **Quiet defaults** (breakable when named); softened `styles.mjs` table notes to `quiet default:`.
- **Critic protects originality**: `ux-critic` receives Ambition, Thesis, Design system mode, and named rule breaks (still without defensive rationale), emits a mandatory **`Protect:`** list preserved across `v1 → v2` fixes, and flags `generic / no point of view` when ambitious briefs ship bland templates.
- **Learnable novelty & repeat-use**: `ux-blind-reviewer` distinguishes learnable novelty (`discovery`) from usability defects and adds a **Repeat-use** (20×/day) check alongside cold start.
- **Exemplar & cross-domain research**: `ux-researcher` adds best-in-class product and non-software precedent study alongside NN/g, GOV.UK, HIG, WCAG, and Microsoft Human-AI guidance.
- **De-biased Concept & Look forks**: options span familiar · sharp/opinionated · wild card with explicit bet and upside, prohibiting automatic fallback to watered-down hybrids.

### Strict design system seam (design-system agnostic)
- Keeps `uxi` completely separate from any specific design system (such as Polaris, Carbon, Material, or shadcn).
- `BRIEF.md` records `Design system: strict | flexible | none`, and `ux/uxi-host.json` (`host.schema.json`, `host.mjs`) adds `design_system.kind: "strict"` with optional `name`, `rules`, `lint`, `review`, and `propose`.
- Under a strict design system, explorers still diverge unconstrained on UX/mental models and mark catalog gaps **`DS-EXT`** (`ds_extensions` in `ship.schema.json` and `SHIP.md`); builders and implementers follow the design system's grammar, theming/look dials, extension conventions, and lint/review checks.

### Blind multi-persona walkthrough (`panel` mode)
- Added `/uxi:design panel [slug | URL]` to stress-test prototypes or live apps with 4–6 contrasting behavioral personas walked blind in parallel via `review.mjs`, producing `PANEL.md` and `findings.json` (`mode: "panel"`).
- Keeps strict epistemic honesty: observed browser breaks stay `observed`, synthetic reactions stay labeled `guess` (never averaged or scored as real user research), conflicting persona needs surface as separate paths or Trade-off questions, and findings feed one targeted fix pass.

## 2.4.2 — 2026-11-08
- Added `code_dir` in `ux/uxi-host.json` for read-only checkouts; extended the canvas seam to cover hi-fi prototypes, Map lo-fi wireframes, and System component sheets.

## 2.4.1 — 2026-11-08
- Host browsers require `mcp_config` only for `review.mjs` process runners; canvas hosts require only `commands.push` (`lint` optional).

## 2.4.0 — 2026-11-08
- Added fifth host seam (`implementation`: `uxi` vs `host`) and `/uxi:design implement` mode with `compare.mjs`, `styles.mjs --changed`, `tokens.mjs sheet`, and strict `ship.json` completion gates.

## 2.3.1 — 2026-11-08
- Added `browser.capture` (`local | browser`) and `browser.sessions` (`isolated | shared`) host seams.

## 2.3.0 — 2026-11-08
- Added host seams (`ux/uxi-host.json`, `host.mjs`), `/uxi:design system` mode (`system.json`, `tokens.mjs`, `styles.mjs --tokens`), machine-readable JSON schemas (`findings`, `system`, `ship`, `host`) with `check.mjs`, `Blind:` guard enforcement, `Permissions:` in briefs, and `rereview`.

## 2.2.0 — 2026-11-07
- Added UI lens (`/uxi:design ui`, `audit ux|ui`, visual levers and altitude, `styles.mjs`, `--storage` for signed-in pages).

## 2.1.0 — 2026-11-05
- Added `/uxi:design audit`, `/uxi:design map`, `review.mjs` headless isolated reviews, and native app / mobile game support (`feel.md`, `feel.mjs`, phone-true shots, Rule 9).

## 2.0.0 — 2026-11-04
- Initial Claude Code plugin release: Lean and Full modes, codebase grounding, parallel explorers, `taste.md`, `agentic.md`, `profiles.md`, blind reviewer and agent tester with `guard.mjs`, `shoot.mjs`, and `serve.mjs`.
