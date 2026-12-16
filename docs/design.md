# Design: hel

The locked system. Every Hallmark run reads this first (`AGENTS.md` points here) and pages share it. Change it on purpose; the file is the rule.

## System
- Genre: playful
- Shape of the first page: one sticky machine that comes apart as you scroll; its six parts are the whole bio
- Shape of the game (`/mosaic/`): a low-poly theatre, one window, no scrolling
- Theme: custom (vibe: "blackboard pad, quick chalk, one copper wire")
- Axes: dark/hand/chromatic-copper
- Idea: home is what I am made of, the game is who I am made of; a raccoon stole all of it
- Signature: a chalk-drawn machine that can be thrown about

## Tokens
`app/tokens.css` is the source of truth; `app/layout.tsx` loads the faces, and `app/(site)/page.tsx` adds Press Start 2P for the terminal alone. The roles:
```css
:root {
  --color-paper: oklch(17% 0.018 162); --color-paper-2: oklch(26% 0.024 162); --color-paper-3: oklch(32% 0.028 162); --color-sheet: oklch(21.5% 0.021 162);
  --color-ink: oklch(94% 0.014 155); --color-ink-2: oklch(84% 0.02 158); --color-muted: oklch(72% 0.026 160);
  --color-rule: oklch(36% 0.03 160); --color-grid: oklch(21.5% 0.024 160);
  --color-copper: oklch(68% 0.145 45); --color-copper-ink: oklch(76% 0.125 42);
  --color-fur: oklch(44% 0.03 160); --color-pitch: oklch(12% 0.014 165);
  --color-accent: var(--color-copper-ink); --color-accent-ink: var(--color-sheet); --color-focus: var(--color-copper-ink);
  --font-display: var(--font-shantell), ui-rounded, sans-serif; --font-body: var(--font-albert), ui-sans-serif, sans-serif; --font-outlier: var(--font-jetbrains), ui-monospace, monospace;
  --radius-card: 4px; --radius-hand: 14px 4px 16px 5px / 5px 15px 4px 14px; --radius-pill: 999px; --rule-hair: 1px; --shadow-card: none;
}
```
The spacing scale, the type scale, the easings and the durations live in the same file.

- Copper is the only accent. `--color-copper` fills and draws; `--color-copper-ink` is the one for text.
- Dark is the only mode. Text on a copper fill is `--color-pitch`, never ink.
- JetBrains Mono is for the machine's voice (logs, signals, code), never for labels.

## Surfaces
- Page: paper with a 24px grid in `--color-grid`.
- Sheet: `--color-sheet`, a 2px ink border and `--radius-hand`. No shadows; never a sheet inside a sheet.
- Dividers inside content: 2px dashed ink.

## Blog
- Index: the newest post is one wide sheet with the raccoon peeking over it; older posts are rows, date left.
- Post: text sits straight on the pad, no sheet and no contents list. Each h2 hangs in the left column beside its text.
- Reading progress is the copper wire under the header, CSS only, and off under reduced motion.

## Controls
- Primary (`.button`): ink fill, copper-ink on hover · `--radius-hand` · 48px, display face
- Secondary (`.chip`): sheet fill, 2px ink outline · `--radius-hand` · 44px, body face

## Drawing
- The raccoon, the machine and the games are chalk-drawn: ink strokes, round caps and joins, copper for the part that matters.
- Drawings fill with `--color-fur` (fur, casing) and `--color-pitch` (masks, screens, shading), never with ink, or the raccoon turns into a negative.
- The machine's screen is blank until the sixth part is behind the visitor. Then it smiles.
- On home, the part being read about grows and comes out in front of the case. Its words light up with the scroll, CSS only; key words end in copper.
- Icons are `Doodle` (`components/doodle.tsx`). They boil on hover.

## Motion
- Character: hand-made and brisk, driven by scroll and by the visitor. Under reduced motion it ends at once; `.keep-motion` in `app/base.css` is the opt-out.
- The machine is the one set piece. Without WebGL or scripts, or if it fails to download, the raccoon stands in for it. "Hold still" stops the wobble and is kept between pages; under reduced motion it starts on.

## Theatre (the game)
- Sets and props are low-poly 3D with real light and shadow (`lib/stage.ts`). Only people, the raccoon and things that are drawn (a label, a view, a screen) are flat.
- Flat colour on visible facets: no outlines on 3D things, no photo textures, no gloss. Floors and walls are faceted too: `boards`, `tiles`, `grass`, `bricks`, `plaster`, `sky` (`lib/props.ts`).
- A set has two to four background pieces, muted and at the back or sides. The person and the one thing to touch are the brightest things in it. If it helps neither the joke nor the place, leave it out.
- Build with what is there: `model()` takes a Kenney model by name (`scripts/pack-models.mjs` lists and packs them), `solid()`, `box()` and `set()` make the rest, and `pranks/build.ts` has windows, curtains and flames.
- In the mosaic, people with a prank are bright and named. The others are small, dim and unnamed until pointed at or focused.
- Every prank has four beats: sneak in, make trouble, it shows, snatch and run. One gesture each. Nobody can lose; mistakes make it easier.
- The mischief fails, or backfires, in a way that shows who the person is. That moment is the theft.
- No two pranks share a gesture and a setting. Current gestures: hold to tug (samdani), hook (Shafin), follow the hats (Ramya), timed pop-up (nafis), draw (afreen), lock (fariba), choose by doing (tansiba), push then do nothing (wasi), turn, fold or squash (minsu), pull coins (pam), swap props (sana), swipe steps (priti), kick and pass (orko), shield the flame (sephi).
- Copper labels mark the things to touch. An optional extra keeps the plain label.
- Frame for the front of the stage: things near the camera sit low, so check that their labels stay on screen at 375px wide.
- Words are short bubbles over whoever speaks: ink for people, dashed sheet for the raccoon's thoughts. Up to four in a row without something to do; keep the longer runs for the ending of a scene.
- Each set may have its own muted colours. Labels, bubbles and buttons keep the site's.
- Everything to press is a real button laid over its object. Holding also works as press on, press off, and everything that drags can be pressed instead (`pranks/pull.ts`).
- The portrait has one shard for every name in `lib/people.ts`, including people with no prank yet. Shards are faceted 3D (`lib/gem.ts`) with broken outlines (`lib/shards.ts`), and no two share a colour (`lib/furs.ts`).
- A floating shard shows its owner's face. At home it shows its part of one whole portrait: light and dark from the picture, colour from the owner. The bevel and the dark crack around each shard always stay visible, also when the portrait is complete.
- The credits name everyone with their colour and what they gave (`steals`), stolen or not; what was stolen is in copper. Somebody without `steals` yet is credited for their piece, by colour. Nobody is "in the workshop" there.
- One tune (`lib/music.ts`), from "Sneak in" until the paw print. It never starts by itself, drops to a quarter for the candle, pauses when the tab is hidden, and "Music on / off" is always in the top right corner and remembered.
- White with a copper paw print is the visitor's shard. It appears once, after the credits.
- The opening screen has two texts: the usual one, and one for a visitor who has stolen from everyone with a prank (`complete()` in `lib/people.ts`).
- At the snatch the room goes dim and the shard glows in its owner's colour. Copper stays for the label.
- The player is the grey raccoon, and the only grey one. Everyone else is the same raccoon in their own colour, set in `lib/art.ts`, and turns to face the player. They are 1.5 to 2 times the size of the player (1.6 to 2.1 against 1.05), each with their own height: pam is the smallest, samdani and Ramya the tallest. Give people with a prank a colour nobody else with a prank has, and check it against their set.
- All raccoons are placeholders: `lib/sprite.ts`, `lib/art.ts`. `scripts/raccoon-furs.mjs` dyes the coloured sheet from the grey one.

## Images
- Import artwork (`@/assets/...`). Files in `public/` are written as `/assets/...` and go through `asset()` (`lib/asset.ts`), or they break under `/hel/` on GitHub Pages. Images in blog posts do this by themselves.

## Variants
- `.terminal`: the machine's lit screen, with its own warm copper and verdigris set. It is the only surface with its own palette.

## Exports
`app/tokens.css` in this project. Tailwind, DTCG or shadcn blocks are added here on request.

---

*Written and formatted by Claude.*
