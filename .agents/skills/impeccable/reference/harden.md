<!-- Changed for Beacon from Impeccable's original. See .agents/skills/CREDITS.md. -->

# Harden

A screen that only works with perfect data isn't finished. Make it survive real names, long games, lost connections and interrupted taps.

## Try to break it

- **Text:** very long and one-letter names, accents, emoji, and text with no spaces
- **Numbers:** zero, one, the most the rules allow, and more digits than the design expects
- **Lists:** empty, one item, and a late-game amount
- **Requests:** a slow answer, no answer, and an error for each call the screen makes
- **Timing:** double taps, leaving mid-request, reloading mid-round
- **Stored data:** missing, old or unreadable

## Text and space

- Let text wrap or shorten on purpose. Shortened text stays available in full to touch, keyboard and screen reader users.
- Flex and grid children need `min-w-0` or `min-h-0` before they can shrink.
- Avoid fixed widths and heights around text. Doubling Chrome's font size must not cut anything off.

## Errors

- Say what failed and what to do, near where it happened.
- Keep everything the player entered.
- Follow "`useEntityApi` — API layer" in `frontend/src/entities/README.md`: use `onError` when a screen shows its own message, and offer a retry only when the request is safe to repeat. An empty error list means nobody knows whether it was saved.

## States

- **Loading:** say what is loading. Prevent a second submit while one is running.
- **Empty:** say why it's empty and what to do next.
- **Locked or committed:** show why something can't be changed.

## Interrupted touch

For custom sliders, drag areas and maps:

- A second finger never makes the drag jump.
- `pointercancel`, `lostpointercapture`, releasing outside and window `blur` all end the drag cleanly.
- The next tap or drag works without a reload.

## Clean up

Remove listeners, timers and pending requests when a component unmounts.

## Check

Add a test for each problem you fix, in the container that can catch it. Say which failures you tried, how, and what you couldn't test.
