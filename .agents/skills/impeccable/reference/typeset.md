<!-- Changed for Beacon from Impeccable's original. See .agents/skills/CREDITS.md. -->

# Typeset

Typography carries information and hierarchy. Improve how Beacon uses Oxanium and Bruno Ace; don't replace them or add another font. Monospace stays where it's used today, for rule references and data.

## Look first

- **Hierarchy:** can you tell headings, body text, labels and data apart at a glance? Are neighboring sizes too close to mean different things?
- **Consistency:** does the same role look the same on every screen?
- **Reading:** are line length, line height and contrast comfortable at arm's length on a console?
- **Stress:** what happens with long names, large numbers and Chrome's font size doubled?

## Plan

Name the roles the screen needs and how they should differ. Use as few as make the hierarchy clear, and combine size, weight, space and tone instead of relying on size alone.

## Apply

- Size text in rem, so it follows Chrome's font-size setting.
- Use the sizes "Type" in `DESIGN.md` gives each role.
- Give longer lines more line height.
- Light text on black needs slightly more line height and tracking than dark text on white.
- Leave the font weights in use as they are. `DESIGN.md` says which are really set up; changing them is a question for the user.
- Use tabular numerals (`tabular-nums`) for CP, quantities and tables.
- Separate paragraphs with space or an indent, not both.
- Use `text-balance` on headings and `text-pretty` on body text. In a column too narrow for either, shorten the copy.

## Check

- Each role is recognizable without reading the words.
- Long names, large numbers and larger text don't clip or overlap.
- Labels look centered in buttons at every size. Correct by eye.
