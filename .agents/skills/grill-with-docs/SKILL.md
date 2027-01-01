---
name: grill-with-docs
description: A relentless interview to sharpen a plan or design, which also creates docs (ADR's and glossary) as we go. Use from implementation-plan's grill step, or when the user names it.
---

Call the Skill tool twice, for "grilling" and "domain-modeling".

## Beacon: grill against the repo's docs

Before the first round, read every file listed in `.agents/DOCS-INDEX.md` (run its re-scan command too). Those docs are the ground truth the plan is grilled against:

- When a proposed decision would break a documented rule (for example, an entity store calling another store, or a cross-feature backend import), say so in the question and quote the rule.
- When a decision changes the architecture a doc describes, the question must also settle **which doc changes and how**. Record that answer in the plan's "Docs to update" list.
- For any work that touches `.vue` files, at least one round must settle the accessibility requirements against `.agents/commands/accessibility.md` (keyboard path, focus, labels, announcements). WCAG 2.1 AA is mandatory.
- Product constraints in `.aiassistant/rules/in-person-play-notes.md` are not up for debate. Physical dice, cards and chits stay physical.
