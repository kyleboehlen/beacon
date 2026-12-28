---
apply: always
---

# In-Person Play Design Notes

## Physical Components (app must NOT replace)
- **Physical dice** -- players roll real dice; app should not provide digital dice
- **Physical cards** -- players draw real cards; app should not replace card drawing
- **Physical alien chits** -- players draw real alien chits; app should not replace chit drawing

## Session Limits
- Only allow **one active session** for the shared map at any given point in time
- You should play together in person with a shared map

## Supported Screens
- Beacon runs on landscape screens at least **1024×600** (touchscreen consoles, tablets, laptops). `ScreenSizeGuard`
  (`frontend/src/shared/ui/screen-size-guard`, mounted in `App.vue`) covers the app with a "Screen Size Not Supported"
  message on anything narrower, shorter, or in portrait.
- No mobile or portrait layouts: don't design for, test at, or flag layouts below 1024×600. Write the desktop
  value unprefixed and don't use `sm:`, `md:` or `lg:`. They apply at the default font size, but Tailwind's breakpoints
  are in rem, so a larger Chrome font size can switch them off and bring back the unprefixed value.
- Browser zoom shrinks the viewport, so zooming far enough brings up the guard. That's a known exception to WCAG 1.4.10
  Reflow. Larger text is covered instead by Chrome's font-size setting, which keeps the viewport: text resizes to 200%
  that way without loss of content (WCAG 1.4.4).

## Future Considerations
- Interactive rules tutorial -- planned but not yet implemented