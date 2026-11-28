# NS Design motion

The motion comes from anime key animation, with the drawn effects left out: anticipation, hit, follow-through, settle, done with springs.

## The rules

1. **Springs, not easings,** for anything the hand moves (press, toggle, drag, select). Easings (`--kl-ease-pop`) are only for things that appear on their own: tooltip, modal, toast, and the no-JS fallbacks.
2. **Squash keeps volume.** Flatter means wider: `scaleX = 1 + (1 - scaleY) * wide`. Overshoot above 1 makes it thinner.
3. **Speed makes the stretch.** `springVar` writes `--kl-s` (0..1) from the spring's velocity. CSS uses it to smear (switch knob, tab indicator), so a fast change stretches and a slow one stays round.
4. **Things leave by shrinking, never by fading.** Do not animate opacity.
5. **Still at rest.** No idle, looping or attention-seeking motion.
6. **State changes at once.** Motion decorates a change; it never delays it. A value is set before its spring finishes.
7. **Reduced motion:** `squash` and `pop` do nothing, `springVar.set` jumps, CSS animations end instantly.

## The core (`spring.js`)

```js
import { Spring, drive, squash, pop, springVar } from "./spring.js";

const s = new Spring(0, { stiffness: 420, damping: 22 });   // x, to, v
s.to = 1; drive(s, () => el.style.setProperty("--t", s.x)); // runs until settled

const unbind = squash(button, { low: 0.86, wide: 0.45, kick: 3.2 });
pop(el, { amount: 0.15 });

const t = springVar(track, "--kl-t", { initial: 0, stiffness: 340, damping: 19, stretchK: 0.06 });
t.set(1);
```

One shared `requestAnimationFrame` loop runs every spring and stops itself when all have settled. `dt` is capped at 1/30 s so a background tab never jumps.

## Tuning table (what the kit uses)

| Element | Driven | stiffness / damping | Notes |
|---|---|---|---|
| Button | `scale` via `squash` | 520 / 17 | low .86 (sm .84, ghost .92), wide .45, kick 3.2 |
| Checkbox box | `scale` via `squash` + `pop` on check | 520 / 17 | low .78, wide .5, kick 3.6, pop .12 |
| Switch | `--kl-t` 0..1, `--kl-s` | 340 / 19 | stretchK .06 → knob up to ~1.3× wide |
| Radio dot | `--kl-d` 0..1 | 520 / 16 | no stretch, overshoots ~15% |
| Tab indicator | `--kl-x`, `--kl-w` in px | 330 / 24 (w: 26) | stretchK .0007 on x |
| Progress | `--kl-v` 0..1 | 160 / 15 | slow and bouncy, it is a big move |
| Disclosure chevron | `--kl-o` 0..1 on `<details>` | 420 / 18 | rotates 180°, body drops in with a CSS keyframe |
| Page button | `scale` via `squash` | 520 / 17 | low .82, wide .35 |
| Number field | `--kl-n` on the input (one spring, `translate` up/down) | 600 / 22 | velocity set (not added) per step: 40, 26 while repeating, -18 bounce at a limit; hold repeats every 70 ms after 420 ms. The buttons never scale (they sit in a clipped field): CSS fills them violet and squashes only the icon |
| Step dot, new tag, stat value | `pop` when it changes (one-off changes only: never `pop` on a repeating timer, the springs would fight) | 520 / 15 | .25 / .3 / .14 |
| Dropzone | `pop` on the icon when files enter, on the zone when dropped | 520 / 15 | .2 / .06 |
| Drawer, palette | CSS keyframes with `--kl-ease-pop` | n/a | they appear on their own, so an easing is allowed |

Lower damping = more bounce. Higher stiffness = faster. Keep damping between 14 and 26; below that it wobbles, above it feels like an easing.

## Adding motion to a new control

1. Write the beats first: what is pressed (anticipation), what changes (hit), what overshoots (follow-through), when it is still (settle). One motion per beat.
2. Put the moving value in a CSS variable and write the look in CSS (`translate`, `scale`), then drive the variable with `springVar` (React: `useSpringVar`). Give it a CSS `transition` fallback under `:not(.kl-sprung)`.
3. Use `scale` for squash and `translate` for position; leave `transform` alone so the two never overwrite each other.
4. Check it: press it, fast and slow, in a real browser. If you sample values in an automated test, note that a hidden browser pane throttles `requestAnimationFrame` (about 2 fps), so springs look slow there; that is the test environment, not the spring.
