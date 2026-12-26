---
name: to-questionnaire
description: Turn questions you can't answer alone (product decisions, unclear tickets, Space Empires 4X rulebook rules) into a questionnaire file, then work through it with the user one question at a time, applying each answer to tickets, plans and docs before asking the next. Use when the user wants a list of questions to answer, or a grilling or plan has stalled on knowledge only the user (or the rulebook) holds.
---

Turn what you can't answer yourself into a **questionnaire**: a Markdown file of questions for one person, worked through one question at a time. In Beacon the recipient is almost always the user (the maintainer), and many answers come from the **Space Empires 4X rulebook**, which is too large to load into context: the user looks rules up and reports back.

**Grill the send, not the subject.** Don't interview the user about the topic; not knowing it is why the questionnaire exists. Only settle who it's for and what you need back, then write the file.

## 1. Settle the send

Skip anything the conversation already answers.
- **Who answers?** Default: the user. Note which questions need the rulebook.
- **What do you need back?** The concrete decisions or facts, and what each one unblocks (a ticket, a plan step, a doc). Every item gets a question.

## 2. Write the file

Write it to `.aiassistant/plans/questionnaires/<slug>.md` with the Edit/Write tools and commit it with the plan or issue it serves (after the user's approval). Use the template below. Order questions most-important-first (what blocks the next work first), group them under `##` themes, one idea per question, never compound.

Every question gets:
- an id (`A1`, `B3`…) so answers can be referenced in commits and comments,
- the ticket(s) or plan it affects,
- for rulebook questions, the rule number and page when the code already records one (`RulesConfig*.cs` `ReferenceNumber`/`RulePage`, tech definitions),
- an `Answer:` stub and a `Follow-up:` stub.

## 3. Work through it, one question at a time

Ask exactly one question per turn, quoting its id. Give your current understanding or a recommended answer when you have one, so "yes" is a valid answer; for rulebook questions, say exactly what to look up.

After each answer, before asking the next question:
1. Record the answer under `Answer:` in the file, in the user's words.
2. Apply it: update the affected tickets (body, comments, board status, blocked-by links), plans, `GLOSSARY.md`, architecture docs and `.aiassistant/plans/roadmap.md`. Use the `domain-modeling` skill when an answer settles a term or a decision worth an ADR.
3. Write what you changed under `Follow-up:` (issue numbers, files).
4. If the answer raises new questions, add them to the file in priority order rather than asking them inline.

Suggest a commit after a batch of answers, ending your message with "Can I make this scoped commit?" (see "Git" in `CLAUDE.md`). If the conversation gets long, stop at a question boundary: the file holds everything a fresh session needs to resume at the first unanswered question.

<questionnaire-template>

# <Questionnaire title>

**Purpose:** why this questionnaire exists and the decision riding on it.

**For:** <who answers> · **Answers feed:** <tickets, plans, docs>

## Context

One paragraph orienting the reader.

## How to answer

One question at a time. "I don't know" and partial answers are useful: flag uncertainty rather than guessing. Rulebook questions say what to look up.

## <Theme>

### A1. <Question>

**Affects:** #<issue>, <plan or doc> · **Rulebook:** <rule number, page> (only when it applies)

_Why this matters: <only when the question could be misread>_

**Answer:**

**Follow-up:**

## Anything else?

Anything we didn't ask that we should know?

</questionnaire-template>
