"use client";

import { fur, tint } from "@/lib/art";
import { useProgress } from "@/lib/mosaic";
import { people } from "@/lib/people";

export function Credits({ onDone }: { onDone?: () => void }) {
  const { stolen, photo } = useProgress();
  return (
    <section className="credits" aria-label="Credits" tabIndex={-1} ref={(el) => el?.focus({ preventScroll: true })}>
      <div>
        <h2>Stolen from, with love</h2>
        <ul>
          {people.map((p) => (
            <li key={p.id} data-home={stolen.includes(p.id) || undefined} style={{ "--shard": tint(p.id) } as React.CSSProperties}>
              <b>{p.name}</b> {p.steals ?? `the ${fur(p.id)} piece`}
            </li>
          ))}
        </ul>
        {photo && (
          <figure>
            {/* eslint-disable-next-line @next/next/no-img-element -- the photo was taken in this tab */}
            <img src={photo} alt="A vase, ruined by a raccoon" width={480} height={359} />
            <figcaption>“Untitled, with vase.” Photo by nafis</figcaption>
          </figure>
        )}
        <p>“Rage, rage against the dying of the light” is from Dylan Thomas’s Do not go gentle into that good night. sephi showed it to me.</p>
        <p className="credit">
          All the raccoons are adapted from <a href="https://opengameart.org/content/cute-raccoon-2d-game-sprite-and-animations">Cute raccoon 2d game sprite and animations</a> by null-painter-error, <a href="https://creativecommons.org/licenses/by/4.0/">CC BY 4.0</a>. They were cropped, packed into sheets and dyed.
        </p>
        <p className="credit">
          Most of the furniture, trees, food and small things, and Shafin’s whole court, are by <a href="https://kenney.nl">Kenney</a>, who gives them away (CC0).
        </p>
        <p className="credit">
          Afreen’s wand learned to recognise drawings from <a href="https://quickdraw.withgoogle.com/data">Quick, Draw!</a> by Google, <a href="https://creativecommons.org/licenses/by/4.0/">CC BY 4.0</a>.
        </p>
        <p className="credit">
          The music is “Ernest the Mischievous” by <a href="https://pixabay.com/users/ed-musicproductions-50516060/">Ed MusicProductions</a>, from Pixabay.
        </p>
        <p className="credit">
          The 3D runs on <a href="https://threejs.org">Three.js</a>. The fonts used are Shantell Sans and Albert Sans.
        </p>
        {onDone && <button type="button" className="button" onClick={onDone}>Wait, what is that?</button>}
      </div>
    </section>
  );
}
