---
name: scratch
description: Save the user's clipboard (large or secret data) to a private file under .scratch/paste/ without the contents entering the session, then hand back the file path. Only runs when the user types /scratch.
disable-model-invocation: true
argument-hint: "[file-name] [--clear]"
---

# Scratch

The user has copied data to their clipboard that is too large or too sensitive to paste into the conversation. Your job is to put it in a file and give them the path, **without ever seeing the contents**.

## Steps

1. Run the script once, passing through the user's arguments unchanged:

   ```bash
   .agents/scripts/scratch.sh $ARGUMENTS
   ```

   - The optional file name sets the name, for example `dump.json`. Otherwise the file is `paste-<timestamp>.txt`.
   - `--clear` empties the clipboard after saving. Suggest it when the user says the data is a secret.
   - The script prints only the file path and its byte and line counts.

2. Reply with the full absolute path it printed and the size. Nothing else is needed.

3. If it fails because the clipboard is empty, tell the user to copy the data first and run `/scratch` again. Don't retry on your own.

## Never

- Read, `cat`, `head`, `grep`, open, or otherwise inspect the file's contents, or run `pbpaste` yourself, in this skill or later in the session, unless the user explicitly asks you to work with that file. If they ask, warn once when the file looks like it holds secrets (they chose this command to keep them out), then follow their instruction.
- Copy, move or commit the file anywhere outside `.scratch/`. `.scratch/` is gitignored and isn't mounted into any Docker container.

## Without Claude

The user can skip the session entirely by typing `! .agents/scripts/scratch.sh [name] [--clear]` in the prompt. Only the path and size are printed.

## Cleanup

Files stay until deleted. Remove them with `rm -rf .scratch/paste` when they're no longer needed. Only do this yourself when the user asks.
