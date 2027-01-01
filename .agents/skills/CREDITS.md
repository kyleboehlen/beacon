# Skill Credits

## Matt Pocock skills (MIT)

These skills are copied from [mattpocock/skills](https://github.com/mattpocock/skills) at commit `8497ce434abe59d36dc159ef47d46b4f84912c4f`, then edited for Beacon.

| Skill | Upstream path | Beacon changes |
|---|---|---|
| `grill-me` | `skills/productivity/grill-me` | none |
| `grilling` | `skills/productivity/grilling` | its fact-finding sub-agent runs on its `.agents/MODELS.md` row |
| `wait-what` | `skills/productivity/wait-what` | falls back to README terms when there is no `GLOSSARY.md`; model invocation allowed, so a session can start it when the user seems lost |
| `grill-with-docs` | `skills/engineering/grill-with-docs` | grills against `.agents/DOCS-INDEX.md`; settles docs-to-update and accessibility; model invocation allowed, so `implementation-plan` can start it |
| `domain-modeling` | `skills/engineering/domain-modeling` | architecture READMEs must be updated with every architectural decision |
| `codebase-design` | `skills/engineering/codebase-design` | the design-it-twice designers run on their `.agents/MODELS.md` row |
| `tdd` | `skills/engineering/tdd` | Beacon test containers; seams come from the plan; real-use checks and manual test lists; commits only with the codeword |
| `improve-codebase-architecture` | `skills/engineering/improve-codebase-architecture` | READMEs treated like ADRs; start-of-plan and end-of-plan stages; report written to `.aiassistant/show-me/` and opened in Rider; the codebase walker runs on its `.agents/MODELS.md` row |
| `beacon-code-review` | `skills/engineering/code-review` | renamed from `code-review` to avoid clashing with Claude Code's built-in; GitHub via `gh` instead of `setup-matt-pocock-skills`; plan files as spec; all docs in `.agents/DOCS-INDEX.md`; Docs and Accessibility axes; sub-agents run on their `.agents/MODELS.md` rows |

`to-questionnaire` was added later, from `skills/productivity/to-questionnaire` at commit `dc4eb4d7e5e8c7a6720fb10d7823984ad11b49bf`. Beacon rewrote most of it: the recipient is usually the maintainer, rulebook questions say what to look up, the file lives in `.aiassistant/plans/questionnaires/`, and it is worked through one question at a time, applying each answer to tickets and docs before the next. Model invocation is allowed.

Upstream `agents/openai.yaml` files were dropped. Beacon edits are marked with "Beacon" headings or notes, so upstream changes can be merged by hand.

```
MIT License

Copyright (c) 2026 Matt Pocock

Permission is hereby granted, free of charge, to any person obtaining a copy
of this software and associated documentation files (the "Software"), to deal
in the Software without restriction, including without limitation the rights
to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
copies of the Software, and to permit persons to whom the Software is
furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in all
copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE
SOFTWARE.
```

## Impeccable (Apache 2.0)

`impeccable` is copied from [pbakaus/impeccable](https://github.com/pbakaus/impeccable) at commit `a6ee310ec2cd7dd51334d47a111dd25fc38ecdef` (skill version 4.13.20), from `.claude/skills/impeccable`. The licence is in `impeccable/LICENSE`.

Only `SKILL.md` and 15 of the guides in `reference/` are here. Left out on purpose:

- `scripts/`, which downloads a prebuilt program, along with its edit hook and helper agents
- the guides for native apps, marketing pages, new visual identities, image generation and live mode
- the guides Beacon has no use for now: `bolder`, `quieter`, `delight`, `overdrive`, `onboard`, `optimize`, `adapt`, `init` and `document`
- `NOTICE.md`, which only credits parts that are left out

Every kept guide was then rewritten and shortened for Beacon: its look, screens, players, components and rules. The calls to Impeccable's program, saved scores, helper agents, phone and portrait layouts, themes, translation and outside content are gone. The commit that first added the files has them unchanged.

`polish` is a shortcut written for Beacon that runs `impeccable polish`. Its description is adapted from Impeccable's own.

To upgrade, compare the kept files between the two upstream commits, read the changes, and merge by hand what suits Beacon. Never run Impeccable's installer.

## Beacon skills

`beacon-command`, `implementation-plan`, `execute-plan`, `prime-orch`, `edit-wt`, `scratch` and `show-me` are written
for this repo.
