<!-- Changed for Beacon from Impeccable's original. See .agents/skills/CREDITS.md. -->

# Shape

Work out what a screen or feature should be and how it should work, before any code. The result is a short design brief the user has agreed to.

## 1. Ask

Read the ticket, the plan, `GLOSSARY.md` and similar screens first. Ask only what they don't answer, two or three related questions at a time. One round is usually enough. State the likely answer and let the user correct it.

Ask about what would most change the result:

- What does the player need here, and at what point in the round?
- What is the one thing they must understand or do?
- What real content does it show, and what are the smallest, usual and largest amounts?
- Which states matter: first use, empty, loading, error, committed, locked?
- What must stay as it is? What would feel wrong even if it looked polished?

Don't ask for CSS values or a visual style. The look is settled.

## 2. Choose a structure

Start from Beacon's existing screens and shared components. When the structure is still open, describe two or three that really differ, and recommend one.

## 3. Write the brief

- **Job:** what the player needs, and when
- **Result:** the main action, and what success looks like
- **Structure:** what leads, what supports it, and the order it's read in
- **States and amounts:** real ranges and every state that matters
- **Interaction:** touch, keyboard, feedback and transitions
- **Accessibility:** the requirements from `.agents/commands/accessibility.md` that apply
- **Limits:** what stays untouched, and which shared components to reuse
- **Open questions:** anything a builder shouldn't guess

Three to five bullets are enough for a small change. Ask the user to confirm the brief, then stop. In an implementation plan, the brief goes into the plan's steps.
