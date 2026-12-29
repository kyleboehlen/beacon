<!-- Changed for Beacon from Impeccable's original. See .agents/skills/CREDITS.md. -->

# Layout

Layout turns what matters to the player into reading order, grouping and usable space. Find the structural problem before moving boxes.

## Look first

Answer these from the rendered screen, in its real states:

- **Reading order:** squint. Can you still pick out the main element, the second one and the groups?
- **Grouping:** are related things close and separate things apart, or are boxes making up for weak spacing?
- **Rhythm:** do tight and generous gaps alternate on purpose, or is one value repeated everywhere?
- **Structure:** are repeated cards or columns really equivalent?
- **Density:** does the amount of information suit how often the screen is used and how hard the decision is?
- **Space:** does it work at 1024×600 without crowding, and at 1920×1080 without stretching or drifting apart?
- **Extremes:** what do long names, many rows, empty states and larger text do to it?

## Plan

Before editing, name the main reading path, what belongs together, what leads, and how it uses the extra room on a large screen. Choose the simplest structure that shows this.

## Apply

- Use spacing before adding containers or lines.
- Use Tailwind's spacing scale, not one-off values. Prefer `gap` over margins between siblings.
- Write the desktop value without a prefix. Don't use `sm:`, `md:` or `lg:`.
- When a component appears in differently sized places, let it adapt to its container.
- Keep the main action in the same place across similar screens, within easy reach on a touchscreen.
- Keep touch targets full size, even when the visible mark is small.
- Correct by eye only after looking at the rendered result.

Variety isn't a goal. Break a repeated pattern only when the content or its importance changes.

## Check

- The squint test shows the right order.
- Both screen sizes work, with long content, empty states and larger text.
- Touch, keyboard and screen reader order match the visual order.
