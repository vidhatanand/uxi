# Tidewater — fixture app for dogfooding uxi

A tiny support-ticket SaaS, static HTML, no build. Used as the dogfood target codebase for `uxi` runs (copy to a scratch folder first so `ux/` output never lands in this repo).

Run: `python3 -m http.server 4500` from this folder → http://localhost:4500/

- `index.html` — marketing page
- `app/tickets.html` — ticket list with a bulk action
- `app/assistant.html` — "Assistant drafts replies" task flow
- `app/app.js`, `app/styles.css` — fixtures, state, tokens

Contains deliberate UX debt so Scan has something to find.
