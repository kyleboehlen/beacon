<!-- Changed for Beacon from Impeccable's original. See .agents/skills/CREDITS.md. -->

# Critique

A design review of one screen, flow or component. The report in the reply is the result; change nothing. For code-level checks, use [audit.md](audit.md).

## Review

Read the target's code and look at it rendered, in Storybook or the app. Judge:

- **Fit:** does the design serve this moment in the game, or could it belong to any app?
- **Whole design:** hierarchy, structure, how easily things are found, composition, type, color, states, copy and edge cases
- **Mental effort, usability and players:** work through [critique-rubric.md](critique-rubric.md)
- **Tense moments:** is the player reassured where a mistake is costly, such as committing a round?

Finish judging the design before going through the code for mechanical problems, so small defects don't steer the review.

## Report

1. **Verdict:** what works, what doesn't, and the biggest opportunity
2. **Strengths:** two or three, and why they work
3. **Priority issues:** the three to five that matter most, each with its severity (P0–P3, defined in [audit.md](audit.md)), what is wrong, how it affects the player, a concrete fix and the command that suits it
4. **Players:** where each chosen player from the rubric gets stuck, naming the exact element
5. **Smaller findings:** one line each

Be direct and specific. Name exact elements, and never write "consider exploring".

End with two to four questions about what to tackle first, each based on a finding. Leave them out when there are fewer than three priority issues. Then suggest an order of commands that matches the answers, ending with `/impeccable polish` if anything needs fixing.
