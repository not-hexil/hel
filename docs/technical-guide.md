# Technical guide: a low-poly story game in a web page

How the game at `/mosaic/` works, written for someone who wants to build their own with it. For the visual rules, see [design.md](design.md).

**You need to know:** TypeScript, a little React, and what a position in 3D is. You do not need to know Three.js well.

## Contents

1. [What you can reuse](#1-what-you-can-reuse)
2. [Run it](#2-run-it)
3. [How the parts fit together](#3-how-the-parts-fit-together)
4. [The stage](#4-the-stage)
5. [Write a scene](#5-write-a-scene)
6. [People and progress](#6-people-and-progress)
7. [The mosaic](#7-the-mosaic)
8. [Art, models and sound](#8-art-models-and-sound)
9. [The drawing recogniser](#9-the-drawing-recogniser)
10. [Accessibility](#10-accessibility)
11. [Publishing](#11-publishing)
12. [Make it yours](#12-make-it-yours)
13. [Limits and traps](#13-limits-and-traps)
14. [Licences](#14-licences)

## 1. What you can reuse

The game is a fixed first scene, any number of scenes in any order, and a fixed last scene. Every finished scene puts one piece into a picture. Most of the code does not care what your story is.

| Part | Files | Tied to this story? |
|---|---|---|
| 3D stage, speech, buttons, timing | `lib/stage.ts` | Only the shared "snatch" ending |
| Floors, walls, loading models | `lib/props.ts` | No |
| Cutting a picture into shards | `lib/shards.ts`, `lib/gem.ts` | No |
| Progress saved in the browser | `lib/mosaic.ts` | No |
| Looping music with an off switch | `lib/music.ts` | Only the file name |
| Running a small neural net | `lib/sim/net.ts` | No |
| Order of scenes, post-credits | `components/mosaic/director.ts` | Partly |
| The mosaic you pick people from | `components/mosaic/blast.ts` | Partly |
| The scenes | `components/mosaic/pranks/*.ts` | Yes |
| Names and words | `lib/people.ts` | Yes |

## 2. Run it

You need a current Node.js (22.18 or later, because one script and the tests import TypeScript directly) and pnpm.

```sh
pnpm install
pnpm dev        # then open http://localhost:3000/mosaic/
pnpm test       # the rules: shards, progress, the neural net, blog posts
pnpm lint
pnpm build      # plain files in out/
```

| Used for | Package |
|---|---|
| Pages | Next.js 16.5, React 19, exported as static files |
| 3D | Three.js 0.187 |
| Everything else in the game | nothing: no game engine, physics, animation or state library |

There is no server and no account. Nothing a player does leaves their browser.

## 3. How the parts fit together

```
game.tsx        React: opening screen, speech bubbles, buttons, credits
   │  on "Sneak in": loads the 3D code and the models
   ▼
director.ts     which scene comes next
   │
   ├─ blast.ts          the mosaic: pick somebody
   └─ pranks/<id>.ts    one scene each
          │
          ▼
      stage.ts          renderer, camera, light, time, speech, things to press
```

**Two layers.** The 3D picture is a canvas. Everything to read or press is HTML on top of it. The stage publishes a small description of that layer, called the `hud`, and React draws it:

```ts
type Hud = { hots: Hot[]; bubble: Bubble | null; loot: Loot | null };
```

React reads it with `useSyncExternalStore(stage.subscribe, stage.hud, …)`, so it renders only when a button or bubble appears or goes. It does **not** render every frame. The stage moves the HTML elements itself: once a frame it projects each 3D object to the screen and sets `transform` on its button.

**Two lifetimes.** One *stage* lives as long as the canvas. Each scene gets its own *world*, from `stage.world()`, and `world.end()` frees what that scene made.

**Loading.** The opening screen is plain HTML. Three.js, the scenes and the models load when the player presses the button. If a download fails, the opening screen says so and the button tries again. Without WebGL, the page becomes a plain list of people.

## 4. The stage

Units are roughly metres. `x` goes right, `y` up, `z` towards the viewer. The floor is at `y = 0`. People stand around `z = -0.5`, the player around `z = 1`, the back wall around `z = -3`. The camera has a narrow 30 degree view, so things look flat and theatrical.

These are the words a scene can use. `w` is the world.

### Build

| Call | Makes |
|---|---|
| `w.room(floor, wall, depth?, [ground, behind]?)` | Floor and back wall. Surfaces: `boards`, `tiles`, `grass`, `bricks`, `plaster`, `sky` |
| `w.model(name, size, at, { turn, tint }?)` | A model from the pack. `size` is a height, or `[w, h, d]`. Its underside is at `at` |
| `w.box(w, h, d, color, at)` | A box with its underside at `at` |
| `w.solid(geometry, color, at?, glow?)` | Any Three.js shape in one flat-shaded colour |
| `w.set(at, ...parts)` | Several things that move as one |
| `w.card(src, height, at, { glow }?)` | A flat picture standing up, feet at `at` |
| `w.somebody(id, height, at, back?)` | A person. They breathe and turn to face the player |
| `w.keep(thing)` | Registers a geometry, material or texture you made yourself, so it is freed at the end |

### Speak

| Call | Does |
|---|---|
| `await w.say(id, text)` | A bubble with "Next" |
| `await w.ask(id, text, ...options)` | A bubble with answers. Gives back the number of the one picked |
| `w.bark(id, text, ms?)` | Words that do not stop the action |

`id` is a person, or `"raccoon"` for the player.

### Press

| Call | Does |
|---|---|
| `await w.tap(...targets)` | Waits for a press on one of them, gives back which |
| `w.hold(target)` | Gives `{ down, off }`. Holding works, and so does press on, press off |
| `w.hot(target)` | The raw version: `tap`, `press`, `release`, `drag`, `near` |
| `await pull(w, stage, targets, press)` | Drag something and let go, or just press it. In `pranks/pull.ts` |

A target is `{ label, object, size, lift?, named?, copper?, dim? }`. `size` is in world units and never ends up smaller than 44 pixels. `named` shows the label; without it, only screen readers get it. `dim` hides the label until it is pointed at or focused.

### Move and wait

| Call | Does |
|---|---|
| `await w.wait(ms)` | Waits |
| `await w.tween(ms, t => …, curve?)` | Runs `t` from 0 to 1. Curves are in `ease` |
| `w.every(dt => …)` | Every frame, until the scene ends. Gives back a function that stops it |
| `await w.until(done => …)` | Waits for anything: call `done(value)` |
| `w.look(x, y, w, h, ms?)` | Camera: centre, and how much must fit |
| `w.light(room, lamp, ms?)` | Brightness of the room and of the lamp |
| `await w.raccoon.go(x, z, "run" \| "walk" \| "sneak")` | Moves the player |
| `await w.raccoon.hop(x, y, z, ms?, arc?)` | Jumps the player |
| `w.raccoon.play(action)` | `idle walk run jump sneak slide fall dance caught hold` |
| `await w.react(id)` | The person's happy pose |

`w.look(0, 1.3, 5.6, 4)` means: show at least 5.6 wide and 4 high around (0, 1.3). The camera backs off until both fit, which is how one scene works on a wide screen and a phone.

### How a script can be interrupted

Scenes are plain `async` functions. JavaScript cannot cancel an `await`, so each world keeps a counter:

```ts
const until = (start) => {
  const mineNow = take;
  return new Promise((resolve) => start((value) => mineNow === take && !dead && resolve(value)));
};
```

Leaving a scene raises `take`. Whatever the script was waiting for never arrives, and the script is dropped. `say`, `tap`, `wait`, `tween` and the rest are all built on `until`.

**So never wait on a bare `Promise` or `setTimeout` inside a scene.** Use `w.wait` or `w.until`, or your script may carry on after the player has left. The same goes for `await import(…)`: import what a scene needs at the top of its file, so it is there before the game starts.

## 5. Write a scene

Every scene has four beats: sneak in, make trouble, something shows, take it. This is a complete one:

```ts
import type { World } from "@/lib/stage";

/** Steal the lamp. Nobody minds. */
export async function tonima(w: World) {
  w.room("#8a6b52", "#6f8580");
  w.look(0, 1.3, 5.6, 4, 0.001);
  w.somebody("tonima", 1.9, [1.4, 0, -0.5]);
  const lamp = w.model("lampRoundTable", 0.8, [0, 0, 0.6]);
  const { raccoon } = w;
  raccoon.node.position.set(-4, 0, 1.2);

  await raccoon.go(-1.4, 1.2, "sneak");
  await w.say("tonima", "That lamp is older than you.");
  await w.tap({ label: "Take the lamp", object: lamp, size: [0.8, 0.9], lift: 0.4, named: true, copper: true });
  await w.tween(400, (t) => lamp.position.setY(t));
  await w.react("tonima");
  await w.ask("tonima", "Keep it. It was always for you.", "Oh");

  w.prize.set(-1.6, 1.9, 0.9); // where the shard appears, clear of the lamp
}
```

The shared ending, `w.snatch`, runs by itself afterwards. To put a scene in the game:

1. **Person.** Fill in `is`, `steals` and `after` in `lib/people.ts`.
2. **Figure.** Give them art (section 8). With the stand-in raccoons, move their colour up in `lib/furs.ts`, raise `DRESSED`, and run `node scripts/raccoon-furs.mjs`.
3. **Scene.** Write it in `components/mosaic/pranks/<id>.ts`.
4. **List it** in `components/mosaic/pranks/index.ts`. Their piece of the mosaic opens by itself.

What makes a scene good here: one gesture, no losing, mistakes that make it easier, and an ending where the mischief fails in a way that shows who the person is.

## 6. People and progress

`lib/people.ts` is the cast:

```ts
type Person = {
  id: string;
  name: string;
  is?: string;      // who they are, in the plain list
  steals?: string;  // "You stole …", and their line in the credits
  after?: string;   // what happened, in one sentence
  memory?: string;  // one true sentence, shown at the theft
};
```

| Rule | Where | Meaning |
|---|---|---|
| `FIRST`, `LAST` | `lib/people.ts` | The opening and closing scene |
| `credited(stolen)` | `lib/people.ts` | First and last are done |
| `complete(stolen)` | `lib/people.ts` | Everyone with an `after` is done. Changes the opening text |

Progress is `{ stolen: string[], photo?: string }` in `localStorage`, under `hel-mosaic`. `parse()` treats it as untrusted: anything damaged starts over, and the photo must be an image data address. If storage is blocked, the game plays on without saving.

## 7. The mosaic

**Cutting.** `cut(count)` in `lib/shards.ts` gives one outline per person, filling a 1 by 1 square. It starts as a grid of four columns. Inner corners are moved by a fixed pseudo-random amount, then every inner line gets one more break. When the last row has more or fewer than four pieces, the line above it stays straight. Both neighbours compute the same break from the same numbers, so there are no gaps. The same count always gives the same pieces.

**Shape.** `cap(outline, depth, uv)` in `lib/gem.ts` turns an outline into one faceted side: a rim, a bevel at 76% of the size, and a chipped top. A shard is two of them, back to back.

**Colour.** `facets({ map, color, dyed: true })` takes only the light and dark from a picture, and the colour from the shard. It is a small change to Three.js's own Lambert material:

```glsl
float tone = dot(texture2D(map, vMapUv).rgb, vec3(0.2126, 0.7152, 0.0722));
diffuseColor.rgb = tone < 0.5
  ? diffuseColor.rgb * (0.04 + 1.92 * tone)
  : mix(diffuseColor.rgb, vec3(1.0), (tone - 0.5) * 1.7);
```

Any square portrait works. Strong contrast reads best.

**Movement.** In `blast.ts`, each loose piece is pulled home by a damped spring. A thrown piece flies free for a moment, bounces off the edges and pushes the others.

**What the test checks**, for four cast sizes: 3,600 points each land in exactly one piece, and every corner can be seen from the middle of its piece, so facets never fold over.

## 8. Art, models and sound

Files are imported, or loaded with `new URL("…", import.meta.url)`. Both survive being hosted in a subfolder.

| What | Size | Made by |
|---|---|---|
| Player, 8 sheets in `assets/raccoon/` | about 1.3 MB | Free art, dyed grey |
| Others, `assets/friends/friends.webp` | 0.9 MB | `scripts/raccoon-furs.mjs` |
| 63 models, `assets/models/props.glb` | 0.6 MB | `scripts/pack-models.mjs` |
| Music, `assets/audio/mischief.m4a` | 0.7 MB | ffmpeg, below |

Not all of it loads at once: the player's less common actions load when first used.

### Your own drawings

Put them in `assets/people/` and list them in `art` in `lib/art.ts`. Nothing else changes.

| Key | Shape |
|---|---|
| `mug` | Square, face in the middle |
| `full` | See-through background, feet on the bottom edge |
| `react` | Optional, same size as `full` |

The finished picture is `portrait` in the same file. The player's sheets are in `lib/sprite.ts`: columns, rows, which frames, and how fast.

### Recolouring one drawing into many

`scripts/raccoon-furs.mjs` measures how light each pixel is and swaps it for the same step on a new scale of eight tones: line, nose, deepest shade, mask, fur, blush, belly, white. In-between values are blended, so soft edges stay soft. It suits flat cartoon art with few tones. It does not suit photographs.

### Packing models

`scripts/pack-models.mjs` picks models by name from unpacked Kenney kits, recolours some materials, removes animations and skeletons, shrinks textures to 512 pixels, and writes one file. Its packages are not part of this project, so run it from a folder of its own:

```sh
npm i @gltf-transform/core @gltf-transform/extensions @gltf-transform/functions obj2gltf sharp
node pack-models.mjs <folder with the kits> <props.glb>
```

### A loop that stays in time

The original track is not in this repository; `assets/audio/CREDITS.md` says where it is from. Cut it to a whole number of bars, starting just before the first note. At 130 beats a minute, 33 bars are 33 × 4 × 60 ÷ 130 = 60.923 seconds:

```sh
ffmpeg -ss 1.23 -t 60.923 -i original.mp3 -map 0:a -map_metadata -1 \
  -af "volume=-9.7dB,afade=t=out:st=60.8:d=0.12" \
  -c:a aac -b:a 96k -movflags +faststart mischief.m4a
```

`lib/music.ts` must be started from a real press, or browsers refuse to play it.

## 9. The drawing recogniser

afreen's scene names what the player draws.

- **Data:** Google's Quick, Draw!, ten classes, 28 by 28 pixels.
- **Net:** three convolutions that each halve the picture, then one linear layer. 33,802 numbers.
- **Training:** `scripts/train-doodle-net.py`. It was right 89% of the time on 20,000 drawings it had not seen.
- **Storage:** every number becomes one byte, with one scale per layer, as base64 in `lib/sim/net-weights.json`. About 46 kB.
- **Running:** `lib/sim/net.ts`, about 85 lines and no library. A test compares it with the original's answers.

To teach it other things, change the classes in the training script, run it again, and replace the JSON file.

## 10. Accessibility

Built into the stage, so every scene gets them:

- Everything to press is a real `<button>`, at least 44 pixels, and works with Tab and Enter.
- Speech is announced to screen readers. The canvas is hidden from them.
- With reduced motion on, `w.still` is true: tweens jump to their end and the camera stops leaning.
- Holding can be done as two presses. A scene may let go for the player with `held.down = false`, and the next press starts again.

Up to the author of each scene:

- Anything that drags needs a press version. Use `pull()`.
- Anything timed has to get easier after a miss.
- Check `w.still` before adding movement of your own with `w.every`.

Every scene also has "Just grab it and run" ("Let go already" in the last one), added by `game.tsx`.

## 11. Publishing

The site is plain files, so any static host will do. `.github/workflows/pages.yml` publishes it to GitHub Pages on every push to `main`.

A GitHub project site lives in a subfolder, such as `/hel/`. The workflow passes that folder in as `PAGES_BASE_PATH`, and `next.config.ts` hands it to Next. Links, imports and `new URL` files follow by themselves. An address written by hand, such as `/assets/photo.png`, has to go through `asset()` in `lib/asset.ts`.

Test it before publishing:

```sh
PAGES_BASE_PATH=/hel pnpm build
mkdir -p /tmp/site && cp -r out /tmp/site/hel
python3 -m http.server 4518 -d /tmp/site    # open http://localhost:4518/hel/mosaic/
```

## 12. Make it yours

**Keep the structure, tell another story:**

1. Replace the cast in `lib/people.ts`. Set `FIRST` and `LAST`.
2. Give each person a colour in `wears`, in `lib/art.ts`.
3. Write the first and last scene, and empty the rest out of `pranks/index.ts`. The game is complete from there. Add the others one at a time.
4. The ending picture is `finale()` in `pranks/sephi.ts`, and `director.ts` imports it from there. Keep it, or write your own.
5. Change the words in `game.tsx`, `credits.tsx` and the end of `director.ts`.
6. Replace the portrait, the art and the music.
7. Rename the storage keys, `hel-mosaic` and `hel-quiet`.

**Only the stage, in another React project:** take `lib/stage.ts` and what it imports (`art`, `furs`, `gem`, `people`, `props`, `shards`, `sprite`), the `Overlay` and `Spot` components from `game.tsx`, and their styles from `mosaic.css`. The styles use the variables in `app/tokens.css`. Your bundler has to support `new URL("…", import.meta.url)`, and image imports have to give `{ src, width, height }`, as they do in Next.

**Only the shards:** `lib/shards.ts` and `lib/gem.ts` need nothing but Three.js.

## 13. Limits and traps

- **The mosaic's layout suits about twenty pieces.** `scatter()` in `blast.ts` places them around the picture for wide and tall screens. Far more or fewer need new numbers there.
- **The cast needs at least 17 people.** The visitor's blank shard in `director.ts` borrows the seventeenth outline, `cut(people.length)[16]`. With fewer, change that number or the ending breaks.
- **The sheet of figures fits 20 colours** at its present size, to stay under the 4096 pixels that some phones allow.
- **Same object, same colour, same place.** A shard in its owner's colour vanishes in front of its owner. Set `w.prize` to a clear spot.
- **Things near the camera sit low on the screen.** Check that their labels are visible at 375 pixels wide.
- **A copied model with a skeleton follows the original.** The packing script removes skeletons for that reason.
- **A new stage needs a new canvas.** `game.tsx` gives the canvas a new `key` each time the story ends.
- **iPhones ignore volume set by a page.** Make the file itself as soft as you want it.
- **Scripts find crashes, not bad pictures.** Look at screenshots of every scene after changing anything shared.

## 14. Licences

The code has the licence in [LICENSE](../LICENSE). The rest has its own terms, and you have to keep the credits that are required.

| What | By | Terms |
|---|---|---|
| Raccoon drawings | [null-painter-error](https://opengameart.org/content/cute-raccoon-2d-game-sprite-and-animations) | CC BY 4.0: credit, and say what you changed |
| Models | [Kenney](https://kenney.nl) | CC0: free, no credit needed |
| Quick, Draw! data | [Google](https://quickdraw.withgoogle.com/data) | CC BY 4.0: credit |
| Music | [Ed MusicProductions](https://pixabay.com/users/ed-musicproductions-50516060/) | From Pixabay. Read their licence before using it elsewhere |
| The quoted lines in the last scene | Dylan Thomas | Check the rules where you live |

The people are real. If you reuse this, please write about your own.

---

*Written and formatted by Claude.*
