<!-- Changed for Beacon from Impeccable's original. See .agents/skills/CREDITS.md. -->

# Extract

Turn repeated UI into shared components or shared values. Nothing changes on screen.

## 1. Find

Look in `frontend/src/shared/ui/` and `frontend/src/app/styles/main.css` first: it may already exist. Then look for:

- the same markup used three or more times with the same purpose;
- the same color, spacing or timing written out in many places;
- several versions of one idea.

Things that look alike but serve different purposes stay separate. Duplication is better than the wrong abstraction.

## 2. Plan

List what to extract, its name, its props and variants, and every place that will use it. Match existing names. Show the user the list before building.

## 3. Build

- A shared component goes in `frontend/src/shared/ui/<name>/`, with its `.vue` file, story, unit test and `index.ts`, like its neighbors. Accessibility is built in.
- Shared UI knows nothing about the game. A component that does belongs in a feature or widget; `.agents/commands/fsd.md` says which.
- A shared value is named for its job, not its look, and goes in `main.css`. Not every value needs a name.
- A set of Tailwind classes for one component, such as its color variants, goes in a `.ts` file beside it, written out as complete class names, like `frontend/src/shared/ui/tech-level-tree/palette.ts`.
- Add only the variants in use today.

## 4. Move over

Replace every use, one at a time, with tests green in between. Compare before and after in Storybook. Delete the old code, and update any README that describes it.
