import type { StaticImageData } from "next/image";
import black from "@/assets/friends/black.webp";
import blue from "@/assets/friends/blue.webp";
import brown from "@/assets/friends/brown.webp";
import green from "@/assets/friends/green.webp";
import lime from "@/assets/friends/lime.webp";
import magenta from "@/assets/friends/magenta.webp";
import orange from "@/assets/friends/orange.webp";
import pink from "@/assets/friends/pink.webp";
import purple from "@/assets/friends/purple.webp";
import red from "@/assets/friends/red.webp";
import sky from "@/assets/friends/sky.webp";
import teal from "@/assets/friends/teal.webp";
import white from "@/assets/friends/white.webp";
import yellow from "@/assets/friends/yellow.webp";
import navy from "@/assets/friends/navy.webp";
import maroon from "@/assets/friends/maroon.webp";
import mint from "@/assets/friends/mint.webp";
import lavender from "@/assets/friends/lavender.webp";
import peach from "@/assets/friends/peach.webp";
import olive from "@/assets/friends/olive.webp";
import sand from "@/assets/friends/sand.webp";
import me from "@/assets/raccoon/me.webp";
import { furs, type Fur } from "./furs";

export const art: Record<string, { mug?: StaticImageData; full?: StaticImageData; react?: StaticImageData }> = {};

export const portrait: StaticImageData = me;

const mugs: Record<Fur, StaticImageData> = { red, orange, yellow, lime, green, teal, sky, blue, purple, magenta, pink, brown, black, white, navy, maroon, mint, lavender, peach, olive, sand };

const wears: Record<string, Fur> = {
  samdani: "blue",
  shafin: "purple",
  ramya: "green",
  nafis: "brown",
  afreen: "magenta",
  fariba: "black",
  tansiba: "lime",
  wasi: "teal",
  minsu: "orange",
  pam: "yellow",
  orko: "red",
  sephi: "sky",
  sana: "white",
  priti: "pink",
  // in the workshop
  tonima: "lavender",
  fahim: "navy",
  saad: "olive",
  arafat: "mint",
  sadia: "maroon",
  shafia: "peach",
  fariha: "sand",
};
export const fur = (id: string): Fur => wears[id] ?? "brown";
export const tint = (id: string) => furs[fur(id)][0];
export const mug = (id: string) => (art[id]?.mug ?? mugs[fur(id)]).src;
export const prop = (w: number, h: number, body: string) =>
  `data:image/svg+xml,${encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w} ${h}" width="${w * 2}" height="${h * 2}" stroke="#14100e" stroke-width="5" stroke-linejoin="round" stroke-linecap="round" font-family="ui-rounded, sans-serif" font-weight="700" text-anchor="middle">${body}</svg>`)}`;
