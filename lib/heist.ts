import { useSyncExternalStore } from "react";

export type PartId = "memory" | "logic" | "nerves" | "eyes" | "power" | "heartbeat";

type State = { found: readonly PartId[]; paused: boolean };

let state: State = { found: [], paused: false };
const initial = state;
const listeners = new Set<() => void>();

export function update(patch: Partial<State>) {
  state = { ...state, ...patch };
  listeners.forEach((l) => l());
}

export function find(id: PartId) {
  if (!state.found.includes(id)) update({ found: [...state.found, id] });
}

export const shakeMemory = () => window.dispatchEvent(new Event("glitch"));

export const getHeist = () => state;

export function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

export const useHeist = () => useSyncExternalStore(subscribe, getHeist, () => initial);
