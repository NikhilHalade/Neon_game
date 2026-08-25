# Neon Dash — Prototype v2 (Gameplay Redesign)

Gray-box prototype of an original 2D endless runner. Placeholder geometric graphics only — no final art/audio yet. This build replaces the single-obstacle-jump loop with two-action gameplay (jump + dash), four obstacle types, hand-authored fair patterns, and five difficulty phases.

## Run locally

```bash
npm install
npm run dev
```

Then open the URL Vite prints (typically `http://localhost:5173`).

```bash
npm run build     # production build -> dist/
npm run preview   # serve the production build locally
```

## Deployment

This build is configured with `base: './'` in `vite.config.js`, meaning every asset reference in the built output is relative to `dist/index.html` itself rather than the domain root. That makes `dist/` safe to host at any path — the domain root, a subpath like `/games/neon-dash/`, or even opened directly from disk — with no rebuild or config change required. If a specific host ever needs a different, fixed subpath baked in, change `base` in `vite.config.js` to that literal path (e.g. `'/games/neon-dash/'`) and rebuild.

To deploy: run `npm run build`, then upload the contents of `dist/` (currently ~40KB total) to the target location. No server-side logic is required — it's a fully static site.


## Controls

- **Desktop:** Space / Arrow Up = jump. Shift (either) or X = dash. Escape or P = pause. Backtick (`` ` ``) = toggle debug overlay.
- **Mobile:** Tap the play area = jump. Dedicated amber DASH button (bottom-right) = dash. Pause button top-right.

## What changed from the previous prototype

- **Two core actions:** jump (unchanged physics) and a new **dash** — 0.32s duration, 1.7s cooldown, grants full invulnerability/phase-through while active, with a small input-buffer so a jump pressed mid-dash isn't dropped.
- **Four obstacle types** instead of one: `GROUND` (jump over), `TALL` (jump over with less clearance margin — timing matters more), `OVERHEAD` (jumping into it kills you — stay grounded, or dash if you're already airborne), `LASER` (full-height barrier, can only be passed by dashing through it).
- **Curated patterns, not raw random spawns.** Ten hand-authored sequences (`js/patterns.js`) combine obstacle types with specific timing gaps — solo teaching patterns, two-obstacle combos, and later multi-obstacle chains.
- **Five difficulty phases** gated by survival time (0–15s / 15–30s / 30–60s / 60–90s / 90s+), each unlocking a wider pattern pool and a higher speed ceiling.
- **Near-miss + combo scoring.** Clearing an obstacle with less than 26px of vertical gap (or dashing through one) triggers "NEAR MISS! +25", "+50" at combo ×2, "+75" at ×3, etc. A comfortable, non-close clearance resets the combo.
- **Death reason on the game-over screen** — tells you what killed you and how to avoid it next time.
- **Debug overlay** (backtick key): hitboxes for player + obstacles, current speed, current phase, active pattern ID, dash cooldown remaining, current near-miss combo. Off by default.

## How difficulty works

`js/difficulty.js` resolves the current phase from elapsed survival time, and computes speed as `min(phase.speedCap, BASE_SPEED + elapsed*RAMP)` — so speed ramps continuously but is capped per phase, and the cap only increases across phases (no discontinuities). Each phase in `js/config.js` (`CONFIG.PHASES`) defines its speed cap, its pattern pool, and the rest-gap range between patterns. Later phases pick from pools that include more obstacle types and combos, and use shorter rest gaps between patterns — difficulty comes from pattern complexity and reduced downtime, not from obstacles becoming individually unfair.

## How obstacle patterns work

Patterns are defined in `js/patterns.js` as a sequence of `{type, delay}` steps, where `delay` is the number of seconds after the *previous* obstacle spawns. Because that delay is time-based rather than distance-based, the reaction gap a player experiences stays constant regardless of current speed — this is the core fairness mechanism. Every step's delay is checked against `CONFIG.MIN_REACTION_SEC[requiredAction]` (jump: 0.65s, jump-precise: 0.85s, stay-low: 0.55s, dash: 0.6s) **at module load time**, so an unfair pattern throws immediately in dev rather than shipping silently.

Patterns implemented: solo `GROUND` (A), two spaced `GROUND`s (B), `GROUND`→`TALL` precision (C), `TALL`→`OVERHEAD` land-then-stay-low (D), solo `OVERHEAD` (E), solo `LASER` (F), `GROUND`→`LASER` save-your-dash (G), `OVERHEAD`→`GROUND` transition (H), triple `GROUND`/`GROUND`/`TALL` (I), `LASER`→`OVERHEAD` (J).

## How dash works

`Player.dash()` in `js/player.js` starts a 0.32s window where `isDashing = true`; `game.js` skips collision checks entirely while that flag is set, so the player phases through anything. Cooldown is 1.7s from the moment dash is triggered (not from when it ends), so it can't be spammed but recovers quickly enough to matter within a pattern. Visual feedback: player flashes amber/gold with a trailing afterimage and a brighter glow. A HUD meter (bottom-left) fills as the cooldown recovers.

## How near-miss works

Each obstacle tracks the minimum vertical gap observed between its hitbox and the player's hitbox while their horizontal ranges overlap. Once the obstacle fully passes the player without a collision having occurred, that minimum gap is checked against a 26px threshold — under threshold triggers the near-miss popup and combo increment (`js/game.js`, `_processNearMiss`); at or above it, the combo resets. A successful dash-through registers as gap `0` (the tightest possible reading), which correctly rewards well-timed dashing through a `LASER`.

## How fairness is enforced

Every obstacle type declares a `requiredAction` and every pattern step's delay is validated against that action's minimum reaction time at load time (see above). Geometry was checked numerically to confirm intent: `GROUND` gives ~0.70s of clearance out of a 0.708s jump arc (very forgiving, Phase 1 appropriate); `TALL` gives ~0.59s (tighter, requires better jump timing, still not a pixel-perfect trap); `OVERHEAD`'s hazard zone genuinely intersects the jump arc's apex (jumping into it is lethal by design) while leaving a comfortable ~112px gap for a grounded player; `LASER` cannot be jumped at all (spans full height) and requires a dash. No obstacle relies on raw per-frame randomness — spawns come only from the curated pattern list.

## Debug mode

Press backtick (`` ` ``) at any time during a run to toggle the overlay: player/obstacle hitboxes drawn directly on canvas, plus a panel showing live speed, phase, active pattern ID, dash cooldown, and near-miss combo. Press again to hide. Off by default, resets to off on reload.

## What's intentionally NOT here yet

Final art, music/SFX, particles, ads, CrazyGames/Poki SDKs, analytics, backend, login, leaderboards, multiple characters/skins, power-ups, multiple environments, complex menus, achievements, coins/shop, story.

## How to test this version

1. Play several runs and see if you can *explain out loud* why you died each time — the death-reason line on the game-over screen should match your own read of what happened.
2. Try to bait near-misses deliberately (jump obstacles as late as feels safe, stay low under `OVERHEAD` until the last moment) and confirm the combo escalates as expected.
3. Deliberately spam dash to confirm the cooldown actually blocks re-use (watch the HUD meter / debug panel's `dash cd`).
4. Turn on debug mode and watch which pattern ID is currently active — confirm it matches what you're seeing on screen, and that hitboxes look fair relative to the drawn sprites.
5. Play past 90s if you can, to see Phase 5's denser patterns.
6. The big-picture question: does deciding "jump or dash, and when" actually feel like a decision now, or does it still feel like one repetitive input?

## Project structure

```
index.html
css/style.css        - UI/layout/responsive styling, dash meter, near-miss popups, debug panel
js/config.js          - every tunable number: physics, dash, obstacle types, phases, near-miss
js/main.js            - canvas setup/scaling, fixed-timestep loop, input/UI wiring
js/game.js            - state machine, world update, collision, near-miss/combo, debug hooks
js/player.js          - player physics, jump, dash state + input buffering
js/obstacle.js         - Obstacle class supporting all four types + type-specific rendering
js/patterns.js         - curated pattern definitions, fairness validation, PatternSpawner
js/difficulty.js       - phase resolution + speed ramp from survival time
js/input.js             - keyboard/mouse/touch -> abstract actions (jump, dash, pause, debug)
js/ui.js                - DOM overlay screens, dash meter, near-miss popups, debug panel
js/storage.js           - localStorage high score persistence
js/audio.js             - placeholder audio interface (muted, no assets)
js/monetization.js      - empty-shell ad/analytics interface (no-op)
```
