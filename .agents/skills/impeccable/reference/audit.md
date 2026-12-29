<!-- Changed for Beacon from Impeccable's original. See .agents/skills/CREDITS.md. -->

# Audit

A technical check of the implementation: what can be measured or verified in the code and the rendered page. Report; don't fix. For design judgement, use [critique.md](critique.md).

## Check

### Accessibility

Go through every category in `.agents/commands/accessibility.md`. The target is already chosen, so skip its scope question.

### Performance

- Layout properties read and written in loops
- Animated `width`, `height`, `top`, `left` or margins, large blurs or filters, and effects that drop frames
- `will-change` used broadly or left on at rest
- Unneeded imports, dependencies and re-renders; oversized assets

### Consistency

- Colors, sizes and spacing that differ from the same role elsewhere or from `DESIGN.md`
- One-off markup where a component in `frontend/src/shared/ui/` exists
- Decoration that misleads, or content that isn't real

### Screen fit and touch

- Overflow, clipping or unwanted scrolling at 1024×600; stretched or lost content at 1920×1080
- Layouts that break when Chrome's font size is doubled
- Touch targets smaller than 44×44px, or too close together
- Anything that only works on hover
- Custom drag surfaces: mouse-only handlers, no `touch-action`, or a drag that stays stuck after `pointercancel`, `lostpointercapture` or `blur`

Verify each finding in context before reporting it. Say what the evidence is (code, screenshot, emulated touch, real device) and what wasn't tested.

## Report

Start with the verdict in a sentence or two, then list the findings, most severe first:

- **P0 Blocking:** stops the player completing a task
- **P1 Major:** serious difficulty, or a WCAG AA failure
- **P2 Minor:** annoying, with a way around it
- **P3 Polish:** no real effect on the player

Each finding gives its file and line, what is wrong, how it affects the player, the standard it breaks if any, the fix, and the command that suits it.

Then name the patterns behind repeated findings, and what works well and should stay. Keep P3s few, so they don't bury what matters. Finish with a recommended order, ending with `/impeccable polish` if anything needs fixing.
