# Tidewater — fixture app for dogfooding uxi

A tiny support-ticket SaaS, static HTML, no build. Used as the target codebase for `/uxi:design` runs.

Run: `python3 -m http.server 4500` from this folder → http://localhost:4500/

- `index.html` — marketing page
- `app/tickets.html` — ticket list with a bulk action
- `app/assistant.html` — "Assistant drafts replies" task flow
- `app/app.js`, `app/styles.css` — fixtures, state, tokens

Contains deliberate UX debt so Scan has something to find.
