import { useSyncExternalStore } from "react";

type Progress = { stolen: readonly string[]; photo?: string };
const KEY = "hel-mosaic";
const nothing: Progress = { stolen: [] };
let state: Progress | null = null;
const listeners = new Set<() => void>();

export function parse(raw: string | null): Progress {
  try {
    const { stolen, photo } = JSON.parse(raw ?? "");
    if (!Array.isArray(stolen)) return nothing;
    return { stolen: stolen.filter((s) => typeof s === "string"), photo: typeof photo === "string" && photo.startsWith("data:image/") ? photo : undefined };
  } catch {
    return nothing;
  }
}
function read() {
  if (state) return state;
  let raw = null;
  try { raw = localStorage.getItem(KEY); } catch {}
  return (state = parse(raw));
}
function write(next: Progress) {
  state = next;
  try { localStorage.setItem(KEY, JSON.stringify(next)); } catch {}
  listeners.forEach((l) => l());
}

export const progress = read;
export const steal = (id: string) => read().stolen.includes(id) || write({ ...read(), stolen: [...read().stolen, id] });
export const keepPhoto = (photo: string) => write({ ...read(), photo });
export const startOver = () => write(nothing);

const subscribe = (l: () => void) => (listeners.add(l), () => void listeners.delete(l));
export const useProgress = () => useSyncExternalStore(subscribe, read, () => nothing);
