import { useSyncExternalStore } from "react";

/** Visit-scoped flag: a verified admin opened the app while it is off for the public. */
let previaAtiva = false;
const ouvintes = new Set<() => void>();

export function ativarPreviaAdmin(): void {
  previaAtiva = true;
  ouvintes.forEach((cb) => cb());
}

function assinar(cb: () => void) {
  ouvintes.add(cb);
  return () => ouvintes.delete(cb);
}

export function usePreviaAdmin(): boolean {
  return useSyncExternalStore(assinar, () => previaAtiva, () => false);
}
