import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { asset } from "../asset.ts";
import { visibleGlitches } from "../glitches.ts";
import { parse } from "../mosaic.ts";
import { complete, credited, FIRST, LAST, people } from "../people.ts";
import { cut } from "../shards.ts";
import { createNet } from "./net.ts";

test("net: gives the same answers as the trained model", () => {
  const json = (f) => JSON.parse(readFileSync(new URL(f, import.meta.url), "utf8"));
  const net = createNet(json("./net-weights.json"));
  for (const { pixels, logits } of json("./net-samples.json")) {
    const out = net(Float32Array.from(Buffer.from(pixels, "base64"), (v) => v / 255));
    out.logits.forEach((v, i) => assert.ok(Math.abs(v - logits[i]) < 0.01, `${v} vs ${logits[i]}`));
  }
});

test("placeholder glitches never reach the published site", () => {
  const list = [{ kind: "note", text: "real" }, { kind: "note", text: "generic", placeholder: true }, { kind: "note", text: "forgot ____" }];
  assert.deepEqual(visibleGlitches(false, list).map((g) => g.text), ["real"]);
  assert.equal(visibleGlitches(true, list).length, 3);
});

test("mosaic: the pieces fill the portrait exactly, one for each person", () => {
  assert.equal(new Set(people.map((p) => p.id)).size, people.length);
  for (const count of [people.length, people.length + 1, people.length + 2, people.length + 3]) {
    const shards = cut(count);
    assert.equal(shards.length, count);
    for (const { outline } of shards)
      outline.forEach(([x, y], i) => {
        const [a, b] = outline[(i + 1) % outline.length];
        assert.ok(x * b - a * y > 0, `${count} pieces, folded`);
      });
    const placed = shards.map(({ at, outline }) => outline.map(([x, y]) => [x + at[0], y + at[1]]));
    const inside = ([x, y], poly) =>
      poly.filter(([ax, ay], i) => {
        const [bx, by] = poly[(i + 1) % poly.length];
        return ay > y !== by > y && x < ax + ((bx - ax) * (y - ay)) / (by - ay);
      }).length % 2 === 1;
    for (let i = 0; i < 60; i++)
      for (let j = 0; j < 60; j++) {
        const point = [(i + 0.513) / 60 - 0.5, (j + 0.487) / 60 - 0.5];
        assert.equal(placed.filter((p) => inside(point, p)).length, 1, `${count} pieces at ${point}`);
      }
  }
});

test("mosaic: the credits need the first and the last, and nobody else", () => {
  assert.ok(credited([FIRST, LAST]));
  assert.ok(!credited([FIRST]) && !credited([LAST]));
  assert.ok(!credited(people.map((p) => p.id).filter((id) => id !== LAST)));
});

test("mosaic: complete means everyone with a story, not everyone with a name", () => {
  const all = people.filter((p) => p.after).map((p) => p.id);
  assert.ok(complete(all));
  for (const id of all) assert.ok(!complete(all.filter((x) => x !== id)), id);
});

test("mosaic: a damaged save starts over instead of breaking the game", () => {
  for (const raw of [null, "", "{", "null", "[]", '{"stolen":"samdani"}']) assert.deepEqual(parse(raw).stolen, []);
  assert.deepEqual(parse('{"stolen":["samdani",4],"photo":"javascript:alert(1)"}'), { stolen: ["samdani"], photo: undefined });
});

test("asset: adds the GitHub Pages folder to own files only", () => {
  assert.equal(asset("/assets/a.png", "/hel"), "/hel/assets/a.png");
  assert.equal(asset("/assets/a.png", ""), "/assets/a.png");
  for (const other of ["https://example.com/a.png", "//example.com/a.png", "data:image/png;base64,x"]) assert.equal(asset(other, "/hel"), other);
});
