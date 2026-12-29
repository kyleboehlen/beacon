<!-- Changed for Beacon from Impeccable's original. See .agents/skills/CREDITS.md. -->

# Polish

The final quality pass before shipping. Polish refines; it never hides a redesign. Keep the look, content, behavior and everything outside the target as they are. If the concept itself is wrong, say so instead.

## 1. Know the system

Read the shared components, neighboring screens and existing patterns. Name the cause of each inconsistency before fixing it:

- a **missing shared value** that several places need;
- a **one-off** that a shared component should replace;
- a **mismatch** with how similar screens work;
- a **local defect** that is incomplete or inconsistent.

Fix it at the narrowest level that solves it. Ask when a rule can't be worked out.

## 2. Look at it

Use the feature yourself at both screen sizes. Go through its real states, short and long content, touch and keyboard.

## 3. Fix in this order

1. Broken or blocked tasks, lost data, misleading state, inaccessible paths
2. Missing loading, empty, error, success and disabled states
3. Flow, hierarchy, screen fit and consistency
4. Visual and motion details
5. Code cleanup

Don't perfect one corner while the rest stays below the same bar.

## 4. Cover the whole path

- **Flow:** match neighboring terms, steps and save patterns. Make the main task and current state obvious.
- **Layout and type:** follow the spacing scale, then correct by eye. The same role looks the same everywhere. Test wrapping and larger text.
- **Color and icons:** check contrast in every state. One icon style, optically aligned.
- **Interaction:** complete every state, with visible focus, a logical tab order and proper touch targets. Don't add motion just to make the polish visible.
- **Copy and code:** consistent terms, capitals and punctuation. Remove debug code, dead styles and duplication. Share only what is really reused.

## 5. Finish

Walk the path again with touch and keyboard. Check the console for errors, layout shifts and agreement with `DESIGN.md`. Confirm the test containers are green and the diff holds nothing accidental.
