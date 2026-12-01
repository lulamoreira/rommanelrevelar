export type TelaFiltro = "descanso" | "abertura" | "navegador_app" | "camera" | "resultado" | "cadastro" | "erro";

export const CAMERA_TIMEOUT_ABERTURA_MS = 60_000;

export interface EntradaFiltro {
  tela: TelaFiltro;
  passo: number;
}

export function lerEntradaFiltro(state: unknown): EntradaFiltro | null {
  if (!state || typeof state !== "object" || !("revelar" in state)) return null;
  const entrada = state.revelar;
  if (!entrada || typeof entrada !== "object" || !("tela" in entrada) || !("passo" in entrada)) return null;
  const telas: readonly unknown[] = ["descanso", "abertura", "navegador_app", "camera", "resultado", "cadastro", "erro"];
  if (!telas.includes(entrada.tela) || typeof entrada.passo !== "number" || !Number.isInteger(entrada.passo) || entrada.passo < 0) return null;
  return { tela: entrada.tela as TelaFiltro, passo: entrada.passo };
}