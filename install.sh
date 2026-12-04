#!/usr/bin/env sh
# Install uxi for Claude Code, Codex, Antigravity, or any Agent Skills harness (Cursor, Gemini CLI, OpenCode, Windsurf).
# Usage:
#   ./install.sh [project-dir]              Copy into <project>/.claude/ (default: current dir)
#   ./install.sh --claude [project-dir]     Copy into <project>/.claude/
#   ./install.sh --codex [dest-dir]         Install skill bundle into ~/.codex/skills/uxi (or <dest-dir>)
#   ./install.sh --agents [dest-dir]        Install open Agent Skills bundle into ~/.agents/skills/uxi (or <dest-dir>)
#   ./install.sh --antigravity [dest-dir]   Install native Antigravity plugin into ~/.gemini/config/plugins/uxi (or <dest-dir>)
#   ./install.sh --all                      Install globally for Codex, ~/.agents/skills/uxi, and Antigravity
set -e
SRC="$(cd "$(dirname "$0")" && pwd)"

install_claude() {
  DEST="${1:-.}/.claude"
  mkdir -p "$DEST/skills" "$DEST/agents" "$DEST/hooks"
  rm -rf "$DEST/skills/design"
  cp -R "$SRC/skills/design" "$DEST/skills/"
  cp "$SRC"/agents/*.md "$DEST/agents/"
  cp "$SRC/hooks/guard.mjs" "$DEST/hooks/ux-guard.mjs"
  echo "uxi installed for Claude Code in $DEST. Run /design [full|map|ui|system|implement|panel|audit] [brief]. Headless reviews: export UXI_AGENT_PREFIX="
}

install_skill_bundle() {
  LABEL="$1"
  DEST="$2"
  rm -rf "$DEST"
  mkdir -p "$DEST/agents"
  cp -R "$SRC/skills/design/reference" "$DEST/"
  cp -R "$SRC/skills/design/scripts" "$DEST/"
  cp -R "$SRC/skills/design/schemas" "$DEST/"
  cp "$SRC"/agents/*.md "$DEST/agents/"
  node -e '
    const fs = require("node:fs");
    const src = process.argv[1], dest = process.argv[2];
    let text = fs.readFileSync(src, "utf8");
    text = text.replace(/^name:\s*design$/m, "name: uxi");
    text = text.replace(/^allowed-tools:.*\n/m, "");
    text = text.replace(/^argument-hint:.*\n/m, "");
    text = text.replaceAll("${CLAUDE_SKILL_DIR}", dest);
    fs.writeFileSync(dest + "/SKILL.md", text);
  ' "$SRC/skills/design/SKILL.md" "$DEST"
  echo "uxi installed for $LABEL in $DEST (skill name: uxi)."
}

install_antigravity() {
  DEST="${1:-$HOME/.gemini/config/plugins/uxi}"
  SKILL="$DEST/skills/uxi"
  rm -rf "$DEST"
  mkdir -p "$SKILL" "$DEST/agents" "$DEST/assets"
  cp -R "$SRC/skills/design/reference" "$SKILL/"
  cp -R "$SRC/skills/design/scripts" "$SKILL/"
  cp -R "$SRC/skills/design/schemas" "$SKILL/"
  cp "$SRC/README.md" "$DEST/README.md"
  [ -f "$SRC/.claude-plugin/icon.png" ] && cp "$SRC/.claude-plugin/icon.png" "$DEST/assets/icon.png"
  node -e '
    const fs = require("node:fs");
    const path = require("node:path");
    const src = process.argv[1], dest = process.argv[2], skill = process.argv[3];
    const pkg = JSON.parse(fs.readFileSync(path.join(src, ".claude-plugin/plugin.json"), "utf8"));
    fs.writeFileSync(path.join(dest, "plugin.json"), JSON.stringify({
      name: "uxi",
      displayName: "UXI — UX Design Intelligence",
      version: pkg.version,
      description: pkg.description,
      logo: "assets/icon.png",
      author: pkg.author,
      homepage: pkg.homepage,
      repository: pkg.repository,
      suggestedPrompts: [
        "Scan this codebase with uxi and rank the UX journeys to improve",
        "Use uxi to design a new flow grounded in the codebase",
        "Run a uxi blind persona panel on our running app"
      ]
    }, null, 2) + "\n");
    let sk = fs.readFileSync(path.join(src, "skills/design/SKILL.md"), "utf8");
    sk = sk.replace(/^name:\s*design$/m, "name: uxi");
    sk = sk.replace(/^allowed-tools:.*\n/m, "");
    sk = sk.replace(/^argument-hint:.*\n/m, "");
    sk = sk.replaceAll("${CLAUDE_SKILL_DIR}", skill);
    fs.writeFileSync(path.join(skill, "SKILL.md"), sk);
    const toolMap = {
      "ux-explorer": ["read_file"],
      "ux-builder": ["read_file", "edit_file", "write_file", "run_command", "manage_task"],
      "ux-critic": ["read_file", "run_command"],
      "ux-blind-reviewer": ["run_command"],
      "ux-agent-tester": ["read_file", "run_command"],
      "ux-researcher": ["read_file", "search_web"]
    };
    for (const [name, tools] of Object.entries(toolMap)) {
      const raw = fs.readFileSync(path.join(src, "agents", `${name}.md`), "utf8");
      const m = raw.match(/^---\n([\s\S]*?)\n---\n([\s\S]*)$/);
      const desc = (m[1].match(/^description:\s*(.+)$/m) || [])[1] || name;
      const body = m[2].trimStart();
      const out = `---\nname: ${name}\ndescription: ${desc}\nsubagent: true\nmainAgent: false\ntools: [${tools.join(", ")}]\n---\n\n${body}`;
      fs.writeFileSync(path.join(dest, "agents", `${name}.md`), out);
    }
  ' "$SRC" "$DEST" "$SKILL"
  echo "uxi installed for Antigravity plugin in $DEST."
}

case "${1:-}" in
  --claude)      install_claude "$2" ;;
  --codex)       install_skill_bundle "Codex" "${2:-$HOME/.codex/skills/uxi}" ;;
  --agents)      install_skill_bundle "Agent Skills (Codex/Cursor/Gemini CLI/OpenCode)" "${2:-$HOME/.agents/skills/uxi}" ;;
  --antigravity) install_antigravity "$2" ;;
  --all)
    install_skill_bundle "Codex" "$HOME/.codex/skills/uxi"
    install_skill_bundle "Agent Skills" "$HOME/.agents/skills/uxi"
    install_antigravity "$HOME/.gemini/config/plugins/uxi"
    ;;
  *)             install_claude "$1" ;;
esac
