# Style contract (game-ui-workflow, step 2) — draft, awaiting the owner

Read from `app/src/app/globals.css` on 2026-11-24. The look stays as it is (dark, gilded, film-like); this contract
only fixes it in writing and closes the drift found in the audit.

## Colours (the only ones a screen may use)

| Token | Value | For |
|---|---|---|
| `--bg` | `#050507` | the page behind everything |
| `--ink` | `#e8e4dc` | body text |
| `--dim` | `#9a948a` | secondary text (never on a busy picture without a scrim) |
| `--accent` (gold) | `#c9a24a` | the one main action, active states, the thread |
| `--gold-light` | `#d9c8a0` | speaker names, labels |
| `--gold-glow` / `--gold-wash` | gold at 35% / 10% | glows and button fills |
| `--scrim` | black at 55% | behind any text on a picture |
| `--danger` | `#e0483a` | refusals, errors |

Found in use today: about 25 more hex colours (cream and gold shades such as #e6dcc4, #efe4c8, #f6dc96, #fff6da).
They fold into the tokens above when a screen is next touched.

## Type

Display: Cormorant Garamond (titles, names). Body: Georgia serif.
Sizes: **4 steps only** — small 0.78rem (labels), body 0.95rem, large 1.15rem (the newest line), title 2rem+.
Found today: 28 different sizes between 0.7rem and 1.15rem.

## Shape and touch

Buttons 44 px tall or more (Apple and Google's minimum touch size). Radii: round (999px) for buttons and pills,
10px for cards and panels, 50% for icon buttons. Found today: 10 radii (1, 2, 3, 4, 6, 8, 10, 12 px, 999px, 50%).

## Motion

Taps 0.18s ease; panels and cards entering 0.3s `--ease-page`; ambient loops 2.4s. Nothing sways, shakes or pushes in
where she presses buttons. `prefers-reduced-motion`: entrances become fades and loops stop.

## Layers (bottom to top)

Picture → animated overlay (sparks, mist) → scrim → words and offers → HUD buttons (eye, full screen, sound, menu) →
toasts → menu → the wait thread. Every overlay is a direct child of `.stage`, so the eye button hides it.
