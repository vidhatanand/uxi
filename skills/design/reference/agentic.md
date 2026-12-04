# Designing for humans and agents

Assume four participants:
1. **A human at a screen.**
2. **An agent driving the UI.** It reads the accessibility tree (sometimes screenshots) and clicks.
3. **An agent calling the product directly** through the API, MCP, or CLI.
4. **A human supervising agents.** They delegate, approve, audit, and take over.

A design that only works for the first one is incomplete.

## Principles
1. **One vocabulary, every surface.** Define objects, verbs, and states first (`ACTIONS.md`). The button "Archive project" and the tool `archive_project` share name, scope, preconditions, reversibility, and result. Screens are one view of that vocabulary.
2. **Delegation is a visible, editable contract**: goal · scope (which objects) · authority (which verbs) · limits (budget, blast radius, time) · when to stop and ask.
3. **Plan, act, show the work.** Consequential agent actions get a preview or plan first. Finished work gets a receipt: what changed, where, by whom, why, the evidence, how to undo it.
4. **Approve at the right altitude.** Approve plans and exceptions, not every step. Every approval request is decidable in about 10 seconds: what, why, impact, alternatives, and what happens if it's ignored.
5. **Attribution everywhere.** Every change shows who or what made it (person, named agent, automation) and when. Agent output looks different until a human accepts it.
6. **Honest status.** Queued · running · needs input · done · partial · failed · cancelled. "Done" only when it can be verified; "partial" says what's missing.
7. **Interruptible and resumable.** Pause, stop, take over, change scope, hand back, without duplicate effects. Where someone can't act, name who can and give a one-step ask (with a note), not just text. Actions are idempotent; retries are safe and say so.
8. **Inbox over firehose.** Async agents produce decisions-needed, not notification streams. Group them, rank them, and allow batch approval within an explicit scope.
9. **Calibrated trust.** Show sources and confidence wherever an agent made a judgment. Make verifying one click and correcting cheaper than accepting.
10. **Agent-readable by default; accessibility is agent readiness.** Semantic elements. Accessible names as verb + object. State in the DOM, not only in color, toasts, or canvas. Errors tied to their fields. A URL per object and state. No hover-only or drag-only essential actions. Labels that stay stable across versions.

## Recurring surfaces
Activity log with receipts · plan preview · approval inbox · diff/review view · run status card · scope chips (what the agent may touch) · pause / stop / take over · provenance badge · handoff note (state, evidence, open question, next allowed actions).

## Agent-readiness check (UI)
Using only the accessibility tree, can an agent:
- find the task's entry point from a cold start?
- tell every control's purpose from its accessible name?
- read the current state (selected, disabled, pending, error) without visuals?
- confirm success from the page, not from a vanishing toast?
- recover from an error using what's on the page?
- reach the same state again by URL?
- hand back to the human when the task exceeds its authority?

## Parity check (API · MCP · CLI)
For each verb in `ACTIONS.md`:
- same name and meaning as in the UI
- explicit inputs and preconditions
- a structured result with IDs
- typed errors with a recovery hint
- an idempotency key or a safe retry
- a permission scope that matches the UI

Mark verbs that exist only in the UI or only in the API. Each one is a decision, not an accident.

## Don't
- Treat a chat panel as the agent experience.
- Ask for approval on every step; it trains people to click yes.
- Hide what an agent did inside a summary sentence.
- Mock an API or agent capability without marking it MOCK.
- Read agent success as evidence that humans understand the design.
