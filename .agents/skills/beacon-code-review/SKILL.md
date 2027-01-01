---
name: beacon-code-review
description: "Review the changes since a fixed point (commit, branch, tag, or merge-base) along four axes: Standards (does the code follow this repo's documented rules?), Spec (does the code match the originating issue and plan?), Docs (do the architecture docs still describe the code?) and Accessibility (do .vue changes meet WCAG 2.1 AA?). Runs each axis in a parallel sub-agent and reports them side by side. Use when the user wants to review a branch, a PR, work-in-progress changes, or asks to \"review since X\"."
---

Four-axis review of the changes since a fixed point the user supplies:

- **Standards**: does the code conform to this repo's documented rules?
- **Spec**: does the code faithfully implement the originating issue and plan?
- **Docs**: after this change, does every architecture doc still describe the code accurately? *(Beacon addition)*
- **Accessibility**: do the `.vue` changes meet WCAG 2.1 AA? *(Beacon addition)*

Every axis runs as a **parallel sub-agent** so they don't pollute each other's context, then this skill aggregates their findings. Start every sub-agent with a fresh context window.

Exception: when `execute-plan`'s per-step verifier runs this review on a single step's diff, it runs the axes itself, one after another, instead of spawning sub-agents. The verifier already has a fresh context and the step diff is small. Keep the axes' findings separate in its report all the same. *(Beacon)* They run at the verifier's model and effort (row 4, Step verifier, in `.agents/MODELS.md`), not rows 5 to 8.

Beacon tracks issues on GitHub (`kyleboehlen/beacon`). Fetch issues with `gh issue view <number> --comments`.

## Process

### 1. Pin the fixed point

Whatever the user said is the fixed point (a commit SHA, branch name, tag, `master`, `HEAD~5`, etc.). If they didn't specify one, run `git fetch origin`, default to `origin/master` and say so. Local `master` can be stale, especially in a dev worktree slot, where it's only updated when the main checkout pulls.

The diff is `git diff --merge-base <fixed-point>` plus the untracked files (`git ls-files --others --exclude-standard`). List the commits with `git log <fixed-point>..HEAD --oneline`.

Before going further, confirm the fixed point resolves (`git rev-parse <fixed-point>`) and the diff is non-empty. A bad ref or empty diff should fail here, not inside parallel sub-agents.

### 2. Identify the spec source

Look for the originating spec, in this order. Use **all** that exist, not only the first:

1. The plan file `.aiassistant/plans/<issue>-*.md` for the branch's issue. Branch names start with the issue number (`74-econ-tab-...` → #74).
2. Issue references in the branch name and commit messages (`#123`, `Closes #45`), fetched with `gh issue view`. Include the parent issue and its sub-issues when the plan is split into phases.
3. A path the user passed as an argument.
4. If nothing is found, ask the user where the spec is. If they say there isn't one, the **Spec** sub-agent will skip and report "no spec available".

### 3. Identify the standards sources

Read `.agents/DOCS-INDEX.md` and run its re-scan command. **Every** file in the Rules, Architecture and Checklists sections is a standards source; don't sample. Add any other file in the repo that documents how code should be written. When `CODING_STANDARDS.md` or `CONTRIBUTING.md` exists, it must be on the list.

On top of whatever the repo documents, the Standards axis always carries the **smell baseline** below: a fixed set of Fowler code smells (_Refactoring_, ch.3) that applies even when a repo documents nothing. Two rules bind it:

- **The repo overrides.** A documented repo standard always wins; where it endorses something the baseline would flag, suppress the smell.
- **Always a judgement call.** Each smell is a labelled heuristic ("possible Feature Envy"), never a hard violation. Like any standard here, skip anything tooling already enforces.

Each smell reads *what it is* → *how to fix*; match it against the diff:

- **Mysterious Name**: a function, variable, or type whose name doesn't reveal what it does or holds. → rename it; if no honest name comes, the design's murky.
- **Duplicated Code**: the same logic shape appears in more than one hunk or file in the change. → extract the shared shape, call it from both.
- **Feature Envy**: a method that reaches into another object's data more than its own. → move the method onto the data it envies.
- **Data Clumps**: the same few fields or params keep travelling together (a type wanting to be born). → bundle them into one type, pass that.
- **Primitive Obsession**: a primitive or string standing in for a domain concept that deserves its own type. → give the concept its own small type.
- **Repeated Switches**: the same `switch`/`if`-cascade on the same type recurs across the change. → replace with polymorphism, or one map both sites share.
- **Shotgun Surgery**: one logical change forces scattered edits across many files in the diff. → gather what changes together into one module.
- **Divergent Change**: one file or module is edited for several unrelated reasons. → split so each module changes for one reason.
- **Speculative Generality**: abstraction, parameters, or hooks added for needs the spec doesn't have. → delete it; inline back until a real need shows.
- **Message Chains**: long `a.b().c().d()` navigation the caller shouldn't depend on. → hide the walk behind one method on the first object.
- **Middle Man**: a class or function that mostly just delegates onward. → cut it, call the real target direct.
- **Refused Bequest**: a subclass or implementer that ignores or overrides most of what it inherits. → drop the inheritance, use composition.

### 4. Spawn all sub-agents in parallel

Issue all sub-agent calls together, in the foreground, and aggregate the reports they return. *(Beacon)* Give each one the model and effort of its row in `.agents/MODELS.md`.

**Standards sub-agent** *(Beacon: row 6, Standards check)*. Its prompt should include:

- Both diff commands and the commit list.
- The list of standards-source files you found in step 3, **plus the smell baseline from step 3** pasted in full (the sub-agent has no other access to it).
- The brief: "Read every standards file listed; don't skim. Report, per file/hunk where relevant, (a) every place the diff violates a documented standard: cite the standard (file + the rule); and (b) any baseline smell you spot: name it and quote the hunk. Distinguish hard violations from judgement calls: documented-standard breaches can be hard, but baseline smells are always judgement calls, and a documented repo standard overrides the baseline. Skip anything tooling enforces. Under 400 words."

**Spec sub-agent** *(Beacon: row 7, Spec check)*. Its prompt should include:

- Both diff commands and the commit list.
- The paths or fetched contents of the plan file and issues from step 2.
- The brief: "Report: (a) requirements the spec asked for that are missing or partial; (b) behaviour in the diff that wasn't asked for (scope creep); (c) requirements that look implemented but where the implementation looks wrong; (d) Definition of done items in the plan that are not met. Quote the spec line for each finding. Under 400 words."

If the spec is missing, skip the Spec sub-agent and note this in the final report.

**Docs sub-agent** *(Beacon)* (row 5, Docs check). Its prompt should include:

- Both diff commands and the commit list.
- The Architecture section of `.agents/DOCS-INDEX.md` plus any README or ADR whose folder the diff touches.
- The brief: "For each architecture doc, compare what it claims with what the code does **after** this diff. Report: (a) claims the diff made false; (b) architectural decisions the diff makes that no doc records (new ownership rules, new layers, new persistence patterns, new cross-feature dependencies); (c) docs the diff edited that now disagree with code outside the diff. For each finding, quote the doc line and the code, and name the file that should change. Under 400 words."

**Accessibility sub-agent** *(Beacon)* (row 8, Accessibility check). Its prompt should include:

- The list of `.vue` files in the diff. If there are none, skip this sub-agent and note it in the final report.
- The full contents of `.agents/commands/accessibility.md`. Its scope is already chosen (the `.vue` files in this diff), so the sub-agent must not ask for one.
- The brief: "Audit each listed file against every category in the checklist. WCAG 2.1 AA is mandatory for this repo. Report in the checklist's output format (file and line, category, severity, issue, fix). Under 400 words."

### 5. Aggregate

Present the reports under `## Standards`, `## Spec`, `## Docs` and `## Accessibility` headings, verbatim or lightly cleaned. Do **not** merge or rerank findings, because the axes are deliberately separate (see _Why separate axes_).

End with a one-line summary: total findings per axis, and the worst issue _within each axis_ (if any). Don't pick a single winner across axes: that's the reranking the separation exists to prevent.

Critical accessibility findings, and Docs findings of type (a) or (b), block the PR the same way a failing test does.

## Why separate axes

A change can pass one axis and fail another:

- Code that follows every standard but implements the wrong thing → **Standards pass, Spec fail.**
- Code that does exactly what the issue asked but breaks the project's conventions → **Spec pass, Standards fail.**
- Code that is correct and conventional but leaves the architecture docs describing the old design → **Docs fail.**
- A wizard that works with a mouse but traps keyboard users → **Accessibility fail.**

Reporting them separately stops one axis from masking another.
