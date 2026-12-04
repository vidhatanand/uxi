# Feel — native app and game profiles

Read with taste.md. Phone prototypes are web; these make them behave like the device. Label what is only *represented* (gestures the OS owns, haptics, system sheets). Principles, not components: a concept may break one if it names why.

**Response.** Every touch answers within 100ms (pressed state, optimistic change); longer work shows progress where the finger is. Measure it: `feel.mjs`. Reversible actions are optimistic; confirm only what can't be undone.
**Hands.** The main action sits in the thumb's reach; destructive ones don't. Targets ≥44pt with gaps, so a miss hits nothing harmful. One hand, portrait first; landscape when the content wants it (video, games).
**Gestures.** A shortcut, never the only way: each has a visible control. Teach it once, in context. Don't fight the system's back-swipe, pull-to-refresh, or home indicator.
**Space and motion.** One spatial model: screens push in from where they live and return there; sheets rise and dismiss down. Motion follows the finger during a gesture, carries its velocity, can be interrupted, 150–300ms otherwise. Reduced motion: crossfade.
**Platform.** Follow the platform the brief names (Apple HIG or Material 3): tab bar vs navigation bar, sheets, back behaviour, system type unless the brand overrides. Cross-platform: one per prototype, stated. Content clears the notch and home indicator (`viewport-fit=cover`, `env(safe-area-inset-*)`).
**System moments** (represented). Ask for a permission after its value is clear, with a pre-prompt saying why; denial has a working path. A notification opens the exact state it names, even from a cold start. The keyboard never covers the field, and fits it (email, number). A call, lock, or app switch resumes exactly where the person was. Offline: say what works, queue the rest, never lose input.
**Haptics** (represented): a map — selection light, commit medium, failure distinct — and never without a visible change.
**Games.**
- The core loop first: input → immediate feedback (motion, sound, particles, screen response) → outcome → next try, in under 30 seconds. Build it before any menu.
- Teach by playing: the first 60 seconds need no text you must read.
- Readable challenge: the player can say why they failed; the next try is one tap away.
- Progress comes from skill, not grind; currencies are few and plain.
- Sessions end at a natural stop, progress saved, no guilt.
- Manipulative retention is a blocker: fake timers, streak guilt, loot-box pressure, pay-to-skip walls, confusing currencies.

Sources: Apple Human Interface Guidelines · Material Design 3.
