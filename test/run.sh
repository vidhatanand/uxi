#!/usr/bin/env sh
# Regression test for the scripts and the guard. Needs Node 18+ and Playwright.
set -e
cd "$(dirname "$0")/.."
OUT=test/out; rm -rf "$OUT"; mkdir -p "$OUT"
node skills/design/scripts/serve.mjs test/fixture 4399 > "$OUT/serve.log" 2>&1 & PID=$!
trap 'kill $PID 2>/dev/null' EXIT
sleep 1
node skills/design/scripts/shoot.mjs "$OUT/shots" http://localhost:4399/bad.html http://localhost:4399/good.html
fail=0
check() { if grep -q "$2" "$OUT/shots/report.md"; then echo "ok   $1"; else echo "FAIL $1"; fail=1; fi; }
check "overflow at 390"       "Horizontal overflow: page is"
check "unnamed control"       "no accessible name"
check "low contrast"          "Contrast 1.9"
check "small target"          "Target 16x16px"
check "placeholder-only label" "Placeholder used as the only label"
check "missing alt"           "Image without alt"
check "heading jump"          "Heading jumps h1"
check "focus indicator"       "No visible focus indicator"
check "console error"         "planted console error"
check "clean page is clean"   "| 02-good-html | 1280 | 0 | 0 | 0 |"
deny() { r=$(echo "$2" | node hooks/guard.mjs); case "$r" in *deny*) [ "$3" = deny ] && echo "ok   $1" || { echo "FAIL $1"; fail=1; };; *) [ "$3" = allow ] && echo "ok   $1" || { echo "FAIL $1"; fail=1; };; esac; }
deny "guard: blind file://"        '{"agent_type":"ux-blind-reviewer","tool_name":"mcp__playwright__browser_navigate","tool_input":{"url":"file:///p/ux/x/BRIEF.md"}}' deny
deny "guard: blind prototype ok"   '{"agent_type":"ux-blind-reviewer","tool_name":"mcp__playwright__browser_navigate","tool_input":{"url":"http://localhost:4321/#/a"}}' allow
deny "guard: explorer sibling"     '{"agent_type":"uxi:ux-explorer","tool_name":"Read","tool_input":{"file_path":"/p/ux/x/concepts/B.md"}}' deny
deny "guard: explorer brief ok"    '{"agent_type":"ux-explorer","tool_name":"Read","tool_input":{"file_path":"/p/ux/x/BRIEF.md"}}' allow
LOGF=$OUT/guard.log; echo '{"agent_type":"ux-explorer","tool_name":"Read","tool_input":{}}' | UXI_GUARD_LOG=$LOGF node hooks/guard.mjs >/dev/null; grep -q ux-explorer "$LOGF" && echo "ok   guard: UXI_GUARD_LOG" || { echo "FAIL guard: UXI_GUARD_LOG"; fail=1; }
deny "guard: main thread ok"       '{"tool_name":"Read","tool_input":{"file_path":"/p/ux/x/concepts/B.md"}}' allow
node skills/design/scripts/feel.mjs "$OUT/feel" http://localhost:4399/feel.html --tap='#fast' >/dev/null
node skills/design/scripts/feel.mjs "$OUT/feel" http://localhost:4399/feel.html --tap='text=Slow' >/dev/null
grep -q "| fast | [0-9]*ms | ok |" "$OUT/feel/feel.md" && echo "ok   feel: fast tap ok" || { echo "FAIL feel: fast tap"; fail=1; }
grep -q "| text-slow | [0-9]*ms | block: response over 200ms |" "$OUT/feel/feel.md" && echo "ok   feel: slow tap flagged" || { echo "FAIL feel: slow tap"; fail=1; }
node skills/design/scripts/feel.mjs "$OUT/feel" http://localhost:4399/feel.html --drag=60,300,300,450 --tap="#fast" --name=steer >/dev/null
grep -q "| steer | [0-9]*ms | ok | 0 of" "$OUT/feel/feel.md" && echo "ok   feel: drag measured" || { echo "FAIL feel: drag"; fail=1; }
node skills/design/scripts/styles.mjs "$OUT/styles" http://localhost:4399/drift.html --src=test/fixture >/dev/null
grep -q "^\*\*button\*\*: 2 variant" "$OUT/styles/styles.md" && echo "ok   styles: button variants counted" || { echo "FAIL styles: variants"; fail=1; }
grep -q "rgb(59, 91, 219) · 1 · 1 · OFF" "$OUT/styles/styles.md" && echo "ok   styles: off-token color flagged" || { echo "FAIL styles: off-token"; fail=1; }
grep -q "drift.html:8" "$OUT/styles/styles.md" && echo "ok   styles: source literal found" || { echo "FAIL styles: literal"; fail=1; }
node skills/design/scripts/shoot.mjs "$OUT/phone" http://localhost:4399/good.html --device=phone >/dev/null
[ -f "$OUT/phone/01-good-html@390p.png" ] && echo "ok   shoot: phone-true pass" || { echo "FAIL shoot: phone-true pass"; fail=1; }
rc=0; node skills/design/scripts/review.mjs >/dev/null 2>&1 || rc=$?; [ $rc -eq 2 ] && echo "ok   review.mjs usage" || { echo "FAIL review.mjs usage"; fail=1; }
ok() { if [ "$2" = 0 ]; then echo "ok   $1"; else echo "FAIL $1"; fail=1; fi; }
has() { printf '%s' "$2" | grep -q -- "$3"; ok "$1" $?; }
# Host file: absent → defaults; an example host resolves; a bad one is refused with its errors.
has "host: no file → standalone"  "$(UXI_HOST=$OUT/none.json node skills/design/scripts/host.mjs)" '"name": "standalone"'
EX=test/records/host-example.json
has "host: example host resolves" "$(UXI_HOST=$EX node skills/design/scripts/host.mjs)" '"runner": "agents"'
has "host: capture default local"  "$(UXI_HOST=$OUT/none.json node skills/design/scripts/host.mjs)" '"capture": "local"'
has "host: capture by browser"     "$(UXI_HOST=$EX node skills/design/scripts/host.mjs)" '"sessions": "shared"'
has "host: code_dir read-only path"   "$(UXI_HOST=$EX node skills/design/scripts/host.mjs)" '"code_dir": "/work/checkouts/shop"'
rc=0; r=$(UXI_HOST=test/records/host-bad.json node skills/design/scripts/host.mjs 2>&1) || rc=$?
[ $rc -eq 2 ] && printf '%s' "$r" | grep -q 'not one the reviewer agents list' && printf '%s' "$r" | grep -q 'colour: not allowed'; ok "host: bad file refused" $?
printf '{"v":1,"browser":{"kind":"host","server":"host_browser","capture":"browser","sessions":"shared"},"review":{"runner":"agents"},"prototypes":{"kind":"canvas","dir":"ux/canvas","commands":{"push":"true"}}}' > $OUT/host-min.json
UXI_HOST=$OUT/host-min.json node skills/design/scripts/host.mjs >/dev/null; ok "host: agents runner needs no mcp_config, canvas no lint" $?
printf '{"v":1,"browser":{"kind":"host","server":"host_browser"}}' > $OUT/host-proc.json
rc=0; UXI_HOST=$OUT/host-proc.json node skills/design/scripts/host.mjs >/dev/null 2>&1 || rc=$?; [ $rc -eq 2 ]; ok "host: process runner with a host browser needs mcp_config" $?
# Review runners: pinned Playwright by default; the host's browser tools (tester without screenshots); agents runner prints the call.
r=$(UXI_HOST=$OUT/none.json node skills/design/scripts/review.mjs blind $OUT/r.md "who · want · http://localhost:4399/" --dry-run)
printf '%s' "$r" | grep -q '@playwright/mcp@0.0.84' && printf '%s' "$r" | grep -q '"mcp__playwright__\*"'; ok "review: default pins Playwright MCP" $?
r=$(UXI_HOST=$EX node skills/design/scripts/review.mjs agent $OUT/r.md "who · want · https://staging.example.test/" --runner=process --dry-run)
printf '%s' "$r" | grep -q 'mcp__host_browser__browser_snapshot' && ! printf '%s' "$r" | grep -q 'take_screenshot' && printf '%s' "$r" | grep -q 'host-browser-mcp'; ok "review: host browser, tester without screenshots" $?
r=$(UXI_HOST=$EX node skills/design/scripts/review.mjs blind $OUT/r.md "who · want · https://staging.example.test/" --device="iPhone 15")
printf '%s' "$r" | grep -q '"subagent_type":"uxi:ux-blind-reviewer"' && printf '%s' "$r" | grep -q 'Device: iPhone 15' && printf '%s' "$r" | grep -q '"run_in_background":false'; ok "review: agents runner prints the Agent call" $?
# Guard with a host browser and blind paths (host file and BRIEF).
P=$OUT/proj; mkdir -p $P/ux/one $P/web/src/legacy $P/web/src/pages; cp $EX $P/ux/uxi-host.json; printf 'Blind: app/old, docs/screens\n' > $P/ux/one/BRIEF.md
g() { printf '{"agent_type":"%s","tool_name":"%s","cwd":"%s","tool_input":%s}' "$1" "$2" "$PWD/$P" "$3"; }
deny "guard: host browser file://"      "$(g ux-blind-reviewer mcp__host_browser__browser_navigate '{"url":"file:///etc/hosts"}')" deny
deny "guard: host origin allowed"       "$(g uxi:ux-blind-reviewer mcp__host_browser__browser_navigate '{"url":"https://staging.example.test/app"}')" allow
deny "guard: other origin denied"       "$(g uxi:ux-agent-tester mcp__host_browser__browser_navigate '{"url":"https://evil.example/"}')" deny
deny "guard: canvas.json denied"        "$(g ux-blind-reviewer mcp__host_browser__browser_navigate '{"url":"https://staging.example.test/canvas.json"}')" deny
deny "guard: blind path (host) explorer" "$(g uxi:ux-explorer Read '{"file_path":"'"$PWD/$P"'/web/src/legacy/Old.tsx"}')" deny
deny "guard: blind glob (host)"         "$(g uxi:ux-builder Read '{"file_path":"web/src/pages/Home.tsx"}')" deny
deny "guard: blind glob stays shallow"  "$(g uxi:ux-builder Read '{"file_path":"web/src/pages/sub/Home.tsx"}')" allow
deny "guard: blind path (BRIEF) builder" "$(g uxi:ux-builder Bash '{"command":"cat app/old/list.html"}')" deny
deny "guard: blind Glob under path"     "$(g uxi:ux-explorer Glob '{"path":"docs/screens","pattern":"**/*.png"}')" deny
deny "guard: builder elsewhere ok"      "$(g uxi:ux-builder Write '{"file_path":"ux/one/proto/v1/index.html"}')" allow
deny "guard: critic unaffected"         "$(g uxi:ux-critic Read '{"file_path":"web/src/legacy/Old.tsx"}')" allow
# Records: schemas accept the examples and refuse the bad ones; ship's tokens and components cross-checked against system.json.
node skills/design/scripts/check.mjs test/records/findings.json test/records/ship.json test/fixture/system.json >/dev/null && node skills/design/scripts/check.mjs $EX --schema=host >/dev/null; ok "check: findings, ship, system, host valid" $?
rc=0; r=$(node skills/design/scripts/check.mjs test/records/findings-bad.json test/records/ship-bad.json) || rc=$?
[ $rc -eq 1 ] && printf '%s' "$r" | grep -q 'duplicate id U1' && printf '%s' "$r" | grep -q 'missing fix' && printf '%s' "$r" | grep -q 'space.9 is not in' && printf '%s' "$r" | grep -q 'Sheet has no card'; ok "check: bad records refused" $?
# Design system: export to CSS, and styles.mjs measured against system.json.
r=$(node skills/design/scripts/tokens.mjs test/fixture/system.json css)
printf '%s' "$r" | grep -q -- '--color-accent: #00aa66;' && printf '%s' "$r" | grep -q -- '--typography-label-font-size: 14px;' && printf '%s' "$r" | grep -q '\[data-theme="dark"\]'; ok "tokens: css export with dark" $?
node skills/design/scripts/tokens.mjs test/fixture/system.json tailwind | grep -q '"accent": "var(--color-accent)"'; ok "tokens: tailwind export" $?
node skills/design/scripts/styles.mjs "$OUT/sys" http://localhost:4399/drift.html --tokens=test/fixture/system.json >/dev/null
grep -q "rgb(0, 170, 102) · 1 · 1 · color.accent" "$OUT/sys/styles.md" && grep -q "rgb(119, 119, 119) · 1 · 1 · OFF" "$OUT/sys/styles.md" && grep -q "14px · .* · typography.label.fontSize" "$OUT/sys/styles.md"; ok "styles: measured against system.json" $?
curl -s -o /dev/null -w '%{http_code}' http://localhost:4399/canvas.json | grep -q 404; ok "serve: canvas.json refused" $?
# Implement mode's checks: the seam, build vs prototype, new-code literals, the rendered system sheet, ship.json's gate.
has "host: implementation default uxi" "$(UXI_HOST=$OUT/none.json node skills/design/scripts/host.mjs)" '"kind": "uxi"'
has "host: implementation by host"     "$(UXI_HOST=$EX node skills/design/scripts/host.mjs)" '"note": "An approved board'
for d in a b; do node skills/design/scripts/shoot.mjs "$OUT/cmp-$d" http://localhost:4399/good.html >/dev/null; done
node skills/design/scripts/shoot.mjs "$OUT/cmp-c" http://localhost:4399/bad.html >/dev/null
node skills/design/scripts/compare.mjs "$OUT/cmp-ab" "$OUT/cmp-a" "$OUT/cmp-b" >/dev/null
grep -q "| 01@390 | 390 | 0.00% | .* | ok |" "$OUT/cmp-ab/compare.md" && [ -f "$OUT/cmp-ab/01@1280.png" ]; ok "compare: same build matches" $?
node skills/design/scripts/compare.mjs "$OUT/cmp-ac" "$OUT/cmp-a" "$OUT/cmp-c" >/dev/null
grep -q "| 01@1280 | 1280 | .* | differs |" "$OUT/cmp-ac/compare.md"; ok "compare: different build differs" $?
node skills/design/scripts/compare.mjs "$OUT/cmp-as" "$OUT/cmp-a" "$OUT/shots" >/dev/null
grep -q "| 02@390 | 390 | — | no prototype shot | missing |" "$OUT/cmp-as/compare.md"; ok "compare: missing pair named" $?
R=$OUT/repo; mkdir -p $R && git -C $R init -q && printf '.old { color: #123456; }\n' > $R/old.css && git -C $R add old.css && git -C $R -c user.email=t@t -c user.name=t commit -qm base
printf '.new { color: #abcdef; }\n' > $R/new.css
node skills/design/scripts/styles.mjs "$OUT/chg" http://localhost:4399/drift.html --src=$R --changed=HEAD >/dev/null
grep -q "new.css: 1" "$OUT/chg/styles.md" && ! grep -q "old.css" "$OUT/chg/styles.md"; ok "styles: --changed scans only new code" $?
r=$(node skills/design/scripts/tokens.mjs test/fixture/system.json sheet)
printf '%s' "$r" | grep -q 'background:var(--color-accent)' && printf '%s' "$r" | grep -q '<h3>Button</h3>' && printf '%s' "$r" | grep -q '<code>onClick</code>'; ok "tokens: rendered system sheet" $?
rc=0; r=$(node skills/design/scripts/check.mjs test/records/ship-impl-bad.json) || rc=$?
[ $rc -eq 1 ] && printf '%s' "$r" | grep -q 'branch: "main" is not allowed' && printf '%s' "$r" | grep -q 'complete, but blind review stuck' && printf '%s' "$r" | grep -q 'off-token values in the new code'; ok "check: implementation gaps refuse complete" $?
# 2.5.0: strict design system seam, DS-EXT in ship.json, panel mode in findings.json, creativity prompt contracts.
printf '{"v":1,"design_system":{"kind":"strict","name":"acme-ds","rules":"AGENT-RULES.md","lint":"npx ds-cli lint","review":"npx ds-cli review","propose":"npx ds-cli propose"}}' > $OUT/host-strict.json
has "host: strict design system valid" "$(UXI_HOST=$OUT/host-strict.json node skills/design/scripts/host.mjs)" '"kind": "strict"'
printf '{"v":1,"design_system":{"kind":"strict"}}' > $OUT/host-strict-bad.json
rc=0; r=$(UXI_HOST=$OUT/host-strict-bad.json node skills/design/scripts/host.mjs 2>&1) || rc=$?
[ $rc -eq 2 ] && printf '%s' "$r" | grep -q 'kind strict needs name or rules'; ok "host: strict without name/rules refused" $?
node -e "const fs=require('fs');const s=JSON.parse(fs.readFileSync('test/records/ship.json','utf8'));s.ds_extensions=['x-run-timeline'];s.screens[0].ds_extensions=['x-run-timeline'];fs.writeFileSync('$OUT/ship-dsext.json',JSON.stringify(s,null,2));"
node skills/design/scripts/check.mjs "$OUT/ship-dsext.json" >/dev/null; ok "check: ship.json accepts ds_extensions" $?
node -e "const fs=require('fs');const f=JSON.parse(fs.readFileSync('test/records/findings.json','utf8'));f.mode='panel';fs.writeFileSync('$OUT/findings-panel.json',JSON.stringify(f,null,2));"
node skills/design/scripts/check.mjs "$OUT/findings-panel.json" >/dev/null; ok "check: findings.json accepts panel mode" $?
grep -q "Invariants (never break)" skills/design/reference/taste.md && grep -q "Quiet defaults" skills/design/reference/taste.md; ok "taste: separates invariants from quiet defaults" $?
grep -q "Wild card" agents/ux-explorer.md && grep -q "DS-EXT" agents/ux-explorer.md; ok "explorer: has wild card and DS-EXT" $?
grep -q "\*\*Protect\*\*" agents/ux-critic.md && grep -q "generic / no point of view" agents/ux-critic.md; ok "critic: has Protect and generic check" $?
grep -q "\*\*Repeat-use\*\*" agents/ux-blind-reviewer.md && grep -q "discovery" agents/ux-blind-reviewer.md; ok "reviewer: has repeat-use and discovery" $?
grep -q "## Panel" skills/design/SKILL.md && grep -q "## PANEL.md" skills/design/reference/records.md; ok "skill/records: panel mode documented" $?
# Multi-harness installers: codex, agents, antigravity
./install.sh --codex "$OUT/inst-codex" >/dev/null && grep -q "^name: uxi$" "$OUT/inst-codex/SKILL.md" && [ -f "$OUT/inst-codex/scripts/host.mjs" ] && [ -f "$OUT/inst-codex/agents/ux-explorer.md" ]; ok "install: --codex bundle" $?
./install.sh --agents "$OUT/inst-agents" >/dev/null && grep -q "^name: uxi$" "$OUT/inst-agents/SKILL.md" && [ -f "$OUT/inst-agents/reference/taste.md" ]; ok "install: --agents bundle" $?
./install.sh --antigravity "$OUT/inst-agy" >/dev/null && grep -q '"name": "uxi"' "$OUT/inst-agy/plugin.json" && grep -q "subagent: true" "$OUT/inst-agy/agents/ux-explorer.md" && [ -f "$OUT/inst-agy/assets/icon.png" ]; ok "install: --antigravity plugin" $?
# Consistency: guard patterns vs agent names vs hooks.json matcher vs plugin validate
for a in ux-blind-reviewer ux-agent-tester ux-explorer; do
  grep -q "^name: $a$" agents/$a.md && grep -q "${a#ux-}" hooks/guard.mjs && echo "ok   guard knows $a" || { echo "FAIL guard/agent name $a"; fail=1; }
done
for t in Read Grep Glob Bash Edit Write mcp__playwright__browser_navigate mcp__host_browser__browser_navigate; do
  grep -q "\"matcher\": \"[^\"]*$t" hooks/hooks.json && echo "ok   hooks.json matches $t" || { echo "FAIL hooks.json misses $t"; fail=1; }
done
for t in navigate click type snapshot take_screenshot; do grep -q "^tools:.*mcp__host_browser__browser_$t" agents/ux-blind-reviewer.md; ok "reviewer lists host_browser $t" $?; done
for t in navigate click type snapshot; do grep -q "^tools:.*mcp__host_browser__browser_$t" agents/ux-agent-tester.md; ok "tester lists host_browser $t" $?; done
! grep -q "^tools:.*mcp__host_browser__browser_take_screenshot" agents/ux-agent-tester.md; ok "tester has no host screenshot" $?
grep -q "ux-guard.mjs" agents/ux-builder.md; ok "builder has the guard hook (copy install)" $?
if command -v claude >/dev/null; then claude plugin validate . --profile directory >"$OUT/validate.log" 2>&1 && echo "ok   plugin validate (directory)" || { echo "FAIL plugin validate (see $OUT/validate.log)"; fail=1; }; fi
exit $fail
