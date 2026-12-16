import * as THREE from "three";
import { progress, steal } from "@/lib/mosaic";
import { prop } from "@/lib/art";
import { cap, facets } from "@/lib/gem";
import { FIRST, LAST, people } from "@/lib/people";
import type { Props } from "@/lib/props";
import { cut, type Point } from "@/lib/shards";
import { createStage, ease } from "@/lib/stage";
import { hub } from "./blast";
import { pranks } from "./pranks";
import { finale } from "./pranks/sephi";

const paw = prop(200, 200, `<rect width="200" height="200" fill="#f4efe4" stroke="none"/><g fill="#d9793f" stroke="none" transform="translate(100 98) rotate(8) scale(.82) translate(-100 -103)"><path d="M100 98C122 98 138 120 138 136C138 152 124 154 100 150C76 154 62 152 62 136C62 120 78 98 100 98Z"/><ellipse cx="58" cy="98" rx="12" ry="17" transform="rotate(-28 58 98)"/><ellipse cx="84" cy="73" rx="12" ry="19" transform="rotate(-8 84 73)"/><ellipse cx="116" cy="73" rx="12" ry="19" transform="rotate(8 116 73)"/><ellipse cx="142" cy="98" rx="12" ry="17" transform="rotate(28 142 98)"/></g>`);

type Cue = "skip" | "leave";
export type Scene = { id: string } | "hub" | "ending" | "credits" | "after" | "over";

export function direct(canvas: HTMLCanvasElement, still: boolean, props: Props, onScene: (scene: Scene) => void) {
  const stage = createStage(canvas, still, props);
  let cue: (c: Cue) => void = () => {};
  let applause: () => void = () => {};
  let dead = false;

  const visit = async (id: string) => {
    onScene({ id });
    const w = stage.world();
    const result = await Promise.race([pranks[id](w, stage).then(() => "done" as const), new Promise<Cue>((resolve) => (cue = resolve))]);
    cue = () => {};
    w.clear();
    if (result === "leave") return w.end();
    if (id === LAST) {
      onScene("ending");
      await finale(w, stage);
      steal(id);
      w.end();
      onScene("credits");
      await new Promise<void>((resolve) => (applause = resolve));
      onScene("after");
      return afterwards();
    }
    w.light(1.2, 120);
    onScene("hub");
    await w.snatch(id);
    steal(id);
    w.end();
  };

  const afterwards = async () => {
    const w = stage.world();
    w.room("#1d2b25", "#16231d");
    w.look(0, 1.2, 4, 3.2, 0.001);
    const { raccoon } = w;
    raccoon.node.position.set(-4, 0, 0.8);
    // player's shard
    const outline = cut(people.length)[16].outline.map(([x, y]): Point => [x * 4, y * 4]);
    const across = 2 * Math.max(...outline.flat().map(Math.abs));
    const blank = w.keep(facets({ color: "#f4efe4", glow: 0.45 }));
    const printed = w.keep(facets({ map: w.keep(w.picture(paw)), glow: 0.45 }));
    const front = new THREE.Mesh(w.keep(cap(outline, 0.12, (x, y) => [x / across + 0.5, y / across + 0.5])), blank);
    const back = new THREE.Mesh(w.keep(cap(outline.map(([x, y]) => [-x, y]), 0.12)), blank);
    back.rotation.y = Math.PI;
    front.castShadow = true;
    const shard = w.set([0.75, 0.72, 0.6], front, back);
    shard.rotation.set(-0.08, -0.12, 0.08);
    await raccoon.go(-0.45, 0.8, "walk");
    await w.say("raccoon", "There's one piece left over, without any name on it.");
    await w.say("raccoon", `${people.length} people in the picture, and one space. I think this is yours.`);
    await w.tap({ label: "Leave a paw print", object: shard, size: [1.1, 1.1], named: true, copper: true });
    await raccoon.hop(0.2, 0, 0.95, 260, 0.35);
    raccoon.play("hold");
    await w.tween(160, (t) => shard.scale.setScalar(1 - 0.12 * t));
    front.material = printed;
    await w.tween(420, (t) => shard.scale.setScalar(0.88 + 0.12 * t), ease.back);
    await w.wait(500);
    await raccoon.go(-0.6, 0.8, "walk");
    raccoon.look(true);
    raccoon.play("dance");
    await w.say("raccoon", "Good. Now I have a bit of you, too.");
    await w.light(0, 0, w.still ? 0 : 600);
    onScene("over");
    await new Promise(() => {});
  };

  (async () => {
    while (!dead) {
      const { stolen } = progress();
      if (!stolen.includes(FIRST)) {
        await visit(FIRST);
        continue;
      }
      onScene("hub");
      const w = stage.world();
      const id = await hub(stage, w, stolen);
      w.end();
      await visit(id);
    }
  })();

  return {
    stage,
    skip: () => cue("skip"),
    leave: () => cue("leave"),
    applaud: () => applause(),
    destroy() {
      dead = true;
      stage.destroy();
    },
  };
}
