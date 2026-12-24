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

Write one file at `.aiassistant/show-me/<yyyy-mm-dd>-<slug>.html` in the current checkout (the folder is gitignored). Keep it basic:

- One `<section>` per slide: a title slide, then one idea per slide, then a short summary slide. Aim for 3 to 10 slides.
- All CSS and JavaScript inline. No external fonts, scripts or images, so it works offline.
- Left and right arrow keys (and Page Up/Down) move between slides; show "n / total" on each slide.
- Plain language and short lines. Tables and lists over paragraphs. Every ticket or PR mentioned gets its title and a link.
- WCAG 2.1 AA: `lang` on `<html>`, a `<title>`, real headings, text contrast at least 4.5:1, a visible focus outline, and no information shown by colour alone.

## 3. Open it

Open it with `open -a Rider <path>`. The user asked to see it, so don't ask first. Then give the path and the worktree it's in (for example `beacon-alpha` at `~/RiderProjects/beacon-alpha`), and one line on what it covers. To view it as slides, the user can open it in Rider's built-in browser preview.
