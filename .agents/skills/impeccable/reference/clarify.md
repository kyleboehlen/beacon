<!-- Changed for Beacon from Impeccable's original. See .agents/skills/CREDITS.md. -->

# Clarify

Rewrite unclear text so the player understands what happened, what matters and what to do next. Keep the facts, and use the terms in `GLOSSARY.md` and the rulebook.

## Look first

Read the whole path, not single strings. Look for:

- vague labels, results and states;
- game terms or abbreviations a new player wouldn't know;
- missing consequences or ways to recover;
- the same thing called by different names;
- headings, introductions and hints that repeat each other.

For each state, decide the one fact the player needs now, the next action, and any detail that changes the decision. Say it once.

## Rewrite

**Actions:** use a verb and an object when the result isn't obvious. Say what will happen, not which gesture to use. For something that can't be undone, name the thing and the consequence, on the message and on the button. Avoid Yes, No, OK and Submit.

**Forms:** labels stay visible; placeholders are only examples. Give limits before the player hits them. Validation says what to fix and how, next to the field, without blame.

**Errors:** say what failed, why if it's known and useful, and what to do. Never show an internal code as the message, or promise something the app can't know. An unclear failure says that the save may or may not have worked.

**Loading:** name what is happening. Never invent progress.

**Empty:** say whether nothing exists yet, nothing matches, or something failed, then give the next action.

**Success:** keep it short. Mention what happens next only when it changes what the player does.

**Ships:** write the full name with the abbreviation, such as "Scouts (SC)".

## Accessibility

- Screen reader names match the visible labels.
- Icon-only controls have a name that says what they do.
- Links make sense out of context.
- Punctuation, color or an icon never carries the message alone.

## Check

Read the path in place, with long names, one item and many items. Someone new to Beacon should know what to do at every error, empty state and decision. Update the tests that look for the old text.
