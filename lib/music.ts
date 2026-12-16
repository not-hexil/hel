import { useSyncExternalStore } from "react";

const KEY = "hel-quiet";
const listeners = new Set<() => void>();
let tune: HTMLAudioElement | undefined;
let quiet: boolean | undefined;
let wanted = false;
let level = 1;
let fading = 0;

const isQuiet = () => {
  if (quiet === undefined)
    try {
      quiet = localStorage.getItem(KEY) === "1";
    } catch {
      quiet = false;
    }
  return quiet;
};

const settle = () => {
  if (wanted && !isQuiet() && !document.hidden) {
    if (!tune) {
      tune = new Audio(new URL("../assets/audio/mischief.m4a", import.meta.url).href);
      tune.loop = true;
      tune.volume = level;
    }
    tune.play().catch(() => {});
  } else tune?.pause();
};

export const music = {
  start() {
    if (!wanted) document.addEventListener("visibilitychange", settle);
    wanted = true;
    settle();
  },
  stop() {
    wanted = false;
    document.removeEventListener("visibilitychange", settle);
    settle();
  },
  fade(to: number) {
    level = to;
    clearInterval(fading);
    fading = window.setInterval(() => {
      const was = tune?.volume ?? level;
      const next = Math.abs(level - was) < 0.02 ? level : was + Math.sign(level - was) * 0.02;
      if (tune) tune.volume = next;
      if (next === level || tune?.volume === was) clearInterval(fading);
    }, 30);
  },
  toggle() {
    quiet = !isQuiet();
    try { localStorage.setItem(KEY, quiet ? "1" : "0"); } catch {}
    settle();
    listeners.forEach((l) => l());
  },
};

const subscribe = (l: () => void) => (listeners.add(l), () => void listeners.delete(l));
export const useQuiet = () => useSyncExternalStore(subscribe, isQuiet, () => false);
