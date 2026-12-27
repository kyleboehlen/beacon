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
- No mobile or portrait layouts: don't design for, test at, or flag layouts below 1024×600. Tailwind's `sm:` and `md:`
  breakpoints never apply in the running app.

## Future Considerations
- Interactive rules tutorial -- planned but not yet implemented