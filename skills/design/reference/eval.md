# Is this better than one good agent?

Measure it before trusting it.

## Lean protocol (an afternoon)
1. Pick 3 briefs in a real codebase: one small change, one multi-step flow, one with an agent participant. Add a marketing page if you build those.
2. **Baseline**: one session, same model and tools, prompt "Design and prototype <brief>. Read the code first. Make it excellent." Same time or token cap.
3. **System**: `/uxi:design <brief>` (or `full`).
4. Strip process notes, randomize the order, and rank the pairs blind (you, plus one other person if possible): which would you ship, and why?
5. Record: blockers found by clicking through, time, tokens, questions asked, and which one you'd ship.

## Ablations (one at a time, same briefs)
No explorers (one concept) · no blind review · no taste.md · no ask checkpoints · lean vs. full.

## Don't count
Self-scores, agreement between agents, word count, number of agents.

Keep a few briefs unseen while tuning prompts; they're your honest test.
