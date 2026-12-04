# Taste

The bar: a sharp designer would ship it without apology. Specific, coherent, obviously made for this product and these people.

## Principles
1. **One job per state.** Name it in five words. If you can't, it's two states, or none.
2. **Content first.** Design with real data: real names, realistic lengths, the empty case, the one case, the 10,000 case, the very long string. Lorem ipsum and "Acme / John Doe" hide every real problem.
3. **Hierarchy through size, weight, and space** before color, boxes, borders, or icons. Remove a container before adding one.
4. **Density follows frequency.** Daily tools: dense, quiet, keyboard-first. Once-a-year flows: spacious, guided, reassuring.
5. **Coherent aesthetic thesis.** Either quiet craft with one signature move, or a bold system-wide material, typographic, or kinetic language — never unmotivated decoration. Every visual break from convention earns its keep.
6. **Honest states.** Never show "Saved", "Done", or a number you can't stand behind.

## Visual system
When the product uses a **strict design system** (named in BRIEF), follow its tokens, components, and theming/look dials rather than overriding them. Otherwise, split invariants from quiet defaults:

### Invariants (never break)
- **Legibility & contrast**: text contrast ≥ 4.5:1; large text and UI boundaries ≥ 3:1. Never color as the only signal. Prose 45–75 characters per line, readable line-height. Tabular numerals in tables. Dark mode is its own palette, not an inversion.
- **Responsive & touch**: design 390px and 1280px both. Reflow, don't shrink. Touch targets ≥ 44px; nothing interactive under 24px.
- **Motion & access**: motion explains state/origin and never blocks input. Always ship a `prefers-reduced-motion` path.
- **Icons**: one consistent set and stroke weight. Label them unless universal (close, search, menu).

### Quiet defaults (use only when neither a strict design system nor a bolder thesis overrides them)
When a concept or expressive profile intentionally breaks a quiet default, **name the break** so critics judge whether it lands instead of reverting it.
- **Spacing**: 4px base; 4 · 8 · 12 · 16 · 24 · 32 · 48 · 64. Gaps inside a group are clearly smaller than gaps between groups (about 2×).
- **Type**: one family (+ mono for code/data or display face for character). 5–6 sizes on a ~1.2 ratio. UI body 14–16px, reading 16–18px. Line-height 1.4–1.6 body, 1.1–1.25 headings.
- **Color**: neutral base + one accent for action and selection + semantic colors for meaning.
- **Shape & elevation**: one radius scale (e.g. 4 / 8 / 12). Shadows only for elevation that matters: menus, popovers, dialogs.
- **Alignment**: few edges, shared baselines. Numbers right-aligned, text left.
- **Motion**: 120–250ms, ease-out entering, ease-in leaving.

## Interaction
- **Labels predict outcomes**: verb + object + scope. "Archive 3 projects", not "OK".
- **Show the consequence before the commitment.** Preview beats describe beats warn.
- **Undo beats confirm.** Confirm only what's irreversible and consequential, and name exactly what will be lost.
- **Feedback** within 100ms. Progress for anything over 1s. Over 10s, let them leave and come back.
- **Defaults are decisions.** Pick a good one, show it, make it easy to change.
- **Forms**: one column, labels above, validate on blur, errors beside the field, never clear input on error.
- **Keyboard**: everything reachable, focus always visible. Pro tools get shortcuts and a command palette.
- **Empty states** lead to the first useful action with an example, not an illustration and a paragraph.
- **Errors** say what happened, what it affects, and what to do now, in the user's words, where the problem is.
- **Every state has a URL.** Back works. Refresh doesn't lose work.

## Copy
- The user's words, not the schema's. If a term needs a tooltip, it's probably the wrong term.
- Front-load the point. Cut repetition; never cut the consequence, the scope, or the caveat.
- Sentence case. Numerals. Specifics: "3 drafts", "in 2 minutes".
- No exclamation marks in system copy, no "Oops", no fake urgency, no invented social proof.
- Tone by moment: calm in errors, brief in routine, warm at firsts, expressive only where the brief wants character.
- Buttons: 3 words or fewer. Headings say what the page does. Helper text answers the question the person is about to ask.

## The AI-generated look — reject on sight
- Gradient hero + three feature cards + everything centered.
- Cards inside cards; a border on every element; shadow soup; everything heavily rounded.
- Default indigo-violet gradients; glassmorphism without reason; emoji as icons.
- KPI-tile dashboards that support no decision.
- Five equal-weight buttons; everything "primary".
- Filler copy: "Unlock the power of…", "Seamlessly", "Supercharge your workflow".
- A chat bubble as the entire agent experience.
- Toasts for critical information; tooltips hiding essential information; a modal on a modal.
- Uniform fake data: every name the same length, every status green.
- Interchangeable safe-SaaS minimalism with no point of view when the brief asked for distinctiveness or character.

## Proposing visual directions (the Look question)
Offer 3–4 genuinely different directions derived from the product's character, audience, and any existing brand, not from a preset (under a strict design system, vary its own theming/look dials instead of inventing off-system CSS). Span the risk spectrum (familiar · opinionated · bold). Spec each in one block:
`Name · type (family, scale) · palette (neutral, accent, semantic) · density · shape · motion · signature move · fits when · risk`
Use the option preview for that block. Recommend one without defaulting to a watered-down compromise.

## Critique in two passes
- **5 seconds per screen**: What is this? What's the main thing? What do I do next? If any answer is slow or wrong, that's the finding (for `distinctive` / `category-breaking` ambition, note whether a brief learning moment pays off).
- **5 minutes**: alignment · spacing rhythm · type scale · contrast · color discipline (respecting named breaks or strict DS grammar) · states · copy predicts outcome · longest string · 390px · keyboard path · point of view present (not generic) and nothing shouting without purpose.
