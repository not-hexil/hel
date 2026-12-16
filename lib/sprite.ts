import friendsSheet from "@/assets/friends/friends.webp";
import crouch from "@/assets/raccoon/crouch.webp";
import dance from "@/assets/raccoon/dance.webp";
import idle from "@/assets/raccoon/idle.webp";
import jump from "@/assets/raccoon/jump.webp";
import ko from "@/assets/raccoon/ko.webp";
import run from "@/assets/raccoon/run.webp";
import slide from "@/assets/raccoon/slide.webp";
import walk from "@/assets/raccoon/walk.webp";
import { DRESSED } from "./furs";

export type Action = { sheet: { src: string; width: number; height: number }; cols: number; rows: number; frames: number[]; fps: number; once?: boolean };
const all = (n: number) => Array.from({ length: n }, (_, i) => i);

export const actions = {
  idle: { sheet: idle, cols: 4, rows: 3, frames: all(11), fps: 8 },
  walk: { sheet: walk, cols: 4, rows: 3, frames: all(11), fps: 14 },
  run: { sheet: run, cols: 4, rows: 3, frames: all(12), fps: 20 },
  jump: { sheet: jump, cols: 4, rows: 3, frames: all(11), fps: 18 },
  sneak: { sheet: crouch, cols: 4, rows: 3, frames: all(12), fps: 12 },
  slide: { sheet: slide, cols: 4, rows: 3, frames: all(12), fps: 16, once: true },
  fall: { sheet: ko, cols: 4, rows: 3, frames: all(10), fps: 16, once: true },
  dance: { sheet: dance, cols: 4, rows: 4, frames: all(14), fps: 14 },
  caught: { sheet: ko, cols: 4, rows: 3, frames: [0, 1, 2], fps: 16, once: true },
  hold: { sheet: crouch, cols: 4, rows: 3, frames: [5, 6], fps: 4 },
} satisfies Record<string, Action>;

export type ActionName = keyof typeof actions;
export const anchor = { x: 0.56, feet: 0.145, tall: 0.83 };
export const friends = { sheet: friendsSheet, cols: 12, rows: Math.ceil(DRESSED / 2), each: 6, idle: [0, 1, 2, 3], cheer: [4, 5], fps: 5, x: 0.465, tall: 0.98 };
