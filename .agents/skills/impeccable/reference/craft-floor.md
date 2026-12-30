<!-- Changed for Beacon from Impeccable's original. See .agents/skills/CREDITS.md. -->

# Craft floor

The minimum for any UI edit. `DESIGN.md` wins where it says something different, except on accessibility.

## Verify

Check these together each time you look at the rendered result:

- **Contrast** (WCAG 2.1 AA, checked with `.agents/commands/accessibility.md`): body and placeholder text at least 4.5:1; large text and control edges at least 3:1. On a colored surface, tint secondary text from that color instead of using gray.
- **Spacing:** tight groups, generous separation, more space above a heading than below it. Check computed values.
- **Type:** prose 45–75 characters wide, clear steps in size and weight, real copy at both screen sizes, nothing overflowing.
- **Motion:** it explains a change, starts from a visible default, and respects reduced motion.
- **States:** default, hover, keyboard focus, active, disabled, loading, error and empty, whichever it can reach, with real content.
- **Numbers:** tabular numerals wherever values line up or change in place.
- **Copy:** Beacon's own terms; controls name their action; errors name the problem and the way out.
- **Coverage:** everything the ticket asked for is there and easy to find.

## Avoid in new work

An existing use is a question for the user, not a defect.

- Grids of identical icon, heading and text cards as page structure. Cards inside cards.
- One big number with a small label and supporting stats, when the number isn't what the player needs.
- A small label above a heading that only repeats it.
- Section numbers (01 / 02 / 03), unless the order matters.
- Modals for tasks that need neither interruption nor protected focus.
- Gradient text. Blur or glass as decoration.
- A colored bar down one side of a rounded box. Use a full border, a tint or an icon.
- Hard offset shadows.
- Charts, rings and sparklines standing in for content.
- Monospace to look technical, rather than for data or rule references.
- Emoji or Unicode characters as icons. Use the project's icon library.
