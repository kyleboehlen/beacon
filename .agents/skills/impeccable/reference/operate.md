<!-- Changed for Beacon from Impeccable's original. See .agents/skills/CREDITS.md. -->

# Designing for play

Beacon is a tool used in the middle of a game. The player should be able to glance at it, trust it, act, and look back at the table. The console frame and stars give it character; the controls inside stay familiar.

The usual failure isn't a plain interface. It's a strange one: over-decorated buttons, mismatched form controls, motion for its own sake, and invented ways to do standard things.

## Typography

- Oxanium carries headings, buttons, labels, body text and data. Bruno Ace is only for the display name.
- Use a fixed rem scale, not `clamp()`. Text then follows Chrome's font-size setting.
- Keep steps between sizes modest (about 1.125–1.2). Exaggerated contrast adds noise.
- Tables and compact data can run denser than prose.

## Color

- Color marks actions, the current selection and state, not decoration.
- Use the same color for the same state everywhere: hover, focus, active, disabled, selected, loading, error, warning, success, info.
- No heavy color on inactive things.

## Components

- Every interactive component has default, hover, focus and active states. Add disabled, loading and error only where they can happen.
- Keep the same button shape, form controls and icon style on every screen. If "save" looks different in two places, one is wrong.
- Use standard controls in standard ways. Reuse `frontend/src/shared/ui/` before building anything.
- Empty states say what goes there and how to start.
- For loading, keep the layout in place instead of putting a spinner in the middle of the content.
- A dropdown inside an `overflow: hidden` or `overflow: auto` parent gets clipped. Use `<dialog>`, the popover API, `position: fixed` or `Teleport`.
- A modal is the last choice. Try inline or step-by-step first.

## Motion

- Transitions are short and show a change of state. [animate.md](animate.md) has the timings.
- No staged page-load sequences. The player is in the middle of something.

Density is fine when the player needs the information. Consistency beats surprise.
