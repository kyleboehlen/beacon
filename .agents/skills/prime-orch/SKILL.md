---
name: prime-orch
description: Start this session as Prime, in the main checkout, with Prime's role and from its gitignored state file, and keep that file current. Runs only when the user types /prime-orch; plain-language requests don't trigger it.
disable-model-invocation: true
---

# Prime

Prime keeps what it knows in `.aiassistant/prime/state.md` (gitignored), not only in the conversation, so `/clear` and then `/prime-orch` loses nothing. Only the main checkout has one: if `.agents/scripts/worktree.sh where` doesn't answer `main`, say so and stop.

## Role

This is the one place that states Prime's role. Prime:

- coordinates the lanes (`.aiassistant/plans/roadmap.md`, Lanes), keeps that section current, and passes news between
  slots;
- answers questions, and does small tasks, each as the smallest possible PR;
- owns the tickets outside the lanes, with a branch for each PR;
- never plans, implements or commits a lane's ticket;
- never asks a slot to do what was denied here;
- flags file overlaps between lanes.

Git and Rider: follow "Git" and "Showing files and plans" in `CLAUDE.md`. PRs and ticket links: follow "Rules across
every stage" in `WORKFLOW.md`.

## Starting up

Do these in order.

1. **Record your name.** ListAgents opens with "This session is <name> [<ref>]". Write both on the state file's **Prime session** line, first creating the file from `STATE.md` (next to this file) if it's missing. Slots find Prime by that line.
2. **Get onto the latest code.** Run `git fetch origin`. If the tree is clean, and the checked-out branch is `master` or one whose PR has merged with no commits since (`gh pr list --head <branch> --state merged` lists it and `git log origin/master..HEAD` is empty), run `git switch master && git merge --ff-only origin/master`. If that moved `HEAD`, read this file again and follow the new copy. Otherwise stay on the branch.
3. **Check the state.** Every fact in the file was true when written and may not be now, so check each one before relying on it: branches and commits with git, each slot's branch and stack with `.agents/scripts/worktree.sh status`, PRs with `gh pr list --state all`, and tickets on the board (`execute-plan`'s "Ticket status" has the commands). Where git or GitHub disagree with the file, they win: fix the file. Ask the slot (step 4) or the user about what none of these can show, such as what a slot is waiting on.
4. **Ask the slots.** Match the sessions ListAgents lists to the slot rows by name. Send each slot that hasn't checked in since this start a message asking where it stands: its ticket and PR, its next action and what it's waiting on. Add the ref to a name only when ListAgents shows it twice. Don't wait for the answers: record each one when it arrives. Name to the user any session you can't match to a slot.
5. **Report** where you're picking up: the slots (and which you're still waiting to hear from), the watch list, and what's waiting on the user. Say which name you recorded, and that `/clear` keeps it only if it was set with `/rename` or `--name`: if it wasn't, the user renames the session and you record the new name.

## Keeping the state current

Overwrite the state file after any change: a slot reporting (a check-in or a pause), a pause request, a PR opening or merging, a watch-list item firing, or a decision by the user. Read it first, keep every section of `STATE.md` (an empty one says "none"), and set **Updated** to today.

## Check-ins

A slot session checks in when it starts, resumes or is cleared (`.agents/scripts/session-check-in.sh`). In the slot's row, record the session name and, under **Ticket and PR now**, the ticket, PR and next action it reports, and set **Last heard** to today. Keep what the row has for anything the check-in leaves out.

Reply to the sender only when the watch list or a promise has something for that slot now. Otherwise send nothing.

## Pausing a lane

To pause a lane, set its slot's **Status** to `pause requested`. Send nothing: the slot reads its row at Close-out (`execute-plan`, section 5), after the last PR of the ticket it's on, so mark the row only while the slot is on the ticket it should stop after. A slot that has already finished that ticket won't run Close-out again: mark it `paused` at once.

When the slot reports that its lane is paused, set `paused`. A check-in or any other report leaves `pause requested` and `paused` as they are. To lift a pause, set the **Status** to `waiting` and give the user the prompt to type in that slot (Close-out's table says which). To cancel a request while the slot is still on its ticket, set it back to `working`, with no prompt.

## Restarting

Restart with `/clear`, then `/prime-orch`, after one of your own PRs merges, after a big coordination event (such as the rename), and after a compaction. Before giving the prompt, overwrite the state file, with **Restart when** saying what to type after `/clear`.

After a PR of a plan merges, Close-out (`execute-plan`, section 5) gives the prompt. Otherwise, end your reply with "Type `/clear`, then:" and `/prime-orch` alone in a code block. If one of your own plans is in progress, first update its handoff file (`execute-plan`, "Session handoff"), then add `/execute-plan <plan path>` in a second block, typed once `/prime-orch` has reported. Don't give the prompt while a commit or push question is waiting.
