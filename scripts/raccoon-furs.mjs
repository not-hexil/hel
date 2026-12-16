// dyes the grey raccoon in assets/raccoon/ for everyone else The sheet has two a row, and six frames each: four standing, two cheering. */
import { mkdirSync } from "node:fs";
import { createRequire } from "node:module";
import { pathToFileURL } from "node:url";
import { DRESSED, furs } from "../lib/furs.ts";

const here = createRequire(import.meta.url);
const sharp = createRequire(here.resolve("next/package.json"))("sharp");

const rgb = (hex) => hex.slice(1).match(/../g).map((c) => parseInt(c, 16));
const mix = (a, b, t) => a.map((v, i) => v + (b[i] - v) * t);
const light = ([r, g, b]) => 0.299 * r + 0.587 * g + 0.114 * b;

export const tones = (fur) => {
  const f = rgb(fur);
  const pale = light(f) > 200;
  return [[14, 12, 12], [27, 27, 30], mix(f, [20, 16, 34], pale ? 0.5 : 0.72), mix(f, [24, 20, 38], pale ? 0.38 : 0.56), f, pale ? [246, 214, 208] : mix(mix(f, [240, 170, 155], 0.6), [255, 240, 230], 0.25), pale ? [255, 255, 255] : mix([250, 242, 230], f, 0.1), [255, 255, 255]];
};
export const GREY = tones("#92969c").map(light);

export const dye = (px, from, to, skip = () => false) => {
  for (let i = 0; i < px.length; i += 4) {
    if (!px[i + 3] || skip(i / 4)) continue;
    const l = light([px[i], px[i + 1], px[i + 2]]);
    let k = 1;
    while (k < from.length - 1 && l > from[k]) k++;
    const c = mix(to[k - 1], to[k], Math.min(1, Math.max(0, (l - from[k - 1]) / (from[k] - from[k - 1]))));
    for (let j = 0; j < 3; j++) px[i + j] = Math.round(c[j]);
  }
};
export const read = async (file) => {
  const { data, info } = await sharp(file).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
  return { data, raw: { width: info.width, height: info.height, channels: 4 } };
};
export const ground = ({ data, raw: { width: w, height: h } }) => {
  const seen = new Uint8Array(w * h);
  const todo = [];
  const visit = (i) => !seen[i] && Math.hypot(...[0, 1, 2].map((j) => data[i * 4 + j] - data[j])) < 45 && ((seen[i] = 1), todo.push(i));
  for (let x = 0; x < w; x++) [x, (h - 1) * w + x].forEach(visit);
  for (let y = 0; y < h; y++) [y * w, y * w + w - 1].forEach(visit);
  while (todo.length) {
    const i = todo.pop();
    if (i % w) visit(i - 1);
    if (i % w < w - 1) visit(i + 1);
    if (i >= w) visit(i - w);
    if (i < (h - 1) * w) visit(i + w);
  }
  return seen;
};

if (import.meta.url === pathToFileURL(process.argv[1]).href) {
  const assets = new URL("../assets/", import.meta.url).pathname;
  mkdirSync(`${assets}friends`, { recursive: true });
  const cell = { left: 140, top: 4, width: 340, height: 378 };
  const frames = [...[0, 3, 6, 9].map((n) => ["idle", n]), ...[1, 8].map((n) => ["dance", n])];
  const strips = [];
  const names = Object.keys(furs);
  for (const [n, name] of names.entries()) {
    const to = tones(furs[name][0]);
    for (const [k, [sheet, f]] of n < DRESSED ? frames.entries() : []) {
      const cut = await sharp(`${assets}raccoon/${sheet}.webp`).extract({ ...cell, left: cell.left + (f % 4) * 532, top: cell.top + Math.floor(f / 4) * 446 }).ensureAlpha().raw().toBuffer();
      dye(cut, GREY, to);
      strips.push({ input: cut, raw: { ...cell, channels: 4 }, left: ((n % 2) * frames.length + k) * cell.width, top: Math.floor(n / 2) * cell.height });
    }
    const me = await read(`${assets}raccoon/me.webp`);
    const behind = ground(me);
    const back = rgb(furs[name][1]);
    dye(me.data, GREY, to, (i) => behind[i]);
    behind.forEach((b, i) => b && me.data.set(back, i * 4));
    await sharp(me.data, { raw: me.raw }).extract({ left: 190, top: 50, width: 1400, height: 1400 }).resize(320).webp({ quality: 82 }).toFile(`${assets}friends/${name}.webp`);
  }
  await sharp({ create: { width: cell.width * frames.length * 2, height: cell.height * Math.ceil(DRESSED / 2), channels: 4, background: "#0000" } }).composite(strips).webp({ quality: 82 }).toFile(`${assets}friends/friends.webp`);
}
