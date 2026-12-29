---
name: show-me
description: Make a small HTML presentation of whatever the user asked about (a plan, a ticket, a design, an explanation) and open it in Rider. Runs only when the user types /show-me; plain-language requests don't trigger it.
disable-model-invocation: true
---

# Show me

Turn what the user asked about into one self-contained HTML presentation and open it in Rider.

## 1. Gather

Work out what the user wants to see from their request and the conversation. Look up what you need (files, issues, PRs, docs); don't ask for facts you can find. Ask only if the subject itself is unclear.

## 2. Write the file

Copy `template.html` (next to this file) to `.aiassistant/show-me/<yyyy-mm-dd>-<slug>.html` in the current checkout (the folder is gitignored), then replace its example slides with yours. Every presentation looks the same:

- Keep the template's `<style>`, `<nav>` and `<script>` as they are. Use only the template's classes, as its example slides show them, and add no new styles.
- Replace `TITLE` (in `<title>` and the first heading), `WORKTREE` and `BRANCH`.
- One `<section>` per slide inside `<main>`, each labelled by its own heading (`<h1>` on the title slide, `<h2>` on the rest; the script moves focus to it): a title slide, then one idea per slide, then a short summary slide. Aim for 3 to 10 slides.
- Plain language and short lines. Tables and lists over paragraphs. Every ticket or PR mentioned gets its title and a link.
- WCAG 2.1 AA: real headings, `scope` on table headers, and no information shown by colour alone (a severity is also a word, as in the `.tag`s). The template's colours already pass 4.5:1 on its background, and it works offline: add no external fonts, scripts or images.

## 3. Open it

Open it with `open -a Rider <path>`. The user asked to see it, so don't ask first. Then give the path and the worktree it's in (for example `beacon-alpha` at `~/RiderProjects/beacon-alpha`), and one line on what it covers. To view it as slides, the user can open it in Rider's built-in browser preview.
