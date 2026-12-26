---
name: edit-wt
description: Turn edit mode on or off for this session. While it's on, each file you edit at the user's request is opened in Rider after the edits, without asking. Runs only when the user types /edit-wt; plain-language requests don't trigger it.
disable-model-invocation: true
---

# Edit mode

## Arguments
- `on`, `true` or `start`: turn it on.
- `off`, `false` or `stop`: turn it off.
- No argument: toggle it.

Then say which state it's in now ("Edit mode is on" / "Edit mode is off").

The mode lasts until it's turned off or the session ends. It covers only this session and its worktree.

## While it's on
These override two rules in CLAUDE.md's "Showing files and plans": you don't ask before opening a file in Rider, and you do re-open a file that's already open.

For each request from the user:

1. **Re-read every file from disk before editing it.** The user may have changed it since. Keep their changes. If something you changed earlier is missing, tell the user and ask before putting it back.
2. Make all of the request's edits.
3. **Open the edited file once** with `open -a Rider <absolute path>`, after all the edits to it and before running tests, so the user can read while the tests run. Don't use `-g`: in the background Rider didn't refresh. If several files changed, open the main one last so it ends up in front.
4. About 10 seconds after opening, re-read the file on disk and check your edit is still there. Rider can save its older copy over yours. If the edit is gone, tell the user.
5. Remind the user once per session: save (Cmd+S) before asking for an edit. If Rider still shows the old text, use File > Reload All from Disk before typing or saving.

The mode changes nothing else: edits only at the user's request, and the codeword rule for commits and pushes still applies.

## When it's off
CLAUDE.md's rules apply as written: give the path and ask before opening, and never re-open an open file.
