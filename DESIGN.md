# Beacon's look

How Beacon looks today, and the rules for anything new. What Beacon is and who it's for is in `PRODUCT.md`.

**This look is approved.** If the code and this file disagree, ask the user; it isn't permission to restyle. Improvements are welcome as proposals, shown before and after (see "Showing design changes" in `.agents/skills/impeccable/SKILL.md`). When one is approved, update this file in the same change.

In one line: a black starfield, thin white console lines, white text, and color only where it means something.

## The stars

**The star positions never change.** They represent a real place that matters to the owner. They are content, not decoration. No design pass moves, regenerates, thins or tidies them, and `StarryBackground.spec.ts` fails if one shifts.

- 1px to 6px white dots that slowly fade in and out (2.8s to 9.4s), never brighter than 60%. With reduced motion they hold still at 30%.
- Behind them, a fade from black to blue-black: `#000000`, `#0a0a0f`, `#050510`. This is the only background gradient, and it stays exactly as it is.

## Color

Each color has a job. A new color, or a new job for one of these, needs the user's approval.

| Color | Job | Values in use |
|---|---|---|
| Black | Space: the background everywhere | The fade above; `black/20` for boxes inside cards; `black/40` behind the top bar |
| White | Text, lines, controls and the frame. Its strength shows importance | Text: `white` main, `white/70` to `white/90` supporting, `gray-300` and `gray-400` labels. Surfaces: `white/5` card, `white/10` control or selected, `white/15` to `white/20` hover. Lines: `white/10` to `white/20` |
| Green, yellow, red | Status: good or on, waiting or careful, wrong or unavailable | `400` for text and icons, `500` for lights, borders and tints, `green-600` for completed steps and switches that are on, `red-950` for a focused unavailable tab's text, on its white glow |
| Cyan | Rule references | `cyan-400/70`, `cyan-300` on hover and focus |
| Player colors | Whose thing it is, always with a name or icon | `red-700`, `green-700`, `yellow-300`, `blue-700`, `white` (`PLAYER_COLORS`) |
| Everything else | Charts and tech categories only | `tech-level-tree/palette.ts` and the dashboard charts |

**Exceptions today**, not to be copied:
- `GameStatusCard` uses blue, purple, orange and cyan for its icons and some of its numbers, and `MissionDataTable` uses blue for completed missions and full progress bars.
- The menu drawer (`SideDrawer`) and the avatar's color picker are plain white, or dark gray when the device is in dark mode.

## Glow

**In new work, only status lights glow** (`StatusLED`, also used by `SystemStatus`): 10px, in the light's own color at 90%. The one approved exception is a focused unavailable tab, in the table below.

These also glow today. They stay until the user approves a change, and aren't findings:

| Where | Glow |
|---|---|
| Console frame (`ContainerChrome`) | White: edges 10px at 40%, side ticks 8px at 50%, diamonds 10px at 60%. The corners don't glow: their clipped shape hides the shadow set in the code, so don't "fix" it |
| `Badge` | 6px in its color at 50%, white at 25% |
| Toasts | 15px in their color at 60%, white at 30%, over a slightly blurred background |
| Keyboard focus on `IconButton`, wizard steps and rule references | 6px to 8px, white or cyan |
| Keyboard focus on an unavailable tab | Three white shadows at 75%: 4px, 10px and 16px, around dark red text |

Never use purple or blue gradients, gradient text or frosted glass. The toast's blur is the one exception.

## Type

- **Oxanium** for everything except the display name. Only weight 400 is set up, so the browser may be faking the heavier weights in use (500 to 700).
- **Bruno Ace** for the display name: "B.E.A.C.O.N." on the title page, and the heading of the unsupported screen message.
- **Monospace** for rule references, ids and dates.
- Most text is `text-sm`. Labels and notes are `text-xs`, `ClippedButton`, tabs and card titles `text-lg`, `BasicButton` `text-base`, and page headings and key numbers `text-2xl` to `text-3xl`.

## Shape

- **Shared buttons have two shapes:**
  - `ClippedButton` is for the console's main actions, such as starting a scenario or moving through the wizard. All four corners are clipped, 12px by 8px, and a white line underneath marks hover.
  - `BasicButton` is for everyday actions inside a panel, such as starting or canceling an econ round. It's a plain `rounded-md` box, `white/10` with a thin `white/20` border, and its fill lightens to `white/15` on hover.
- **Shared icon buttons** are bare icons, with no box around them:
  - `IconButton` is for an action that is only an icon, such as the settings icon. It's 48px wide and as tall as what it sits in, `gray-400`, and white on hover or while pressed (`aria-pressed`).
  - `InfoButton` is the small "i" that explains what it sits beside. It's a 20px `white/70` icon, white on hover.
- **Tabs have clipped corners** too: 18px by 12px on the top two. A white line underneath marks the selected tab.
- **The console frame** has 48px corner brackets with 2px lines, thin edges that fade out at both ends, and small ticks and diamonds down the sides.
- **Cards** (`BasicCard`) are `white/5` with a `white/10` border, `rounded-lg` and 24px of padding. Boxes inside them are `black/20` with a `white/5` border.
- **Tooltips** (`Tooltip`) are solid `neutral-900` with a `white/30` border, so stars never show through the text.
- **Badges, lights, step numbers and switches** are fully round.

## Motion

Mostly short changes of color or opacity, 150ms to 300ms. The drawer, toasts and switches slide, and the avatar's color swatches grow a little on hover. Only the stars and the attention dot (`AttentionBadge`) keep moving. Timings for new motion are in `.agents/skills/impeccable/reference/animate.md`.

## Accessibility

WCAG 2.1 AA wins over anything else in this file. The checklist is `.agents/commands/accessibility.md`.

- Text has at least 4.5:1 contrast. Large text, icons and control edges have at least 3:1. On the star background or a card, that means `white/50` or stronger for text and `white/40` or stronger for icons and edges.
- Touch targets are at least 44×44px.
- Keyboard focus is always visible. New focus styles are a solid outline, such as the 2px white ring on `ColoredAvatar`. The one exception is the glow on a focused unavailable tab (Glow, above), which the user chose.
- Color never carries meaning alone.

**Known failures.** These are recorded, not approved, and get fixed through the UI audit (#170):

| Where | Problem |
|---|---|
| Rules summary | Rules that are off are `white/40` (about 3.8:1) |
| Tech tree levels | White numbers on purchased levels are below 4.5:1 in 10 of the 13 palette colors (2.4:1 on yellow). The borders of levels you can buy are below 3:1 in 11 of 13 (1.8:1 on violet and red). The buttons are 24px |
| Tech tree info icon | It is `white/30` (about 2.6:1) and 14px wide; focus only brightens it |
| Econ panel | Input borders are `white/20` (about 1.8:1), and focus only brightens the border. Inputs are about 40px high |
| `BasicButton` | It is about 40px high |
| Wizard steps | Completed steps, which can be pressed, are 28px high |
| Attention dot, toasts, rule switches | They keep pulsing or sliding with reduced motion on |
| Rule switches | The track is `white/20` when off (about 1.9:1) |
| Toasts | The close button is 24px |
| Player color | `blue-700` is right at the 3:1 limit (2.9 to 3.1) |

Unavailable tabs and an unavailable `IconButton` are dark red at 1.8:1 or less. WCAG allows that for disabled controls, but they are hard to read.

## Building blocks

- Shared components are in `frontend/src/shared/ui/`. Judge them in Storybook, on `StarryBackground`.
- Preline stays.
