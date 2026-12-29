<!-- Changed for Beacon from Impeccable's original. See .agents/skills/CREDITS.md. -->

# Animate

Use motion to explain a change of state, a relationship or a movement. Don't animate something only because it sits still. The star background's twinkle stays as it is.

## Find the job

Look for places where motion would:

- confirm an action;
- make a change of state easy to follow;
- keep the player oriented when a view changes, such as moving or zooming a map;
- draw attention to something that matters now.

## Plan

Write a line for each of these before building:

- **Focus:** the one movement that deserves real care, if any
- **Continuity:** the changes that need explaining
- **Feedback:** the actions that need confirming
- **Cost:** which effects are expensive, and how often they run

## Timing

| Duration | Use |
|---|---|
| 100–150 ms | immediate feedback |
| 150–300 ms | routine change of state |
| 300–500 ms | layout, overlay or view change |

Leaving is faster than arriving. Slow down naturally at the end, for example with `cubic-bezier(0.16, 1, 0.3, 1)`. No bounce or elastic.

## Build

- Use CSS transitions, keyframes and Vue's `<Transition>` first, and the Web Animations API when a movement must be interrupted or sequenced. Don't add a library for what these can do.
- Prefer `transform` and `opacity`. Don't animate `width`, `height`, `top`, `left` or margins.
- Keep blur, filter, shadow and canvas effects to small areas. Set `will-change` only while something moves.
- Content is visible by default, so a failed script never hides it.
- Hovering never moves the element under the pointer or its neighbors. Move a child instead.
- A list may appear one item after another, but cap the total delay.
- Movement can be interrupted and repeated without glitches.
- Loops stop when they are off screen.

## Reduced motion

Every animation has a `prefers-reduced-motion` version. Remove or shorten the movement, and keep the color, opacity or state change that carries the meaning.

## Check

- Watch it in the browser at normal speed and with reduced motion on, not in a single screenshot.
- Try it quickly, repeatedly, by touch and by keyboard.
- Removing it would lose meaning. If not, remove it.
