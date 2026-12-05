# Handoff — uxi

For the next agent or contributor. Read this, then `skills/design/SKILL.md`. Everything else is reference.

## What uxi is
A UX/UI design intelligence plugin and Agent Skill for software used by humans and AI agents. Works across Claude Code, OpenAI Codex, Antigravity, and Agent Skills harnesses (Cursor, Gemini CLI, OpenCode, Windsurf). `/uxi:design [full|map|ui|system|implement|panel|audit] [brief]`: grounds in the codebase, asks direction with 3–4 options, runs parallel independent concepts (including a wild-card paradigm breaker), builds clickable prototypes (respecting strict design systems via `DS-EXT`), reviews them blind (as a human, multi-persona panel, and UI agent), and hands off honestly.

## Core principles
- Strict, but productive. Produces real, clickable work, not paperwork.
- Smart, with great taste and real understanding.
- Grounded in the codebase: read it and work out what should be done.
- For an agentic world: software for humans *and* agents.
- Minimal: few words in prompts and outputs. Every line must change behavior.
- Creative: figure out what's right without waiting to be told.
- Lean by default, Full for high stakes.
- Shameless about asking for direction and preferences, **always with the 3–4 best-suited options** (recommended first).
- Suits every kind of product: marketing sites, content, web apps, SaaS, developer tools, native apps, mobile games, dashboards, AI-native apps.

## Architecture decisions
- **Core plus host adapters**: everything a host can change is one of five seams in `ux/uxi-host.json` (`browser`, `ask`, `prototypes`, `design_system`, `implementation`); hosts read the JSON outputs (`ship.json`, `findings.json`, `system.json`), never the markdown pages.
- **Design system sovereignty (`strict | flexible | none`)**: UXI never hardcodes a specific design system. Under a strict design system, explorers still diverge freely on UX and tag gaps `DS-EXT`, while builders and implementers build strictly inside the design system's grammar, theming/look dials, extension rules, and lint/review checks.
- **The director is the main-thread skill.** Subagents return questions with options; the director batches them.
- **Explorers return text and write no files.** Launched in one message, they can't read each other mid-round. The guard (`hooks/guard.mjs`) also blocks `ux/*/concepts|reviews|shots|proto` and `LOG`/`SHIP` files.
- **Blind reviewer & agent tester isolation**: in Claude Code, `PreToolUse` hooks + tool allowlists deny `file:` URLs, `/ux/`, `.md`, `.map`, `/src/`, `/@fs/`, and disallowed origins; `ux-agent-tester` also disables screenshots so it perceives only the accessibility tree. In harnesses without `PreToolUse` hooks, isolation relies on tool scoping and prompt boundaries (labeled `soft-blind`).
- **`serve.mjs`** serves only the prototype folder and refuses `.md`, `.map`, and `canvas.json`.
- **`shoot.mjs`** keeps `isMobile` off in width passes (mobile emulation widens layouts and hides overflow) and adds a `--device=phone` pass when needed.
- **Multi-harness installer (`install.sh`)**: supports `--claude`, `--codex`, `--antigravity`, `--agents`, and `--all`; ChatGPT Web usage is documented in `README.md` (`not measured (ChatGPT Web)` / `guess · synthetic`).
- **`test/fixture-app/`** is the dogfood target (marketing page, list with bulk action, assistant flow with planted debt). Run from a scratch copy so `ux/` never lands here.

## Release status
- **2.0.0 – 2.2.0**: Core Lean/Full/Map/Audit/UI modes, parallel explorers, blind human/agent reviews (`review.mjs`), native app & mobile game `feel.mjs`, `styles.mjs` visual system audit. Verified across dogfood runs (support-ticket SaaS fixture, multi-journey CI console map/audits, mobile arcade game, iOS habit tracker) yielding key hardening rules: unique ports and per-slug scratch dirs for parallel builders, isolated Playwright MCP browsers (`--isolated`), real typed-input persistence in prototypes, one-step ask-for-approval beside role refusals, and `Permissions:` facts in `BRIEF.md` so critics don't contradict real authorization code.
- **2.3.0 – 2.4.2**: Five host seams (`host.mjs`, `host.schema.json`), `system` mode (`system.json`, `tokens.mjs`), `implement` mode (`compare.mjs`, `styles.mjs --changed`), `check.mjs` JSON schema validator, `code_dir`, `Blind:` guard enforcement, canvas board seam.
- **2.5.0**: Creative divergence & anti-convergence (`Ambition`, `Thesis / feeling`, Mental-model & Problem-framing levers, mandatory Wild Card explorer, spatial sketch option, `taste.md` Invariants vs Quiet defaults, `Protect:` & `generic / no point of view` in `ux-critic`, `discovery` & `Repeat-use` in `ux-blind-reviewer`, exemplar/cross-domain craft in `ux-researcher`, de-biased Concept/Look asks); generic `strict` design system seam (`DS-EXT`, `ds_extensions`); blind multi-persona walkthrough `panel` mode (`PANEL.md`, `mode: "panel"`).
- **2.5.1**: Public MIT release, multi-harness support (`install.sh --claude|--codex|--antigravity|--agents|--all`, `SKILL.md` harness note), anonymized generic host seam (`host_browser`, `example-host`, `<ds-component>`), `.claude-plugin/icon.png` + author/license/repository metadata passing `claude plugin validate . --profile directory`.
- **Post-2.5.1 docs & hygiene**: Folded `CLAUDE.md` into `HANDOFF.md` so `claude plugin validate . --profile directory` passes with 0 warnings; synced all docs and reference pages (`README.md`, `SKILL.md`, `records.md`, `profiles.md`, `patterns.md`, `eval.md`) with `2.5.0`–`2.5.1` features and removed remaining internal DS examples.

## Editing conventions
- Minimal words: every line must change agent behavior; if not, delete it.
- One home per idea. Formats live in `records.md`; agents inline only what they need, because blind agents can't read files.
- Before pushing, run `./test/run.sh` and `claude plugin validate . --profile directory`.
- Never commit v1 material or generated output (`ux/`, `test/out/`).
